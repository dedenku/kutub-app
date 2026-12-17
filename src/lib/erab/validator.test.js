import { describe, it, expect } from 'vitest';
import { detectMorphologicalHints } from './validator.js';

describe('validator detectMorphologicalHints (T2)', () => {
  it('tidak mendeteksi الْإِنْسَانِ sebagai mutsanna', () => {
    const res = detectMorphologicalHints('الْإِنْسَانِ');
    expect(res?.kategori).not.toBe('mutsanna');
  });

  it('tidak mendeteksi أَصْوَاتٌ sebagai jamak_muannats_salim', () => {
    const res = detectMorphologicalHints('أَصْوَاتٌ');
    expect(res?.kategori).not.toBe('jamak_muannats_salim');
  });

  it.each(['هَذَا', 'لَنَا', 'يَكْتُبُونَ'])('mengembalikan null untuk %s', (word) => {
    expect(detectMorphologicalHints(word)).toBeNull();
  });

  it('mendeteksi قَاضٍ sebagai manqush', () => {
    expect(detectMorphologicalHints('قَاضٍ')?.kategori).toBe('manqush');
  });

  it.each([
    ['الْمُسْلِمُونَ', 'jamak_mudzakkar_salim'],
    ['الْمُسْلِمِينَ', 'jamak_mudzakkar_salim'],
    ['الطَّالِبَانِ', 'mutsanna'],
    ['الْكِتَابَيْنِ', 'mutsanna'],
    ['مُسْلِمَاتٌ', 'jamak_muannats_salim'],
    ['الْفَتَى', 'maqshur'],
    ['الْقَاضِي', 'manqush'],
  ])('tetap mendeteksi %s sebagai %s', (word, expectedKategori) => {
    expect(detectMorphologicalHints(word)?.kategori).toBe(expectedKategori);
  });

  it.each(['كِتَابٌ', 'رَجُلٌ'])('tetap mengembalikan null untuk %s', (word) => {
    expect(detectMorphologicalHints(word)).toBeNull();
  });
});
