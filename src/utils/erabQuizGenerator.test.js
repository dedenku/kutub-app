import { describe, it, expect } from 'vitest';
import {
  analyzeLesson,
  generateErabQuiz,
  estimateAvailableQuestions,
  gradeAnswer,
  resolveErabQuizLanguage,
} from './erabQuizGenerator';
import { createSeededRng } from './shuffle';
import { getErabToLogatMap } from '../lib/erab/rules/logatMapping';
import { KEDUDUKAN_LIST } from '../lib/erab/rules/grammaticalData';

const sampleLesson = {
  text: [
    [
      {
        berharakat: 'قَرَأَ',
        gundul: 'قرأ',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'fiil_madhi',
                bina: 'fath',
                mustatir: { ada: true, tipe: 'fail', hukum: 'jawaz', dhamir: 'هُوَ' },
              },
            },
          ],
        },
      },
      {
        berharakat: 'زَيْدٌ',
        gundul: 'زيد',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'fail',
                status: 'rafa',
                kategori: 'mufrad',
              },
            },
          ],
        },
      },
      {
        berharakat: 'الْكِتَابَ',
        gundul: 'الكتاب',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'maful_bih',
                status: 'nashab',
                kategori: 'mufrad',
              },
            },
          ],
        },
      },
      {
        berharakat: 'الْمُفِيدَ',
        gundul: 'المفيد',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'tabi_manshub_naat',
                status: 'nashab',
                kategori: 'mufrad',
                tabi: { ada: true, tipe: 'naat', targetText: 'الْكِتَابَ' },
              },
            },
          ],
        },
      },
      {
        berharakat: 'فِي',
        gundul: 'في',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'harf',
                subJenis: 'harf_jar',
                bina: 'sukun',
              },
            },
          ],
        },
      },
      {
        berharakat: 'الْمَسْجِدِ',
        gundul: 'المسجد',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'mudhaf_ilaih',
                status: 'jar',
                kategori: 'mufrad',
                taalluq: { ada: true, tipe: 'mutaalliq_bil_fiil', targetText: 'قَرَأَ' },
              },
            },
          ],
        },
      },
      {
        berharakat: 'جَمِيلًا',
        gundul: 'جميلا',
        erab_data: {
          wujuh: [
            {
              id: 'wajh_1',
              catatan: 'sebagai hal',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'hal',
                status: 'nashab',
                kategori: 'mufrad',
              },
            },
            {
              id: 'wajh_2',
              catatan: 'sebagai badal',
              pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'tabi_manshub_badal',
                status: 'nashab',
                kategori: 'mufrad',
              },
            },
          ],
        },
      },
    ],
  ],
};

describe('erabQuizGenerator (Tahap 1 A1-A7)', () => {
  it('A1: taalluq memiliki format opsi seragam dan multi_wajh tidak membocorkan catatan di opsi', () => {
    const relQs = generateErabQuiz(sampleLesson, { level: 'advanced', subMode: 'relation', useGundul: true, isRandomOrder: false });
    const taalluqQ = relQs.find((q) => q.question.includes("ta'alluq"));
    expect(taalluqQ).toBeDefined();
    expect(taalluqQ.options.every((o) => o.includes('«') && o.includes('»'))).toBe(true);

    const multiQs = generateErabQuiz(sampleLesson, { level: 'advanced', subMode: 'multi_wajh', useGundul: true });
    expect(multiQs).toHaveLength(1);
    expect(multiQs[0].options.some((o) => o.includes('sebagai hal') || o.includes('sebagai badal'))).toBe(false);
  });

  it("A2: soal matbu' menyamakan mode gundul dan tidak menduplikasi kata target", () => {
    const relQs = generateErabQuiz(sampleLesson, { level: 'advanced', subMode: 'relation', useGundul: true, isRandomOrder: false });
    const tabiQ = relQs.find((q) => q.question.includes("matbu'"));
    expect(tabiQ).toBeDefined();
    expect(tabiQ.options[0]).toBe('الكتاب');
    const uniqueOpts = new Set(tabiQ.options);
    expect(uniqueOpts.size).toBe(tabiQ.options.length);
  });

  it('A3: pengecoh soal logat tidak memiliki simbol+posisi sama dengan jawaban benar', () => {
    const logatQs = generateErabQuiz(sampleLesson, { level: 'intermediate', subMode: 'logat', useGundul: true, isRandomOrder: false });
    expect(logatQs.length).toBeGreaterThan(0);
    for (const q of logatQs) {
      expect(new Set(q.options).size).toBe(q.options.length);
      if (q.logatBadge) {
        const erabLogatMap = getErabToLogatMap();
        for (const dist of q.options.slice(1)) {
          const matchedKed = KEDUDUKAN_LIST.find((k) => k.namaId === dist);
          const distLogat = matchedKed ? erabLogatMap[matchedKed.id] : null;
          if (distLogat) {
            const isSame = distLogat.symbol === q.logatBadge.symbol && distLogat.position === q.logatBadge.position;
            expect(isSame).toBe(false);
          }
        }
      }
    }
  });

  it('A5: estimateAvailableQuestions menghitung jumlah soal aktual yang bisa dibangun', () => {
    const countMulti = estimateAvailableQuestions(sampleLesson, { level: 'advanced', subMode: 'multi_wajh', useGundul: true });
    expect(countMulti).toBe(1);
    const qs = generateErabQuiz(sampleLesson, { level: 'advanced', subMode: 'multi_wajh', useGundul: true, limit: 10 });
    expect(qs).toHaveLength(countMulti);
  });

  it('A6: buildStatusQuestion isim tidak menyertakan Jazm, dan buildTandaQuestion isim tidak menyertakan tanda fiil', () => {
    const statusQs = generateErabQuiz(sampleLesson, { level: 'basic', subMode: 'status', useGundul: true, isRandomOrder: false });
    const isimStatusQ = statusQs.find((q) => q.question.includes('زيد') && q.question.includes("status i'rab"));
    expect(isimStatusQ).toBeDefined();
    expect(isimStatusQ.options.some((o) => o.includes('Jazm'))).toBe(false);

    const tandaQs = generateErabQuiz(sampleLesson, { level: 'basic', subMode: 'tanda', useGundul: true, isRandomOrder: false });
    expect(tandaQs.length).toBeGreaterThan(0);
    for (const q of tandaQs) {
      expect(q.options.some((o) => o.includes("Af'alul Khamsah") || o.includes('ثُبُوتُ النُّونِ'))).toBe(false);
    }
  });

  it('A7: kata multi-wajh tidak muncul pada soal berjawaban tunggal (Dasar & Menengah)', () => {
    const basicQs = generateErabQuiz(sampleLesson, { level: 'basic', subMode: 'mixed', useGundul: true, limit: 50 });
    const interQs = generateErabQuiz(sampleLesson, { level: 'intermediate', subMode: 'mixed', useGundul: true, limit: 50 });
    expect(basicQs.some((q) => q.question.includes('جميلا'))).toBe(false);
    expect(interQs.some((q) => q.question.includes('جميلا'))).toBe(false);
  });

  it('Tahap 3: analyzeLesson, seeded rng, gradeAnswer, dan deduplikasi bekerja konsisten', () => {
    const analysis = analyzeLesson(sampleLesson, { useGundul: true });
    expect(analysis.erabWordCount).toBe(7);
    expect(analysis.advancedCapabilities.multiWujuhCount).toBe(1);

    const qsA = generateErabQuiz(sampleLesson, {
      level: 'basic',
      subMode: 'mixed',
      useGundul: true,
      analysis,
      rng: createSeededRng(42),
      sessionNonce: 't1',
    });
    const qsB = generateErabQuiz(sampleLesson, {
      level: 'basic',
      subMode: 'mixed',
      useGundul: true,
      analysis,
      rng: createSeededRng(42),
      sessionNonce: 't1',
    });
    expect(qsA).toEqual(qsB);
    expect(qsA[0].concept).toBe(qsA[0].type);
    expect(Array.isArray(qsA[0].optionItems)).toBe(true);

    const correctOpt = qsA[0].optionItems.find((o) => o.isCorrect);
    expect(gradeAnswer(qsA[0], correctOpt).isCorrect).toBe(true);
    expect(gradeAnswer(qsA[0], qsA[0].options[0]).score).toBe(1);
    expect(gradeAnswer(qsA[0], '__SALAH__').isCorrect).toBe(false);
  });

  it('Paket 4A: stratifikasi memunculkan variasi kedudukan & weakWords diprioritaskan', () => {
    const skewedLesson = {
      text: [
        [
          {
            berharakat: 'زَيْدٌ',
            gundul: 'زيد',
            erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'fail', status: 'rafa', kategori: 'mufrad' } }] },
          },
          {
            berharakat: 'عَمْرٍو',
            gundul: 'عمرو',
            erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', status: 'jar', kategori: 'mufrad' } }] },
          },
          {
            berharakat: 'بَكْرٍ',
            gundul: 'بكر',
            erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', status: 'jar', kategori: 'mufrad' } }] },
          },
          {
            berharakat: 'خَالِدٍ',
            gundul: 'خالد',
            erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', status: 'jar', kategori: 'mufrad' } }] },
          },
        ],
      ],
    };

    const weakOnlyQs = generateErabQuiz(skewedLesson, {
      level: 'basic',
      subMode: 'jenis',
      useGundul: true,
      weakWords: new Set(['خالد']),
      weakOnly: true,
      rng: createSeededRng(7),
    });
    expect(weakOnlyQs).toHaveLength(1);
    expect(weakOnlyQs[0].question).toContain('خالد');

    const kedQs = generateErabQuiz(skewedLesson, {
      level: 'intermediate',
      subMode: 'kedudukan',
      useGundul: true,
      limit: 2,
      rng: createSeededRng(11),
    });
    expect(kedQs).toHaveLength(2);
    // Pastikan dua kedudukan berbeda (fail & mudhaf_ilaih) terwakili dalam 2 soal pertama
    expect(new Set(kedQs.map((q) => q.options[0])).size).toBe(2);
  });

  it('Paket 4B: error_spotting, level jumlah dengan targetRange, dan metadata petunjuk bekerja', () => {
    const errQs = generateErabQuiz(sampleLesson, {
      level: 'advanced',
      subMode: 'error_spotting',
      useGundul: true,
      rng: createSeededRng(15),
    });
    expect(errQs.length).toBeGreaterThan(0);
    expect(errQs[0].type).toBe('error_spotting');
    expect(errQs[0].options).toHaveLength(4);
    expect(errQs[0].options.some((opt) => String(opt).includes('undefined'))).toBe(false);
    expect(Array.isArray(errQs[0].hints)).toBe(true);
    expect(errQs[0].hints.some((h) => h.label === 'Jenis Kata' || h.label === 'Kedudukan')).toBe(false);

    const jumlahLesson = {
      text: [
        [
          { berharakat: 'زَيْدٌ', gundul: 'زيد' },
          { berharakat: 'يَقْرَأُ', gundul: 'يقرا' },
          { berharakat: 'الْكِتَابَ', gundul: 'الكتاب' },
        ],
      ],
      jumlahList: [
        {
          pIndex: 0,
          startTokenIdx: 1,
          endTokenIdx: 2,
          tipeStruktur: 'filiyyah',
          kategoriMahall: 'laha_mahall',
          kedudukanId: 'khabar_mubtada',
        },
      ],
    };

    const jAnalysis = analyzeLesson(jumlahLesson, { useGundul: true });
    expect(jAnalysis.jumlahCount).toBe(1);

    const jQs = generateErabQuiz(jumlahLesson, {
      level: 'jumlah',
      subMode: 'jumlah_kedudukan',
      useGundul: true,
      analysis: jAnalysis,
      rng: createSeededRng(9),
    });
    expect(jQs).toHaveLength(1);
    expect(jQs[0].type).toBe('jumlah_kedudukan');
    expect(jQs[0].targetRange).toEqual([1, 2]);
    expect(jQs[0].explanationAr).toContain('خَبَرُ الْمُبْتَدَأِ');
  });

  it('Mode Arab penuh & kebijakan bahasa per level (advanced default ar_only)', () => {
    expect(resolveErabQuizLanguage({}, 'advanced', 'id')).toBe('ar');
    expect(resolveErabQuizLanguage({}, 'basic', 'id')).toBe('id');
    expect(resolveErabQuizLanguage({ erabLanguagePolicy: { basic: 'ar_only' } }, 'basic', 'id')).toBe('ar');
    expect(resolveErabQuizLanguage({ erabLanguagePolicy: { advanced: 'choice' } }, 'advanced', 'id')).toBe('id');

    const arBasicQs = generateErabQuiz(sampleLesson, {
      level: 'basic',
      subMode: 'jenis',
      useGundul: true,
      language: 'ar',
      rng: createSeededRng(21),
    });
    expect(arBasicQs.length).toBeGreaterThan(0);
    expect(arBasicQs[0].questionLang).toBe('ar');
    expect(arBasicQs[0].question).toContain('مَا نَوْعُ');
    expect(arBasicQs[0].explanation).toBe('');
    expect(arBasicQs[0].explanationAr).toBeTruthy();

    const arErrQs = generateErabQuiz(sampleLesson, {
      level: 'advanced',
      subMode: 'error_spotting',
      useGundul: true,
      language: 'ar',
      rng: createSeededRng(22),
    });
    expect(arErrQs.length).toBeGreaterThan(0);
    expect(arErrQs[0].questionLang).toBe('ar');
    expect(arErrQs[0].question).toContain('خَاطِئَةٌ');
    expect(arErrQs[0].options.some((opt) => String(opt).includes('undefined'))).toBe(false);
  });
});
