import { normalizeArabicForCompare } from './arabicText';
import { extractGrammarTaxonomy } from '../lib/erab/rules/logatMapping';

export const EXCEL_COLUMN_DEFS = [
  { id: 'A', label: 'Teks Arab', desc: 'berharakat & gundul' },
  { id: 'B', label: 'Terjemahan', desc: 'terjemahan kata' },
  { id: 'C', label: 'Rumus Logat', desc: 'simbol_logat' },
  { id: 'D', label: 'Makna Pegon', desc: 'pegon_id & pegon' },
  { id: 'E', label: "I'rab Manual", desc: 'teks irab (Kolom E)' },
  { id: 'F', label: 'Tasykil', desc: 'tasykil & opsi harakat' },
  { id: 'G', label: 'Kamus', desc: 'catatan kamus' },
  { id: 'H', label: 'Pegon Sunda', desc: 'pegon_su' },
  { id: 'I', label: 'Pegon Jawa', desc: 'pegon_jv' },
  { id: 'J', label: 'JSON Wizard', desc: 'erab_data & taxonomy' },
];

export const DEFAULT_MERGE_COLUMNS = Object.fromEntries(
  EXCEL_COLUMN_DEFS.map((col) => [col.id, false])
);

export const normalizeChapterSlug = (title = '') =>
  String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const isDividerOrMarkerToken = (w) =>
  Boolean(
    !w ||
      typeof w !== 'object' ||
      w.isShatrDivider ||
      w.isBaitDivider ||
      w.isSyairStart ||
      w.isSyairEnd ||
      w.isTasykilBreak
  );

const isEmptyValue = (val) => {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') return val.trim() === '';
  if (Array.isArray(val)) return val.length === 0;
  if (typeof val === 'object') return Object.keys(val).length === 0;
  return false;
};

const shouldApplyColumn = (oldVal, newVal, fillEmptyOnly) => {
  if (!fillEmptyOnly) return true;
  return isEmptyValue(oldVal) && !isEmptyValue(newVal);
};

const mergeSingleWord = (oldWord, newWord, selectedColumns, fillEmptyOnly) => {
  const merged = { ...oldWord };

  if (selectedColumns.A && shouldApplyColumn(oldWord.berharakat, newWord.berharakat, fillEmptyOnly)) {
    merged.berharakat = newWord.berharakat;
    merged.gundul = newWord.gundul;
  }

  if (selectedColumns.B && shouldApplyColumn(oldWord.terjemahan, newWord.terjemahan, fillEmptyOnly)) {
    merged.terjemahan = newWord.terjemahan || '';
  }

  if (selectedColumns.C && shouldApplyColumn(oldWord.simbol_logat, newWord.simbol_logat, fillEmptyOnly)) {
    merged.simbol_logat = newWord.simbol_logat ?? '';
  }

  if (selectedColumns.D && shouldApplyColumn(oldWord.pegon_id || oldWord.pegon, newWord.pegon_id || newWord.pegon, fillEmptyOnly)) {
    merged.pegon_id = newWord.pegon_id || newWord.pegon || '';
    merged.pegon = newWord.pegon || newWord.pegon_id || '';
  }

  if (selectedColumns.E && shouldApplyColumn(oldWord.irab, newWord.irab, fillEmptyOnly)) {
    merged.irab = newWord.irab || '';
  }

  if (selectedColumns.F && shouldApplyColumn(oldWord.tasykil, newWord.tasykil, fillEmptyOnly)) {
    merged.tasykil = newWord.tasykil || '';
    merged.tasykil_options = Array.isArray(newWord.tasykil_options) ? newWord.tasykil_options : [];
  }

  if (selectedColumns.G && shouldApplyColumn(oldWord.kamus, newWord.kamus, fillEmptyOnly)) {
    merged.kamus = newWord.kamus || '';
  }

  if (selectedColumns.H && shouldApplyColumn(oldWord.pegon_su, newWord.pegon_su, fillEmptyOnly)) {
    merged.pegon_su = newWord.pegon_su || '';
  }

  if (selectedColumns.I && shouldApplyColumn(oldWord.pegon_jv, newWord.pegon_jv, fillEmptyOnly)) {
    merged.pegon_jv = newWord.pegon_jv || '';
  }

  if (selectedColumns.J && shouldApplyColumn(oldWord.erab_data, newWord.erab_data, fillEmptyOnly)) {
    if (newWord.erab_data && typeof newWord.erab_data === 'object') {
      merged.erab_data = newWord.erab_data;
      const tax = newWord.erab_data.taxonomy || extractGrammarTaxonomy(newWord.erab_data);
      if (tax) {
        if (tax.grammar_type) merged.grammar_type = tax.grammar_type;
        if (tax.irab_status) merged.irab_status = tax.irab_status;
        if (tax.irab_role) merged.irab_role = tax.irab_role;
      }
      if (!selectedColumns.E && isEmptyValue(merged.irab) && newWord.irab) {
        merged.irab = newWord.irab;
      }
    } else if (!fillEmptyOnly) {
      delete merged.erab_data;
      delete merged.grammar_type;
      delete merged.irab_status;
      delete merged.irab_role;
    }
  }

  return merged;
};

/**
 * Menggabungkan (merge) kolom A-J terpilih dari hasil parse Excel ke data bab yang sudah ada.
 * Mempertahankan struktur paragraf, pembatas syair/bait, kuis, dan kolom yang tidak dicentang.
 */
export const mergeChapterColumns = (
  existingChapter,
  incomingParsed,
  selectedColumns = {},
  options = {}
) => {
  if (!existingChapter || !Array.isArray(existingChapter.textData)) {
    return incomingParsed;
  }

  const fillEmptyOnly = Boolean(options.fillEmptyOnly);
  const existingTextData = existingChapter.textData;
  const incomingTextData = Array.isArray(incomingParsed?.textData) ? incomingParsed.textData : [];

  const existingWordCoords = [];
  existingTextData.forEach((para, pIdx) => {
    if (!Array.isArray(para)) return;
    para.forEach((w, wIdx) => {
      if (!isDividerOrMarkerToken(w)) {
        existingWordCoords.push({ pIdx, wIdx, word: w });
      }
    });
  });

  const incomingWords = [];
  incomingTextData.forEach((para) => {
    if (!Array.isArray(para)) return;
    para.forEach((w) => {
      if (!isDividerOrMarkerToken(w)) {
        incomingWords.push(w);
      }
    });
  });

  const clonedTextData = existingTextData.map((para) =>
    Array.isArray(para) ? para.map((w) => (w && typeof w === 'object' ? { ...w } : w)) : []
  );

  let matchedCount = 0;
  let unmatchedCount = 0;
  const isExactLengthMatch = existingWordCoords.length === incomingWords.length;

  if (isExactLengthMatch) {
    existingWordCoords.forEach((coord, idx) => {
      const merged = mergeSingleWord(coord.word, incomingWords[idx], selectedColumns, fillEmptyOnly);
      clonedTextData[coord.pIdx][coord.wIdx] = merged;
      matchedCount += 1;
    });
  } else {
    // Fallback berurutan berdasarkan kesamaan kata Arab gundul yang dinormalisasi
    let inCursor = 0;
    for (const coord of existingWordCoords) {
      const oldNorm = normalizeArabicForCompare(coord.word.gundul || coord.word.berharakat || '');
      let foundIdx = -1;
      for (let j = inCursor; j < Math.min(incomingWords.length, inCursor + 8); j++) {
        const inNorm = normalizeArabicForCompare(incomingWords[j].gundul || incomingWords[j].berharakat || '');
        if (oldNorm && inNorm && oldNorm === inNorm) {
          foundIdx = j;
          break;
        }
      }

      if (foundIdx !== -1) {
        clonedTextData[coord.pIdx][coord.wIdx] = mergeSingleWord(
          coord.word,
          incomingWords[foundIdx],
          selectedColumns,
          fillEmptyOnly
        );
        inCursor = foundIdx + 1;
        matchedCount += 1;
      } else {
        unmatchedCount += 1;
      }
    }
  }

  let totalWords = 0;
  let translatedWords = 0;
  let hasPegonSu = false;
  let hasPegonJv = false;
  let totalTasykilWords = 0;

  clonedTextData.forEach((para) => {
    para.forEach((w) => {
      if (isDividerOrMarkerToken(w)) return;
      totalWords += 1;
      if (w.terjemahan) translatedWords += 1;
      if (w.pegon_su) hasPegonSu = true;
      if (w.pegon_jv) hasPegonJv = true;
      if (Array.isArray(w.tasykil_options) && w.tasykil_options.length > 0) totalTasykilWords += 1;
    });
  });

  return {
    ...incomingParsed,
    title: existingChapter.title || incomingParsed.title,
    titleArabic: existingChapter.titleArabic || incomingParsed.titleArabic || '',
    fullTranslation: existingChapter.fullTranslation || incomingParsed.fullTranslation || '',
    reference: existingChapter.reference || incomingParsed.reference || '',
    chapterIndex: existingChapter.chapterIndex ?? incomingParsed.chapterIndex ?? null,
    quizData: Array.isArray(existingChapter.quizData) ? existingChapter.quizData : (incomingParsed.quizData || []),
    textData: clonedTextData,
    totalParagraphs: clonedTextData.length,
    totalWords,
    translatedWords,
    translationPercent: totalWords > 0 ? Math.round((translatedWords / totalWords) * 100) : 0,
    hasPegonSu,
    hasPegonJv,
    hasTasykil: totalTasykilWords > 0,
    totalTasykilWords,
    _mergeStats: {
      isExactLengthMatch,
      existingWordCount: existingWordCoords.length,
      incomingWordCount: incomingWords.length,
      matchedCount,
      unmatchedCount,
    },
  };
};
