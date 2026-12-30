import { describe, it, expect } from 'vitest';
import {
  DEFAULT_ARCADE_SENTENCES,
  buildGerbangPoolFromSentences,
  buildGerbangPoolFromLesson,
  buildGerbangPoolFromBook,
  buildGerbangOptions,
  pickGerbangQuestion,
  getAvailableGerbangLevels,
} from './gerbangIrabAdapter';
import { createSeededRng } from './shuffle';

const sampleLesson = {
  text: [
    [
      {
        berharakat: 'ذَهَبَ',
        gundul: 'ذهب',
        erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'fiil_madhi', bina: 'fath' } }] },
      },
      {
        berharakat: 'زَيْدٌ',
        gundul: 'زيد',
        erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'fail', status: 'rafa', kategori: 'mufrad' } }] },
      },
      {
        berharakat: 'إِلَى',
        gundul: 'الى',
        erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'harf', subJenis: 'harf_jar', bina: 'sukun' } }] },
      },
      {
        berharakat: 'الْمَسْجِدِ',
        gundul: 'المسجد',
        erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'majrur_bil_harf', status: 'jar', kategori: 'mufrad' } }] },
      },
    ],
  ],
};

describe('gerbangIrabAdapter', () => {
  it('membangun pool dari 12 kalimat bawaan dengan opsi 3 gerbang valid untuk level 1-3', () => {
    const pool = buildGerbangPoolFromSentences(DEFAULT_ARCADE_SENTENCES);
    expect(pool.length).toBeGreaterThanOrEqual(30);

    const levels = getAvailableGerbangLevels(pool);
    expect(levels).toEqual({ 1: true, 2: true, 3: true });

    const rng = createSeededRng(42);
    for (const lvl of [1, 2, 3]) {
      const q = pickGerbangQuestion(pool, lvl, { rng });
      expect(q).toBeTruthy();
      expect(q.opts).toHaveLength(3);
      expect(q.opts.filter((o) => o.ok)).toHaveLength(1);
      expect(new Set(q.opts.map((o) => o.l)).size).toBe(3);
    }

    // Level 1 (Jenis Kata) tetap dari kanan ke kiri: Isim (idx 2), Fi'il (idx 1), Harf (idx 0)
    const qL1 = pickGerbangQuestion(pool, 1, { rng: createSeededRng(99) });
    expect(qL1.opts.map((o) => o.l)).toEqual(['Harf', "Fi'il", 'Isim']);
  });

  it('membangun pool dari lessonData dan menyertakan pointer asli bab', () => {
    const pool = buildGerbangPoolFromLesson(sampleLesson, {
      bookSlug: 'kitab-a',
      chapterSlug: 'bab-1',
    });
    expect(pool).toHaveLength(4);

    const failItem = pool.find((it) => it.kedudukanId === 'fail');
    expect(failItem).toBeTruthy();
    expect(failItem.pointer).toMatchObject({
      bookSlug: 'kitab-a',
      chapterSlug: 'bab-1',
      pIndex: 0,
      wIndex: 1,
    });

    const optsL2 = buildGerbangOptions(failItem, 2, createSeededRng(7));
    expect(optsL2).toHaveLength(3);
    expect(optsL2.filter((o) => o.ok)).toHaveLength(1);

    const optsL3 = buildGerbangOptions(failItem, 3, createSeededRng(7));
    expect(optsL3).toHaveLength(3);
    expect(optsL3.find((o) => o.ok)?.l).toBe("Rafa'");
  });

  it('buildGerbangPoolFromBook memfilter bab sesuai hak akses user', () => {
    const chapters = [
      { slug: 'bab-free', isFree: true, text: sampleLesson.text },
      { slug: 'bab-pro', isFree: false, text: sampleLesson.text },
    ];

    const freeOnlyPool = buildGerbangPoolFromBook(chapters, {
      bookSlug: 'kitab-a',
      canAccessChapter: (ch) => Boolean(ch.isFree),
      rng: createSeededRng(5),
    });
    expect(freeOnlyPool).toHaveLength(4);
    expect(freeOnlyPool.every((it) => it.pointer?.chapterSlug === 'bab-free')).toBe(true);

    const fullPool = buildGerbangPoolFromBook(chapters, {
      bookSlug: 'kitab-a',
      canAccessChapter: () => true,
      rng: createSeededRng(5),
    });
    expect(fullPool).toHaveLength(8);
  });

  it('seluruh bank soal bawaan (DEFAULT_ARCADE_SENTENCES) valid secara struktur dan menghasilkan opsi akurat', () => {
    expect(DEFAULT_ARCADE_SENTENCES.length).toBeGreaterThanOrEqual(60);
    const pool = buildGerbangPoolFromSentences(DEFAULT_ARCADE_SENTENCES);
    expect(pool.length).toBeGreaterThanOrEqual(180);

    for (const item of pool) {
      const optsL1 = buildGerbangOptions(item, 1);
      expect(optsL1).toHaveLength(3);
      expect(optsL1.filter((o) => o.ok)).toHaveLength(1);

      if (item.kedudukanId) {
        const optsL2 = buildGerbangOptions(item, 2);
        expect(optsL2).toHaveLength(3);
        expect(optsL2.filter((o) => o.ok)).toHaveLength(1);
        expect(new Set(optsL2.map((o) => o.l)).size).toBe(3);
      }

      if (item.statusId) {
        const optsL3 = buildGerbangOptions(item, 3);
        expect(optsL3).toHaveLength(3);
        expect(optsL3.filter((o) => o.ok)).toHaveLength(1);
      }
    }
  });
});
