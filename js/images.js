// Photo handling: shrink photos before storing them, and hand out cached object URLs.
const MAX_SIDE = 1200;

async function decode(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file); } catch { /* fall back below */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Resize a picked photo and return { data: ArrayBuffer, type, width, height }. */
export async function processPhoto(file) {
  const src = await decode(file);
  const sw = src.naturalWidth || src.width;
  const sh = src.naturalHeight || src.height;
  if (!sw || !sh) throw new Error('Empty image');
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // PNGs keep transparency (useful later for cut-out photos); everything else becomes JPEG.
  const keepAlpha = /png|webp|gif/.test(file.type);
  if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  src.close?.();
  const type = keepAlpha ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, 0.86));
  return { data: await blob.arrayBuffer(), type, width: w, height: h };
}

const urlCache = new Map(); // item id -> { url, version }

export function imageUrl(item) {
  const version = item.imageVersion || 1;
  let entry = urlCache.get(item.id);
  if (!entry || entry.version !== version) {
    if (entry) URL.revokeObjectURL(entry.url);
    entry = { url: URL.createObjectURL(new Blob([item.imageData], { type: item.imageType })), version };
    urlCache.set(item.id, entry);
  }
  return entry.url;
}

export function forgetImage(id) {
  const entry = urlCache.get(id);
  if (entry) URL.revokeObjectURL(entry.url);
  urlCache.delete(id);
}

export function forgetAllImages() {
  for (const id of [...urlCache.keys()]) forgetImage(id);
}
