import { shuffle } from './shuffle';
import { stripEmbeddedSimbolLogat } from './arabicText';
import { removeHarakat } from './studioUtils';
import { resolveWordIrabDisplay } from './erabExcelUtils';

export const normalizeTasykilOptionText = (val) => {
  const str = typeof val === 'string'
    ? val
    : (val?.text || val?.option || String(val || ''));
  return stripEmbeddedSimbolLogat(str).trim().normalize('NFC');
};

/**
 * Menormalkan opsi pengecoh tasykil dan membuang item yang sama persis
 * dengan teks berharakat (jawaban benar) agar tidak muncul opsi ganda.
 */
export const getDistinctTasykilDistractors = (options, correctText = '') => {
  if (!options) return [];
  const rawList = Array.isArray(options)
    ? options.flatMap((item) => (typeof item === 'string' ? item.split(/[,،;\u060C]/) : [item]))
    : typeof options === 'string'
      ? options.split(/[,،;\u060C]/)
      : [];

  const normalizedCorrect = normalizeTasykilOptionText(correctText);
  const seen = new Set();
  const result = [];

  for (const item of rawList) {
    const cleaned = normalizeTasykilOptionText(item);
    if (!cleaned) continue;
    if (normalizedCorrect && cleaned === normalizedCorrect) continue;
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
  }
  return result;
};

const isBreakToken = (wordData) => {
  if (!wordData) return true;
  const rawGundul = String(wordData.gundul || '').trim();
  const rawBerharakat = String(wordData.berharakat || '').trim();
  return Boolean(
    wordData.isTasykilBreak ||
      rawGundul.startsWith('[TASYKIL_BREAK') ||
      rawBerharakat.startsWith('[TASYKIL_BREAK') ||
      rawGundul === '[BREAK]' ||
      rawBerharakat === '[BREAK]'
  );
};

const getParagraphsFromLesson = (lessonData) => {
  if (!lessonData) return [];
  if (Array.isArray(lessonData.textData)) return lessonData.textData;
  if (Array.isArray(lessonData.text)) return lessonData.text;
  return [];
};

/**
 * Menghitung jumlah kata soal tasykil valid pada satu bab.
 */
export const countTasykilQuizWordsInLesson = (lessonData) => {
  const paragraphs = getParagraphsFromLesson(lessonData);
  let count = 0;
  for (const para of paragraphs) {
    if (!Array.isArray(para)) continue;
    for (const wordData of para) {
      if (!wordData || isBreakToken(wordData)) continue;
      const correctAnswer = normalizeTasykilOptionText(wordData.berharakat || wordData.gundul);
      if (!correctAnswer) continue;
      if (getDistinctTasykilDistractors(wordData.tasykil_options, correctAnswer).length > 0) {
        count += 1;
      }
    }
  }
  return count;
};

/**
 * Membangun pool soal Tasykil Arcade secara berurutan (running text) dari 1 bab.
 */
export const buildTasykilArcadePoolFromLesson = (
  lessonData,
  {
    bookSlug = null,
    chapterSlug = null,
    chapterTitle = null,
    bookFeatures = null,
    windowRadius = 4,
    rng = Math.random,
  } = {}
) => {
  const paragraphs = getParagraphsFromLesson(lessonData);
  const resolvedTitle = chapterTitle || lessonData?.title || '';
  const pool = [];

  paragraphs.forEach((para, pIndex) => {
    if (!Array.isArray(para)) return;

    // Kumpulkan indeks token yang layak tampil di jendela konteks
    const visibleEntries = [];
    para.forEach((w, wIndex) => {
      if (!w || isBreakToken(w)) return;
      const berharakat = normalizeTasykilOptionText(w.berharakat || w.gundul);
      if (!berharakat) return;
      const gundul = normalizeTasykilOptionText(w.gundul || removeHarakat(berharakat)) || removeHarakat(berharakat);
      visibleEntries.push({ w, wIndex, berharakat, gundul });
    });

    visibleEntries.forEach((entry, vIdx) => {
      const distractors = getDistinctTasykilDistractors(entry.w.tasykil_options, entry.berharakat);
      if (distractors.length === 0) return;

      const pickedDistractors = shuffle(distractors, rng).slice(0, 2);
      const opts = shuffle(
        [
          { l: '', a: entry.berharakat, ok: true },
          ...pickedDistractors.map((d) => ({ l: '', a: d, ok: false })),
        ],
        rng
      );

      const start = Math.max(0, vIdx - windowRadius);
      const end = Math.min(visibleEntries.length - 1, vIdx + windowRadius);
      const slice = visibleEntries.slice(start, end + 1);
      const targetIdx = vIdx - start;

      const wordsBerharakat = slice.map((it) => it.berharakat);
      const wordsGundul = slice.map((it) => it.gundul);
      const words = slice.map((it, idx) => (idx === targetIdx ? it.gundul : it.berharakat));

      let explanation = '';
      if (entry.w.erab_data || entry.w.irab) {
        const irabInfo = resolveWordIrabDisplay(entry.w, bookFeatures);
        explanation = irabInfo?.primary || '';
      }

      pool.push({
        id: `${chapterSlug || 'bab'}-tasykil-${pIndex}-${entry.wIndex}`,
        mode: 'tasykil',
        chapterSlug: chapterSlug || null,
        chapterTitle: resolvedTitle,
        pIndex,
        wIndex: entry.wIndex,
        words,
        wordsBerharakat,
        wordsGundul,
        targetIdx,
        correctAnswer: entry.berharakat,
        opts,
        explanation,
        explanationAr: '',
        pointer: bookSlug && chapterSlug
          ? {
              bookSlug,
              chapterSlug,
              pIndex,
              wIndex: entry.wIndex,
              wordText: entry.berharakat,
              bookFeatures,
            }
          : null,
      });
    });
  });

  return pool;
};

/**
 * Menggabungkan pool soal Tasykil Arcade secara berurutan dari bab awal hingga akhir kitab.
 * Mendukung `startChapterSlug` untuk mode "Bab Ini -> Akhir".
 */
export const buildTasykilArcadePoolFromBook = (
  chapters = [],
  {
    bookSlug = null,
    bookFeatures = null,
    startChapterSlug = null,
    canAccessChapter = () => true,
    windowRadius = 4,
    rng = Math.random,
  } = {}
) => {
  if (!Array.isArray(chapters) || chapters.length === 0) return [];

  let startIndex = 0;
  if (startChapterSlug) {
    const foundIdx = chapters.findIndex(
      (ch) =>
        ch &&
        (ch.slug === startChapterSlug ||
          ch.chapterSlug === startChapterSlug ||
          ch.id === startChapterSlug ||
          ch.title === startChapterSlug)
    );
    if (foundIdx >= 0) {
      startIndex = foundIdx;
    }
  }

  const merged = [];
  for (let i = startIndex; i < chapters.length; i++) {
    const ch = chapters[i];
    if (!ch || !canAccessChapter(ch)) continue;
    const cSlug = ch.slug || ch.chapterSlug || ch.id || ch.title || null;
    const chPool = buildTasykilArcadePoolFromLesson(ch, {
      bookSlug,
      chapterSlug: cSlug,
      chapterTitle: ch.title || ch.chapterTitle || '',
      bookFeatures,
      windowRadius,
      rng,
    });
    if (chPool.length > 0) {
      merged.push(...chPool);
    }
  }

  return merged;
};
