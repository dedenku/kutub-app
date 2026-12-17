import { describe, it, expect } from 'vitest';
import {
  DEFAULTS_BY_JENIS,
  nextKedudukanOnStatusChange,
  getBinaOptions,
  getPrimaryPilihan,
} from './wizardHelpers.js';
import {
  KEDUDUKAN_LIST,
  BINA_OPTIONS_BY_JENIS,
} from './rules/grammaticalData.js';

describe('wizardHelpers (T3)', () => {
  const validIds = new Set(KEDUDUKAN_LIST.map((k) => k.id));

  it.each([
    ['tabi_marfu_naat', 'nashab', 'tabi_manshub_naat'],
    ['tabi_marfu_badal', 'jar', 'tabi_majrur_badal'],
    ['tabi_manshub_athaf', 'rafa', 'tabi_marfu_athaf'],
    ['tabi_marfu_taukid', 'nashab', 'tabi_manshub_taukid'],
    ['mudhari_tajarrud', 'jazm', 'mudhari_majzum'],
    ['mubtada', 'nashab', 'mubtada'],
  ])('nextKedudukanOnStatusChange(%s, %s) -> %s', (ked, status, expected) => {
    const result = nextKedudukanOnStatusChange(ked, status);
    expect(result).toBe(expected);
    expect(validIds.has(result)).toBe(true);
  });

  it('bina default pada DEFAULTS_BY_JENIS selalu ada dalam opsi BINA_OPTIONS_BY_JENIS', () => {
    for (const [jenis, allowedIds] of Object.entries(BINA_OPTIONS_BY_JENIS)) {
      const def = DEFAULTS_BY_JENIS[jenis];
      expect(def).toBeDefined();
      const options = getBinaOptions(jenis);
      expect(options.map((o) => o.id)).toEqual(expect.arrayContaining(allowedIds));
      expect(options.some((o) => o.id === def.bina)).toBe(true);
    }
  });

  it('T7: getPrimaryPilihan memilih segmen utama untuk kata bersegmen', () => {
    const unsegmented = { isSegmented: false, pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada' } };
    expect(getPrimaryPilihan(unsegmented)).toEqual({ jenis: 'isim_murab', kedudukan: 'mubtada' });

    const jarMajrur = {
      isSegmented: true,
      segments: [
        { pilihan: { jenis: 'harf', subJenis: 'harf_jar' } },
        { pilihan: { jenis: 'isim_murab', kedudukan: 'majrur_bil_harf', status: 'jar' } },
      ],
    };
    expect(getPrimaryPilihan(jarMajrur)).toEqual({ jenis: 'isim_murab', kedudukan: 'majrur_bil_harf', status: 'jar' });

    const fiilFail = {
      isSegmented: true,
      segments: [
        { pilihan: { jenis: 'fiil_madhi', bina: 'sukun' } },
        { pilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', kedudukan: 'fail' } },
      ],
    };
    expect(getPrimaryPilihan(fiilFail)).toEqual({ jenis: 'fiil_madhi', bina: 'sukun' });

    const allHarf = {
      isSegmented: true,
      segments: [
        { pilihan: { jenis: 'harf', subJenis: 'harf_athaf' } },
        { pilihan: { jenis: 'harf', subJenis: 'harf_nafy' } },
      ],
    };
    expect(getPrimaryPilihan(allHarf)).toEqual({ jenis: 'harf', subJenis: 'harf_athaf' });
  });
});
