// Backup: the whole closet (photos included) as one JSON file, and loading it back.
import { db } from './db.js';
import { state, setItems, loadAll, emptyDraft, cleanOutfit, sanitizeDraft } from './state.js';
import { CAT } from './constants.js';
import { forgetAllImages } from './images.js';

const APP_ID = 'layers-outfit-builder';

function toDataUrl(buffer, type) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([buffer], { type }));
  });
}

export async function buildBackupFile() {
  const items = [];
  for (const it of state.items) {
    const { imageData, ...rest } = it;
    items.push({ ...rest, image: await toDataUrl(imageData, it.imageType) });
  }
  const data = { app: APP_ID, version: 1, exportedAt: new Date().toISOString(), items, outfits: state.outfits };
  const day = new Date().toISOString().slice(0, 10);
  return new File([JSON.stringify(data)], `layers-closet-${day}.json`, { type: 'application/json' });
}

/** Share sheet on phones (Save to Files, AirDrop…), a normal download on computers. */
export async function deliverFile(file) {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return 'shared';
    } catch (err) {
      if (err.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
  return 'downloaded';
}

export async function readBackupFile(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error("That file isn't a Layers backup."); }
  if (data?.app !== APP_ID || !Array.isArray(data.items)) throw new Error("That file isn't a Layers backup.");
  const items = [];
  for (const raw of data.items) {
    const { image, ...rest } = raw || {};
    if (!rest.id || !CAT[rest.category] || typeof image !== 'string' || !image.startsWith('data:image/')) continue;
    const res = await fetch(image);
    items.push({ ...rest, imageType: rest.imageType || res.headers.get('content-type') || 'image/jpeg', imageData: await res.arrayBuffer() });
  }
  const outfits = (Array.isArray(data.outfits) ? data.outfits : []).filter((o) => o && o.id && typeof o.name === 'string');
  return { items, outfits };
}

/** mode 'merge' keeps what's here and adds/updates from the file; 'replace' wipes first. */
export async function applyBackup({ items, outfits }, mode) {
  if (mode === 'replace') {
    await db.clear('items');
    await db.clear('outfits');
    forgetAllImages();
    setItems([]);
    state.outfits = [];
    state.draft = emptyDraft();
    state.locks = {};
  }
  const haveItems = new Map(state.items.map((i) => [i.id, i]));
  const haveOutfits = new Map(state.outfits.map((o) => [o.id, o]));
  const newer = (incoming, existing) => !existing || (incoming.updatedAt || 0) >= (existing.updatedAt || 0);
  const itemsToPut = items.filter((i) => newer(i, haveItems.get(i.id)));
  await db.putMany('items', itemsToPut);
  const ids = new Set([...haveItems.keys(), ...items.map((i) => i.id)]);
  const outfitsToPut = outfits
    .filter((o) => newer(o, haveOutfits.get(o.id)))
    .map((o) => {
      const clean = { ...o, torso: (o.torso || []).filter((id) => ids.has(id)) };
      for (const s of ['hat', 'glasses', 'pants', 'socks', 'shoes']) if (clean[s] && !ids.has(clean[s])) clean[s] = null;
      return clean;
    });
  await db.putMany('outfits', outfitsToPut);
  forgetAllImages();
  await loadAll();
  state.outfits.forEach(cleanOutfit);
  sanitizeDraft();
  return { items: itemsToPut.length, outfits: outfitsToPut.length };
}

export async function eraseEverything() {
  await db.clear('items');
  await db.clear('outfits');
  forgetAllImages();
  setItems([]);
  state.outfits = [];
  state.draft = emptyDraft();
  state.locks = {};
}
