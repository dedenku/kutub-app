// Script verifikasi cascading dictionary & normalisasi fitur buku
const DEFAULT_BOOK_DICTIONARIES = {
  wasith: true,
  muhith: true,
  shihah: true,
  lisan: true
};

const DEFAULT_BOOK_FEATURES = {
  irab: true,
  latin_translation: true,
  pegon_id: true,
  pegon_su: true,
  pegon_jv: true,
  tasykil: true,
  quiz: true,
  dictionaries: { ...DEFAULT_BOOK_DICTIONARIES }
};

const normalizeBookFeatures = (raw) => {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_BOOK_FEATURES,
      dictionaries: { ...DEFAULT_BOOK_DICTIONARIES }
    };
  }

  const dicts = typeof raw.dictionaries === 'object' && raw.dictionaries !== null
    ? raw.dictionaries
    : {};

  return {
    ...DEFAULT_BOOK_FEATURES,
    ...raw,
    irab: raw.irab !== false,
    latin_translation: raw.latin_translation !== false,
    pegon_id: raw.pegon_id !== false,
    pegon_su: raw.pegon_su !== false,
    pegon_jv: raw.pegon_jv !== false,
    tasykil: raw.tasykil !== false,
    quiz: raw.quiz !== false,
    dictionaries: {
      wasith: dicts.wasith !== false,
      muhith: dicts.muhith !== false,
      shihah: dicts.shihah !== false,
      lisan: dicts.lisan !== false
    }
  };
};

const evaluateCascading = (metaCode, globalConfig, bookFeatures) => {
  const globalDicts = globalConfig?.dictionaries || {};
  const isGlobalOn = globalDicts[metaCode]?.enabled !== false;
  if (!isGlobalOn) return false;

  const bookDicts = bookFeatures?.dictionaries || null;
  if (bookDicts && typeof bookDicts === 'object') {
    const isBookOn = bookDicts[metaCode] !== false;
    if (!isBookOn) return false;
  }

  return true;
};

console.log('=== UJI 1: Normalisasi Fitur & Kamus ===');
const t1 = normalizeBookFeatures(null);
console.assert(t1.dictionaries.wasith === true, 'wasith harus true');
console.assert(t1.dictionaries.lisan === true, 'lisan harus true');
console.log('✔ Normalisasi data null: Berhasil');

const t2 = normalizeBookFeatures({ irab: false, latin_translation: true });
console.assert(t2.irab === false, 'irab harus false');
console.assert(t2.dictionaries.wasith === true, 'kamus bawaan harus true');
console.log('✔ Normalisasi legacy format: Berhasil');

const t3 = normalizeBookFeatures({ dictionaries: { wasith: false, lisan: true } });
console.assert(t3.dictionaries.wasith === false, 'wasith harus false');
console.assert(t3.dictionaries.muhith === true, 'muhith harus default true');
console.assert(t3.dictionaries.lisan === true, 'lisan harus true');
console.log('✔ Normalisasi partial dictionaries: Berhasil');

console.log('\n=== UJI 2: Logika Cascading (Global Admin vs Per-Kitab) ===');
// Skenario A: Semua aktif global, kitab menonaktifkan shihah dan lisan
const globA = { dictionaries: { wasith: { enabled: true }, muhith: { enabled: true }, shihah: { enabled: true }, lisan: { enabled: true } } };
const bookA = { dictionaries: { wasith: true, muhith: true, shihah: false, lisan: false } };
console.assert(evaluateCascading('wasith', globA, bookA) === true, 'wasith harus aktif');
console.assert(evaluateCascading('muhith', globA, bookA) === true, 'muhith harus aktif');
console.assert(evaluateCascading('shihah', globA, bookA) === false, 'shihah harus nonaktif');
console.assert(evaluateCascading('lisan', globA, bookA) === false, 'lisan harus nonaktif');
console.log('✔ Skenario A (Kitab membatasi shihah & lisan): Lulus');

// Skenario B: Global menonaktifkan Lisan, Kitab mengaktifkan semua
const globB = { dictionaries: { wasith: { enabled: true }, muhith: { enabled: true }, shihah: { enabled: true }, lisan: { enabled: false } } };
const bookB = { dictionaries: { wasith: true, muhith: true, shihah: true, lisan: true } };
console.assert(evaluateCascading('wasith', globB, bookB) === true, 'wasith harus aktif');
console.assert(evaluateCascading('lisan', globB, bookB) === false, 'lisan harus nonaktif global');
console.log('✔ Skenario B (Global override menonaktifkan Lisan): Lulus');

// Skenario C: Global menonaktifkan semua kamus
const globC = { dictionaries: { wasith: { enabled: false }, muhith: { enabled: false }, shihah: { enabled: false }, lisan: { enabled: false } } };
const bookC = { dictionaries: { wasith: true, muhith: true, shihah: true, lisan: true } };
['wasith', 'muhith', 'shihah', 'lisan'].forEach(code => {
  console.assert(evaluateCascading(code, globC, bookC) === false, `${code} harus mati di semua kitab`);
});
console.log('✔ Skenario C (Semua kamus nonaktif global): Lulus');

console.log('\n🎉 SELURUH PENGUJIAN CASCADING & SKEMA BERHASIL 100%!');
