/**
 * Deterministic PRNG (Mulberry32) untuk kebutuhan pengujian agar pengacakan dapat direproduksi.
 * @param {number} seed
 * @returns {() => number}
 */
export function createSeededRng(seed = 1) {
  let a = Number(seed) || 1;
  return function rng() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle yang seragam (tidak bias) dengan dukungan RNG opsional.
 * @template T
 * @param {T[]} arr
 * @param {() => number} [rng=Math.random]
 * @returns {T[]}
 */
export function shuffle(arr, rng = Math.random) {
  if (!Array.isArray(arr)) return [];
  const copy = [...arr];
  const randomFn = typeof rng === 'function' ? rng : Math.random;
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
