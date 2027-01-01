import { describe, it, expect } from 'vitest';
import {
  getDistinctTasykilDistractors,
  countTasykilQuizWordsInLesson,
  buildTasykilArcadePoolFromLesson,
  buildTasykilArcadePoolFromBook,
} from './tasykilArcadeAdapter';
import { createSeededRng } from './shuffle';

const makeChapter = (slug, title, isFree = true) => ({
  slug,
  title,
  isFree,
  textData: [
    [
      { berharakat: 'ذَهَبَ', gundul: 'ذهب' },
      {
        berharakat: 'زَيْدٌ',
        gundul: 'زيد',
        tasykil_options: ['زَيْدٌ', 'زَيْدًا', 'زَيْدٍ'],
      },
      { berharakat: 'إِلَى', gundul: 'الى' },
      {
        berharakat: 'الْمَسْجِدِ',
        gundul: 'المسجد',
        tasykil_options: ['الْمَسْجِدُ', 'الْمَسْجِدِ'],
      },
      {
        berharakat: 'كَبِيرٍ',
        gundul: 'كبير',
        tasykil_options: ['كَبِيرٍ'], // hanya duplikat berharakat -> harus diabaikan
      },
    ],
  ],
});

describe('tasykilArcadeAdapter', () => {
  it('menyaring opsi tasykil yang sama persis dengan teks berharakat', () => {
    expect(getDistinctTasykilDistractors(['زَيْدٌ', 'زَيْدًا', 'زَيْدٍ', 'زَيْدًا '], 'زَيْدٌ')).toEqual([
      'زَيْدًا',
      'زَيْدٍ',
    ]);
    expect(getDistinctTasykilDistractors(['كَبِيرٍ{م:tr}'], 'كَبِيرٍ')).toEqual([]);
  });

  it('membangun pool berurutan dengan kata target gundul dan maksimal 3 opsi unik', () => {
    const ch = makeChapter('bab-1', 'Bab 1');
    expect(countTasykilQuizWordsInLesson(ch)).toBe(2);

    const pool = buildTasykilArcadePoolFromLesson(ch, {
      bookSlug: 'kitab-x',
      chapterSlug: 'bab-1',
      rng: createSeededRng(11),
    });

    expect(pool).toHaveLength(2);
    expect(pool[0].correctAnswer).toBe('زَيْدٌ');
    expect(pool[0].words[pool[0].targetIdx]).toBe('زيد');
    expect(pool[0].opts).toHaveLength(3);
    expect(pool[0].opts.filter((o) => o.ok)).toHaveLength(1);
    expect(new Set(pool[0].opts.map((o) => o.a)).size).toBe(3);

    // Soal ke-2 hanya punya 1 pengecoh setelah duplikat disaring -> 2 opsi
    expect(pool[1].correctAnswer).toBe('الْمَسْجِدِ');
    expect(pool[1].opts).toHaveLength(2);
    expect(pool[1].opts.filter((o) => o.ok)).toHaveLength(1);
  });

  it('buildTasykilArcadePoolFromBook mendukung urutan Bab Ini -> Akhir dan filter hak akses', () => {
    const chapters = [
      makeChapter('bab-1', 'Bab 1', true),
      makeChapter('bab-2', 'Bab 2', true),
      makeChapter('bab-3', 'Bab 3', false),
      makeChapter('bab-4', 'Bab 4', true),
    ];

    const fromBab2 = buildTasykilArcadePoolFromBook(chapters, {
      bookSlug: 'kitab-x',
      startChapterSlug: 'bab-2',
      canAccessChapter: (c) => Boolean(c.isFree),
      rng: createSeededRng(3),
    });

    expect(fromBab2.map((q) => q.chapterSlug)).toEqual(['bab-2', 'bab-2', 'bab-4', 'bab-4']);

    const fullBook = buildTasykilArcadePoolFromBook(chapters, {
      bookSlug: 'kitab-x',
      canAccessChapter: (c) => Boolean(c.isFree),
      rng: createSeededRng(3),
    });
    expect(fullBook.map((q) => q.chapterSlug)).toEqual([
      'bab-1',
      'bab-1',
      'bab-2',
      'bab-2',
      'bab-4',
      'bab-4',
    ]);
  });

  it('mengabaikan marker [TASYKIL_BREAK] dan menyertakan penjelasan i\'rab bila tersedia', () => {
    const ch = {
      slug: 'bab-break',
      title: 'Bab Break',
      textData: [
        [
          { berharakat: '[TASYKIL_BREAK: Bagian 1]', gundul: '[TASYKIL_BREAK: Bagian 1]', isTasykilBreak: true },
          { berharakat: 'قَالَ', gundul: 'قال' },
          {
            berharakat: 'زَيْدٌ',
            gundul: 'زيد',
            tasykil_options: ['زَيْدًا', 'زَيْدٍ'],
            irab: 'Fa\'il marfu\' dengan dhammah',
          },
        ],
      ],
    };

    const pool = buildTasykilArcadePoolFromLesson(ch, {
      bookSlug: 'kitab-x',
      chapterSlug: 'bab-break',
      bookFeatures: { irabDisplayMode: 'manual' },
      rng: createSeededRng(1),
    });

    expect(pool).toHaveLength(1);
    expect(pool[0].words.some((w) => w.includes('TASYKIL_BREAK'))).toBe(false);
    expect(pool[0].wordsBerharakat).toEqual(['قَالَ', 'زَيْدٌ']);
    expect(pool[0].explanation).toContain("Fa'il marfu'");
  });
});
