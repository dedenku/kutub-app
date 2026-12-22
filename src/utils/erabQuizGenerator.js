import {
  JENIS_KATA,
  STATUS_IRAB,
  HARAKAT_BINA,
  KATEGORI_BENTUK,
  TANDA_IRAB_MATRIX,
  KEDUDUKAN_LIST,
  SUB_HARF,
  SUB_ISIM_MABNI,
} from '../lib/erab/rules/grammaticalData';
import { getLogatFromErab, getErabToLogatMap } from '../lib/erab/rules/logatMapping';
import { TAALLUQ_TYPES } from '../lib/erab/rules/relationships';
import {
  JENIS_STRUKTUR_JUMLAH,
  JUMLAH_LAHA_MAHALL,
  JUMLAH_LA_MAHALLA_LAHA,
} from '../lib/erab/rules/jumlahRules';
import { resolveIrab, resolveSegmentedWord, formatMultiWujuhArab, resolveJumlahIrab } from '../lib/erab/engine';
import { resolveErabProfileForBook, resolveIrabFromData } from './erabExcelUtils';
import { DEFAULT_PROFILES } from '../lib/erab/rules/defaultProfiles';
import { getPrimaryPilihan } from '../lib/erab/wizardHelpers';
import { removeHarakat } from './studioUtils';
import { shuffle } from './shuffle';
import { stripEmbeddedSimbolLogat, normalizeArabicForCompare } from './arabicText';

export { stripEmbeddedSimbolLogat };

export const MIN_ERAB_QUIZ_WORDS = 3;

const getParagraphs = (lessonData) => {
  if (!lessonData) return [];
  if (Array.isArray(lessonData.text)) return lessonData.text;
  if (Array.isArray(lessonData.textData)) return lessonData.textData;
  return [];
};

const normalizeForCompare = normalizeArabicForCompare;

const isRealWordToken = (w) => {
  if (!w || typeof w !== 'object') return false;
  if (w.isNewLine || w.isShatrDivider || w.isBaitDivider) return false;
  const raw = stripEmbeddedSimbolLogat(w.berharakat || w.gundul || '');
  return Boolean(raw && raw !== '[SYAIR]' && raw !== '[/SYAIR]');
};

const isWordTokenValid = (word) => {
  if (!isRealWordToken(word)) return false;
  return Boolean(word.erab_data && typeof word.erab_data === 'object');
};

const isMultiWajhWord = (word) =>
  Boolean(Array.isArray(word?.erab_data?.wujuh) && word.erab_data.wujuh.length >= 2);

const hasValidPilihanForQuiz = (pilihan) => {
  if (!pilihan || typeof pilihan !== 'object') return false;
  const jenisInfo = JENIS_KATA.find((j) => j.id === pilihan.jenis);
  if (!jenisInfo) return false;
  if (!jenisInfo.isMabni) {
    if (!pilihan.kedudukan || !KEDUDUKAN_LIST.some((k) => k.id === pilihan.kedudukan)) return false;
    if (!pilihan.status || !STATUS_IRAB[pilihan.status]) return false;
  }
  return true;
};

const getActiveWajh = (erabData) => {
  if (!erabData || typeof erabData !== 'object') return null;
  if (Array.isArray(erabData.wujuh) && erabData.wujuh.length > 0) {
    const idx = Number(erabData.activeWajhIndex || 0);
    return erabData.wujuh[idx] || erabData.wujuh[0];
  }
  return null;
};

const getTargetAnalysisUnit = (word) => {
  const erabData = word.erab_data;
  const activeWajh = getActiveWajh(erabData);

  if (activeWajh?.isSegmented && Array.isArray(activeWajh.segments) && activeWajh.segments.length > 0) {
    const primaryPilihan = getPrimaryPilihan(activeWajh);
    const seg = activeWajh.segments.find((s) => s?.pilihan === primaryPilihan) || activeWajh.segments[0];
    return {
      pilihan: seg?.pilihan || primaryPilihan || {},
      segmentText: seg?.text || '',
      isSegmented: true,
    };
  }

  if (erabData.isSegmented && Array.isArray(erabData.segments) && erabData.segments.length > 0) {
    const primaryPilihan = getPrimaryPilihan(erabData);
    const seg = erabData.segments.find((s) => s?.pilihan === primaryPilihan) || erabData.segments[0];
    return {
      pilihan: seg?.pilihan || primaryPilihan || {},
      segmentText: seg?.text || '',
      isSegmented: true,
    };
  }

  return {
    pilihan: activeWajh?.pilihan || erabData.pilihan || erabData,
    segmentText: '',
    isSegmented: false,
  };
};

const hasAnyRelation = (pilihan = {}) => Boolean(
  pilihan?.mustatir?.ada
  || pilihan?.taalluq?.ada
  || (pilihan?.tabi?.ada && pilihan?.tabi?.targetText)
  || pilihan?.isMudhaf
);

/**
 * Analisis bab satu kali untuk menghitung token konteks, statistik kemampuan kuis, dan kandidat soal
 * tanpa menjalankan engine penjelasan untuk kata yang tidak terpilih.
 */
export const analyzeLesson = (lessonData, { useGundul = false } = {}) => {
  const paragraphs = getParagraphs(lessonData);
  const tokens = [];
  const indexMap = new Map();
  const items = [];

  let erabWordCount = 0;
  let kedudukanCount = 0;
  let logatCount = 0;
  let segmentedCount = 0;
  let relationCount = 0;
  let builderCount = 0;
  let multiWujuhCount = 0;

  paragraphs.forEach((para, pIndex) => {
    if (!Array.isArray(para)) return;

    // 1. Token untuk ekspansi konteks bab
    para.forEach((w, wIndex) => {
      if (!w || w.isShatrDivider || w.isBaitDivider) return;
      const raw = stripEmbeddedSimbolLogat(
        useGundul
          ? (w.gundul || w.berharakat || '')
          : (w.berharakat || w.gundul || '')
      );
      if (!raw || raw === '[SYAIR]' || raw === '[/SYAIR]') return;
      indexMap.set(`${pIndex}-${wIndex}`, tokens.length);
      tokens.push({ text: raw, pIndex, wIndex });
    });

    const paragraphWords = para
      .filter(isRealWordToken)
      .map((w) => (useGundul ? (w.gundul || w.berharakat || '') : (w.berharakat || w.gundul || '')))
      .filter(Boolean);

    // 2. Kandidat soal i'rab & statistik kemampuan bab
    para.forEach((word, wIndex) => {
      if (!isWordTokenValid(word)) return;
      erabWordCount += 1;

      const unit = getTargetAnalysisUnit(word);
      const isMultiWajh = isMultiWajhWord(word);
      const isValidForSingle = hasValidPilihanForQuiz(unit.pilihan);

      if (unit.pilihan?.kedudukan && KEDUDUKAN_LIST.some((k) => k.id === unit.pilihan.kedudukan)) {
        kedudukanCount += 1;
      }
      if (getLogatFromErab(unit.pilihan)) {
        logatCount += 1;
      }
      const activeWajh = getActiveWajh(word.erab_data);
      const segs = activeWajh?.isSegmented ? activeWajh.segments : word.erab_data?.segments;
      const isSegmented = Boolean(
        (activeWajh?.isSegmented || word.erab_data?.isSegmented) && Array.isArray(segs) && segs.length >= 2
      );
      if (isSegmented) {
        segmentedCount += 1;
      }
      const hasRelation = hasAnyRelation(unit.pilihan);
      if (hasRelation) {
        relationCount += 1;
      }
      if (unit.pilihan?.jenis) {
        builderCount += 1;
      }
      if (isMultiWajh) {
        multiWujuhCount += 1;
      }

      if (!isMultiWajh && !isValidForSingle) return;

      const displayWord = stripEmbeddedSimbolLogat(
        useGundul
          ? (word.gundul || word.berharakat || '')
          : (word.berharakat || word.gundul || '')
      );
      const wordBerharakat = stripEmbeddedSimbolLogat(word.berharakat || word.gundul || '');
      const wordTranslation = String(
        word.translation || word.arti || word.meaning || word.makna_indo_latin || word.makna || ''
      ).trim();
      const contextTokens = extractContextTokens(para, wIndex, useGundul);
      const contextStr = contextTokens.map((t) => t.text).join(' ');

      items.push({
        id: `${pIndex}-${wIndex}`,
        pIndex,
        wIndex,
        globalTokenIndex: indexMap.get(`${pIndex}-${wIndex}`),
        word,
        unit,
        isMultiWajh,
        isSegmented,
        hasRelation,
        useGundul,
        displayWord,
        wordBerharakat,
        wordTranslation,
        normalizedWord: normalizeForCompare(displayWord),
        contextTokens,
        contextStr,
        paragraphWords,
      });
    });
  });

  const rawJumlahList = Array.isArray(lessonData?.jumlahList)
    ? lessonData.jumlahList
    : Array.isArray(lessonData?.erabJumlah)
      ? lessonData.erabJumlah
      : Array.isArray(lessonData?.jumlahContoh)
        ? lessonData.jumlahContoh
        : [];

  const jumlahItems = rawJumlahList
    .map((j, jIdx) => {
      if (!j || typeof j !== 'object') return null;
      const kategoriMahall = j.kategoriMahall || 'laha_mahall';
      const tipeStruktur = j.tipeStruktur || 'filiyyah';
      const kedudukanId = j.kedudukanId || (kategoriMahall === 'laha_mahall' ? 'khabar_mubtada' : 'ibtidaiyyah');

      let startIdx = typeof j.startTokenIdx === 'number' ? j.startTokenIdx : null;
      let endIdx = typeof j.endTokenIdx === 'number' ? j.endTokenIdx : null;
      if (typeof j.pIndex === 'number' && startIdx !== null && endIdx !== null) {
        const mappedStart = indexMap.get(`${j.pIndex}-${startIdx}`);
        const mappedEnd = indexMap.get(`${j.pIndex}-${endIdx}`);
        if (typeof mappedStart === 'number' && typeof mappedEnd === 'number') {
          startIdx = mappedStart;
          endIdx = mappedEnd;
        }
      }

      const hasValidRange = typeof startIdx === 'number'
        && typeof endIdx === 'number'
        && startIdx >= 0
        && endIdx >= startIdx
        && endIdx < tokens.length;

      const clauseTextFromTokens = hasValidRange
        ? tokens.slice(startIdx, endIdx + 1).map((t) => t.text).join(' ')
        : '';
      const customText = stripEmbeddedSimbolLogat(j.customText || clauseTextFromTokens || '');
      if (!customText) return null;

      const contextTokens = hasValidRange
        ? tokens.slice(Math.max(0, startIdx - 4), Math.min(tokens.length, endIdx + 5)).map((t, idx) => {
          const absIdx = Math.max(0, startIdx - 4) + idx;
          return { text: t.text, isTarget: absIdx >= startIdx && absIdx <= endIdx };
        })
        : customText.split(/\s+/).filter(Boolean).map((t) => ({ text: t, isTarget: true }));

      return {
        id: `jumlah-${jIdx}`,
        tipeStruktur,
        kategoriMahall,
        kedudukanId,
        customText,
        targetText: stripEmbeddedSimbolLogat(j.targetText || ''),
        targetRange: hasValidRange ? [startIdx, endIdx] : null,
        contextTokens,
        contextStr: contextTokens.map((t) => t.text).join(' '),
      };
    })
    .filter(Boolean);

  return {
    items,
    tokens,
    indexMap,
    erabWordCount,
    jumlahItems,
    jumlahCount: jumlahItems.length,
    capabilities: { kedudukanCount, logatCount, segmentedCount },
    advancedCapabilities: { relationCount, builderCount, multiWujuhCount },
  };
};

export const countErabWordsInLesson = (lessonData) => analyzeLesson(lessonData).erabWordCount;

export const countIntermediateCapabilities = (lessonData) => analyzeLesson(lessonData).capabilities;

export const countAdvancedCapabilities = (lessonData) => analyzeLesson(lessonData).advancedCapabilities;

export const extractChapterTokens = (lessonData, useGundul = false) => {
  const { tokens, indexMap } = analyzeLesson(lessonData, { useGundul });
  return { tokens, indexMap };
};

export const extractContextTokens = (paragraph, targetIndex, useGundul = false, windowSize = 4) => {
  if (!Array.isArray(paragraph)) return [];
  const start = Math.max(0, targetIndex - windowSize);
  const end = Math.min(paragraph.length - 1, targetIndex + windowSize);
  const tokens = [];

  for (let i = start; i <= end; i++) {
    const w = paragraph[i];
    if (!w || w.isShatrDivider || w.isBaitDivider) continue;
    const raw = stripEmbeddedSimbolLogat(
      useGundul
        ? (w.gundul || w.berharakat || '')
        : (w.berharakat || w.gundul || '')
    );
    if (!raw || raw === '[SYAIR]' || raw === '[/SYAIR]') continue;
    tokens.push({
      text: raw,
      isTarget: i === targetIndex,
    });
  }
  return tokens;
};

const getJenisDisplayLabel = (jenisId, lang = 'id') => {
  const isAr = lang === 'ar';
  if (jenisId === 'fiil_mudhari_murab' || jenisId === 'fiil_mudhari_mabni') {
    return isAr ? 'فِعْلٌ مُضَارِعٌ' : "Fi'il Mudhari'";
  }
  const found = JENIS_KATA.find((j) => j.id === jenisId);
  if (!found) return '';
  if (isAr) return found.labelAr || found.labelId;
  if (jenisId === 'harf') return 'Huruf (Harf)';
  if (jenisId === 'isim_mabni') return 'Isim Mabni';
  if (jenisId === 'fiil_madhi') return "Fi'il Madhi";
  if (jenisId === 'fiil_amr') return "Fi'il Amr";
  return found.labelId;
};

const ALL_JENIS_LABELS = [
  "Isim Mu'rab",
  'Isim Mabni',
  "Fi'il Madhi",
  "Fi'il Mudhari'",
  "Fi'il Amr",
  'Huruf (Harf)',
];

const ALL_JENIS_LABELS_AR = [
  'اِسْمٌ مُعْرَبٌ',
  'اِسْمٌ مَبْنِيٌّ',
  'فِعْلٌ مَاضٍ',
  'فِعْلٌ مُضَارِعٌ',
  'فِعْلُ أَمْرٍ',
  'حَرْفٌ',
];

export const resolveErabQuizLanguage = (globalQuizConfig, level = 'basic', preferredLanguage = 'id') => {
  const defaultPolicy = level === 'advanced' ? 'ar_only' : 'choice';
  const policy = globalQuizConfig?.erabLanguagePolicy?.[level] || defaultPolicy;
  if (policy === 'ar_only') return 'ar';
  if (policy === 'id_only') return 'id';
  return preferredLanguage === 'ar' ? 'ar' : 'id';
};

const resolveQuizProfile = (bookFeatures = null) => {
  if (bookFeatures?.irabProfileData || bookFeatures?.irabProfileId) {
    return resolveErabProfileForBook(bookFeatures);
  }
  return DEFAULT_PROFILES[0];
};

const stratifyCandidates = (items = [], rng = Math.random, weakSet = null) => {
  const buckets = new Map();
  for (const item of items) {
    const key = item.unit?.pilihan?.kedudukan || item.unit?.pilihan?.jenis || 'other';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  }

  const bucketKeys = shuffle(Array.from(buckets.keys()), rng);
  const shuffledBuckets = bucketKeys.map((k) => shuffle(buckets.get(k), rng));
  const interleaved = [];
  let round = 0;
  while (true) {
    let pushed = false;
    for (const bucket of shuffledBuckets) {
      if (round < bucket.length) {
        interleaved.push(bucket[round]);
        pushed = true;
      }
    }
    if (!pushed) break;
    round += 1;
  }

  if (!weakSet || weakSet.size === 0) return interleaved;
  const weakFirst = [];
  const rest = [];
  for (const item of interleaved) {
    if (weakSet.has(item.normalizedWord)) {
      weakFirst.push(item);
    } else {
      rest.push(item);
    }
  }
  return [...weakFirst, ...rest];
};

const buildExplanation = (word, profile, bookFeatures = null) => {
  const rawArab = stripEmbeddedSimbolLogat(word.berharakat || word.gundul || '');
  const erabData = word.erab_data;
  const activeWajh = getActiveWajh(erabData);

  const explanationAr = resolveIrabFromData(erabData, rawArab, profile) || '';

  let res = null;
  if (activeWajh?.isSegmented && Array.isArray(activeWajh.segments) && activeWajh.segments.length > 0) {
    res = resolveSegmentedWord(activeWajh.segments, rawArab, profile);
  } else if (erabData.isSegmented && Array.isArray(erabData.segments) && erabData.segments.length > 0) {
    res = resolveSegmentedWord(erabData.segments, rawArab, profile);
  } else {
    res = resolveIrab(activeWajh?.pilihan || erabData.pilihan || erabData, rawArab, profile);
  }

  const displayMode = bookFeatures?.irabDisplayMode || 'wizard';
  const manualNote = (displayMode === 'manual' || displayMode === 'both') ? (word?.irab || '').trim() : '';

  return {
    explanationAr: explanationAr || res?.arabText || '',
    explanation: res?.indoText || '',
    manualNote,
  };
};

const buildJenisQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const correctLabel = getJenisDisplayLabel(unit.pilihan?.jenis, lang);
  if (!correctLabel) return null;

  const labelPool = isAr ? ALL_JENIS_LABELS_AR : ALL_JENIS_LABELS;
  const distractors = shuffle(labelPool.filter((l) => l !== correctLabel), rng).slice(0, 3);
  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  return {
    ...base,
    type: 'jenis',
    question: isAr
      ? `مَا نَوْعُ ${targetPhrase}؟`
      : `Termasuk jenis kata apakah ${targetPhrase}?`,
    options: [correctLabel, ...distractors],
    correctAnswer: 0,
  };
};

const buildStatusQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const jenisInfo = JENIS_KATA.find((j) => j.id === unit.pilihan?.jenis);
  if (!jenisInfo) return null;

  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  if (!jenisInfo.isMabni) {
    const statusObj = STATUS_IRAB[unit.pilihan?.status];
    if (!statusObj) return null;
    const validStatusIds = unit.pilihan?.jenis === 'fiil_mudhari_murab'
      ? ['rafa', 'nashab', 'jazm']
      : ['rafa', 'nashab', 'jar'];
    const getStatusLabel = (st) => (isAr ? `${st.shighatAr} (${st.namaAr})` : st.namaId);
    const distractors = shuffle(
      validStatusIds
        .filter((id) => id !== statusObj.id && STATUS_IRAB[id])
        .map((id) => getStatusLabel(STATUS_IRAB[id])),
      rng
    );
    if (distractors.length < 2) return null;
    return {
      ...base,
      type: 'status',
      question: isAr
        ? `مَا حَالَةُ إِعْرَابِ ${targetPhrase} فِي هَذِهِ الْجُمْلَةِ؟`
        : `Apa status i'rab ${targetPhrase} dalam kalimat ini?`,
      options: [getStatusLabel(statusObj), ...distractors],
      correctAnswer: 0,
    };
  }

  const binaObj = HARAKAT_BINA.find((b) => b.id === unit.pilihan?.bina);
  if (!binaObj) return null;
  const getBinaLabel = (b) => (isAr ? `مَبْنِيٌّ عَلَى ${b.shighatAr || b.labelAr}` : `Mabni ${b.namaId}`);
  const distractors = shuffle(
    HARAKAT_BINA.filter((b) => b.id !== binaObj.id).map(getBinaLabel),
    rng
  ).slice(0, 3);

  return {
    ...base,
    type: 'status',
    question: isAr
      ? `عَلَى أَيِّ حَرَكَةٍ بُنِيَ ${targetPhrase}؟`
      : `Atas harakat bina apakah ${targetPhrase} ini?`,
    options: [getBinaLabel(binaObj), ...distractors],
    correctAnswer: 0,
  };
};

const formatTandaOption = (entry, kategoriId, lang = 'id') => {
  const kat = KATEGORI_BENTUK.find((k) => k.id === kategoriId);
  if (lang === 'ar') {
    const reasonAr = entry.alasanAr || entry.sebabAr || (kat ? `لِأَنَّهُ ${kat.namaAr}` : '');
    return reasonAr ? `${entry.tandaAr} — ${reasonAr}` : entry.tandaAr;
  }
  const reason = entry.alasanId || (kat ? `karena ${kat.namaId}` : '');
  return reason ? `${entry.tandaAr} — ${reason}` : entry.tandaAr;
};

const buildTandaQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const statusId = unit.pilihan?.status;
  const kategoriId = unit.pilihan?.kategori;
  if (!statusId || !kategoriId) return null;

  const matrixKey = `${kategoriId}_${statusId}`;
  const entry = TANDA_IRAB_MATRIX[matrixKey];
  const statusObj = STATUS_IRAB[statusId];
  if (!entry || !statusObj) return null;

  const correctOption = formatTandaOption(entry, kategoriId, lang);
  const targetKatObj = KATEGORI_BENTUK.find((k) => k.id === kategoriId);
  const targetDomain = targetKatObj?.untuk || (unit.pilihan?.jenis === 'fiil_mudhari_murab' ? 'fiil_mudhari' : 'isim');
  const domainKategoriIds = new Set(
    KATEGORI_BENTUK.filter((k) => k.untuk === targetDomain).map((k) => k.id)
  );

  // Prioritaskan pengecoh dari ranah yang sama (isim vs fi'il) dengan status yang sama
  const sameStatusPool = Object.entries(TANDA_IRAB_MATRIX)
    .filter(([k, v]) => {
      if (k === matrixKey || !k.endsWith(`_${statusId}`) || !v.tandaAr) return false;
      const katPart = k.replace(`_${statusId}`, '');
      return domainKategoriIds.has(katPart);
    })
    .map(([k, v]) => formatTandaOption(v, k.replace(`_${statusId}`, ''), lang))
    .filter((opt) => opt !== correctOption);

  const fallbackPool = Object.entries(TANDA_IRAB_MATRIX)
    .filter(([k, v]) => {
      if (k === matrixKey || k.endsWith(`_${statusId}`) || !v.tandaAr) return false;
      const katPart = k.replace(/_(rafa|nashab|jar|jazm)$/, '');
      return domainKategoriIds.has(katPart);
    })
    .map(([k, v]) => {
      const katPart = k.replace(/_(rafa|nashab|jar|jazm)$/, '');
      return formatTandaOption(v, katPart, lang);
    })
    .filter((opt) => opt !== correctOption);

  const distractors = [
    ...shuffle(Array.from(new Set(sameStatusPool)), rng),
    ...shuffle(Array.from(new Set(fallbackPool)), rng),
  ].slice(0, 3);

  if (distractors.length < 2) return null;

  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  return {
    ...base,
    type: 'tanda',
    question: isAr
      ? `حَالَةُ ${targetPhrase} هِيَ ${statusObj.namaAr}. مَا عَلَامَةُ إِعْرَابِهَا وَمَا السَّبَبُ؟`
      : `${targetPhrase.charAt(0).toUpperCase() + targetPhrase.slice(1)} berstatus ${statusObj.labelId}. Apa tanda i'rabnya dan mengapa?`,
    options: [correctOption, ...distractors],
    correctAnswer: 0,
  };
};

// --- BUILDER LEVEL MENENGAH (MUTAWASSITH) ---

const POSITION_LABEL_ID = {
  'top-right': 'kanan atas',
  'bottom-right': 'kanan bawah',
  'top-left': 'kiri atas',
  'bottom-left': 'kiri bawah',
};

const POSITION_LABEL_AR = {
  'top-right': 'أَعْلَى الْيَمِينِ',
  'bottom-right': 'أَسْفَلَ الْيَمِينِ',
  'top-left': 'أَعْلَى الْيَسَارِ',
  'bottom-left': 'أَسْفَلَ الْيَسَارِ',
};

const formatLogatOption = (mapped, lang = 'id') => {
  const posMap = lang === 'ar' ? POSITION_LABEL_AR : POSITION_LABEL_ID;
  const posLabel = posMap[mapped.position] || mapped.position;
  return `«${mapped.symbol}» (${posLabel})`;
};

const buildKedudukanQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const kedudukanId = unit.pilihan?.kedudukan;
  const jenisId = unit.pilihan?.jenis;
  const statusId = unit.pilihan?.status;
  if (!kedudukanId) return null;

  const kedudukanObj = KEDUDUKAN_LIST.find((k) => k.id === kedudukanId);
  if (!kedudukanObj) return null;

  const compatiblePool = KEDUDUKAN_LIST.filter(
    (k) => k.id !== kedudukanId && (!jenisId || !Array.isArray(k.bolehJenis) || k.bolehJenis.includes(jenisId))
  );
  const fallbackPool = KEDUDUKAN_LIST.filter((k) => k.id !== kedudukanId);
  const pool = compatiblePool.length >= 3 ? compatiblePool : fallbackPool;
  const getKedLabel = (k) => (isAr ? k.namaAr : k.namaId);

  // Pengecoh bertingkat: 2 pengecoh berstatus sama + 1 status berbeda agar tidak mudah ditebak dari harakat
  let distractors = [];
  if (statusId) {
    const sameStatus = shuffle(pool.filter((k) => k.defaultStatus === statusId), rng);
    const diffStatus = shuffle(pool.filter((k) => k.defaultStatus !== statusId), rng);
    const picked = [
      ...sameStatus.slice(0, 2),
      ...diffStatus.slice(0, 1),
    ];
    for (const extra of shuffle([...sameStatus.slice(2), ...diffStatus.slice(1)], rng)) {
      if (picked.length >= 3) break;
      picked.push(extra);
    }
    distractors = picked.slice(0, 3).map(getKedLabel);
  } else {
    distractors = shuffle(pool, rng).slice(0, 3).map(getKedLabel);
  }
  if (distractors.length < 2) return null;

  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  return {
    ...base,
    type: 'kedudukan',
    question: isAr
      ? `مَا الْمَوْقِعُ الْإِعْرَابِيُّ لِـ${targetPhrase} فِي هَذِهِ الْجُمْلَةِ؟`
      : `Apa kedudukan nahwu ${targetPhrase} dalam kalimat ini?`,
    options: [getKedLabel(kedudukanObj), ...distractors],
    correctAnswer: 0,
  };
};

const sameLogatPair = (a, b) => Boolean(a && b && a.symbol === b.symbol && a.position === b.position);

const buildLogatQuestion = (item, base, index = 0, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const kedudukanId = unit.pilihan?.kedudukan;
  const kedudukanObj = KEDUDUKAN_LIST.find((k) => k.id === kedudukanId);
  const mapped = getLogatFromErab(unit.pilihan);
  if (!mapped || !kedudukanObj) return null;

  const erabLogatMap = getErabToLogatMap();
  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);
  const getKedLabel = (k) => (isAr ? k.namaAr : k.namaId);

  // Rotasi 2 arah: genap = Logat -> Kedudukan, ganjil = Kedudukan -> Logat
  if (index % 2 === 0) {
    const posMap = isAr ? POSITION_LABEL_AR : POSITION_LABEL_ID;
    const posLabel = posMap[mapped.position] || mapped.position;
    const distractors = shuffle(
      KEDUDUKAN_LIST.filter((k) => k.id !== kedudukanObj.id && !sameLogatPair(erabLogatMap[k.id], mapped)),
      rng
    ).slice(0, 3).map(getKedLabel);
    if (distractors.length < 2) return null;

    return {
      ...base,
      type: 'logat',
      logatBadge: { symbol: mapped.symbol, position: mapped.position },
      question: isAr
        ? `عَلَامَ يَدُلُّ رَمْزُ «${mapped.symbol}» (${posLabel}) عَلَى ${targetPhrase}؟`
        : `Simbol logat «${mapped.symbol}» (${posLabel}) pada ${targetPhrase} menandakan kedudukan apa?`,
      options: [getKedLabel(kedudukanObj), ...distractors],
      correctAnswer: 0,
    };
  }

  const correctOption = formatLogatOption(mapped, lang);
  const uniqueLogatOptions = [];
  const seen = new Set([correctOption]);
  for (const entry of shuffle(Object.values(erabLogatMap), rng)) {
    const formatted = formatLogatOption(entry, lang);
    if (!seen.has(formatted)) {
      seen.add(formatted);
      uniqueLogatOptions.push(formatted);
      if (uniqueLogatOptions.length >= 3) break;
    }
  }
  if (uniqueLogatOptions.length < 2) return null;

  return {
    ...base,
    type: 'logat',
    question: isAr
      ? `إِذَا كَانَ مَوْقِعُ ${targetPhrase} «${getKedLabel(kedudukanObj)}»، فَمَا رَمْزُ اللُّغَةِ الصَّحِيحُ؟`
      : `Jika ${targetPhrase} berkedudukan sebagai ${kedudukanObj.namaId}, simbol logat mana yang tepat?`,
    options: [correctOption, ...uniqueLogatOptions],
    correctAnswer: 0,
  };
};

const describeSegmentSummary = (seg, overrideRoleLabel = null, lang = 'id') => {
  const isAr = lang === 'ar';
  const p = seg?.pilihan || {};
  const text = stripEmbeddedSimbolLogat(seg?.text || '');
  if (overrideRoleLabel) {
    return `${text} (${overrideRoleLabel})`;
  }
  if (p.jenis === 'harf') {
    const sub = SUB_HARF.find((h) => h.id === p.subJenis);
    const label = isAr
      ? (sub?.namaAr || 'حَرْفٌ')
      : (sub ? sub.namaId.split('(')[0].trim() : 'Huruf');
    return `${text} (${label})`;
  }
  const kedObj = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan);
  const kedudukan = isAr ? kedObj?.namaAr : kedObj?.namaId?.split('(')[0]?.trim();
  const status = isAr ? STATUS_IRAB[p.status]?.shighatAr : STATUS_IRAB[p.status]?.labelId;
  if (p.jenis === 'isim_mabni') {
    const subObj = SUB_ISIM_MABNI.find((s) => s.id === p.subJenis);
    const sub = isAr
      ? (subObj?.namaAr || 'اِسْمٌ مَبْنِيٌّ')
      : (subObj?.namaId?.split('(')[0]?.trim() || 'Isim Mabni');
    return kedudukan ? `${text} (${sub} • ${kedudukan})` : `${text} (${sub})`;
  }
  if (kedudukan && status) return `${text} (${kedudukan} • ${status})`;
  if (kedudukan) return `${text} (${kedudukan})`;
  return `${text} (${getJenisDisplayLabel(p.jenis, lang) || (isAr ? 'كَلِمَةٌ' : 'Kata')})`;
};

const buildSegmentedQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { word, displayWord } = item;
  const isAr = lang === 'ar';
  const activeWajh = getActiveWajh(word.erab_data);
  const isSeg = Boolean(activeWajh?.isSegmented || word.erab_data?.isSegmented);
  const segs = activeWajh?.isSegmented ? activeWajh.segments : word.erab_data?.segments;
  if (!isSeg || !Array.isArray(segs) || segs.length < 2) return null;

  const correctSummary = segs.map((s) => describeSegmentSummary(s, null, lang)).join(' + ');
  const segmentChips = segs.map((s) => stripEmbeddedSimbolLogat(s?.text || '')).filter(Boolean);

  // Buat pengecoh dengan memodifikasi peran salah satu segmen
  const perturbRoles = isAr
    ? [
      'فَاعِلٌ • مَرْفُوعٌ',
      'مَفْعُولٌ بِهِ • مَنْصُوبٌ',
      'مُضَافٌ إِلَيْهِ • مَجْرُورٌ',
      'مُبْتَدَأٌ • مَرْفُوعٌ',
      'خَبَرٌ • مَرْفُوعٌ',
      'مَجْرُورٌ بِالْحَرْفِ • مَجْرُورٌ',
      'حَرْفُ عَطْفٍ',
    ]
    : [
      "Fa'il • Rafa'",
      "Maf'ul Bih • Nashab",
      'Mudhaf Ilaih • Jar',
      "Mubtada' • Rafa'",
      "Khabar • Rafa'",
      'Majrur oleh Huruf Jar • Jar',
      'Huruf Athaf',
    ];

  const distractors = [];
  const used = new Set([correctSummary]);
  for (const role of shuffle(perturbRoles, rng)) {
    const targetSegIdx = segs.length - 1;
    const alt = segs
      .map((s, idx) => (idx === targetSegIdx ? describeSegmentSummary(s, role, lang) : describeSegmentSummary(s, null, lang)))
      .join(' + ');
    if (!used.has(alt)) {
      used.add(alt);
      distractors.push(alt);
      if (distractors.length >= 3) break;
    }
  }
  if (distractors.length < 2) return null;

  return {
    ...base,
    type: 'segment',
    segmentChips,
    question: isAr
      ? `مَا التَّحْلِيلُ الصَّحِيحُ لِأَجْزَاءِ كَلِمَةِ «${displayWord}»؟`
      : `Manakah rincian analisis segmen yang tepat untuk kata «${displayWord}»?`,
    options: [correctSummary, ...distractors],
    correctAnswer: 0,
  };
};

// --- BUILDER LEVEL LANJUT (MUTAQADDIM) ---

const MUSTATIR_DHAMIR_POOL = ['هُوَ', 'هِيَ', 'أَنْتَ', 'أَنَا', 'نَحْنُ'];

const buildRelationQuestion = (item, base, paragraphWords = [], rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const p = unit.pilihan || {};
  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  if (p.mustatir?.ada) {
    const dhamir = (p.mustatir.dhamir || 'هُوَ').trim();
    const distractors = shuffle(MUSTATIR_DHAMIR_POOL.filter((d) => d !== dhamir), rng).slice(0, 3);
    return {
      ...base,
      type: 'relation',
      question: isAr
        ? `فِي الْفِعْلِ «${displayWord}»، مَا تَقْدِيرُ الضَّمِيرِ الْمُسْتَتِرِ؟`
        : `Pada fi'il «${displayWord}», apa taqdir dhamir mustatir yang tersimpan di dalamnya?`,
      options: [`«${dhamir}»`, ...distractors.map((d) => `«${d}»`)],
      correctAnswer: 0,
    };
  }

  if (p.taalluq?.ada) {
    const tType = TAALLUQ_TYPES.find((t) => t.id === p.taalluq.tipe) || TAALLUQ_TYPES[0];
    const cleanTarget = p.taalluq.targetText
      ? stripEmbeddedSimbolLogat(item.useGundul ? removeHarakat(p.taalluq.targetText) : p.taalluq.targetText)
      : '';
    const getTaalluqLabel = (t) => (isAr ? t.labelAr : t.labelId);

    if (cleanTarget) {
      const targetNorm = normalizeForCompare(cleanTarget);
      const displayNorm = normalizeForCompare(displayWord);
      const fakeTargets = shuffle(
        Array.from(
          new Map(
            paragraphWords
              .map((w) => stripEmbeddedSimbolLogat(w))
              .filter((w) => {
                const n = normalizeForCompare(w);
                return n && n !== targetNorm && n !== displayNorm;
              })
              .map((w) => [normalizeForCompare(w), w])
          ).values()
        ),
        rng
      );

      if (fakeTargets.length >= 3) {
        const correctOpt = `${getTaalluqLabel(tType)} («${cleanTarget}»)`;
        const distractors = shuffle(TAALLUQ_TYPES.filter((t) => t.id !== tType.id), rng)
          .slice(0, 3)
          .map((t, idx) => `${getTaalluqLabel(t)} («${fakeTargets[idx]}»)`);
        return {
          ...base,
          type: 'relation',
          question: isAr
            ? `مَا حُكْمُ تَعَلُّقِ شِبْهِ الْجُمْلَةِ فِي ${targetPhrase}؟`
            : `Bagaimana hukum ta'alluq frasa pada ${targetPhrase}?`,
          options: [correctOpt, ...distractors],
          correctAnswer: 0,
        };
      }
    }

    const correctOpt = getTaalluqLabel(tType);
    const distractors = shuffle(TAALLUQ_TYPES.filter((t) => t.id !== tType.id), rng)
      .slice(0, 3)
      .map(getTaalluqLabel);
    return {
      ...base,
      type: 'relation',
      question: isAr
        ? `مَا حُكْمُ تَعَلُّقِ شِبْهِ الْجُمْلَةِ فِي ${targetPhrase}؟`
        : `Bagaimana hukum ta'alluq frasa pada ${targetPhrase}?`,
      options: [correctOpt, ...distractors],
      correctAnswer: 0,
    };
  }

  if (p.tabi?.ada && p.tabi?.targetText) {
    const rawTarget = stripEmbeddedSimbolLogat(p.tabi.targetText);
    const targetDisplay = item.useGundul ? removeHarakat(rawTarget) : rawTarget;
    const targetNorm = normalizeForCompare(rawTarget);
    const displayNorm = normalizeForCompare(displayWord);

    const uniqueByNorm = new Map();
    for (const w of paragraphWords) {
      const cleanW = stripEmbeddedSimbolLogat(w);
      const normW = normalizeForCompare(cleanW);
      if (!normW || normW === targetNorm || normW === displayNorm) continue;
      if (!uniqueByNorm.has(normW)) {
        uniqueByNorm.set(normW, cleanW);
      }
    }

    const uniqueOthers = shuffle(Array.from(uniqueByNorm.values()), rng).slice(0, 3);
    if (uniqueOthers.length >= 2) {
      return {
        ...base,
        type: 'relation',
        question: isAr
          ? `فِي ${targetPhrase}، أَيُّ كَلِمَةٍ هِيَ الْمَتْبُوعُ؟`
          : `Pada ${targetPhrase}, kata mana yang menjadi matbu' (yang diikuti)?`,
        options: [targetDisplay, ...uniqueOthers],
        correctAnswer: 0,
      };
    }
  }

  if (p.isMudhaf) {
    return {
      ...base,
      type: 'relation',
      question: isAr
        ? `مَا الْعَلَاقَةُ الْإِضَافِيَّةُ لِـ${targetPhrase} فِي هَذَا التَّرْكِيبِ؟`
        : `Peran relasi tambahan apakah yang dimiliki ${targetPhrase} dalam susunan frasa ini?`,
      options: isAr
        ? [
          'مُضَافٌ (مَنْسُوبٌ إِلَى مَا بَعْدَهُ)',
          'مُضَافٌ إِلَيْهِ (مَجْرُورٌ بِالْإِضَافَةِ)',
          'نَعْتٌ (تَابِعٌ لِلْمَنْعُوتِ)',
          'خَبَرٌ (مُتَمِّمٌ لِلْمُبْتَدَأِ)',
        ]
        : [
          'Mudhaf (disandarkan ke kata setelahnya)',
          'Mudhaf Ilaih (kata yang disandari)',
          "Na'at (mengikuti kata sebelumnya)",
          "Khabar (pelengkap mubtada')",
        ],
      correctAnswer: 0,
    };
  }

  return null;
};

const buildBuilderQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const p = unit.pilihan || {};
  const jenisLabel = getJenisDisplayLabel(p.jenis, lang);
  const jenisInfo = JENIS_KATA.find((j) => j.id === p.jenis);
  if (!jenisLabel || !jenisInfo) return null;

  const steps = [];
  const labelPool = isAr ? ALL_JENIS_LABELS_AR : ALL_JENIS_LABELS;

  // Langkah 1: Jenis Kata
  steps.push({
    id: 'jenis',
    title: isAr ? 'الْخُطْوَةُ ١: اخْتَرْ نَوْعَ الْكَلِمَةِ' : 'Langkah 1: Pilih Jenis Kata',
    options: [jenisLabel, ...shuffle(labelPool.filter((l) => l !== jenisLabel), rng).slice(0, 3)],
    correctAnswer: jenisLabel,
  });

  // Langkah 2: Kedudukan (jika ada di KEDUDUKAN_LIST)
  if (p.kedudukan) {
    const kedObj = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan);
    if (kedObj) {
      const pool = KEDUDUKAN_LIST.filter(
        (k) => k.id !== kedObj.id && (!Array.isArray(k.bolehJenis) || k.bolehJenis.includes(p.jenis))
      );
      const getKedLabel = (k) => (isAr ? k.namaAr : k.namaId);
      const distractors = shuffle(pool.length >= 3 ? pool : KEDUDUKAN_LIST.filter((k) => k.id !== kedObj.id), rng)
        .slice(0, 3)
        .map(getKedLabel);
      steps.push({
        id: 'kedudukan',
        title: isAr ? `الْخُطْوَةُ ${steps.length + 1}: اخْتَرِ الْمَوْقِعَ الْإِعْرَابِيَّ` : `Langkah ${steps.length + 1}: Pilih Kedudukan Nahwu`,
        options: [getKedLabel(kedObj), ...distractors],
        correctAnswer: getKedLabel(kedObj),
      });
    }
  }

  // Langkah 3: Status / Bina
  if (!jenisInfo.isMabni && p.status && STATUS_IRAB[p.status]) {
    const st = STATUS_IRAB[p.status];
    const getStLabel = (s) => (isAr ? `${s.shighatAr} (${s.namaAr})` : s.namaId);
    const distractors = shuffle(Object.values(STATUS_IRAB).filter((s) => s.id !== st.id).map(getStLabel), rng).slice(0, 3);
    steps.push({
      id: 'status',
      title: isAr ? `الْخُطْوَةُ ${steps.length + 1}: اخْتَرْ حَالَةَ الْإِعْرَابِ` : `Langkah ${steps.length + 1}: Pilih Status I'rab`,
      options: [getStLabel(st), ...distractors],
      correctAnswer: getStLabel(st),
    });
  } else if (jenisInfo.isMabni && p.bina) {
    const bn = HARAKAT_BINA.find((b) => b.id === p.bina);
    if (bn) {
      const getBnLabel = (b) => (isAr ? `مَبْنِيٌّ عَلَى ${b.shighatAr || b.labelAr}` : `Mabni ${b.namaId}`);
      const distractors = shuffle(HARAKAT_BINA.filter((b) => b.id !== bn.id).map(getBnLabel), rng).slice(0, 3);
      steps.push({
        id: 'bina',
        title: isAr ? `الْخُطْوَةُ ${steps.length + 1}: اخْتَرْ حَرَكَةَ الْبِنَاءِ` : `Langkah ${steps.length + 1}: Pilih Harakat Bina`,
        options: [getBnLabel(bn), ...distractors],
        correctAnswer: getBnLabel(bn),
      });
    }
  }

  // Langkah 4: Bentuk / Sub-Jenis
  if (p.kategori) {
    const kat = KATEGORI_BENTUK.find((k) => k.id === p.kategori);
    if (kat) {
      const sameGroup = KATEGORI_BENTUK.filter((k) => k.id !== kat.id && k.untuk === kat.untuk);
      const getKatLabel = (k) => (isAr ? k.namaAr : k.namaId);
      const distractors = shuffle(sameGroup.length >= 3 ? sameGroup : KATEGORI_BENTUK.filter((k) => k.id !== kat.id), rng)
        .slice(0, 3)
        .map(getKatLabel);
      steps.push({
        id: 'kategori',
        title: isAr ? `الْخُطْوَةُ ${steps.length + 1}: اخْتَرْ صِيغَةَ الْكَلِمَةِ` : `Langkah ${steps.length + 1}: Pilih Bentuk Kata`,
        options: [getKatLabel(kat), ...distractors],
        correctAnswer: getKatLabel(kat),
      });
    }
  } else if (p.subJenis) {
    const list = p.jenis === 'harf' ? SUB_HARF : SUB_ISIM_MABNI;
    const sub = list.find((s) => s.id === p.subJenis);
    if (sub) {
      const getSubLabel = (s) => (isAr ? s.namaAr : s.namaId);
      const distractors = shuffle(list.filter((s) => s.id !== sub.id).map(getSubLabel), rng).slice(0, 3);
      steps.push({
        id: 'subJenis',
        title: isAr ? `الْخُطْوَةُ ${steps.length + 1}: اخْتَرِ النَّوْعَ الْفَرْعِيَّ` : `Langkah ${steps.length + 1}: Pilih Sub-Jenis`,
        options: [getSubLabel(sub), ...distractors],
        correctAnswer: getSubLabel(sub),
      });
    }
  }

  if (steps.length < 2) return null;

  const targetPhrase = isAr
    ? (unit.isSegmented && unit.segmentText
      ? `الْجُزْءِ «${unit.segmentText}» فِي كَلِمَةِ «${displayWord}»`
      : `كَلِمَةِ «${displayWord}»`)
    : (unit.isSegmented && unit.segmentText
      ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
      : `kata «${displayWord}»`);

  return {
    ...base,
    type: 'builder',
    question: isAr
      ? `رَتِّبْ خُطُوَاتِ إِعْرَابِ ${targetPhrase}:`
      : `Susun analisis i'rab bertahap untuk ${targetPhrase}:`,
    steps,
    options: [],
    correctAnswer: 0,
  };
};

const summarizeWajh = (wajh, lang = 'id') => {
  if (!wajh) return '';
  const isAr = lang === 'ar';
  if (wajh.isSegmented && Array.isArray(wajh.segments) && wajh.segments.length > 0) {
    return wajh.segments.map((s) => describeSegmentSummary(s, null, lang)).join(' + ');
  }
  const p = wajh.pilihan || {};
  const kedObj = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan);
  const ked = isAr ? kedObj?.namaAr : kedObj?.namaId;
  const st = isAr ? STATUS_IRAB[p.status]?.shighatAr : STATUS_IRAB[p.status]?.labelId;
  const jenis = getJenisDisplayLabel(p.jenis, lang);
  return ked && st ? `${ked} (${st})` : (ked || jenis || (isAr ? 'تَحْلِيلٌ إِعْرَابِيٌّ' : "Analisis I'rab"));
};

const buildMultiWujuhQuestion = (item, base, profile, rng = Math.random, lang = 'id') => {
  const { word, displayWord } = item;
  const isAr = lang === 'ar';
  const wujuh = word.erab_data?.wujuh;
  if (!Array.isArray(wujuh) || wujuh.length < 2) return null;

  const correctSummaries = Array.from(new Set(wujuh.map((w) => summarizeWajh(w, lang)).filter(Boolean)));
  if (correctSummaries.length < 2) return null;

  const distractorPool = KEDUDUKAN_LIST.map((k) => {
    const ked = isAr ? k.namaAr : k.namaId;
    const st = isAr ? (STATUS_IRAB[k.defaultStatus]?.shighatAr || '') : (STATUS_IRAB[k.defaultStatus]?.labelId || '');
    return st ? `${ked} (${st})` : ked;
  }).filter((label) => !correctSummaries.some((c) => c.startsWith(label)));

  const distractors = shuffle(distractorPool, rng).slice(0, 3);
  const allOptions = [...correctSummaries, ...distractors];

  const rawArab = stripEmbeddedSimbolLogat(word.berharakat || word.gundul || '');
  const wujuhResults = wujuh.map((w) => {
    const res = w.isSegmented && Array.isArray(w.segments) && w.segments.length > 0
      ? resolveSegmentedWord(w.segments, rawArab, profile)
      : resolveIrab(w.pilihan || {}, rawArab, profile);
    return res?.arabText ? { label: w.label || '', catatan: w.catatan || '', arabText: res.arabText } : null;
  }).filter(Boolean);

  const multiArab = wujuhResults.length > 1 ? formatMultiWujuhArab(wujuhResults, rawArab) : base.explanationAr;

  return {
    ...base,
    type: 'multi_wajh',
    explanationAr: multiArab || base.explanationAr,
    question: isAr
      ? `لِكَلِمَةِ «${displayWord}» عِدَّةُ أَوْجُهٍ إِعْرَابِيَّةٍ. اخْتَرْ جَمِيعَ الْأَوْجُهِ الصَّحِيحَةِ:`
      : `Kata «${displayWord}» memiliki beberapa kemungkinan i'rab. Pilih semua analisis yang benar:`,
    options: allOptions,
    correctAnswers: correctSummaries,
    correctAnswer: 0,
  };
};

const buildErrorSpottingQuestion = (item, base, rng = Math.random, lang = 'id') => {
  const { unit, displayWord } = item;
  const isAr = lang === 'ar';
  const pilihan = unit.pilihan || {};
  const jenisInfo = JENIS_KATA.find((j) => j.id === pilihan.jenis);
  const kedObj = KEDUDUKAN_LIST.find((k) => k.id === pilihan.kedudukan);
  const statusObj = STATUS_IRAB[pilihan.status];
  if (!jenisInfo || !kedObj || !statusObj) return null;

  const matrixKey = `${pilihan.kategori}_${pilihan.status}`;
  const tandaObj = TANDA_IRAB_MATRIX[matrixKey];
  if (!tandaObj?.tandaAr) return null;

  const trueStatements = isAr
    ? [
      `نَوْعُ الْكَلِمَةِ: ${getJenisDisplayLabel(pilihan.jenis, 'ar')}.`,
      `الْمَوْقِعُ الْإِعْرَابِيُّ: ${kedObj.namaAr}.`,
      `الْحَالَةُ الْإِعْرَابِيَّةُ: ${statusObj.shighatAr} (${statusObj.namaAr}).`,
      `عَلَامَةُ الْإِعْرَابِ: ${tandaObj.tandaAr}${tandaObj.alasanAr ? ` (${tandaObj.alasanAr})` : ''}.`,
    ]
    : [
      `Jenis katanya adalah ${getJenisDisplayLabel(pilihan.jenis)}.`,
      `Kedudukannya adalah ${kedObj.namaId}.`,
      `Status i'rabnya adalah ${statusObj.labelId}.`,
      `Tanda i'rabnya berupa ${tandaObj.tandaAr}${tandaObj.alasanId ? ` (${tandaObj.alasanId})` : ''}.`,
    ];

  const wrongChoices = [];
  const otherStatuses = Object.entries(STATUS_IRAB).filter(([k]) => k !== pilihan.status);
  if (otherStatuses.length > 0) {
    const [, wrongSt] = shuffle(otherStatuses, rng)[0];
    wrongChoices.push(
      isAr
        ? `الْحَالَةُ الْإِعْرَابِيَّةُ: ${wrongSt.shighatAr} (${wrongSt.namaAr}).`
        : `Status i'rabnya adalah ${wrongSt.labelId}.`
    );
  }
  const otherKed = KEDUDUKAN_LIST.filter((k) => k.id !== pilihan.kedudukan);
  if (otherKed.length > 0) {
    const wrongK = shuffle(otherKed, rng)[0];
    wrongChoices.push(
      isAr
        ? `الْمَوْقِعُ الْإِعْرَابِيُّ: ${wrongK.namaAr}.`
        : `Kedudukannya adalah ${wrongK.namaId}.`
    );
  }
  if (wrongChoices.length === 0) return null;

  const wrongStatement = shuffle(wrongChoices, rng)[0];
  const matchingTrue = trueStatements.filter((s) => {
    if ((wrongStatement.startsWith('Status') || wrongStatement.startsWith('الْحَالَةُ')) && (s.startsWith('Status') || s.startsWith('الْحَالَةُ'))) return false;
    if ((wrongStatement.startsWith('Kedudukan') || wrongStatement.startsWith('الْمَوْقِعُ')) && (s.startsWith('Kedudukan') || s.startsWith('الْمَوْقِعُ'))) return false;
    return true;
  });

  const threeTrue = matchingTrue.slice(0, 3);
  if (threeTrue.length < 3) return null;

  return {
    ...base,
    type: 'error_spotting',
    question: isAr
      ? `أَيُّ عِبَارَةٍ مِنَ الْإِعْرَابِ التَّالِيَةِ خَاطِئَةٌ لِكَلِمَةِ «${displayWord}»؟`
      : `Manakah pernyataan i'rab berikut yang KELIRU untuk kata «${displayWord}»?`,
    options: [wrongStatement, ...threeTrue],
    correctAnswer: 0,
  };
};

const JUMLAH_BUILDERS = [
  {
    id: 'jumlah_mahall',
    canBuild: () => true,
    build: (jItem, { language: lang = 'id' } = {}) => {
      const isAr = lang === 'ar';
      const isLaha = jItem.kategoriMahall === 'laha_mahall';
      const optLaha = isAr ? 'لَهَا مَحَلٌّ مِنَ الْإِعْرَابِ' : 'Memiliki Mahall (Fii Mahalli...)';
      const optLa = isAr ? 'لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ' : 'Tidak Memiliki Mahall (Laa Mahalla Laha)';
      return {
        type: 'jumlah_mahall',
        question: isAr
          ? `هَلْ لِلْجُمْلَةِ «${jItem.customText}» مَحَلٌّ مِنَ الْإِعْرَابِ؟`
          : `Apakah jumlah «${jItem.customText}» memiliki tempat (mahall) i'rab?`,
        options: [isLaha ? optLaha : optLa, isLaha ? optLa : optLaha],
        correctAnswer: 0,
      };
    },
  },
  {
    id: 'jumlah_kedudukan',
    canBuild: () => true,
    build: (jItem, { rng = Math.random, language: lang = 'id' } = {}) => {
      const isAr = lang === 'ar';
      const isLaha = jItem.kategoriMahall === 'laha_mahall';
      const pool = isLaha ? JUMLAH_LAHA_MAHALL : JUMLAH_LA_MAHALLA_LAHA;
      const target = pool.find((k) => k.id === jItem.kedudukanId);
      if (!target) return null;

      const sameStatusPool = isLaha && target.statusKey
        ? pool.filter((k) => k.id !== target.id && k.statusKey === target.statusKey)
        : [];
      const diffStatusPool = pool.filter((k) => k.id !== target.id && k.statusKey !== target.statusKey);

      const distractors = [
        ...shuffle(sameStatusPool, rng).slice(0, Math.min(2, sameStatusPool.length)),
      ];
      if (distractors.length < 3) {
        distractors.push(...shuffle(diffStatusPool, rng).slice(0, 3 - distractors.length));
      }
      if (distractors.length < 2) return null;

      const getJKedLabel = (k) => {
        if (!isAr) return k.labelId;
        return k.statusMahallAr ? `فِي مَحَلِّ ${k.statusMahallAr} ${k.namaAr}` : k.namaAr;
      };

      return {
        type: 'jumlah_kedudukan',
        question: isAr
          ? `مَا مَوْقِعُ الْجُمْلَةِ «${jItem.customText}» مِنَ الْإِعْرَابِ؟`
          : `Jumlah «${jItem.customText}» berkedudukan sebagai apa?`,
        options: [getJKedLabel(target), ...distractors.map(getJKedLabel)],
        correctAnswer: 0,
      };
    },
  },
  {
    id: 'jumlah_struktur',
    canBuild: () => true,
    build: (jItem, { language: lang = 'id' } = {}) => {
      const isAr = lang === 'ar';
      const target = JENIS_STRUKTUR_JUMLAH.find((s) => s.id === jItem.tipeStruktur);
      if (!target) return null;
      const others = JENIS_STRUKTUR_JUMLAH.filter((s) => s.id !== target.id);
      const getStrLabel = (s) => (isAr ? s.labelAr : s.labelId);
      return {
        type: 'jumlah_struktur',
        question: isAr
          ? `مَا نَوْعُ تَرْكِيبِ الْجُمْلَةِ «${jItem.customText}»؟`
          : `Jumlah «${jItem.customText}» termasuk jenis struktur apa?`,
        options: [getStrLabel(target), ...others.map(getStrLabel)],
        correctAnswer: 0,
      };
    },
  },
];

const BUILDERS = [
  {
    id: 'jenis',
    level: 'basic',
    canBuild: (item) => !item.isMultiWajh && Boolean(getJenisDisplayLabel(item.unit?.pilihan?.jenis)),
    build: (item, base, ctx) => buildJenisQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'status',
    level: 'basic',
    canBuild: (item) => {
      if (item.isMultiWajh) return false;
      const p = item.unit?.pilihan || {};
      const jenisInfo = JENIS_KATA.find((j) => j.id === p.jenis);
      if (!jenisInfo) return false;
      return jenisInfo.isMabni
        ? Boolean(HARAKAT_BINA.some((b) => b.id === p.bina))
        : Boolean(STATUS_IRAB[p.status]);
    },
    build: (item, base, ctx) => buildStatusQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'tanda',
    level: 'basic',
    canBuild: (item) => {
      if (item.isMultiWajh) return false;
      const p = item.unit?.pilihan || {};
      return Boolean(p.status && p.kategori && TANDA_IRAB_MATRIX[`${p.kategori}_${p.status}`] && STATUS_IRAB[p.status]);
    },
    build: (item, base, ctx) => buildTandaQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'kedudukan',
    level: 'intermediate',
    canBuild: (item) => !item.isMultiWajh && Boolean(item.unit?.pilihan?.kedudukan && KEDUDUKAN_LIST.some((k) => k.id === item.unit.pilihan.kedudukan)),
    build: (item, base, ctx) => buildKedudukanQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'logat',
    level: 'intermediate',
    canBuild: (item) => !item.isMultiWajh && Boolean(getLogatFromErab(item.unit?.pilihan) && KEDUDUKAN_LIST.some((k) => k.id === item.unit?.pilihan?.kedudukan)),
    build: (item, base, ctx) => buildLogatQuestion(item, base, ctx.logatIndex, ctx.rng, ctx.language),
  },
  {
    id: 'segment',
    level: 'intermediate',
    canBuild: (item) => !item.isMultiWajh && Boolean(item.isSegmented),
    build: (item, base, ctx) => buildSegmentedQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'multi_wajh',
    level: 'advanced',
    canBuild: (item) => Boolean(item.isMultiWajh),
    build: (item, base, ctx) => buildMultiWujuhQuestion(item, base, ctx.profile, ctx.rng, ctx.language),
  },
  {
    id: 'relation',
    level: 'advanced',
    canBuild: (item) => !item.isMultiWajh && Boolean(item.hasRelation),
    build: (item, base, ctx) => buildRelationQuestion(item, base, item.paragraphWords, ctx.rng, ctx.language),
  },
  {
    id: 'builder',
    level: 'advanced',
    canBuild: (item) => !item.isMultiWajh && Boolean(item.unit?.pilihan?.jenis),
    build: (item, base, ctx) => buildBuilderQuestion(item, base, ctx.rng, ctx.language),
  },
  {
    id: 'error_spotting',
    level: 'advanced',
    canBuild: (item) => {
      if (item.isMultiWajh) return false;
      const p = item.unit?.pilihan || {};
      return Boolean(p.jenis && p.kedudukan && p.status && TANDA_IRAB_MATRIX[`${p.kategori}_${p.status}`]);
    },
    build: (item, base, ctx) => buildErrorSpottingQuestion(item, base, ctx.rng, ctx.language),
  },
];

const getCandidateBuilders = ({ level, subMode, allowedSubModes }) => {
  const isAllowed = (id) => !allowedSubModes || allowedSubModes[id] !== false;
  return BUILDERS.filter(
    (b) => b.level === level && (subMode === 'mixed' || b.id === subMode) && isAllowed(b.id)
  );
};

/**
 * Penilaian jawaban terpadu untuk soal pilihan tunggal, builder, dan multi-wajh.
 */
export const gradeAnswer = (question, response) => {
  if (!question) {
    return { score: 0, isCorrect: false, selectedSummary: '', correctSummary: '' };
  }
  if (question.type === 'builder' || question.type === 'multi_wajh') {
    const isCorrect = Boolean(response?.isCorrect);
    const earned = typeof response?.partialScore === 'number' ? response.partialScore : (isCorrect ? 1 : 0);
    return {
      score: earned,
      isCorrect,
      selectedSummary: response?.selectedSummary || '',
      correctSummary: response?.correctSummary || '',
    };
  }

  const correctIdx = typeof question.correctAnswer === 'number' ? question.correctAnswer : 0;
  const correctText = question.options?.[correctIdx] ?? '';
  let isCorrect = false;
  let selectedSummary = '';

  if (response && typeof response === 'object' && 'id' in response) {
    selectedSummary = response.text ?? '';
    isCorrect = Boolean(question.correctOptionId ? response.id === question.correctOptionId : response.text === correctText);
  } else {
    selectedSummary = String(response ?? '');
    isCorrect = selectedSummary === correctText;
  }

  return {
    score: isCorrect ? 1 : 0,
    isCorrect,
    selectedSummary,
    correctSummary: correctText,
  };
};

const buildJumlahHints = (jItem, questionType, lang = 'id') => {
  const isAr = lang === 'ar';
  const hints = [];
  const strukturObj = JENIS_STRUKTUR_JUMLAH.find((s) => s.id === jItem.tipeStruktur);
  if (questionType !== 'jumlah_struktur' && strukturObj) {
    hints.push({
      label: isAr ? 'تَرْكِيبُ الْجُمْلَةِ' : 'Struktur Jumlah',
      text: isAr ? strukturObj.labelAr : strukturObj.labelId,
      isArabic: isAr,
    });
  }
  if (questionType === 'jumlah_kedudukan') {
    const isLaha = jItem.kategoriMahall === 'laha_mahall';
    hints.push({
      label: isAr ? 'حُكْمُ الْمَحَلِّ' : 'Status Mahall',
      text: isLaha
        ? (isAr ? 'لَهَا مَحَلٌّ مِنَ الْإِعْرَابِ' : 'Memiliki Mahall')
        : (isAr ? 'لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ' : 'Tidak Memiliki Mahall'),
      isArabic: isAr,
    });
  }
  if (questionType === 'jumlah_struktur') {
    const firstWord = (jItem.customText || '').split(/\s+/).filter(Boolean)[0];
    if (firstWord) {
      hints.push({
        label: isAr ? 'أَوَّلُ الْجُمْلَةِ' : 'Kata Pembuka',
        text: firstWord,
        isArabic: true,
      });
    }
  }
  return hints.slice(0, 2);
};

const buildContextualHints = (item, question, lang = 'id') => {
  const isAr = lang === 'ar';
  const p = item.unit?.pilihan || {};
  const qType = question?.type;
  const jenisInfo = JENIS_KATA.find((j) => j.id === p.jenis);
  const jenisLabel = getJenisDisplayLabel(p.jenis, lang);
  const kedObj = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan);
  const statusObj = STATUS_IRAB[p.status];
  const katObj = KATEGORI_BENTUK.find((k) => k.id === p.kategori);
  const hints = [];

  const pushJenis = () => {
    if (jenisLabel) {
      hints.push({
        label: isAr ? 'نَوْعُ الْكَلِمَةِ' : 'Jenis Kata',
        text: jenisLabel,
        isArabic: isAr,
      });
    }
  };
  const pushStatus = () => {
    if (statusObj) {
      hints.push({
        label: isAr ? 'الْحَالَةُ' : "Status I'rab",
        text: isAr ? `${statusObj.shighatAr} (${statusObj.namaAr})` : statusObj.namaId,
        isArabic: isAr,
      });
    }
  };
  const pushKedudukan = () => {
    if (kedObj) {
      hints.push({
        label: isAr ? 'الْمَوْقِعُ' : 'Kedudukan',
        text: isAr ? kedObj.namaAr : kedObj.namaId,
        isArabic: isAr,
      });
    }
  };
  const pushKategori = () => {
    if (katObj) {
      hints.push({
        label: isAr ? 'صِيغَةُ الْكَلِمَةِ' : 'Bentuk Kata',
        text: isAr ? katObj.namaAr : katObj.namaId,
        isArabic: isAr,
      });
    }
  };
  const pushMeaning = () => {
    if (!isAr && item.wordTranslation) {
      hints.push({ label: 'Makna Kata', text: item.wordTranslation, isArabic: false });
    }
  };

  if (qType === 'jenis') {
    pushMeaning();
    if (jenisInfo) {
      hints.push({
        label: isAr ? 'الْحُكْمُ' : 'Sifat Akhir Kata',
        text: jenisInfo.isMabni
          ? (isAr ? 'مَبْنِيٌّ (ثَابِتُ الْآخِرِ)' : 'Mabni (akhir kata tetap)')
          : (isAr ? 'مُعْرَبٌ (تَتَغَيَّرُ حَرَكَةُ آخِرِهِ)' : "Mu'rab (akhir kata berubah)"),
        isArabic: isAr,
      });
    }
  } else if (qType === 'status') {
    pushJenis();
    pushKedudukan();
  } else if (qType === 'tanda') {
    pushKategori();
    const matrixEntry = p.kategori && p.status ? TANDA_IRAB_MATRIX[`${p.kategori}_${p.status}`] : null;
    if (matrixEntry?.jenis) {
      const jenisTandaMap = {
        asli: isAr ? 'عَلَامَةٌ أَصْلِيَّةٌ' : 'Tanda Asli (Harakat)',
        niyabah: isAr ? 'عَلَامَةٌ فَرْعِيَّةٌ (نِيَابَةٌ)' : 'Tanda Niyabah (Pengganti)',
        muqaddarah: isAr ? 'عَلَامَةٌ مُقَدَّرَةٌ' : 'Tanda Muqaddarah (Diperkirakan)',
      };
      if (jenisTandaMap[matrixEntry.jenis]) {
        hints.push({
          label: isAr ? 'نَوْعُ الْعَلَامَةِ' : 'Jenis Tanda',
          text: jenisTandaMap[matrixEntry.jenis],
          isArabic: isAr,
        });
      }
    }
  } else if (qType === 'kedudukan') {
    pushJenis();
    pushStatus();
  } else if (qType === 'logat') {
    pushStatus();
    if (question?.logatBadge?.position) {
      const isTop = question.logatBadge.position.startsWith('top');
      hints.push({
        label: isAr ? 'مَوْضِعُ الرَّمْزِ' : 'Posisi Simbol',
        text: isTop
          ? (isAr ? 'فَوْقَ الْكَلِمَةِ' : 'Di atas kata')
          : (isAr ? 'تَحْتَ الْكَلِمَةِ' : 'Di bawah kata'),
        isArabic: isAr,
      });
    } else {
      pushKategori();
    }
  } else if (qType === 'segment') {
    const segCount = Array.isArray(question?.segmentChips) ? question.segmentChips.length : 0;
    if (segCount > 0) {
      hints.push({
        label: isAr ? 'عَدَدُ الْأَجْزَاءِ' : 'Jumlah Bagian',
        text: isAr ? `${segCount} أَجْزَاءٍ` : `${segCount} segmen`,
        isArabic: isAr,
      });
    }
    pushMeaning();
  } else if (qType === 'relation') {
    pushKedudukan();
    pushStatus();
  } else if (qType === 'builder') {
    pushMeaning();
    if (item.useGundul && item.wordBerharakat) {
      hints.push({
        label: isAr ? 'الضَّبْطُ بِالشَّكْلِ' : 'Bentuk Berharakat',
        text: item.wordBerharakat,
        isArabic: true,
      });
    }
  } else if (qType === 'multi_wajh') {
    const wCount = Array.isArray(item.word?.erab_data?.wujuh) ? item.word.erab_data.wujuh.length : 0;
    if (wCount >= 2) {
      hints.push({
        label: isAr ? 'عَدَدُ الْأَوْجُهِ' : 'Jumlah Kemungkinan',
        text: isAr ? `${wCount} أَوْجُهٍ صَحِيحَةٍ` : `${wCount} analisis benar`,
        isArabic: isAr,
      });
    }
    pushMeaning();
  } else if (qType === 'error_spotting') {
    pushKategori();
    pushMeaning();
  }

  return hints.slice(0, 2);
};

export const generateErabQuiz = (
  lessonData,
  {
    level = 'basic',
    subMode = 'mixed',
    useGundul = false,
    limit = 10,
    isRandomOrder = true,
    bookFeatures = null,
    allowedSubModes = null,
    analysis = null,
    rng = Math.random,
    sessionNonce = null,
    weakWords = null,
    weakOnly = false,
    language = 'id',
  } = {}
) => {
  const effectiveLanguage = language === 'ar' ? 'ar' : 'id';
  const analyzed = analysis || analyzeLesson(lessonData, { useGundul });
  const profile = resolveQuizProfile(bookFeatures);
  const nonce = sessionNonce || Math.random().toString(36).slice(2, 8);

  if (level === 'jumlah') {
    const jumlahItems = analyzed.jumlahItems || [];
    if (jumlahItems.length === 0) return [];
    const isAllowed = (id) => !allowedSubModes || allowedSubModes[id] !== false;
    const jBuilders = JUMLAH_BUILDERS.filter(
      (b) => (subMode === 'mixed' || b.id === subMode) && isAllowed(b.id)
    );
    if (jBuilders.length === 0) return [];

    const orderedJ = isRandomOrder ? shuffle(jumlahItems, rng) : jumlahItems;
    const jQuestions = [];
    for (let i = 0; i < orderedJ.length; i++) {
      const jItem = orderedJ[i];
      const buildersToTry = subMode === 'mixed' ? shuffle(jBuilders, rng) : jBuilders;
      let built = null;
      for (const jb of buildersToTry) {
        if (!jb.canBuild(jItem)) continue;
        built = jb.build(jItem, { rng, language: effectiveLanguage });
        if (built) break;
      }
      if (!built) continue;

      const resolved = resolveJumlahIrab(jItem, profile);
      const optionItems = shuffle(
        built.options.map((text, idx) => ({
          id: `opt_${idx}`,
          text,
          isCorrect: idx === (typeof built.correctAnswer === 'number' ? built.correctAnswer : 0),
        })),
        rng
      );

      jQuestions.push({
        ...built,
        id: `erab-${nonce}-${jItem.id}-jumlah-${built.type}`,
        concept: built.type,
        questionLang: effectiveLanguage,
        context: jItem.contextStr,
        contextTokens: jItem.contextTokens,
        targetRange: jItem.targetRange,
        explanationAr: resolved.arabText,
        explanation: effectiveLanguage === 'ar' ? '' : resolved.indoText,
        hints: buildJumlahHints(jItem, built.type, effectiveLanguage),
        correctOptionId: optionItems.find((o) => o.isCorrect)?.id || 'opt_0',
        optionItems,
        shuffledOptions: optionItems.map((o) => o.text),
      });
      if (Number.isFinite(limit) && jQuestions.length >= limit) break;
    }
    return jQuestions;
  }

  let candidates = analyzed.items || [];
  if (candidates.length === 0) return [];

  const weakSet = weakWords instanceof Set
    ? weakWords
    : Array.isArray(weakWords)
      ? new Set(weakWords)
      : null;

  if (weakOnly && weakSet && weakSet.size > 0) {
    const filteredWeak = candidates.filter((it) => weakSet.has(it.normalizedWord));
    if (filteredWeak.length > 0) {
      candidates = filteredWeak;
    }
  }

  const poolBuilders = getCandidateBuilders({ level, subMode, allowedSubModes });
  if (poolBuilders.length === 0) return [];

  const orderedCandidates = isRandomOrder ? stratifyCandidates(candidates, rng, weakSet) : candidates;
  const nonceForWords = nonce;
  const questions = [];
  const seenKeys = new Set();
  let logatIndex = 0;

  for (let i = 0; i < orderedCandidates.length; i++) {
    const item = orderedCandidates[i];
    const base = {
      id: `erab-${nonceForWords}-${item.id}-${level}`,
      pIndex: item.pIndex,
      wIndex: item.wIndex,
      normalizedWord: item.normalizedWord,
      globalTokenIndex: item.globalTokenIndex,
      segmentText: item.unit?.isSegmented ? stripEmbeddedSimbolLogat(item.unit.segmentText || '') : '',
      context: item.contextStr,
      contextTokens: item.contextTokens,
    };

    const buildersToTry = subMode === 'mixed' ? shuffle(poolBuilders, rng) : poolBuilders;
    let q = null;
    for (const builder of buildersToTry) {
      if (!builder.canBuild(item)) continue;
      const built = builder.build(item, base, { logatIndex, profile, rng, language: effectiveLanguage });
      if (built) {
        q = built;
        if (builder.id === 'logat') logatIndex += 1;
        break;
      }
    }

    if (!q) continue;

    // Deduplikasi soal identik (kata gundul sama + tipe sama + kunci jawaban sama)
    const correctKey = q.type === 'multi_wajh'
      ? (q.correctAnswers || []).join('|')
      : (q.type === 'builder'
        ? (q.steps || []).map((s) => s.correctAnswer).join('|')
        : (q.options?.[q.correctAnswer ?? 0] || ''));
    const dedupKey = `${item.normalizedWord}::${q.type}::${correctKey}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    // Hitung penjelasan secara lazy hanya untuk soal yang terpilih
    const { explanationAr, explanation, manualNote } = buildExplanation(item.word, profile, bookFeatures);
    const optionItems = (q.type !== 'builder' && q.type !== 'multi_wajh' && Array.isArray(q.options))
      ? shuffle(
        q.options.map((text, idx) => ({
          id: `opt_${idx}`,
          text,
          isCorrect: idx === (typeof q.correctAnswer === 'number' ? q.correctAnswer : 0),
        })),
        rng
      )
      : null;

    questions.push({
      ...q,
      id: `erab-${nonceForWords}-${item.id}-${level}-${q.type}`,
      concept: q.type,
      questionLang: effectiveLanguage,
      explanation: effectiveLanguage === 'ar' ? '' : explanation,
      explanationAr: q.explanationAr || explanationAr,
      manualNote,
      hints: buildContextualHints(item, q, effectiveLanguage),
      correctOptionId: optionItems ? (optionItems.find((o) => o.isCorrect)?.id || 'opt_0') : null,
      optionItems,
      shuffledOptions: optionItems ? optionItems.map((o) => o.text) : undefined,
    });

    if (Number.isFinite(limit) && questions.length >= limit) break;
  }

  return questions;
};

export const estimateAvailableQuestions = (
  lessonData,
  { level = 'basic', subMode = 'mixed', useGundul = false, allowedSubModes = null, analysis = null } = {}
) => {
  const analyzed = analysis || analyzeLesson(lessonData, { useGundul });
  if (level === 'jumlah') {
    const isAllowed = (id) => !allowedSubModes || allowedSubModes[id] !== false;
    const hasBuilder = JUMLAH_BUILDERS.some((b) => (subMode === 'mixed' || b.id === subMode) && isAllowed(b.id));
    return hasBuilder ? (analyzed.jumlahCount || 0) : 0;
  }
  const poolBuilders = getCandidateBuilders({ level, subMode, allowedSubModes });
  if (poolBuilders.length === 0) return 0;

  let count = 0;
  for (const item of analyzed.items) {
    if (poolBuilders.some((b) => b.canBuild(item))) {
      count += 1;
    }
  }
  return count;
};

export const generateBasicErabQuiz = (lessonData, options = {}) =>
  generateErabQuiz(lessonData, { ...options, level: 'basic' });
