import {
  JENIS_KATA,
  STATUS_IRAB,
  HARAKAT_BINA,
  KATEGORI_BENTUK,
  TANDA_IRAB_MATRIX,
} from '../lib/erab/rules/grammaticalData';
import { resolveIrab, resolveSegmentedWord } from '../lib/erab/engine';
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

export const generateBasicErabQuiz = (
  lessonData,
  {
    subMode = 'mixed',
    useGundul = false,
    limit = 10,
    isRandomOrder = true,
    bookFeatures = null,
  } = {}
) => {
  const paragraphs = getParagraphs(lessonData);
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

      candidates.push({
        id: `${pIndex}-${wIndex}`,
        word,
        unit,
        displayWord,
        contextTokens,
        contextStr,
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
      id: `erab-${item.id}-${subMode}`,
      context: item.contextStr,
      contextTokens: item.contextTokens,
      explanation: item.explanation,
      explanationAr: item.explanationAr,
    };

    let q = null;
    if (subMode === 'jenis') {
      q = buildJenisQuestion(item, base);
    } else if (subMode === 'status') {
      q = buildStatusQuestion(item, base);
    } else if (subMode === 'tanda') {
      q = buildTandaQuestion(item, base);
    } else {
      // Mode campuran: rotasi jenis, status, tanda (dengan fallback jika tanda tidak tersedia)
      const builders = shuffle([buildTandaQuestion, buildStatusQuestion, buildJenisQuestion]);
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
