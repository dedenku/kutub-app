import { JENIS_KATA, KEDUDUKAN_LIST, STATUS_IRAB } from '../lib/erab/rules/grammaticalData';
import { resolveIrab } from '../lib/erab/engine';
import { analyzeLesson } from './erabQuizGenerator';
import { shuffle } from './shuffle';
import { stripEmbeddedSimbolLogat, normalizeArabicForCompare } from './arabicText';
import { removeHarakat } from './studioUtils';
import arcadeDefaultSentences from '../data/arcadeDefaultSentences.json';

export const GERBANG_LEVELS = {
  1: { name: 'Jenis Kata', ask: 'Apa jenis kata yang disorot?' },
  2: { name: 'Kedudukan', ask: 'Apa kedudukan kata yang disorot?' },
  3: { name: "I'rab", ask: "Apa i'rab kata yang disorot?" },
};

const JENIS_GROUP_MAP = {
  isim_murab: 'isim',
  isim_mabni: 'isim',
  fiil_madhi: 'fiil',
  fiil_mudhari_murab: 'fiil',
  fiil_mudhari_mabni: 'fiil',
  fiil_amr: 'fiil',
  harf: 'harf',
};

const JENIS_OPTIONS = {
  isim: { l: 'Isim', a: 'اسْمٌ' },
  fiil: { l: "Fi'il", a: 'فِعْلٌ' },
  harf: { l: 'Harf', a: 'حَرْفٌ' },
};

const BUILTIN_KEDUDUKAN_GROUPS = {
  mubtada: { l: "Mubtada'", a: 'مُبْتَدَأٌ', group: 'm' },
  khabar: { l: 'Khabar', a: 'خَبَرٌ', group: 'k' },
  fail: { l: "Fa'il", a: 'فَاعِلٌ', group: 'fail' },
  maful: { l: "Maf'ul Bih", a: 'مَفْعُولٌ بِهِ', group: 'maful' },
  majrur: { l: 'Majrur bil Harf', a: 'مَجْرُورٌ بِالْحَرْفِ', group: 'majrur' },
  mudhaf: { l: 'Mudhaf Ilaih', a: 'مُضَافٌ إِلَيْهِ', group: 'mudhaf' },
  naat: { l: "Na'at", a: 'نَعْتٌ', group: 'naat' },
  isminna: { l: 'Isim Inna', a: 'اسْمُ إِنَّ', group: 'm' },
  khabarinna: { l: 'Khabar Inna', a: 'خَبَرُ إِنَّ', group: 'k' },
};

const STATUS_OPTIONS = {
  rafa: { l: "Rafa'", a: 'رَفْعٌ', desc: "marfu'" },
  nashab: { l: "Nashab", a: 'نَصْبٌ', desc: 'manshub' },
  jar: { l: 'Jar', a: 'جَرٌّ', desc: 'majrur' },
  jazm: { l: 'Jazm', a: 'جَزْمٌ', desc: 'majzum' },
};

// Bank soal bawaan Gerbang I'rab (dikonversi dari format Kolom J src/data/arcadeDefaultSentences.json di bawah)
const LEGACY_KEDUDUKAN_ALIAS = {
  majrur: 'majrur_bil_harf',
  mudhaf: 'mudhaf_ilaih',
  naat: 'tabi_marfu_naat',
  isminna: 'ismu_inna',
  khabarinna: 'khabaru_inna',
  maful: 'maful_bih',
};

const getKedudukanInfo = (kedId) => {
  if (!kedId) return null;
  const canonical = LEGACY_KEDUDUKAN_ALIAS[kedId] || kedId;
  const found = KEDUDUKAN_LIST.find((k) => k.id === canonical);
  if (found) {
    return {
      id: found.id,
      l: found.namaId.split('(')[0].trim(),
      a: found.namaAr,
      defaultStatus: found.defaultStatus,
      bolehJenis: found.bolehJenis,
    };
  }
  const legacy = BUILTIN_KEDUDUKAN_GROUPS[kedId];
  if (legacy) {
    return { id: kedId, l: legacy.l, a: legacy.a, defaultStatus: null, bolehJenis: null };
  }
  return null;
};

/**
 * Mengubah daftar kalimat arcade (bawaan / kelolaan Studio) menjadi pool item seragam.
 */
export const buildGerbangPoolFromSentences = (sentences = DEFAULT_ARCADE_SENTENCES) => {
  const pool = [];
  (sentences || []).forEach((rawS, sIdx) => {
    if (!rawS || rawS.isActive === false || !Array.isArray(rawS.words) || rawS.words.length === 0) return;
    const isKolomJ = rawS.words.some((w) => w && typeof w === 'object' && w.erab_data);
    const s = isKolomJ ? convertKolomJSentenceToArcade(rawS, sIdx) : rawS;
    if (!s || !Array.isArray(s.words) || s.words.length === 0) return;

    const cleanWords = s.words.map((w) => stripEmbeddedSimbolLogat(w)).filter(Boolean);
    if (cleanWords.length === 0) return;

    (s.targets || []).forEach((t, tIdx) => {
      if (!t || typeof t.wordIdx !== 'number' || t.wordIdx < 0 || t.wordIdx >= cleanWords.length) return;
      const jenisGroup = JENIS_OPTIONS[t.jenis] ? t.jenis : (JENIS_GROUP_MAP[t.jenis] || null);
      if (!jenisGroup) return;

      const kedInfo = getKedudukanInfo(t.kedudukan);
      const statusId = t.status && STATUS_OPTIONS[t.status] ? t.status : (kedInfo?.defaultStatus || null);

      pool.push({
        id: s.id ? `${s.id}-${tIdx}` : `sent-${sIdx}-${tIdx}`,
        words: cleanWords,
        targetIdx: t.wordIdx,
        jenisGroup,
        jenisRaw: t.jenis,
        kedudukanId: kedInfo?.id || null,
        statusId,
        explanation: t.explanation || '',
        explanationAr: t.explanationAr || '',
        isSegmented: Boolean(t.isSegmented),
        targetSegment: t.targetSegment || null,
        pointer: null,
      });
    });
  });
  return pool;
};

/**
 * Mengubah 1 bab (lessonData) ber-erab_data menjadi pool item Gerbang I'rab.
 */
export const buildGerbangPoolFromLesson = (
  lessonData,
  { bookSlug = null, chapterSlug = null, bookFeatures = null, windowRadius = 3 } = {}
) => {
  const analyzed = analyzeLesson(lessonData, { useGundul: false });
  const items = analyzed?.items || [];
  const pool = [];

  for (const item of items) {
    if (item.isMultiWajh) continue;
    const p = item.unit?.pilihan || {};
    const jenisGroup = JENIS_GROUP_MAP[p.jenis];
    if (!jenisGroup) continue;

    const kedInfo = getKedudukanInfo(p.kedudukan);
    const statusId = p.status && STATUS_OPTIONS[p.status] ? p.status : null;
    const rawWord = stripEmbeddedSimbolLogat(item.word?.berharakat || item.word?.gundul || '');
    const paraWords = Array.isArray(item.paragraphWords) ? item.paragraphWords.map(stripEmbeddedSimbolLogat) : [];

    // Ambil jendela kalimat ringkas agar muat di kartu soal 3D
    let contextWords = [rawWord];
    let targetIdx = 0;

    if (Array.isArray(item.contextTokens) && item.contextTokens.length > 0) {
      const tPos = item.contextTokens.findIndex((tok) => tok.isTarget);
      const safePos = tPos >= 0 ? tPos : 0;
      const start = Math.max(0, safePos - windowRadius);
      const end = Math.min(item.contextTokens.length - 1, safePos + windowRadius);
      contextWords = item.contextTokens.slice(start, end + 1).map((tok) => stripEmbeddedSimbolLogat(tok.text));
      targetIdx = safePos - start;
    } else if (paraWords.length > 0) {
      const foundIdx = paraWords.findIndex((w) => normalizeArabicForCompare(w) === item.normalizedWord);
      if (foundIdx >= 0) {
        const start = Math.max(0, foundIdx - windowRadius);
        const end = Math.min(paraWords.length - 1, foundIdx + windowRadius);
        contextWords = paraWords.slice(start, end + 1);
        targetIdx = foundIdx - start;
      }
    }

    const resolved = resolveIrab(p, rawWord);

    pool.push({
      id: `${chapterSlug || 'bab'}-${item.id}`,
      words: contextWords,
      targetIdx,
      jenisGroup,
      jenisRaw: p.jenis,
      kedudukanId: kedInfo?.id || null,
      statusId,
      explanation: resolved?.indoText || '',
      explanationAr: resolved?.arabText || '',
      isSegmented: Boolean(item.isSegmented),
      targetSegment: item.unit?.segmentText ? stripEmbeddedSimbolLogat(item.unit.segmentText) : null,
      pointer: bookSlug && chapterSlug
        ? {
            bookSlug,
            chapterSlug,
            pIndex: item.pIndex,
            wIndex: item.wIndex,
            wordText: rawWord,
            bookFeatures,
          }
        : null,
    });
  }

  return pool;
};

/**
 * Mengonversi 1 entri kalimat berformat Kolom J (`erab_data` per kata) menjadi
 * entri standar Arcade (`words: string[]`, `targets: [...]`) dengan penjelasan otomatis dari engine.js.
 */
export const convertKolomJSentenceToArcade = (entry, idx = 0) => {
  if (!entry || !Array.isArray(entry.words) || entry.words.length === 0) return null;

  const wordStrings = entry.words
    .map((w) => stripEmbeddedSimbolLogat(typeof w === 'string' ? w : (w?.berharakat || w?.gundul || '')))
    .filter(Boolean);
  if (wordStrings.length === 0) return null;

  const poolItems = buildGerbangPoolFromLesson(
    { text: [entry.words] },
    { windowRadius: entry.words.length + 2 }
  );

  const targets = poolItems
    .map((it) => ({
      wordIdx: it.targetIdx,
      jenis: it.jenisRaw || it.jenisGroup,
      kedudukan: it.kedudukanId || null,
      status: it.statusId || null,
      explanation: it.explanation || '',
      explanationAr: it.explanationAr || '',
      isSegmented: Boolean(it.isSegmented),
      targetSegment: it.targetSegment || null,
    }))
    .filter((t) => t.wordIdx >= 0 && t.wordIdx < wordStrings.length);

  return {
    id: String(entry.id || `builtin-${idx}`),
    source: entry.source || 'builtin',
    isActive: entry.isActive !== false,
    words: wordStrings,
    targets,
  };
};

// Bank soal bawaan Gerbang I'rab hasil konversi otomatis dari format Kolom J (src/data/arcadeDefaultSentences.json)
export const DEFAULT_ARCADE_SENTENCES = arcadeDefaultSentences
  .map((entry, idx) => convertKolomJSentenceToArcade(entry, idx))
  .filter(Boolean);

/**
 * Menggabungkan pool soal dari seluruh bab dalam kitab (sudah terfilter aksesnya)
 * secara round-robin lintas bab agar distribusi materi merata.
 */
export const buildGerbangPoolFromBook = (
  chapters = [],
  { bookSlug = null, bookFeatures = null, canAccessChapter = () => true, rng = Math.random } = {}
) => {
  const perChapterPools = [];
  for (const ch of chapters || []) {
    if (!ch || !canAccessChapter(ch)) continue;
    const cSlug = ch.slug || ch.chapterSlug || ch.id || null;
    const chPool = buildGerbangPoolFromLesson(ch, { bookSlug, chapterSlug: cSlug, bookFeatures });
    if (chPool.length > 0) {
      perChapterPools.push(shuffle(chPool, rng));
    }
  }

  const merged = [];
  let round = 0;
  let hasMore = true;
  while (hasMore) {
    hasMore = false;
    for (const chPool of perChapterPools) {
      if (round < chPool.length) {
        merged.push(chPool[round]);
        hasMore = true;
      }
    }
    round += 1;
  }
  return merged;
};

/**
 * Membangun tepat 3 opsi gerbang (1 benar + 2 pengecoh) untuk level 1, 2, atau 3.
 */
export const buildGerbangOptions = (item, level = 1, rng = Math.random) => {
  if (!item) return null;

  if (level === 1) {
    // Urutan tetap dari kanan ke kiri: Isim (2), Fi'il (1), Harf (0)
    const keys = ['harf', 'fiil', 'isim'];
    return keys.map((k) => ({
      l: JENIS_OPTIONS[k].l,
      a: JENIS_OPTIONS[k].a,
      ok: k === item.jenisGroup,
    }));
  }

  if (level === 2) {
    const target = getKedudukanInfo(item.kedudukanId);
    if (!target) return null;

    const sameStatusPool = KEDUDUKAN_LIST.filter(
      (k) => k.id !== target.id && (!item.statusId || k.defaultStatus === item.statusId)
    );
    const diffStatusPool = KEDUDUKAN_LIST.filter(
      (k) => k.id !== target.id && k.defaultStatus !== item.statusId
    );

    const distractors = [];
    const pickedIds = new Set([target.id]);
    const pickedLabels = new Set([target.l]);

    const tryPick = (candidate) => {
      if (distractors.length >= 2 || pickedIds.has(candidate.id)) return false;
      const label = candidate.namaId.split('(')[0].trim();
      if (pickedLabels.has(label)) return false;
      pickedIds.add(candidate.id);
      pickedLabels.add(label);
      distractors.push(candidate);
      return true;
    };

    for (const candidate of shuffle(sameStatusPool, rng)) {
      if (distractors.length >= 1) break;
      tryPick(candidate);
    }
    for (const candidate of shuffle([...diffStatusPool, ...sameStatusPool], rng)) {
      if (distractors.length >= 2) break;
      tryPick(candidate);
    }

    if (distractors.length < 2) return null;

    return shuffle(
      [
        { l: target.l, a: target.a, ok: true },
        ...distractors.map((d) => ({
          l: d.namaId.split('(')[0].trim(),
          a: d.namaAr,
          ok: false,
        })),
      ],
      rng
    );
  }

  if (level === 3) {
    if (!item.statusId || !STATUS_OPTIONS[item.statusId]) return null;
    const isMudhari = item.jenisRaw === 'fiil_mudhari_murab';
    const keys = isMudhari ? ['rafa', 'nashab', 'jazm'] : ['rafa', 'nashab', 'jar'];
    if (!keys.includes(item.statusId)) return null;

    return keys.map((k) => ({
      l: STATUS_OPTIONS[k].l,
      a: STATUS_OPTIONS[k].a,
      ok: k === item.statusId,
    }));
  }

  return null;
};

export const stripGerbangHarakat = (word = '') => removeHarakat(String(word || ''));

/**
 * Menghitung level yang tersedia berdasarkan isi pool soal.
 */
export const getAvailableGerbangLevels = (pool = []) => {
  const hasL1 = pool.length > 0;
  const hasL2 = pool.some((it) => Boolean(it.kedudukanId));
  const hasL3 = pool.some((it) => Boolean(it.statusId && STATUS_OPTIONS[it.statusId]));
  return { 1: hasL1, 2: hasL2, 3: hasL3 };
};

/**
 * Memilih 1 soal untuk level tertentu dengan menghindari pengulangan recentIds.
 */
export const pickGerbangQuestion = (
  pool = [],
  requestedLevel = 1,
  { recentIds = [], missedQueue = [], askedCount = 0, rng = Math.random } = {}
) => {
  if (!Array.isArray(pool) || pool.length === 0) return null;

  const findById = (id) => pool.find((x) => x.id === id) || null;
  const reviewEntry = (missedQueue || []).find(
    (m) => m && m.level <= requestedLevel && m.due <= askedCount && m.id !== recentIds[0] && findById(m.id)
  );

  const effectiveLevel = reviewEntry ? reviewEntry.level : requestedLevel;
  let candidate = reviewEntry ? findById(reviewEntry.id) : null;

  if (!candidate) {
    let levelPool = pool.filter((item) => Boolean(buildGerbangOptions(item, effectiveLevel, rng)));
    if (levelPool.length === 0) {
      levelPool = pool;
    }

    if (effectiveLevel === 3) {
      const statuses = Array.from(new Set(levelPool.map((it) => it.statusId).filter(Boolean)));
      if (statuses.length > 0) {
        const chosenStatus = shuffle(statuses, rng)[0];
        const statusSlice = levelPool.filter((it) => it.statusId === chosenStatus);
        if (statusSlice.length > 0) levelPool = statusSlice;
      }
    }

    const fresh = levelPool.filter((it) => !recentIds.includes(it.id));
    candidate = shuffle(fresh.length > 0 ? fresh : levelPool, rng)[0];
  }

  if (!candidate) return null;
  const opts = buildGerbangOptions(candidate, effectiveLevel, rng);
  if (!opts || opts.length !== 3) return null;

  return {
    ...candidate,
    level: effectiveLevel,
    review: Boolean(reviewEntry),
    opts,
  };
};
