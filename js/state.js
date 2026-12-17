// App state, change notifications, and the session (draft outfit, locks, prefs) kept in localStorage.
import { db } from './db.js';
import { SINGLE_SLOTS } from './constants.js';

export const emptyDraft = () => ({ id: null, name: '', hat: null, glasses: null, torso: [], pants: null, socks: null, shoes: null });
export const emptyFilters = () => ({ colors: [], seasons: [], warmth: [], formality: [], tags: [] });

export const state = {
  items: [],      // newest first
  outfits: [],    // most recently updated first
  draft: emptyDraft(),
  locks: {},      // slot -> true when kept during shuffle
  closet: { category: 'all', search: '', filters: emptyFilters() },
  shuffle: { season: 'any', formality: 'any', outer: 'auto', accessories: 'sometimes' },
  torsoMode: 'stack',
  peek: null,         // torso layer brought to the front
  justShuffled: false,
};
export const itemMap = new Map();

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function changed() { for (const fn of [...listeners]) fn(); }

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export function setItems(items) {
  state.items = items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  itemMap.clear();
  for (const it of state.items) itemMap.set(it.id, it);
}
export function upsertItem(item) {
  const i = state.items.findIndex((x) => x.id === item.id);
  if (i === -1) state.items.unshift(item); else state.items[i] = item;
  itemMap.set(item.id, item);
}
export function sortOutfits() {
  state.outfits.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function loadAll() {
  const [items, outfits] = await Promise.all([db.all('items'), db.all('outfits')]);
  setItems(items);
  state.outfits = outfits;
  sortOutfits();
}

const SESSION_KEY = 'layers.session.v1';
export function loadSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!s) return;
    state.draft = { ...emptyDraft(), ...s.draft, torso: [...(s.draft?.torso || [])] };
    state.locks = s.locks || {};
    Object.assign(state.shuffle, s.shuffle || {});
    state.torsoMode = s.torsoMode === 'spread' ? 'spread' : 'stack';
  } catch { /* ignore a corrupt session */ }
}
export function saveSession() {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      draft: state.draft, locks: state.locks, shuffle: state.shuffle, torsoMode: state.torsoMode,
    }));
  } catch { /* storage full or disabled */ }
}

/** Drop references to items that no longer exist. */
export function cleanOutfit(o) {
  for (const s of SINGLE_SLOTS) if (o[s] && !itemMap.has(o[s])) o[s] = null;
  o.torso = (o.torso || []).filter((id) => itemMap.has(id));
  return o;
}
export function sanitizeDraft() {
  cleanOutfit(state.draft);
  if (state.draft.id && !state.outfits.some((o) => o.id === state.draft.id)) state.draft.id = null;
}

export function outfitItemIds(o) {
  return [...SINGLE_SLOTS.map((s) => o[s]), ...(o.torso || [])].filter(Boolean);
}
export const isOutfitEmpty = (o) => outfitItemIds(o).length === 0;

export function isDraftDirty() {
  const d = state.draft;
  if (!d.id) return !isOutfitEmpty(d);
  const o = state.outfits.find((x) => x.id === d.id);
  if (!o) return true;
  if (SINGLE_SLOTS.some((s) => (o[s] ?? null) !== (d[s] ?? null))) return true;
  return JSON.stringify(o.torso || []) !== JSON.stringify(d.torso || []);
}
