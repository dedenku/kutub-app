/**
 * Sumber kebenaran tunggal untuk posisi simbol logat:
 * - key DB/editor: 'fawqaha' | 'tahtaha' | 'hidzaaha'
 * - anchor viewer/palet: 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left' | 'top' | 'bottom' | 'samping'
 */

export const POSITIONS = {
  fawqaha: {
    key: 'fawqaha',
    label: 'Atas (فوقها)',
    arab: 'فَوْقَهَا',
    anchor: 'top-right',
    shorthand: 'tr',
  },
  tahtaha: {
    key: 'tahtaha',
    label: 'Bawah (تحتها)',
    arab: 'تَحْتَهَا',
    anchor: 'bottom-right',
    shorthand: 'br',
  },
  hidzaaha: {
    key: 'hidzaaha',
    label: 'Samping (حذاءها)',
    arab: 'حِذَاءَهَا',
    anchor: 'samping',
    shorthand: 'samping',
  },
};

export const POSITION_SHORTHAND_MAP = {
  tr: 'top-right',
  tl: 'top-left',
  br: 'bottom-right',
  bl: 'bottom-left',
  t: 'top',
  b: 'bottom',
  top: 'top',
  bottom: 'bottom',
  'top-right': 'top-right',
  'top-left': 'top-left',
  'bottom-right': 'bottom-right',
  'bottom-left': 'bottom-left',
  fawqaha: 'top-right',
  tahtaha: 'bottom-right',
  hidzaaha: 'samping',
  samping: 'samping',
  atas: 'top-right',
  bawah: 'bottom-right',
  sup: 'top-right',
  sub: 'bottom-right',
  'فوقها': 'top-right',
  'فَوْقَهَا': 'top-right',
  'تحتها': 'bottom-right',
  'تَحْتَهَا': 'bottom-right',
  'حذاءها': 'samping',
  'حِذَاءَهَا': 'samping',
};

const ANCHOR_TO_SHORTHAND = {
  'top-right': 'tr',
  'top-left': 'tl',
  'bottom-right': 'br',
  'bottom-left': 'bl',
  top: 'top',
  bottom: 'bottom',
  samping: 'samping',
};

/**
 * Normalisasi posisi mentah (shorthand/DB/Arab/kanonik) ke anchor kanonik.
 */
export function normalizeLogatPosition(rawPos, fallback = 'top-right') {
  if (!rawPos) return fallback;
  const key = String(rawPos).trim().toLowerCase();
  return POSITION_SHORTHAND_MAP[key] || POSITION_SHORTHAND_MAP[String(rawPos).trim()] || key;
}

/**
 * Konversi posisi/anchor apa pun ke key DB ('fawqaha' | 'tahtaha' | 'hidzaaha').
 */
export function toPositionKey(rawPos) {
  const anchor = normalizeLogatPosition(rawPos);
  if (anchor === 'bottom-right' || anchor === 'bottom' || anchor === 'bottom-left') {
    return 'tahtaha';
  }
  if (anchor === 'samping') {
    return 'hidzaaha';
  }
  return 'fawqaha';
}

/**
 * Ambil metadata posisi lengkap ({ key, label, arab, anchor, shorthand }).
 */
export function getPositionMeta(rawPos) {
  return POSITIONS[toPositionKey(rawPos)] || POSITIONS.fawqaha;
}

export function toShorthand(rawPos) {
  const anchor = normalizeLogatPosition(rawPos);
  return ANCHOR_TO_SHORTHAND[anchor] || anchor;
}
