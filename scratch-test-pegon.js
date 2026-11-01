import fs from 'fs';

const wordFile = fs.readFileSync('src/components/learning/Word.jsx', 'utf8');

// Ekstrak fungsi-fungsi dari Word.jsx
const attachPegonSymbolsStr = wordFile.substring(
  wordFile.indexOf('export const attachPegonSymbols'),
  wordFile.indexOf('const parsePegonTokens')
);
const parsePegonTokensStr = wordFile.substring(
  wordFile.indexOf('const parsePegonTokens'),
  wordFile.indexOf('const renderPegonFormattedText')
);

// Evaluasi fungsi
const fnCode = `
const attachPegonSymbols = ${attachPegonSymbolsStr.replace('export const attachPegonSymbols = ', '')}
const parsePegonTokens = ${parsePegonTokensStr.replace('const parsePegonTokens = ', '')}
return { attachPegonSymbols, parsePegonTokens };
`;

const { attachPegonSymbols, parsePegonTokens } = new Function(fnCode)();

const testText = '[ادافون إيني إياله]';
console.log('--- Test direct parsePegonTokens ---');
console.log(parsePegonTokens(testText));

// Sekarang simulasi Word.jsx useLayoutEffect lines wrapping:
console.log('\n--- Test Line Wrapping in Word.jsx ---');
const bonded = attachPegonSymbols(testText);
const hideBrackets = true;
const displayableText = (hideBrackets ? bonded.replace(/\[|\]/g, '') : bonded);

console.log('bonded:', bonded);
console.log('displayableText:', displayableText);

const words = displayableText.split(' ');
console.log('words count:', words.length, words);

// Simulasi: jika lebar kata membungkus per baris
// Misal lines = ['ادافون', 'إيني', 'إياله']
const lines = ['ادافون', 'إيني', 'إياله'];

const originalWords = bonded.split(' ');
console.log('originalWords:', originalWords);

let originalLines = [];
let wordIndex = 0;

lines.forEach(line => {
  let lineWordCount = line.split(' ').length;
  let lineOriginalWords = originalWords.slice(wordIndex, wordIndex + lineWordCount);
  wordIndex += lineWordCount;
  originalLines.push(lineOriginalWords.join(' '));
});

console.log('originalLines:', originalLines);

originalLines.forEach((line, idx) => {
  console.log(`\nTokens for line ${idx} ("${line}"):`);
  console.log(parsePegonTokens(line));
});
