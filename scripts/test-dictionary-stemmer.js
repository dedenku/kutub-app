import { lookupWord, extractArabicWords, isFunctionWord, normalizeArabic } from '../src/services/localDictionaryService.js';

const GOLD_SET = [
  { input: 'كَتَبَ', expected: ['كتب'] },
  { input: 'الْعَالَمِينَ', expected: ['عالم'] },
  { input: 'سَيِّدِنَا', expected: ['سيد'] },
  { input: 'وَصَلَّى', expected: ['صلي', 'صلى'] },
  { input: 'أُمُورِ', expected: ['امر'] },
  { input: 'نَسْتَعِينُ', expected: ['استعان', 'عون'] },
  { input: 'لِلْمُسْلِمِينَ', expected: ['مسلم', 'سلم'] },
  { input: 'وَبِالْمُسْلِمِينَ', expected: ['مسلم', 'سلم'] },
  { input: 'حَسَنَات', expected: ['حسنه', 'حسن'] },
  { input: 'كَتَبُوا', expected: ['كتب'] },
  { input: 'ذَهَبَتْ', expected: ['ذهب'] },
  { input: 'عَلَّمَنِي', expected: ['علم'] },
  { input: 'قَالَ', expected: ['قال', 'قول'] },
  { input: 'عُلَمَاء', expected: ['علم'] },
  { input: 'رَسَائِل', expected: ['رسل'] },
  { input: 'مَفْعُول', expected: ['فعل'] },
  { input: 'مسؤول', expected: ['سول', 'سال', 'مسؤول', 'مسئول'] },
  { input: 'ﷲ', expected: ['الله'] },
  { input: 'مَدَّ', expected: ['مد', 'مدد'] },
  { input: 'لِلطَّالِبِ', expected: ['طالب', 'طلب'] }
];

async function runTests() {
  console.log('=== Gold-Set Evaluation: Smart Stemmer & Scorer ===\n');

  let top1Pass = 0;
  let top3Pass = 0;
  let notFound = 0;

  for (const item of GOLD_SET) {
    const res = await lookupWord(item.input);
    const matched = res?.matchedWord;
    const alts = (res?.alternatives || []).map(a => a.form);
    const allHits = [matched, ...alts].filter(Boolean);

    const isTop1 = matched && item.expected.includes(matched);
    const isTop3 = allHits.some(h => item.expected.includes(h));

    if (!matched) notFound++;
    if (isTop1) top1Pass++;
    if (isTop3) top3Pass++;

    const status = isTop1 ? '✓ TOP-1' : isTop3 ? '~ TOP-3' : '✗ MISS';
    console.log(
      `${status} | ${item.input.padEnd(16)} -> match: ${(matched || 'null').padEnd(8)} | trail: [${(res?.trail || []).join('+')}] | alts: [${alts.join(', ')}]`
    );
  }

  console.log('\n=== Phrase Extraction & Function Word Filtering ===');
  const phrases = [
    { raw: 'عَلَى||سَيِّدِنَا', expectedDefault: 'سَيِّدِنَا' },
    { raw: 'فِي بَيَانِ، أَرْكَانِ «الإِسْلَامِ»؟', expectedDefault: 'بَيَانِ' },
    { raw: 'وَ {د:br}سَلَّمَ', expectedDefault: 'سَلَّمَ' }
  ];

  let phrasePass = 0;
  for (const p of phrases) {
    const words = extractArabicWords(p.raw);
    const picked = words.find(w => !isFunctionWord(w)) || words[0];
    const ok = normalizeArabic(picked) === normalizeArabic(p.expectedDefault);
    if (ok) phrasePass++;
    console.log(`${ok ? '✓' : '✗'} Phrase "${p.raw}" -> picked: "${picked}" (expected: "${p.expectedDefault}")`);
  }

  console.log('\n========================================');
  console.log(`Top-1 Accuracy : ${top1Pass}/${GOLD_SET.length} (${((top1Pass / GOLD_SET.length) * 100).toFixed(1)}%)`);
  console.log(`Top-3 Accuracy : ${top3Pass}/${GOLD_SET.length} (${((top3Pass / GOLD_SET.length) * 100).toFixed(1)}%)`);
  console.log(`Not Found      : ${notFound}/${GOLD_SET.length}`);
  console.log(`Phrase Default : ${phrasePass}/${phrases.length}`);
}

runTests();
