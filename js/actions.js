// Things that change data: outfit draft edits, saving, deleting.
import { db } from './db.js';
import { state, itemMap, changed, emptyDraft, uid, cleanOutfit, isOutfitEmpty, isDraftDirty, sortOutfits } from './state.js';
import { CAT, COLOR_MAP, SINGLE_SLOTS } from './constants.js';
import { forgetImage } from './images.js';
import { toast, confirmDialog, promptDialog } from './ui.js';

export function displayName(item) {
  if (item.name?.trim()) return item.name.trim();
  const color = item.colors?.length ? COLOR_MAP[item.colors[0]]?.label : '';
  const kind = CAT[item.category]?.label.toLowerCase() || 'item';
  const text = [color, kind].filter(Boolean).join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Put a shirt above existing shirts but under any outerwear; outerwear goes on top. */
export function addLayer(id) {
  const item = itemMap.get(id);
  const t = state.draft.torso;
  if (!item || t.includes(id)) return;
  if (item.category === 'shirt') {
    let at = t.findIndex((x) => itemMap.get(x)?.category === 'outerwear');
    if (at === -1) at = t.length;
    t.splice(at, 0, id);
  } else {
    t.push(id);
  }
  state.peek = null;
  changed();
}

export function moveLayer(index, dir) {
  const t = state.draft.torso;
  const j = index + dir;
  if (j < 0 || j >= t.length) return;
  [t[index], t[j]] = [t[j], t[index]];
  changed();
}

export function removeLayer(index) {
  state.draft.torso.splice(index, 1);
  state.peek = null;
  changed();
}

export function setSlot(slot, id) {
  state.draft[slot] = id;
  changed();
}

/** Add any item to the outfit being built, in the right place for its category. */
export function wearItem(id) {
  const item = itemMap.get(id);
  if (!item) return;
  if (item.category === 'shirt' || item.category === 'outerwear') addLayer(id);
  else setSlot(item.category, id);
}

export async function deleteItem(id) {
  for (const o of state.outfits) {
    const before = JSON.stringify(o);
    for (const s of SINGLE_SLOTS) if (o[s] === id) o[s] = null;
    o.torso = (o.torso || []).filter((x) => x !== id);
    if (JSON.stringify(o) !== before) await db.put('outfits', o);
  }
  await db.del('items', id);
  state.items = state.items.filter((x) => x.id !== id);
  itemMap.delete(id);
  forgetImage(id);
  cleanOutfit(state.draft);
  changed();
}

function suggestName() {
  const n = state.outfits.length + 1;
  const day = new Date().toLocaleDateString(undefined, { weekday: 'long' });
  return `${day} outfit ${n}`;
}

function snapshot(d) {
  const o = {};
  for (const s of SINGLE_SLOTS) o[s] = d[s] ?? null;
  o.torso = [...(d.torso || [])];
  return o;
}

/** Save the draft: update the saved outfit it came from, or create a new one. */
export async function saveDraft({ asNew = false } = {}) {
  const d = state.draft;
  if (isOutfitEmpty(d)) { toast('Add something to the outfit first'); return; }
  const now = Date.now();
  const existing = !asNew && d.id ? state.outfits.find((o) => o.id === d.id) : null;
  if (existing) {
    Object.assign(existing, snapshot(d), { updatedAt: now });
    await db.put('outfits', existing);
    sortOutfits();
    toast(`Saved “${existing.name}”`);
  } else {
    const name = await promptDialog({
      title: asNew ? 'Save as a new outfit' : 'Name this outfit',
      value: asNew && d.name ? `${d.name} copy` : suggestName(),
      confirm: 'Save',
    });
    if (!name) return;
    const outfit = { id: uid(), name, ...snapshot(d), createdAt: now, updatedAt: now };
    await db.put('outfits', outfit);
    state.outfits.unshift(outfit);
    d.id = outfit.id;
    d.name = name;
    toast(`Saved “${name}”`);
  }
  changed();
}

/** Ask before throwing away unsaved changes. Resolves true if it's fine to continue. */
export async function okToReplaceDraft(what = 'Start a new outfit?') {
  if (!isDraftDirty()) return true;
  return confirmDialog({
    title: what,
    message: 'The outfit you are building has unsaved changes.',
    confirm: 'Discard changes',
    danger: true,
  });
}

export async function newOutfit() {
  if (!(await okToReplaceDraft())) return;
  state.draft = emptyDraft();
  state.locks = {};
  state.peek = null;
  changed();
}

export function loadOutfitIntoDraft(o) {
  state.draft = { ...emptyDraft(), ...snapshot(o), id: o.id, name: o.name };
  cleanOutfit(state.draft);
  state.locks = {};
  state.peek = null;
}

export async function renameOutfit(o) {
  const name = await promptDialog({ title: 'Rename outfit', value: o.name, confirm: 'Rename' });
  if (!name || name === o.name) return;
  o.name = name;
  o.updatedAt = Date.now();
  await db.put('outfits', o);
  if (state.draft.id === o.id) state.draft.name = name;
  sortOutfits();
  changed();
}

export async function duplicateOutfit(o) {
  const now = Date.now();
  const copy = { ...o, torso: [...(o.torso || [])], id: uid(), name: `${o.name} copy`, createdAt: now, updatedAt: now };
  await db.put('outfits', copy);
  state.outfits.unshift(copy);
  changed();
  toast('Outfit duplicated');
}

export async function deleteOutfit(o) {
  const ok = await confirmDialog({ title: `Delete “${o.name}”?`, message: 'The clothes stay in your closet.', confirm: 'Delete', danger: true });
  if (!ok) return;
  await db.del('outfits', o.id);
  state.outfits = state.outfits.filter((x) => x.id !== o.id);
  if (state.draft.id === o.id) { state.draft.id = null; }
  changed();
  toast('Outfit deleted');
}

let askedPersist = false;
/** Ask the browser not to clear our data when the device is low on space. */
export async function requestPersist() {
  if (askedPersist) return;
  askedPersist = true;
  try { await navigator.storage?.persist?.(); } catch { /* not supported */ }
}
