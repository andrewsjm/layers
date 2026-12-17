// Random outfit generator that respects locked slots and the shuffle settings.
import { state } from './state.js';
import { filterMatch } from './closet.js';

const pick = (arr) => (arr.length ? arr[Math.floor(Math.random() * arr.length)] : null);
const shuffled = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function outerCount(setting, season) {
  if (setting !== 'auto') return Number(setting);
  const r = Math.random();
  if (season === 'summer') return 0;
  if (season === 'winter') return r < 0.5 ? 1 : 2;
  if (season === 'spring' || season === 'fall') return r < 0.5 ? 0 : 1;
  return r < 0.4 ? 0 : r < 0.8 ? 1 : 2;
}

export function shuffleOutfit() {
  const s = state.shuffle;
  const d = state.draft;
  const locks = state.locks;
  const filters = {
    colors: [], tags: [], warmth: [],
    seasons: s.season === 'any' ? [] : [s.season],
    formality: s.formality === 'any' ? [] : [s.formality],
  };
  const pool = (cat) => state.items.filter((i) => i.category === cat && filterMatch(i, filters));

  for (const slot of ['pants', 'socks', 'shoes']) {
    if (!locks[slot]) d[slot] = pick(pool(slot))?.id ?? null;
  }
  for (const slot of ['hat', 'glasses']) {
    if (locks[slot]) continue;
    const include = s.accessories === 'always' || (s.accessories === 'sometimes' && Math.random() < 0.5);
    d[slot] = include ? pick(pool(slot))?.id ?? null : null;
  }
  if (!locks.torso) {
    const shirts = shuffled(pool('shirt'));
    const outers = shuffled(pool('outerwear'));
    const nShirts = shirts.length > 1 && Math.random() < 0.3 ? 2 : Math.min(1, shirts.length);
    const nOuter = Math.min(outerCount(s.outer, s.season), outers.length);
    // Lighter pieces go underneath heavier ones.
    const byWarmth = (a, b) => (a.warmth ?? 2) - (b.warmth ?? 2);
    d.torso = [
      ...shirts.slice(0, nShirts).sort(byWarmth),
      ...outers.slice(0, nOuter).sort(byWarmth),
    ].map((i) => i.id);
  }
  state.peek = null;
}
