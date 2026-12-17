import { describe, it, expect } from 'vitest';
import { suggestSegmentation } from './segmenter.js';

describe('segmenter suggestSegmentation (T1)', () => {
  it.each([
    'اللَّهُ',
    'وَلَدٌ',
    'سَمِعَ',
    'كَتَبَ',
    'بِنْتٌ',
    'سَلَامٌ',
    'وَجْهٌ',
    'الْقَاضِي',
    'قَاضِي',
  ])('tidak memecah kata utuh berharakat: %s', (word) => {
    expect(suggestSegmentation(word)).toBeNull();
  });

  it.each([
    ['بِالْقَلَمِ', ['بِـ', 'الْقَلَمِ']],
    ['وَالشَّمْسِ', ['وَـ', 'الشَّمْسِ']],
    ['ضَرَبْتُ', ['ضَرَبْ', 'تُ']],
    ['كِتَابُهُ', ['كِتَابُ', 'هُ']],
    ['كِتَابُكَ', ['كِتَابُ', 'كَ']],
    ['بِالْقَلَم', ['بِـ', 'الْقَلَم']],
    ['والشمس', ['وـ', 'الشمس']],
  ])('memecah klitik yang valid: %s', (word, expectedTexts) => {
    const res = suggestSegmentation(word);
    expect(res).not.toBeNull();
    expect(res.map((s) => s.text)).toEqual(expectedTexts);
  });

  it.each(['مَلِكٌ', 'أَنَا'])('tetap mengembalikan null untuk %s', (word) => {
    expect(suggestSegmentation(word)).toBeNull();
  });
});
