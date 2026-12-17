// Build tab: body-shaped outfit layout with stackable shirts + outerwear, locks and shuffle.
import { state, itemMap, changed, onChange, isDraftDirty, isOutfitEmpty } from './state.js';
import { CAT, SEASONS, FORMALITY } from './constants.js';
import { h, icon, toast, openSheet, chipGroup, field, segmented, actionSheet } from './ui.js';
import { imageUrl } from './images.js';
import { displayName, addLayer, moveLayer, removeLayer, setSlot, saveDraft, newOutfit } from './actions.js';
import { addPhotos, itemPicker } from './closet.js';
import { shuffleOutfit } from './shuffle.js';

// ---------- Figure (also used, non-interactive, for outfit thumbnails) ----------

export function renderFigure(outfit, { interactive = false } = {}) {
  const fig = h('div', { class: `figure${interactive ? '' : ' mini'}${interactive && state.justShuffled ? ' shuffled' : ''}` },
    h('div', { class: 'fig-body' },
      slotZone('hat', outfit, interactive),
      slotZone('glasses', outfit, interactive),
      torsoZone(outfit, interactive),
      slotZone('pants', outfit, interactive),
      h('div', { class: 'feet' }, slotZone('socks', outfit, interactive), slotZone('shoes', outfit, interactive))));
  return fig;
}

function lockButton(slot, name) {
  const on = !!state.locks[slot];
  return h('button', {
    type: 'button', class: `lock-btn${on ? ' on' : ''}`, 'aria-pressed': String(on),
    'aria-label': on ? `Unlock ${name}` : `Lock ${name} so shuffle keeps it`,
    title: on ? 'Locked: shuffle keeps this' : 'Lock for shuffle',
    onclick: (e) => {
      e.stopPropagation();
      state.locks[slot] = !on;
      changed();
      toast(on ? `${name} unlocked` : `${name} locked: shuffle will keep it`);
    },
  }, icon(on ? 'lock' : 'unlock'));
}

function makeTappable(el, label, action) {
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  el.tabIndex = 0;
  el.addEventListener('click', action);
  el.addEventListener('keydown', (e) => {
    if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); action(); }
  });
}

function slotZone(slot, outfit, interactive) {
  const cat = CAT[slot];
  const item = outfit[slot] ? itemMap.get(outfit[slot]) : null;
  const locked = interactive && state.locks[slot];
  const zone = h('div', { class: `zone zone-${slot} ${item ? 'is-filled' : 'is-empty'}${locked ? ' locked' : ''}` },
    h('div', { class: 'zone-clip' },
      item
        ? h('img', { src: imageUrl(item), alt: displayName(item), draggable: 'false' })
        : h('span', { class: 'placeholder' }, icon(cat.icon), h('span', {}, cat.label))));
  if (interactive) {
    makeTappable(zone, item ? `${cat.label}: ${displayName(item)}. Tap to change.` : `Choose ${cat.label.toLowerCase()}`,
      () => openSlotPicker(slot));
    zone.append(lockButton(slot, cat.label));
  }
  return zone;
}

function torsoZone(outfit, interactive) {
  const layers = (outfit.torso || []).map((id) => itemMap.get(id)).filter(Boolean);
  const n = layers.length;
  const mode = interactive ? state.torsoMode : 'stack';
  const locked = interactive && state.locks.torso;
  const zone = h('div', { class: `zone zone-torso ${mode} ${n ? 'is-filled' : 'is-empty'}${n > 1 ? ' multi' : ''}${locked ? ' locked' : ''}` });

  if (!n) {
    zone.append(h('div', { class: 'zone-clip' },
      h('span', { class: 'placeholder' }, icon('shirt'), h('span', {}, 'Shirts & outerwear'))));
    if (interactive) makeTappable(zone, 'Add a shirt or outerwear', () => openLayerPicker());
  } else {
    // Stack: each outer layer sits a little lower and to the right, so inner layers peek out.
    const sx = n > 1 ? Math.min(10, 32 / (n - 1)) : 0;
    const sy = n > 1 ? Math.min(3, 9 / (n - 1)) : 0;
    const wrap = h('div', { class: 'layers', style: `--sx:${sx}cqw` });
    layers.forEach((it, i) => {
      const peek = interactive && mode === 'stack' && state.peek === it.id;
      // Inner layers only show a narrow strip, so slide their photo over to show the garment's middle there.
      const strip = mode === 'stack' && i < n - 1 && !peek;
      const style = mode === 'stack'
        ? `left:${i * sx}cqw;top:${i * sy}cqw;width:calc(100% - ${(n - 1) * sx}cqw);height:calc(100% - ${(n - 1) * sy}cqw);z-index:${peek ? 50 : i + 1}`
        : `width:${Math.max(34, (79 - 2 * (n - 1)) / n)}cqw`;
      const card = h('div', { class: `layer${peek ? ' peek' : ''}${strip ? ' strip' : ''}`, style },
        h('img', { src: imageUrl(it), alt: displayName(it), draggable: 'false' }),
        h('span', { class: 'num', 'aria-hidden': 'true' }, String(i + 1)));
      if (interactive) {
        card.addEventListener('click', (e) => {
          e.stopPropagation();
          if (mode === 'stack') { state.peek = state.peek === it.id ? null : it.id; changed(); } else openLayersSheet();
        });
      }
      wrap.append(card);
    });
    zone.append(wrap);
    if (interactive) {
      makeTappable(zone, `Torso, ${n} layer${n > 1 ? 's' : ''}. Tap to edit layers.`, () => openLayersSheet());
      zone.append(h('button', {
        type: 'button', class: 'layers-btn', 'aria-label': 'Edit layers',
        onclick: (e) => { e.stopPropagation(); openLayersSheet(); },
      }, icon('layers'), `${n} layer${n > 1 ? 's' : ''}`));
    }
  }
  if (interactive) zone.append(lockButton('torso', 'Layers'));
  return zone;
}

// ---------- Sheets ----------

function openSlotPicker(slot) {
  const cat = CAT[slot];
  const current = state.draft[slot];
  const sheet = openSheet({ title: `Choose ${cat.label.toLowerCase()}` });
  sheet.body.append(itemPicker({
    category: slot,
    selectedIds: current ? [current] : [],
    onPick: (id) => { setSlot(slot, id); sheet.close(); },
    onAdd: () => addPhotos({ category: slot, onAdded: ([id]) => { setSlot(slot, id); sheet.close(); } }),
  }));
  if (current) {
    sheet.foot.append(h('button', { type: 'button', class: 'btn block', onclick: () => { setSlot(slot, null); sheet.close(); } },
      icon('x'), `Remove ${cat.label.toLowerCase()}`));
  }
}

function openLayerPicker(initial) {
  const t = state.draft.torso;
  let cat = initial || (t.some((id) => itemMap.get(id)?.category === 'shirt') ? 'outerwear' : 'shirt');
  const sheet = openSheet({ title: 'Add a layer' });
  const draw = () => {
    sheet.body.replaceChildren(
      h('div', { style: 'margin-bottom:12px' }, segmented(
        [{ id: 'shirt', label: 'Shirts', icon: 'shirt' }, { id: 'outerwear', label: 'Outerwear', icon: 'jacket' }],
        cat, (v) => { cat = v; draw(); })),
      itemPicker({
        category: cat,
        disabledIds: state.draft.torso,
        onPick: (id) => { addLayer(id); sheet.close(); },
        onAdd: () => addPhotos({ category: cat, onAdded: (ids) => { ids.forEach(addLayer); sheet.close(); } }),
      }));
  };
  draw();
}

function openLayersSheet() {
  let unsubscribe = () => {};
  const sheet = openSheet({ title: 'Layers', onClose: () => unsubscribe() });
  const draw = () => {
    const t = state.draft.torso;
    const rows = [...t].map((id, i) => ({ it: itemMap.get(id), i })).filter((r) => r.it).reverse().map(({ it, i }) =>
      h('div', { class: 'layer-row' },
        h('img', { class: 'layer-thumb', src: imageUrl(it), alt: '' }),
        h('div', { class: 'row-main' },
          h('div', { class: 'row-title' }, displayName(it)),
          h('div', { class: 'row-sub' }, `${CAT[it.category].label} · layer ${i + 1}`)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Move ${displayName(it)} outward`, disabled: i === t.length - 1,
          onclick: () => moveLayer(i, +1) }, icon('up')),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Move ${displayName(it)} inward`, disabled: i === 0,
          onclick: () => moveLayer(i, -1) }, icon('down')),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Remove ${displayName(it)}`,
          onclick: () => removeLayer(i) }, icon('x'))));
    sheet.body.replaceChildren(...(rows.length
      ? [h('div', { class: 'layer-end' }, 'Outside'), ...rows, h('div', { class: 'layer-end' }, 'Closest to body')]
      : [h('p', { class: 'hint center' }, 'No layers yet. Add a shirt to start.')]));
  };
  unsubscribe = onChange(draw);
  draw();
  sheet.foot.append(
    h('button', { type: 'button', class: 'btn block', onclick: () => openLayerPicker('shirt') }, icon('plus'), 'Shirt'),
    h('button', { type: 'button', class: 'btn block', onclick: () => openLayerPicker('outerwear') }, icon('plus'), 'Outerwear'));
}

function openShuffleSettings() {
  const s = state.shuffle;
  const sheet = openSheet({ title: 'Shuffle settings' });
  const set = (key) => (v) => { state.shuffle[key] = v; changed(); };
  sheet.body.append(
    field('Season', chipGroup({ options: [{ id: 'any', label: 'Any' }, ...SEASONS], value: s.season, allowNone: false, onChange: set('season') })),
    field('Formality', chipGroup({ options: [{ id: 'any', label: 'Any' }, ...FORMALITY], value: s.formality, allowNone: false, onChange: set('formality') })),
    field('Outerwear layers', chipGroup({
      options: [{ id: 'auto', label: 'Auto' }, { id: '0', label: 'None' }, { id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' }],
      value: s.outer, allowNone: false, onChange: set('outer'),
    }), h('p', { class: 'hint' }, 'Auto picks more layers for colder seasons.')),
    field('Hat & glasses', chipGroup({
      options: [{ id: 'sometimes', label: 'Sometimes' }, { id: 'always', label: 'Always' }, { id: 'never', label: 'Never' }],
      value: s.accessories, allowNone: false, onChange: set('accessories'),
    })),
    h('p', { class: 'hint' }, 'Locked slots are never changed. Items with no season or formality set can show up in any shuffle.'));
  sheet.foot.append(h('button', { type: 'button', class: 'btn accent block', onclick: () => { sheet.close(); doShuffle(); } },
    icon('shuffle'), 'Shuffle now'));
}

function doShuffle() {
  if (!state.items.length) { toast('Add some clothes to your closet first'); return; }
  shuffleOutfit();
  state.justShuffled = true;
  changed();
  state.justShuffled = false;
  if (isOutfitEmpty(state.draft)) toast('Nothing matched the shuffle settings');
}

async function draftMenu() {
  const choice = await actionSheet({
    title: state.draft.name || 'Outfit',
    actions: [
      { id: 'saveAs', label: 'Save as a new outfit', icon: 'copy' },
      { id: 'new', label: 'Start a new outfit', icon: 'newDoc' },
    ],
  });
  if (choice === 'saveAs') saveDraft({ asNew: true });
  if (choice === 'new') newOutfit();
}

// ---------- View ----------

export function renderBuild(main, top) {
  const d = state.draft;
  const empty = isOutfitEmpty(d);
  const dirty = isDraftDirty();
  top.replaceChildren(
    h('div', { class: 'title-wrap' },
      h('h1', {}, d.name || 'New outfit'),
      dirty && d.id ? h('span', { class: 'tag' }, 'Edited') : null),
    h('div', { class: 'top-actions' },
      d.id
        ? h('button', { type: 'button', class: 'icon-btn bordered', 'aria-label': 'More outfit options', onclick: draftMenu }, icon('more'))
        : h('button', { type: 'button', class: 'btn small', onclick: newOutfit, disabled: empty }, 'Clear'),
      h('button', { type: 'button', class: 'btn small primary', onclick: () => saveDraft(), disabled: empty || !dirty },
        d.id && !dirty ? 'Saved' : 'Save')));

  const sh = state.shuffle;
  const nShuffleSettings = (sh.season !== 'any') + (sh.formality !== 'any') + (sh.outer !== 'auto') + (sh.accessories !== 'sometimes');

  main.replaceChildren(
    !state.items.length
      ? h('div', { class: 'banner' }, icon('camera'),
        h('div', {}, h('b', {}, 'Start with a few photos. '), 'Tap any slot below to add a photo of that item, or add many at once in Closet.'))
      : '',
    renderFigure(d, { interactive: true }),
    h('div', { class: 'build-tools' },
      h('button', { type: 'button', class: 'btn accent', onclick: doShuffle }, icon('shuffle'), 'Shuffle'),
      h('button', { type: 'button', class: `btn${nShuffleSettings ? ' active' : ''}`, 'aria-label': 'Shuffle settings', onclick: openShuffleSettings },
        icon('sliders'), nShuffleSettings ? h('span', { class: 'badge' }, String(nShuffleSettings)) : null),
      h('div', { class: 'spacer' }),
      segmented([{ id: 'stack', label: 'Stack', icon: 'stack' }, { id: 'spread', label: 'Spread', icon: 'spread' }],
        state.torsoMode, (v) => { state.torsoMode = v; state.peek = null; changed(); })),
    h('p', { class: 'build-hint' },
      d.torso.length > 1 && state.torsoMode === 'stack'
        ? 'Tap a layer to peek at it. Use the lock to keep a piece when you shuffle.'
        : 'Tap a slot to choose a piece. Use the lock to keep a piece when you shuffle.'));
}
