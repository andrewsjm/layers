// Item editor sheet: photo, name, category and tags.
import { db } from './db.js';
import { state, upsertItem, changed } from './state.js';
import { CATEGORIES, COLORS, SEASONS, WARMTH, FORMALITY } from './constants.js';
import { h, icon, toast, openSheet, chipGroup, field, confirmDialog, pickFiles } from './ui.js';
import { processPhoto } from './images.js';
import { deleteItem, wearItem, displayName, requestPersist } from './actions.js';
import { allTags } from './closet.js';

function tagEditor(work) {
  const list = h('div', { class: 'chips tag-list' });
  const suggestions = h('datalist', { id: 'tag-suggestions' }, allTags().map((t) => h('option', { value: t })));
  const input = h('input', {
    class: 'input', type: 'text', list: 'tag-suggestions', placeholder: 'e.g. work, date night, gym',
    autocapitalize: 'none', autocomplete: 'off', enterkeyhint: 'enter',
  });
  const draw = () => list.replaceChildren(...work.tags.map((t) =>
    h('button', { type: 'button', class: 'chip on', 'aria-label': `Remove tag ${t}`,
      onclick: () => { work.tags = work.tags.filter((x) => x !== t); draw(); } }, t, icon('x', 'small'))));
  const add = () => {
    const parts = input.value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    for (const p of parts) if (!work.tags.includes(p)) work.tags.push(p);
    input.value = '';
    draw();
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  input.addEventListener('input', () => { if (input.value.includes(',')) add(); });
  input.addEventListener('blur', add);
  draw();
  return h('div', {},
    h('div', { class: 'tag-input-row' }, input, h('button', { type: 'button', class: 'btn', onclick: add }, 'Add')),
    list, suggestions);
}

/**
 * Edit an item (or set up a new one).
 * step: { index, total } when walking through several new photos.
 */
export function openItemEditor(item, { isNew = false, step = null, onSave, onSkip, onCancel } = {}) {
  const work = { ...item, colors: [...(item.colors || [])], seasons: [...(item.seasons || [])], tags: [...(item.tags || [])] };
  let previewUrl = null;
  let finished = false;
  const title = isNew ? (step ? `New item ${step.index + 1} of ${step.total}` : 'New item') : 'Edit item';

  const sheet = openSheet({
    title,
    dismissible: !isNew,
    onClose: () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (!finished) onCancel?.();
    },
  });

  const img = h('img', { alt: '' });
  const showPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(new Blob([work.imageData], { type: work.imageType }));
    img.src = previewUrl;
  };
  showPreview();

  const replacePhoto = async () => {
    const [file] = await pickFiles(document.getElementById('photo-input'));
    if (!file) return;
    try {
      const p = await processPhoto(file);
      Object.assign(work, { imageData: p.data, imageType: p.type, width: p.width, height: p.height, imageVersion: (work.imageVersion || 1) + 1 });
      showPreview();
    } catch {
      toast("Couldn't read that photo");
    }
  };

  const save = async () => {
    if (!work.category) { toast('Pick a category first'); return; }
    work.name = (work.name || '').trim();
    work.updatedAt = Date.now();
    try {
      await db.put('items', work);
    } catch (err) {
      console.error(err);
      toast('Could not save. Your device may be out of space.', 3500);
      return;
    }
    upsertItem(work);
    finished = true;
    sheet.close();
    changed();
    requestPersist();
    if (!isNew) toast('Saved');
    onSave?.(work);
  };

  const remove = async () => {
    const usedIn = state.outfits.filter((o) => o.torso?.includes(work.id) || ['hat', 'glasses', 'pants', 'socks', 'shoes'].some((s) => o[s] === work.id));
    const ok = await confirmDialog({
      title: `Delete “${displayName(work)}”?`,
      message: usedIn.length
        ? `It will also be removed from ${usedIn.length} saved outfit${usedIn.length > 1 ? 's' : ''}. This can't be undone.`
        : "This can't be undone.",
      confirm: 'Delete',
      danger: true,
    });
    if (!ok) return;
    finished = true;
    sheet.close();
    await deleteItem(work.id);
    toast('Item deleted');
  };

  const nameInput = h('input', {
    class: 'input', type: 'text', value: work.name || '', placeholder: 'e.g. Navy chore jacket',
    maxlength: '60', autocomplete: 'off', enterkeyhint: 'done',
    oninput: (e) => { work.name = e.target.value; },
  });

  sheet.body.append(
    h('div', { class: 'editor-photo' }, img,
      h('button', { type: 'button', class: 'btn small', onclick: replacePhoto }, icon('camera'), 'Replace')),
    field('Category',
      chipGroup({ options: CATEGORIES.map((c) => ({ id: c.id, label: c.label, icon: c.icon })), value: work.category, allowNone: false,
        onChange: (v) => { work.category = v; } })),
    field('Name (optional)', nameInput),
    field('Colors', chipGroup({ options: COLORS, value: work.colors, multi: true, onChange: (v) => { work.colors = v; } })),
    field('Seasons',
      chipGroup({ options: SEASONS, value: work.seasons, multi: true, onChange: (v) => { work.seasons = v; } }),
      h('p', { class: 'hint' }, 'Leave empty if you wear it year-round.')),
    field('Warmth', chipGroup({ options: WARMTH, value: work.warmth, onChange: (v) => { work.warmth = v; } })),
    field('Formality', chipGroup({ options: FORMALITY, value: work.formality, onChange: (v) => { work.formality = v; } })),
    field('Tags', tagEditor(work)),
    !isNew ? h('div', { class: 'field' },
      h('button', { type: 'button', class: 'btn block', onclick: () => {
        wearItem(work.id);
        finished = true;
        sheet.close();
        location.hash = '#build';
        toast(`Added to outfit`);
      } }, icon('figure'), 'Add to current outfit')) : '');

  if (isNew) {
    const last = !step || step.index === step.total - 1;
    sheet.foot.append(
      h('button', { type: 'button', class: 'btn', onclick: () => { finished = true; sheet.close(); onSkip?.(); } },
        step ? 'Skip' : 'Cancel'),
      h('button', { type: 'button', class: 'btn primary block', onclick: save }, last ? 'Add to closet' : 'Save & next'));
  } else {
    sheet.foot.append(
      h('button', { type: 'button', class: 'btn danger', onclick: remove }, icon('trash'), 'Delete'),
      h('button', { type: 'button', class: 'btn primary block', onclick: save }, 'Save'));
  }
}
