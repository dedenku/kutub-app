import { describe, it, expect } from 'vitest';
import { normalizeArcadeSentences } from './arcadeQuestionService';
import { DEFAULT_ARCADE_SENTENCES } from '../utils/gerbangIrabAdapter';

describe('arcadeQuestionService.normalizeArcadeSentences', () => {
  it('fallback ke DEFAULT_ARCADE_SENTENCES jika input bukan array atau kosong', () => {
    expect(normalizeArcadeSentences(null)).toEqual(DEFAULT_ARCADE_SENTENCES);
    expect(normalizeArcadeSentences([])).toEqual(DEFAULT_ARCADE_SENTENCES);
    expect(normalizeArcadeSentences([{}])).toEqual(DEFAULT_ARCADE_SENTENCES);
  });

  it('menormalisasi kalimat string menjadi array words dan menyaring target wordIdx di luar batas', () => {
    const result = normalizeArcadeSentences([
      {
        id: 'custom-1',
        source: 'manual',
        isActive: false,
        sentence: 'ذَهَبَ زَيْدٌ',
        targets: [
          { wordIdx: 0, jenis: 'fiil', explanation: 'Kata kerja lampau', explanationAr: 'فعل ماض' },
          { wordIdx: 5, jenis: 'isim', explanation: 'Out of bounds' },
          { wordIdx: 1, jenis: null },
        ],
      },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'custom-1',
      source: 'manual',
      isActive: false,
      words: ['ذَهَبَ', 'زَيْدٌ'],
      targets: [
        {
          wordIdx: 0,
          jenis: 'fiil',
          kedudukan: null,
          status: null,
          explanation: 'Kata kerja lampau',
          explanationAr: 'فعل ماض',
        },
      ],
    });
  });

  it('mengonversi kalimat berformat Kolom J (erab_data) secara otomatis', () => {
    const result = normalizeArcadeSentences([
      {
        id: 'kolomj-1',
        words: [
          { berharakat: 'ذَهَبَ', erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'fiil_madhi', bina: 'fath' } }] } },
          { berharakat: 'زَيْدٌ', erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'fail', status: 'rafa', kategori: 'mufrad' } }] } },
        ],
      },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].words).toEqual(['ذَهَبَ', 'زَيْدٌ']);
    expect(result[0].targets).toHaveLength(2);
    expect(result[0].targets[1].kedudukan).toBe('fail');
    expect(result[0].targets[1].explanationAr).toBeTruthy();
  });
});
