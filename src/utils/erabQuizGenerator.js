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
import { getLogatFromErab, ERAB_TO_LOGAT_MAP } from '../lib/erab/rules/logatMapping';
import { TAALLUQ_TYPES } from '../lib/erab/rules/relationships';
import { resolveIrab, resolveSegmentedWord, formatMultiWujuhArab } from '../lib/erab/engine';
import { resolveErabProfileForBook } from './erabExcelUtils';

export const MIN_ERAB_QUIZ_WORDS = 3;

const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Hapus format simbol logat internal dari teks Arab agar tidak tampil mentah saat dirender sebagai string.
 */
export const stripEmbeddedSimbolLogat = (text) => {
  if (!text || typeof text !== 'string') return text || '';
  return text
    .replace(/\{[^}:]+:[^}]+\}/g, '')
    .replace(/\[[^\]:]+:[^\]]+\]/g, '')
    .trim();
};

const getParagraphs = (lessonData) => {
  if (!lessonData) return [];
  if (Array.isArray(lessonData.text)) return lessonData.text;
  if (Array.isArray(lessonData.textData)) return lessonData.textData;
  return [];
};

const isWordTokenValid = (word) => {
  if (!word || typeof word !== 'object') return false;
  if (word.isNewLine || word.isShatrDivider || word.isBaitDivider) return false;
  const raw = stripEmbeddedSimbolLogat(word.berharakat || word.gundul || '');
  if (!raw || raw === '[SYAIR]' || raw === '[/SYAIR]') return false;
  return Boolean(word.erab_data && typeof word.erab_data === 'object');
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
    const seg = activeWajh.segments.find((s) => s?.pilihan?.jenis && s.pilihan.jenis !== 'harf') || activeWajh.segments[0];
    return {
      pilihan: seg?.pilihan || {},
      segmentText: seg?.text || '',
      isSegmented: true,
    };
  }

  if (erabData.isSegmented && Array.isArray(erabData.segments) && erabData.segments.length > 0) {
    const seg = erabData.segments.find((s) => s?.pilihan?.jenis && s.pilihan.jenis !== 'harf') || erabData.segments[0];
    return {
      pilihan: seg?.pilihan || {},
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

export const countErabWordsInLesson = (lessonData) => {
  const paragraphs = getParagraphs(lessonData);
  let count = 0;
  for (const para of paragraphs) {
    if (!Array.isArray(para)) continue;
    for (const word of para) {
      if (isWordTokenValid(word)) count += 1;
    }
  }
  return count;
};

export const countIntermediateCapabilities = (lessonData) => {
  const paragraphs = getParagraphs(lessonData);
  let kedudukanCount = 0;
  let logatCount = 0;
  let segmentedCount = 0;

  for (const para of paragraphs) {
    if (!Array.isArray(para)) continue;
    for (const word of para) {
      if (!isWordTokenValid(word)) continue;
      const unit = getTargetAnalysisUnit(word);
      if (unit.pilihan?.kedudukan && KEDUDUKAN_LIST.some((k) => k.id === unit.pilihan.kedudukan)) {
        kedudukanCount += 1;
      }
      if (getLogatFromErab(unit.pilihan)) {
        logatCount += 1;
      }
      const activeWajh = getActiveWajh(word.erab_data);
      const segs = activeWajh?.isSegmented ? activeWajh.segments : word.erab_data?.segments;
      const isSeg = Boolean(activeWajh?.isSegmented || word.erab_data?.isSegmented);
      if (isSeg && Array.isArray(segs) && segs.length >= 2) {
        segmentedCount += 1;
      }
    }
  }

  return { kedudukanCount, logatCount, segmentedCount };
};

const hasAnyRelation = (pilihan = {}) => Boolean(
  pilihan?.mustatir?.ada
  || pilihan?.taalluq?.ada
  || (pilihan?.tabi?.ada && pilihan?.tabi?.targetText)
  || pilihan?.isMudhaf
);

export const countAdvancedCapabilities = (lessonData) => {
  const paragraphs = getParagraphs(lessonData);
  let relationCount = 0;
  let builderCount = 0;
  let multiWujuhCount = 0;

  for (const para of paragraphs) {
    if (!Array.isArray(para)) continue;
    for (const word of para) {
      if (!isWordTokenValid(word)) continue;
      const unit = getTargetAnalysisUnit(word);
      if (hasAnyRelation(unit.pilihan)) {
        relationCount += 1;
      }
      if (unit.pilihan?.jenis) {
        builderCount += 1;
      }
      if (Array.isArray(word.erab_data?.wujuh) && word.erab_data.wujuh.length >= 2) {
        multiWujuhCount += 1;
      }
    }
  }

  return { relationCount, builderCount, multiWujuhCount };
};

export const extractChapterTokens = (lessonData, useGundul = false) => {
  const paragraphs = getParagraphs(lessonData);
  const tokens = [];
  const indexMap = new Map();

  paragraphs.forEach((para, pIndex) => {
    if (!Array.isArray(para)) return;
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
  });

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

const getJenisDisplayLabel = (jenisId) => {
  if (jenisId === 'fiil_mudhari_murab' || jenisId === 'fiil_mudhari_mabni') {
    return "Fi'il Mudhari'";
  }
  const found = JENIS_KATA.find((j) => j.id === jenisId);
  if (!found) return '';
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

const buildExplanation = (word, profile) => {
  const rawArab = stripEmbeddedSimbolLogat(word.berharakat || word.gundul || '');
  const erabData = word.erab_data;
  const activeWajh = getActiveWajh(erabData);

  let res = null;
  if (activeWajh?.isSegmented && Array.isArray(activeWajh.segments) && activeWajh.segments.length > 0) {
    res = resolveSegmentedWord(activeWajh.segments, rawArab, profile);
  } else if (erabData.isSegmented && Array.isArray(erabData.segments) && erabData.segments.length > 0) {
    res = resolveSegmentedWord(erabData.segments, rawArab, profile);
  } else {
    res = resolveIrab(activeWajh?.pilihan || erabData.pilihan || erabData, rawArab, profile);
  }

  return {
    explanationAr: res?.arabText || '',
    explanation: res?.indoText || '',
  };
};

const buildJenisQuestion = (item, base) => {
  const { unit, displayWord } = item;
  const correctLabel = getJenisDisplayLabel(unit.pilihan?.jenis);
  if (!correctLabel) return null;

  const distractors = shuffle(ALL_JENIS_LABELS.filter((l) => l !== correctLabel)).slice(0, 3);
  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  return {
    ...base,
    type: 'jenis',
    question: `Termasuk jenis kata apakah ${targetPhrase}?`,
    options: [correctLabel, ...distractors],
    correctAnswer: 0,
  };
};

const buildStatusQuestion = (item, base) => {
  const { unit, displayWord } = item;
  const jenisInfo = JENIS_KATA.find((j) => j.id === unit.pilihan?.jenis);
  if (!jenisInfo) return null;

  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  if (!jenisInfo.isMabni) {
    const statusObj = STATUS_IRAB[unit.pilihan?.status];
    if (!statusObj) return null;
    const allStatuses = Object.values(STATUS_IRAB).map((s) => s.namaId);
    const distractors = shuffle(allStatuses.filter((s) => s !== statusObj.namaId)).slice(0, 3);
    return {
      ...base,
      type: 'status',
      question: `Apa status i'rab ${targetPhrase} dalam kalimat ini?`,
      options: [statusObj.namaId, ...distractors],
      correctAnswer: 0,
    };
  }

  const binaObj = HARAKAT_BINA.find((b) => b.id === unit.pilihan?.bina);
  if (!binaObj) return null;
  const distractors = shuffle(
    HARAKAT_BINA.filter((b) => b.id !== binaObj.id).map((b) => `Mabni ${b.namaId}`)
  ).slice(0, 3);

  return {
    ...base,
    type: 'status',
    question: `Atas harakat bina apakah ${targetPhrase} ini?`,
    options: [`Mabni ${binaObj.namaId}`, ...distractors],
    correctAnswer: 0,
  };
};

const formatTandaOption = (entry, kategoriId) => {
  const kat = KATEGORI_BENTUK.find((k) => k.id === kategoriId);
  const reason = entry.alasanId || (kat ? `karena ${kat.namaId}` : '');
  return reason ? `${entry.tandaAr} — ${reason}` : entry.tandaAr;
};

const buildTandaQuestion = (item, base) => {
  const { unit, displayWord } = item;
  const statusId = unit.pilihan?.status;
  const kategoriId = unit.pilihan?.kategori;
  if (!statusId || !kategoriId) return null;

  const matrixKey = `${kategoriId}_${statusId}`;
  const entry = TANDA_IRAB_MATRIX[matrixKey];
  const statusObj = STATUS_IRAB[statusId];
  if (!entry || !statusObj) return null;

  const correctOption = formatTandaOption(entry, kategoriId);

  // Prioritaskan pengecoh dengan status yang sama tetapi kategori berbeda
  const sameStatusPool = Object.entries(TANDA_IRAB_MATRIX)
    .filter(([k, v]) => k !== matrixKey && k.endsWith(`_${statusId}`) && v.tandaAr)
    .map(([k, v]) => formatTandaOption(v, k.replace(`_${statusId}`, '')))
    .filter((opt) => opt !== correctOption);

  const fallbackPool = Object.entries(TANDA_IRAB_MATRIX)
    .filter(([k, v]) => k !== matrixKey && !k.endsWith(`_${statusId}`) && v.tandaAr)
    .map(([k, v]) => {
      const katPart = k.replace(/_(rafa|nashab|jar|jazm)$/, '');
      return formatTandaOption(v, katPart);
    })
    .filter((opt) => opt !== correctOption);

  const distractors = [
    ...shuffle(Array.from(new Set(sameStatusPool))),
    ...shuffle(Array.from(new Set(fallbackPool))),
  ].slice(0, 3);

  if (distractors.length < 2) return null;

  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  return {
    ...base,
    type: 'tanda',
    question: `${targetPhrase.charAt(0).toUpperCase() + targetPhrase.slice(1)} berstatus ${statusObj.labelId}. Apa tanda i'rabnya dan mengapa?`,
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

const formatLogatOption = (mapped) => {
  const posLabel = POSITION_LABEL_ID[mapped.position] || mapped.position;
  return `«${mapped.symbol}» (${posLabel})`;
};

const buildKedudukanQuestion = (item, base) => {
  const { unit, displayWord } = item;
  const kedudukanId = unit.pilihan?.kedudukan;
  const jenisId = unit.pilihan?.jenis;
  if (!kedudukanId) return null;

  const kedudukanObj = KEDUDUKAN_LIST.find((k) => k.id === kedudukanId);
  if (!kedudukanObj) return null;

  const compatiblePool = KEDUDUKAN_LIST.filter(
    (k) => k.id !== kedudukanId && (!jenisId || !Array.isArray(k.bolehJenis) || k.bolehJenis.includes(jenisId))
  );
  const fallbackPool = KEDUDUKAN_LIST.filter((k) => k.id !== kedudukanId);
  const pool = compatiblePool.length >= 3 ? compatiblePool : fallbackPool;
  const distractors = shuffle(pool).slice(0, 3).map((k) => k.namaId);
  if (distractors.length < 2) return null;

  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  return {
    ...base,
    type: 'kedudukan',
    question: `Apa kedudukan nahwu ${targetPhrase} dalam kalimat ini?`,
    options: [kedudukanObj.namaId, ...distractors],
    correctAnswer: 0,
  };
};

const buildLogatQuestion = (item, base, index = 0) => {
  const { unit, displayWord } = item;
  const kedudukanId = unit.pilihan?.kedudukan;
  const kedudukanObj = KEDUDUKAN_LIST.find((k) => k.id === kedudukanId);
  const mapped = getLogatFromErab(unit.pilihan);
  if (!mapped || !kedudukanObj) return null;

  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  // Rotasi 2 arah: genap = Logat -> Kedudukan, ganjil = Kedudukan -> Logat
  if (index % 2 === 0) {
    const posLabel = POSITION_LABEL_ID[mapped.position] || mapped.position;
    const distractors = shuffle(
      KEDUDUKAN_LIST.filter((k) => k.id !== kedudukanObj.id)
    ).slice(0, 3).map((k) => k.namaId);

    return {
      ...base,
      type: 'logat',
      logatBadge: { symbol: mapped.symbol, position: mapped.position },
      question: `Simbol logat «${mapped.symbol}» (${posLabel}) pada ${targetPhrase} menandakan kedudukan apa?`,
      options: [kedudukanObj.namaId, ...distractors],
      correctAnswer: 0,
    };
  }

  const correctOption = formatLogatOption(mapped);
  const uniqueLogatOptions = [];
  const seen = new Set([correctOption]);
  for (const entry of shuffle(Object.values(ERAB_TO_LOGAT_MAP))) {
    const formatted = formatLogatOption(entry);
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
    question: `Jika ${targetPhrase} berkedudukan sebagai ${kedudukanObj.namaId}, simbol logat mana yang tepat?`,
    options: [correctOption, ...uniqueLogatOptions],
    correctAnswer: 0,
  };
};

const describeSegmentSummary = (seg, overrideRoleLabel = null) => {
  const p = seg?.pilihan || {};
  const text = stripEmbeddedSimbolLogat(seg?.text || '');
  if (overrideRoleLabel) {
    return `${text} (${overrideRoleLabel})`;
  }
  if (p.jenis === 'harf') {
    const sub = SUB_HARF.find((h) => h.id === p.subJenis);
    const label = sub ? sub.namaId.split('(')[0].trim() : 'Huruf';
    return `${text} (${label})`;
  }
  const kedudukan = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan)?.namaId?.split('(')[0]?.trim();
  const status = STATUS_IRAB[p.status]?.labelId;
  if (p.jenis === 'isim_mabni') {
    const sub = SUB_ISIM_MABNI.find((s) => s.id === p.subJenis)?.namaId?.split('(')[0]?.trim() || 'Isim Mabni';
    return kedudukan ? `${text} (${sub} • ${kedudukan})` : `${text} (${sub})`;
  }
  if (kedudukan && status) return `${text} (${kedudukan} • ${status})`;
  if (kedudukan) return `${text} (${kedudukan})`;
  return `${text} (${getJenisDisplayLabel(p.jenis) || 'Kata'})`;
};

const buildSegmentedQuestion = (item, base) => {
  const { word, displayWord } = item;
  const activeWajh = getActiveWajh(word.erab_data);
  const isSeg = Boolean(activeWajh?.isSegmented || word.erab_data?.isSegmented);
  const segs = activeWajh?.isSegmented ? activeWajh.segments : word.erab_data?.segments;
  if (!isSeg || !Array.isArray(segs) || segs.length < 2) return null;

  const correctSummary = segs.map((s) => describeSegmentSummary(s)).join(' + ');
  const segmentChips = segs.map((s) => stripEmbeddedSimbolLogat(s?.text || '')).filter(Boolean);

  // Buat pengecoh dengan memodifikasi peran salah satu segmen
  const perturbRoles = [
    "Fa'il • Rafa'",
    "Maf'ul Bih • Nashab",
    'Mudhaf Ilaih • Jar',
    "Mubtada' • Rafa'",
    'Khabar • Rafa\'',
    'Majrur oleh Huruf Jar • Jar',
    'Huruf Athaf',
  ];

  const distractors = [];
  const used = new Set([correctSummary]);
  for (const role of shuffle(perturbRoles)) {
    const targetSegIdx = segs.length - 1;
    const alt = segs
      .map((s, idx) => (idx === targetSegIdx ? describeSegmentSummary(s, role) : describeSegmentSummary(s)))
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
    question: `Manakah rincian analisis segmen yang tepat untuk kata «${displayWord}»?`,
    options: [correctSummary, ...distractors],
    correctAnswer: 0,
  };
};

// --- BUILDER LEVEL LANJUT (MUTAQADDIM) ---

const MUSTATIR_DHAMIR_POOL = ['هُوَ', 'هِيَ', 'أَنْتَ', 'أَنَا', 'نَحْنُ'];

const buildRelationQuestion = (item, base, paragraphWords = []) => {
  const { unit, displayWord } = item;
  const p = unit.pilihan || {};
  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  if (p.mustatir?.ada) {
    const dhamir = (p.mustatir.dhamir || 'هُوَ').trim();
    const distractors = shuffle(MUSTATIR_DHAMIR_POOL.filter((d) => d !== dhamir)).slice(0, 3);
    return {
      ...base,
      type: 'relation',
      question: `Pada fi'il «${displayWord}», apa taqdir dhamir mustatir yang tersimpan di dalamnya?`,
      options: [`«${dhamir}»`, ...distractors.map((d) => `«${d}»`)],
      correctAnswer: 0,
    };
  }

  if (p.taalluq?.ada) {
    const tType = TAALLUQ_TYPES.find((t) => t.id === p.taalluq.tipe) || TAALLUQ_TYPES[0];
    const targetSuffix = p.taalluq.targetText ? ` («${p.taalluq.targetText}»)` : '';
    const correctOpt = `${tType.labelId}${targetSuffix}`;
    const distractors = shuffle(TAALLUQ_TYPES.filter((t) => t.id !== tType.id))
      .slice(0, 3)
      .map((t) => t.labelId);
    return {
      ...base,
      type: 'relation',
      question: `Bagaimana hukum ta'alluq frasa pada ${targetPhrase}?`,
      options: [correctOpt, ...distractors],
      correctAnswer: 0,
    };
  }

  if (p.tabi?.ada && p.tabi?.targetText) {
    const target = stripEmbeddedSimbolLogat(p.tabi.targetText);
    const otherWords = shuffle(
      paragraphWords
        .map((w) => stripEmbeddedSimbolLogat(w))
        .filter((w) => w && w !== target && w !== displayWord)
    );
    const uniqueOthers = Array.from(new Set(otherWords)).slice(0, 3);
    if (uniqueOthers.length >= 2) {
      return {
        ...base,
        type: 'relation',
        question: `Pada ${targetPhrase}, kata mana yang menjadi matbu' (yang diikuti)?`,
        options: [target, ...uniqueOthers],
        correctAnswer: 0,
      };
    }
  }

  if (p.isMudhaf) {
    return {
      ...base,
      type: 'relation',
      question: `Peran relasi tambahan apakah yang dimiliki ${targetPhrase} dalam susunan frasa ini?`,
      options: [
        'Mudhaf (disandarkan ke kata setelahnya)',
        'Mudhaf Ilaih (kata yang disandari)',
        'Muta\'alliq dengan huruf jar sebelumnya',
        'Bukan bagian dari idhafah',
      ],
      correctAnswer: 0,
    };
  }

  return null;
};

const buildBuilderQuestion = (item, base) => {
  const { unit, displayWord } = item;
  const p = unit.pilihan || {};
  const jenisLabel = getJenisDisplayLabel(p.jenis);
  const jenisInfo = JENIS_KATA.find((j) => j.id === p.jenis);
  if (!jenisLabel || !jenisInfo) return null;

  const steps = [];

  // Langkah 1: Jenis Kata
  steps.push({
    id: 'jenis',
    title: 'Langkah 1: Pilih Jenis Kata',
    options: [jenisLabel, ...shuffle(ALL_JENIS_LABELS.filter((l) => l !== jenisLabel)).slice(0, 3)],
    correctAnswer: jenisLabel,
  });

  // Langkah 2: Kedudukan (jika ada di KEDUDUKAN_LIST)
  if (p.kedudukan) {
    const kedObj = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan);
    if (kedObj) {
      const pool = KEDUDUKAN_LIST.filter(
        (k) => k.id !== kedObj.id && (!Array.isArray(k.bolehJenis) || k.bolehJenis.includes(p.jenis))
      );
      const distractors = shuffle(pool.length >= 3 ? pool : KEDUDUKAN_LIST.filter((k) => k.id !== kedObj.id))
        .slice(0, 3)
        .map((k) => k.namaId);
      steps.push({
        id: 'kedudukan',
        title: `Langkah ${steps.length + 1}: Pilih Kedudukan Nahwu`,
        options: [kedObj.namaId, ...distractors],
        correctAnswer: kedObj.namaId,
      });
    }
  }

  // Langkah 3: Status / Bina
  if (!jenisInfo.isMabni && p.status && STATUS_IRAB[p.status]) {
    const st = STATUS_IRAB[p.status];
    const distractors = shuffle(Object.values(STATUS_IRAB).filter((s) => s.id !== st.id).map((s) => s.namaId)).slice(0, 3);
    steps.push({
      id: 'status',
      title: `Langkah ${steps.length + 1}: Pilih Status I'rab`,
      options: [st.namaId, ...distractors],
      correctAnswer: st.namaId,
    });
  } else if (jenisInfo.isMabni && p.bina) {
    const bn = HARAKAT_BINA.find((b) => b.id === p.bina);
    if (bn) {
      const distractors = shuffle(HARAKAT_BINA.filter((b) => b.id !== bn.id).map((b) => `Mabni ${b.namaId}`)).slice(0, 3);
      steps.push({
        id: 'bina',
        title: `Langkah ${steps.length + 1}: Pilih Harakat Bina`,
        options: [`Mabni ${bn.namaId}`, ...distractors],
        correctAnswer: `Mabni ${bn.namaId}`,
      });
    }
  }

  // Langkah 4: Bentuk / Sub-Jenis
  if (p.kategori) {
    const kat = KATEGORI_BENTUK.find((k) => k.id === p.kategori);
    if (kat) {
      const sameGroup = KATEGORI_BENTUK.filter((k) => k.id !== kat.id && k.untuk === kat.untuk);
      const distractors = shuffle(sameGroup.length >= 3 ? sameGroup : KATEGORI_BENTUK.filter((k) => k.id !== kat.id))
        .slice(0, 3)
        .map((k) => k.namaId);
      steps.push({
        id: 'kategori',
        title: `Langkah ${steps.length + 1}: Pilih Bentuk Kata`,
        options: [kat.namaId, ...distractors],
        correctAnswer: kat.namaId,
      });
    }
  } else if (p.subJenis) {
    const list = p.jenis === 'harf' ? SUB_HARF : SUB_ISIM_MABNI;
    const sub = list.find((s) => s.id === p.subJenis);
    if (sub) {
      const distractors = shuffle(list.filter((s) => s.id !== sub.id).map((s) => s.namaId)).slice(0, 3);
      steps.push({
        id: 'subJenis',
        title: `Langkah ${steps.length + 1}: Pilih Sub-Jenis`,
        options: [sub.namaId, ...distractors],
        correctAnswer: sub.namaId,
      });
    }
  }

  if (steps.length < 2) return null;

  const targetPhrase = unit.isSegmented && unit.segmentText
    ? `potongan «${unit.segmentText}» pada kata «${displayWord}»`
    : `kata «${displayWord}»`;

  return {
    ...base,
    type: 'builder',
    question: `Susun analisis i'rab bertahap untuk ${targetPhrase}:`,
    steps,
    options: [],
    correctAnswer: 0,
  };
};

const summarizeWajh = (wajh) => {
  if (!wajh) return '';
  if (wajh.isSegmented && Array.isArray(wajh.segments) && wajh.segments.length > 0) {
    const core = wajh.segments.map((s) => describeSegmentSummary(s)).join(' + ');
    return wajh.catatan ? `${core} — (${wajh.catatan})` : core;
  }
  const p = wajh.pilihan || {};
  const ked = KEDUDUKAN_LIST.find((k) => k.id === p.kedudukan)?.namaId;
  const st = STATUS_IRAB[p.status]?.labelId;
  const jenis = getJenisDisplayLabel(p.jenis);
  const core = ked && st ? `${ked} (${st})` : (ked || jenis || 'Analisis I\'rab');
  return wajh.catatan ? `${core} — ${wajh.catatan}` : core;
};

const buildMultiWujuhQuestion = (item, base, profile) => {
  const { word, displayWord } = item;
  const wujuh = word.erab_data?.wujuh;
  if (!Array.isArray(wujuh) || wujuh.length < 2) return null;

  const correctSummaries = Array.from(new Set(wujuh.map(summarizeWajh).filter(Boolean)));
  if (correctSummaries.length < 2) return null;

  const distractorPool = KEDUDUKAN_LIST.map((k) => {
    const st = STATUS_IRAB[k.defaultStatus]?.labelId || '';
    return st ? `${k.namaId} (${st})` : k.namaId;
  }).filter((label) => !correctSummaries.some((c) => c.startsWith(label)));

  const distractors = shuffle(distractorPool).slice(0, 3);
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
    question: `Kata «${displayWord}» memiliki beberapa kemungkinan i'rab. Pilih semua analisis yang benar:`,
    options: allOptions,
    correctAnswers: correctSummaries,
    correctAnswer: 0,
  };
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
  } = {}
) => {
  const paragraphs = getParagraphs(lessonData);
  const { indexMap } = extractChapterTokens(lessonData, useGundul);
  const profile = resolveErabProfileForBook(bookFeatures);
  const candidates = [];

  paragraphs.forEach((para, pIndex) => {
    if (!Array.isArray(para)) return;
    para.forEach((word, wIndex) => {
      if (!isWordTokenValid(word)) return;
      const unit = getTargetAnalysisUnit(word);
      if (!unit.pilihan?.jenis) return;

      const displayWord = stripEmbeddedSimbolLogat(
        useGundul
          ? (word.gundul || word.berharakat || '')
          : (word.berharakat || word.gundul || '')
      );
      const contextTokens = extractContextTokens(para, wIndex, useGundul);
      const contextStr = contextTokens.map((t) => t.text).join(' ');
      const { explanationAr, explanation } = buildExplanation(word, profile);

      const paragraphWords = para
        .map((w) => (useGundul ? (w?.gundul || w?.berharakat || '') : (w?.berharakat || w?.gundul || '')))
        .filter(Boolean);

      candidates.push({
        id: `${pIndex}-${wIndex}`,
        globalTokenIndex: indexMap.get(`${pIndex}-${wIndex}`),
        word,
        unit,
        displayWord,
        contextTokens,
        contextStr,
        paragraphWords,
        explanationAr,
        explanation,
      });
    });
  });

  if (candidates.length === 0) return [];

  const orderedCandidates = isRandomOrder ? shuffle(candidates) : candidates;
  const questions = [];

  for (let i = 0; i < orderedCandidates.length; i++) {
    const item = orderedCandidates[i];
    const base = {
      id: `erab-${item.id}-${level}-${subMode}`,
      globalTokenIndex: item.globalTokenIndex,
      context: item.contextStr,
      contextTokens: item.contextTokens,
      explanation: item.explanation,
      explanationAr: item.explanationAr,
    };

    let q = null;
    const isAllowed = (id) => !allowedSubModes || allowedSubModes[id] !== false;

    if (level === 'advanced') {
      if (subMode === 'relation') {
        q = buildRelationQuestion(item, base, item.paragraphWords);
      } else if (subMode === 'builder') {
        q = buildBuilderQuestion(item, base);
      } else if (subMode === 'multi_wajh') {
        q = buildMultiWujuhQuestion(item, base, profile);
      } else {
        const builders = shuffle([
          isAllowed('multi_wajh') ? (it, b) => buildMultiWujuhQuestion(it, b, profile) : null,
          isAllowed('relation') ? (it, b) => buildRelationQuestion(it, b, it.paragraphWords) : null,
          isAllowed('builder') ? (it, b) => buildBuilderQuestion(it, b) : null,
        ].filter(Boolean));
        for (const builder of builders) {
          q = builder(item, base);
          if (q) break;
        }
      }
    } else if (level === 'intermediate') {
      if (subMode === 'kedudukan') {
        q = buildKedudukanQuestion(item, base);
      } else if (subMode === 'logat') {
        q = buildLogatQuestion(item, base, i);
      } else if (subMode === 'segment') {
        q = buildSegmentedQuestion(item, base);
      } else {
        const builders = shuffle([
          isAllowed('segment') ? (it, b) => buildSegmentedQuestion(it, b) : null,
          isAllowed('logat') ? (it, b) => buildLogatQuestion(it, b, i) : null,
          isAllowed('kedudukan') ? (it, b) => buildKedudukanQuestion(it, b) : null,
        ].filter(Boolean));
        for (const builder of builders) {
          q = builder(item, base);
          if (q) break;
        }
      }
    } else if (subMode === 'jenis') {
      q = buildJenisQuestion(item, base);
    } else if (subMode === 'status') {
      q = buildStatusQuestion(item, base);
    } else if (subMode === 'tanda') {
      q = buildTandaQuestion(item, base);
    } else {
      const builders = shuffle([
        isAllowed('tanda') ? buildTandaQuestion : null,
        isAllowed('status') ? buildStatusQuestion : null,
        isAllowed('jenis') ? buildJenisQuestion : null,
      ].filter(Boolean));
      for (const builder of builders) {
        q = builder(item, base);
        if (q) break;
      }
    }

    if (q) {
      questions.push(q);
      if (Number.isFinite(limit) && questions.length >= limit) break;
    }
  }

  return questions;
};

export const generateBasicErabQuiz = (lessonData, options = {}) =>
  generateErabQuiz(lessonData, { ...options, level: 'basic' });
