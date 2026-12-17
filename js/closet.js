// Closet tab: browse, search and filter items; add new photos; item picker used by the builder.
import { state, changed, uid, emptyFilters } from './state.js';
import { CATEGORIES, CAT, COLORS, COLOR_MAP, SEASONS, WARMTH, FORMALITY, label } from './constants.js';
import { h, icon, toast, openSheet, chipGroup, field, searchBox, pickFiles } from './ui.js';
import { imageUrl, processPhoto } from './images.js';
import { displayName } from './actions.js';
import { openItemEditor } from './editor.js';

const photoInput = () => document.getElementById('photo-input');

export function allTags() {
  const set = new Set();
  for (const it of state.items) for (const t of it.tags || []) set.add(t);
  return [...set].sort();
}

export function searchMatch(item, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    item.name,
    CAT[item.category]?.label,
    ...(item.colors || []).map((c) => COLOR_MAP[c]?.label),
    ...(item.tags || []),
    ...(item.seasons || []),
    label(FORMALITY, item.formality),
    label(WARMTH, item.warmth),
  ].filter(Boolean).join(' ').toLowerCase();
  return q.split(/\s+/).every((word) => hay.includes(word));
}

/**
 * Colors and tags must match. Season, warmth and formality only rule an item out when
 * the item has that field set: untagged items count as "goes with anything".
 */
export function filterMatch(item, f) {
  if (f.colors.length && !f.colors.some((c) => item.colors?.includes(c))) return false;
  if (f.tags.length && !f.tags.some((t) => item.tags?.includes(t))) return false;
  if (f.seasons.length && item.seasons?.length && !f.seasons.some((s) => item.seasons.includes(s))) return false;
  if (f.warmth.length && item.warmth != null && !f.warmth.includes(item.warmth)) return false;
  if (f.formality.length && item.formality && !f.formality.includes(item.formality)) return false;
  return true;
}

const activeFilterCount = (f) => f.colors.length + f.tags.length + f.seasons.length + f.warmth.length + f.formality.length;

function colorDots(item) {
  return (item.colors || []).slice(0, 4).map((c) =>
    h('span', { class: 'dot', style: `background:${COLOR_MAP[c]?.swatch || '#ccc'}`, title: COLOR_MAP[c]?.label }));
}

export function itemTile(item, { selected = false, disabled = false, showCategory = false, onClick } = {}) {
  return h('button', {
    type: 'button', class: `item-tile${selected ? ' selected' : ''}`, disabled, onclick: onClick,
    'aria-label': displayName(item) + (selected ? ' (selected)' : ''),
  },
  h('div', { class: 'thumb' },
    h('img', { src: imageUrl(item), alt: '', loading: 'lazy', draggable: 'false' }),
    selected ? h('span', { class: 'check' }, icon('check')) : null,
    disabled ? h('span', { class: 'in-outfit' }, 'In outfit') : null),
  h('div', { class: 'name' }, displayName(item)),
  h('div', { class: 'sub' }, colorDots(item), showCategory ? h('span', {}, CAT[item.category]?.label) : null));
}

function addTile(onClick, text = 'Add photo') {
  return h('button', { type: 'button', class: 'item-tile add-tile', onclick: onClick },
    h('div', { class: 'thumb' }, icon('camera')),
    h('div', { class: 'name' }, text),
    h('div', { class: 'sub' }));
}

function newItemFrom(photo, category) {
  const now = Date.now();
  return {
    id: uid(), category, name: '', colors: [], seasons: [], warmth: null, formality: null, tags: [],
    imageData: photo.data, imageType: photo.type, imageVersion: 1, width: photo.width, height: photo.height,
    createdAt: now, updatedAt: now,
  };
}

/**
 * Pick one or more photos, then walk through the item editor for each.
 * Call this directly from a tap handler so iOS allows the photo picker to open.
 */
export async function addPhotos({ category = null, onAdded } = {}) {
  const files = await pickFiles(photoInput());
  if (!files.length) return;
  const prepared = [];
  for (let i = 0; i < files.length; i++) {
    toast(files.length > 1 ? `Preparing photo ${i + 1} of ${files.length}…` : 'Preparing photo…', 15000);
    try {
      prepared.push(await processPhoto(files[i]));
    } catch (err) {
      console.error(err);
      toast(`Couldn't read ${files[i].name || 'that photo'}. Try a JPEG or PNG.`, 3500);
    }
  }
  if (!prepared.length) return;
  toast(prepared.length > 1 ? `Tag your ${prepared.length} photos` : 'Tag your photo', 1400);

  const added = [];
  const finish = () => {
    if (added.length > 1) toast(`Added ${added.length} items`);
    if (added.length) onAdded?.(added);
  };
  const next = (i) => {
    if (i >= prepared.length) { finish(); return; }
    openItemEditor(newItemFrom(prepared[i], category), {
      isNew: true,
      step: prepared.length > 1 ? { index: i, total: prepared.length } : null,
      onSave: (item) => { added.push(item.id); next(i + 1); },
      onSkip: () => next(i + 1),
      onCancel: finish,
    });
  };
  next(0);
}

/** Search + grid of one category's items, used inside builder sheets. */
export function itemPicker({ category, selectedIds = [], disabledIds = [], onPick, onAdd }) {
  let query = '';
  const total = state.items.filter((i) => i.category === category).length;
  const grid = h('div', { class: 'item-grid' });
  const draw = () => {
    const items = state.items.filter((i) => i.category === category && searchMatch(i, query));
    grid.replaceChildren(
      addTile(onAdd),
      ...items.map((it) => itemTile(it, {
        selected: selectedIds.includes(it.id),
        disabled: disabledIds.includes(it.id),
        onClick: () => onPick(it.id),
      })));
  };
  draw();
  return h('div', { class: 'picker' },
    total > 6 ? searchBox({ placeholder: `Search ${CAT[category].plural.toLowerCase()}`, onInput: (v) => { query = v; draw(); } }) : null,
    grid,
    total === 0 ? h('p', { class: 'hint center' }, `No ${CAT[category].plural.toLowerCase()} yet. Add a photo to get started.`) : null);
}

function openClosetFilters() {
  const sheet = openSheet({ title: 'Filter closet' });
  const f = state.closet.filters;
  const set = (key) => (v) => { state.closet.filters[key] = v; changed(); };
  const tags = allTags();
  sheet.body.append(
    field('Colors', chipGroup({ options: COLORS, value: f.colors, multi: true, onChange: set('colors') })),
    field('Seasons', chipGroup({ options: SEASONS, value: f.seasons, multi: true, onChange: set('seasons') })),
    field('Warmth', chipGroup({ options: WARMTH, value: f.warmth, multi: true, onChange: set('warmth') })),
    field('Formality', chipGroup({ options: FORMALITY, value: f.formality, multi: true, onChange: set('formality') })),
    tags.length ? field('Tags', chipGroup({ options: tags.map((t) => ({ id: t, label: t })), value: f.tags, multi: true, onChange: set('tags') })) : '',
    h('p', { class: 'hint' }, 'Items with no season, warmth or formality set always show up.'));
  sheet.foot.append(
    h('button', { type: 'button', class: 'btn', onclick: () => { state.closet.filters = emptyFilters(); changed(); sheet.close(); } }, 'Clear all'),
    h('button', { type: 'button', class: 'btn primary block', onclick: () => sheet.close() }, 'Show items'));
}

export function renderCloset(main, top) {
  const c = state.closet;
  top.replaceChildren(
    h('div', { class: 'title-wrap' }, h('h1', {}, 'Closet')),
    h('div', { class: 'top-actions' },
      h('button', { type: 'button', class: 'btn small primary',
        onclick: () => addPhotos({ category: c.category !== 'all' ? c.category : null }) }, icon('plus'), 'Add')));

  if (!state.items.length) {
    main.replaceChildren(h('div', { class: 'empty' },
      icon('hanger', 'big'),
      h('h2', {}, 'Your closet is empty'),
      h('p', {}, 'Snap a photo of each piece of clothing, or pick photos from your library. You can add several at once.'),
      h('button', { type: 'button', class: 'btn accent', onclick: () => addPhotos() }, icon('camera'), 'Add photos')));
    return;
  }

  const counts = {};
  for (const it of state.items) counts[it.category] = (counts[it.category] || 0) + 1;
  const nFilters = activeFilterCount(c.filters);
  const grid = h('div', { class: 'item-grid' });

  const drawGrid = () => {
    const items = state.items.filter((it) =>
      (c.category === 'all' || it.category === c.category) && filterMatch(it, c.filters) && searchMatch(it, c.search));
    const tiles = items.map((it) => itemTile(it, { showCategory: c.category === 'all', onClick: () => openItemEditor(it) }));
    if (!items.length) {
      grid.replaceChildren(h('div', { class: 'empty', style: 'grid-column:1/-1;padding:36px 12px' },
        h('p', {}, 'Nothing matches.'),
        h('button', { type: 'button', class: 'btn', onclick: () => {
          c.search = ''; c.filters = emptyFilters(); c.category = 'all'; changed();
        } }, 'Clear search & filters')));
    } else {
      grid.replaceChildren(...tiles);
    }
  };

  main.replaceChildren(
    h('div', { class: 'closet-tools' },
      searchBox({ value: c.search, placeholder: 'Search name, color, tag…', onInput: (v) => { c.search = v; drawGrid(); } }),
      h('button', { type: 'button', class: `btn${nFilters ? ' active' : ''}`, 'aria-label': 'Filters', onclick: openClosetFilters },
        icon('sliders'), nFilters ? h('span', { class: 'badge' }, String(nFilters)) : null)),
    chipGroup({
      className: 'scroll-x',
      allowNone: false,
      value: c.category,
      options: [
        { id: 'all', label: 'All', count: state.items.length },
        ...CATEGORIES.map((cat) => ({ id: cat.id, label: cat.plural, count: counts[cat.id] || 0 })),
      ],
      onChange: (v) => { c.category = v; changed(); },
    }),
    grid);
  drawGrid();
}
