import { describe, it, expect } from 'vitest';
import { mergeChapterColumns, normalizeChapterSlug } from './excelMergeUtils';

const makeExistingChapter = () => ({
  title: 'Mukadimah',
  titleArabic: 'مُقَدِّمَةٌ',
  chapterIndex: 1,
  fullTranslation: 'Terjemahan lama',
  quizData: [{ question: 'Soal lama?', options: ['A', 'B'], correctAnswer: 0 }],
  textData: [
    [
      {
        berharakat: 'قَالَ',
        gundul: 'قال',
        terjemahan: 'telah berkata (lama)',
        simbol_logat: 'ف:top-right',
        pegon_id: 'wus ngendiko',
        pegon: 'wus ngendiko',
        irab: 'فِعْلٌ مَاضٍ (lama)',
        kamus: 'kamus lama',
        pegon_su: 'pegon su lama',
        pegon_jv: 'pegon jv lama',
        tasykil: 'قَالَ',
        tasykil_options: ['قَالَ'],
      },
      {
        berharakat: 'زَيْدٌ',
        gundul: 'زيد',
        terjemahan: 'Zaid (lama)',
        simbol_logat: 'ف:top-right',
        pegon_id: 'sopo Zaid',
        pegon: 'sopo Zaid',
        irab: 'فَاعِلٌ مَرْفُوعٌ (lama)',
        kamus: '',
        pegon_su: '',
        pegon_jv: '',
        tasykil: '',
        tasykil_options: [],
      },
    ],
  ],
});

const makeIncomingParsed = () => ({
  title: 'Mukadimah',
  titleArabic: 'مُقَدِّمَةٌ',
  fullTranslation: '',
  textData: [
    [
      {
        berharakat: 'قَالَ',
        gundul: 'قَال',
        terjemahan: 'berkata (baru)',
        simbol_logat: '',
        pegon_id: 'ngendiko (baru)',
        pegon: 'ngendiko (baru)',
        irab: 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى الْفَتْحِ',
        erab_data: {
          wujuh: [{ id: 'w1', pilihan: { jenis: 'fiil_madhi', bina: 'fath' } }],
          activeWajhIndex: 0,
        },
        kamus: 'kamus baru',
        pegon_su: 'pegon su baru',
        pegon_jv: 'pegon jv baru',
        tasykil: 'قَالَ,قُلَ',
        tasykil_options: ['قَالَ', 'قُلَ'],
      },
      {
        berharakat: 'زَيْدٌ',
        gundul: 'زيد',
        terjemahan: 'Zaid (baru)',
        simbol_logat: 'ف:bottom-right',
        pegon_id: 'Zaid (baru)',
        pegon: 'Zaid (baru)',
        irab: 'فَاعِلٌ مَرْفُوعٌ بِالضَّمَّةِ',
        erab_data: {
          wujuh: [{ id: 'w1', pilihan: { jenis: 'isim_murab', kedudukan: 'fail', status: 'rafa', kategori: 'mufrad' } }],
          activeWajhIndex: 0,
        },
        kamus: 'nama orang',
        pegon_su: 'su baru',
        pegon_jv: 'jv baru',
        tasykil: '',
        tasykil_options: [],
      },
    ],
  ],
});

describe('excelMergeUtils', () => {
  it('hanya menimpa kolom yang dicentang dan mempertahankan kolom lain serta kuis/metadata', () => {
    const existing = makeExistingChapter();
    const incoming = makeIncomingParsed();

    const merged = mergeChapterColumns(existing, incoming, {
      J: true, // hanya timpa JSON Wizard
    });

    const w0 = merged.textData[0][0];
    const w1 = merged.textData[0][1];

    // Kolom J terisi + taxonomy diekstrak
    expect(w0.erab_data).toBeTruthy();
    expect(w1.erab_data?.wujuh?.[0]?.pilihan?.kedudukan).toBe('fail');
    expect(w1.irab_role).toBe('fail');

    // Kolom lain (A-I) tetap memakai data lama
    expect(w0.terjemahan).toBe('telah berkata (lama)');
    expect(w0.simbol_logat).toBe('ف:top-right');
    expect(w0.pegon_id).toBe('wus ngendiko');
    expect(w0.irab).toBe('فِعْلٌ مَاضٍ (lama)');
    expect(w0.kamus).toBe('kamus lama');
    expect(w0.pegon_su).toBe('pegon su lama');
    expect(w0.pegon_jv).toBe('pegon jv lama');
    expect(w0.tasykil_options).toEqual(['قَالَ']);

    // Metadata bab & kuis lama tetap terjaga
    expect(merged.chapterIndex).toBe(1);
    expect(merged.quizData).toHaveLength(1);
    expect(merged.fullTranslation).toBe('Terjemahan lama');
    expect(merged._mergeStats.isExactLengthMatch).toBe(true);
    expect(merged._mergeStats.matchedCount).toBe(2);
  });

  it('opsi fillEmptyOnly hanya mengisi data lama yang masih kosong', () => {
    const existing = makeExistingChapter();
    const incoming = makeIncomingParsed();

    const merged = mergeChapterColumns(
      existing,
      incoming,
      { G: true },
      { fillEmptyOnly: true }
    );

    // w0 sudah punya kamus lama -> tidak ditimpa
    expect(merged.textData[0][0].kamus).toBe('kamus lama');
    // w1 kamusnya kosong -> diisi kamus baru
    expect(merged.textData[0][1].kamus).toBe('nama orang');
  });

  it('tetap bisa mencocokkan kata saat jumlah kata berbeda dengan fallback gundul', () => {
    const existing = makeExistingChapter();
    const incoming = makeIncomingParsed();
    // Tambah kata ekstra di awal incoming
    incoming.textData[0].unshift({
      berharakat: 'ثُمَّ',
      gundul: 'ثم',
      terjemahan: 'kemudian',
      erab_data: { wujuh: [{ id: 'w1', pilihan: { jenis: 'harf' } }] },
    });

    const merged = mergeChapterColumns(existing, incoming, { B: true });
    expect(merged._mergeStats.isExactLengthMatch).toBe(false);
    expect(merged._mergeStats.matchedCount).toBe(2);
    expect(merged.textData[0][0].terjemahan).toBe('berkata (baru)');
    expect(merged.textData[0][1].terjemahan).toBe('Zaid (baru)');
  });

  it('normalizeChapterSlug menghasilkan slug yang konsisten', () => {
    expect(normalizeChapterSlug('Fardhu-Fardhu Wudhu!')).toBe('fardhu-fardhu-wudhu');
  });
});
