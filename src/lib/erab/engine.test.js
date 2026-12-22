import { describe, it, expect } from 'vitest';
import {
  resolveIrab,
  cleanArabicText,
  isGenericWajhLabel,
  getWajhDisplayLabel,
  formatMultiWujuhArab,
  resolveJumlahIrab,
} from './engine.js';
import { PRESET_WUJUH_POPULER } from './rules/wujuhPresets.js';

describe('erab engine', () => {
  it("resolveIrab untuk mubtada mufrad marfu' mengandung الضَّمَّةُ", () => {
    const res = resolveIrab(
      {
        jenis: 'isim_murab',
        kedudukan: 'mubtada',
        status: 'rafa',
        kategori: 'mufrad',
      },
      'زَيْدٌ'
    );
    expect(res.arabText).toContain('الضَّمَّةُ');
  });

  it('T3c: tabi basi tidak menimpa kedudukan non-tabi (mubtada)', () => {
    const res = resolveIrab(
      {
        jenis: 'isim_murab',
        kedudukan: 'mubtada',
        status: 'rafa',
        kategori: 'mufrad',
        tabi: { ada: true, tipe: 'naat', targetText: 'زَيْدٌ' },
      },
      'الْعِلْمُ'
    );
    expect(res.arabText).not.toContain('نَعْتٌ لِـ');
    expect(res.arabText).toContain('مُبْتَدَأٌ');
  });

  it('T3c: kedudukan tabi_marfu_naat tetap menghasilkan نَعْتٌ لِـ«زَيْدٌ»', () => {
    const res = resolveIrab(
      {
        jenis: 'isim_murab',
        kedudukan: 'tabi_marfu_naat',
        status: 'rafa',
        kategori: 'mufrad',
        tabi: { ada: true, tipe: 'naat', targetText: 'زَيْدٌ' },
      },
      'الْعَاقِلُ'
    );
    expect(res.arabText).toContain('نَعْتٌ لِـ«زَيْدٌ»');
  });

  it('T3c: preset istitsna_manfi_tam wajah 1 menghasilkan بَدَلٌ مِنْ «أَحَدٌ»', () => {
    const preset = PRESET_WUJUH_POPULER.find((p) => p.id === 'istitsna_manfi_tam');
    expect(preset).toBeDefined();
    const res = resolveIrab(preset.wujuh[0].pilihan, preset.kataTarget);
    expect(res.arabText).toContain('بَدَلٌ مِنْ «أَحَدٌ»');
  });

  it('T5: isGenericWajhLabel & getWajhDisplayLabel membedakan label generik vs bermakna', () => {
    expect(isGenericWajhLabel('الْوَجْهُ الْأَوَّلُ')).toBe(true);
    expect(isGenericWajhLabel('الْوَجْهُ الثَّانِي')).toBe(true);
    expect(isGenericWajhLabel('الْوَجْهُ 3')).toBe(true);
    expect(isGenericWajhLabel('الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)')).toBe(false);
    expect(getWajhDisplayLabel('الْوَجْهُ الثَّانِي (الِاسْتِثْنَاءُ)', 0)).toBe('الْوَجْهُ الْأَوَّلُ (الِاسْتِثْنَاءُ)');
  });

  it('T5: formatMultiWujuhArab mempertahankan label bermakna dan baris baru', () => {
    const out = formatMultiWujuhArab(
      [
        { label: 'الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)', catatan: 'عَلَى لُغَةِ تَمِيمٍ', arabText: 'بَدَلٌ مَرْفُوعٌ.' },
        { label: 'الْوَجْهُ الثَّانِي (الِاسْتِثْنَاءُ)', catatan: '', arabText: 'مُسْتَثْنًى مَنْصُوبٌ.' },
      ],
      'زَيْدٌ'
    );
    expect(out).toContain('الْبَدَلِيَّةُ');
    expect(out).toContain('الِاسْتِثْنَاءُ');
    expect(out.split('\n')).toHaveLength(3);
  });

  it('T5: cleanArabicText merapikan spasi satu baris tanpa merusak tanda baca', () => {
    expect(cleanArabicText('بَدَلٌ  مَرْفُوعٌ ،  أَوْ .')).toBe('بَدَلٌ مَرْفُوعٌ، أَوْ.');
  });

  it("T6: sababBinaMudhari mengikuti bina saat tidak diisi pemanggil", () => {
    const fathRes = resolveIrab({ jenis: 'fiil_mudhari_mabni', bina: 'fath', status: 'rafa' }, 'لَيَكْتُبَنَّ');
    expect(fathRes.arabText).toContain('نُونِ التَّوْكِيدِ');
    expect(fathRes.arabText).not.toContain('نُونِ النِّسْوَةِ');

    const sukunRes = resolveIrab({ jenis: 'fiil_mudhari_mabni', bina: 'sukun' }, 'يَكْتُبْنَ');
    expect(sukunRes.arabText).toContain('نُونِ النِّسْوَةِ');

    const customRes = resolveIrab(
      { jenis: 'fiil_mudhari_mabni', bina: 'fath', sababBinaMudhari: 'XYZ' },
      'لَيَكْتُبَنَّ'
    );
    expect(customRes.arabText).toContain('XYZ');
  });

  it('A9: taalluq mustaqarr mengikuti status/kedudukan dan resolveJumlahIrab tanpa spasi ganda', () => {
    const kanaRes = resolveIrab(
      {
        jenis: 'isim_murab',
        kedudukan: 'khabaru_kana',
        status: 'nashab',
        kategori: 'mufrad',
        taalluq: { ada: true, tipe: 'mustaqarr_khabar' },
      },
      'فِي الدَّارِ'
    );
    expect(kanaRes.arabText).toContain('نَصْبٍ خَبَرُ كَانَ');

    const naatRafaRes = resolveIrab(
      {
        jenis: 'isim_murab',
        kedudukan: 'tabi_marfu_naat',
        status: 'rafa',
        kategori: 'mufrad',
        taalluq: { ada: true, tipe: 'mustaqarr_shifat' },
      },
      'فِي الدَّارِ'
    );
    expect(naatRafaRes.arabText).toContain('فِي مَحَلِّ رَفْعٍ نَعْتٌ');

    const jumlahTabi = resolveJumlahIrab({
      tipeStruktur: 'filiyyah',
      kategoriMahall: 'laha_mahall',
      kedudukanId: 'tabiah_laha_mahall',
      customText: 'يَكْتُبُ',
    });
    const jejakMahall = jumlahTabi.jejak.find((j) => j.tahap.includes('Mahall'));
    expect(jejakMahall?.ar).not.toContain('  ');
    expect(jejakMahall?.ar).not.toMatch(/فِي مَحَلِّ\s+مَعْطُوفَةٌ/);
  });
});
