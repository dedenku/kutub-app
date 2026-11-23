/**
 * Test Runner untuk modul pegonLayout.js
 * Sesuai Fase 2 pada docs/plans/perbaikan.md
 */

import {
  stripArabicMarkup,
  getPegonAngle,
  toFrame,
  assignGroups,
  solveInternal,
  calcExternalMargin
} from '../src/utils/pegonLayout.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

console.log('--- 1. Testing stripArabicMarkup ---');
assert(stripArabicMarkup('{ج:br}أُمُورِ') === 'أُمُورِ', 'Strips {ج:br} from word');
assert(stripArabicMarkup('وَ [نف:br]لَا') === 'وَ لَا', 'Strips [نف:br] and cleans space');
assert(stripArabicMarkup('<sup>م</sup>عَلَى') === 'عَلَى', 'Strips <sup> tag');
assert(stripArabicMarkup('عَلَى') === 'عَلَى', 'Keeps clean text untouched');

console.log('\n--- 2. Testing getPegonAngle & toFrame ---');
const angleRad = getPegonAngle({ pegonAngle: 35 });
assert(Math.abs(angleRad - 35 * Math.PI / 180) < 1e-6, 'Normalizes 35 deg correctly');
const frame0 = toFrame(0, angleRad);
assert(frame0.right === 0 && frame0.top === 0, 'toFrame(0) is (0, 0)');
const frame30 = toFrame(30, angleRad);
assert(Math.abs(frame30.right - 30 * Math.cos(angleRad)) < 1e-6, 'toFrame(30).right correct');
assert(Math.abs(frame30.top - (-30 * Math.sin(angleRad))) < 1e-6, 'toFrame(30).top correct');

console.log('\n--- 3. Testing assignGroups ---');
const g1 = assignGroups(['عَلَى', 'أُمُورِ'], ['atas', 'urusan']);
assert(g1.length === 2, '1:1 mapping returns 2 groups');
assert(g1[0].subWords[0] === 'عَلَى' && g1[0].segmentIndices[0] === 0, 'Group 0 pairs correctly');

const g2 = assignGroups(['وَ', 'لَا', 'حَوْلَ'], ['dan', 'tidak ada daya']);
assert(g2.length === 2, '3 subwords to 2 segments returns 2 groups');
assert(g2[0].subWords.join(' ') === 'وَ', 'First group has first subword');
assert(g2[1].subWords.join(' ') === 'لَا حَوْلَ', 'Excess subwords combined into last group');

const g3 = assignGroups(['وَصَحْبِهِ'], ['dan', 'sahabatnya']);
assert(g3.length === 1, '1 subword to 2 segments returns 1 group');
assert(g3[0].segmentIndices.length === 2, 'Single subword receives both segment indices as lines');

console.log('\n--- 4. Testing solveInternal (Hybrid Solver) ---');
const P = 31; // pitch approx 18 / sin(35)
const res1 = solveInternal([
  { width: 38, lines: 1 }, // عَلَى (wide word)
  { width: 45, lines: 1 }  // أُمُورِ
], { P, eps: 1, g0: 6, maxShiftRatio: 0.5 });

assert(res1.slots[1].gap === 6, 'Wide word needs only natural space 6px (no bloated gap)');
assert(res1.slots[1].anchor >= res1.slots[0].anchor + (P + 1), 'Slot 1 anchor satisfies pitch requirement');

const res2 = solveInternal([
  { width: 14, lines: 1 }, // وَ (narrow word)
  { width: 40, lines: 1 }  // صَلَّى
], { P, eps: 1, g0: 6, maxShiftRatio: 0 });

// For narrow word with maxShiftRatio = 0 (Opsi 2):
// deficit = (31+1) - (14+6) = 32 - 20 = 12.
// Shift is 0, so gap absorbs the entire deficit: gap = 6 + 12 = 18px!
// Pegon head aligns 100% to the right edge of the second word without shifting inside!
assert(res2.slots[1].gap === 18, 'Opsi 2: Narrow word expands Arabic gap (18px) to satisfy pitch');
assert(res2.slots[1].shift === 0, 'Opsi 2: Shift is 0 so pegon head starts exactly at word right edge');
assert(res2.slots[1].anchor >= res2.slots[0].anchor + (P + 1), 'Anchor distance is strictly >= pitch');

// Test Opsi 1 (maxShiftRatio: 0.5)
const res2_opt1 = solveInternal([
  { width: 14, lines: 1 },
  { width: 40, lines: 1 }
], { P, eps: 1, g0: 6, maxShiftRatio: 0.5 });
assert(res2_opt1.slots[1].gap === 6, 'Opsi 1: Gap remains 6px via shift absorption');
assert(res2_opt1.slots[1].shift === 12, 'Opsi 1: Shift absorbs deficit');

console.log('\n--- 5. Testing calcExternalMargin ---');
// Word with multi-line pegon extending past arabic text
const extMargin1 = calcExternalMargin({
  tail: 85,
  pitch: 32,
  arabicWidth: 60,
  padX: 8,
  wordSpacingPx: 8,
  nextHasPegon: true,
  clearanceBuffer: 8
});
// requiredNextAnchor = 85 + (32 + 8) = 125.
// naturalNextAnchor = 60 + 8 + 8 = 76.
// extra = 125 - 76 = 49.
assert(extMargin1 === 49, 'Calculates precise clearance for overflowing pegon');

// Word with short pegon that does not overflow
const extMargin2 = calcExternalMargin({
  tail: 20,
  pitch: 32,
  arabicWidth: 50,
  padX: 8,
  wordSpacingPx: 8,
  nextHasPegon: true,
  clearanceBuffer: 8
});
// requiredNextAnchor = 20 + 40 = 60.
// naturalNextAnchor = 50 + 8 + 8 = 66.
// extra = 0!
assert(extMargin2 === 0, 'No extra margin when standard spacing already provides clearance');

console.log(`\n========================================`);
console.log(`Tests finished: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
