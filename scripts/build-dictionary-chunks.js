import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SQLITE_PATH = path.resolve('scripts/sources/4-kamus-sorogan-app.db');
const OUTPUT_DIR = path.resolve('public/dict');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Arabic normalization helper
export function normalizeArabic(text = '') {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '') // remove harakat, tatwil, quranic marks
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '') // keep only standard Arabic letters
    .trim();
}

// Extract root from meanings if in brackets [root]
function extractRoot(meanings = '') {
  const match = meanings.match(/\[\s*([\u0621-\u064A\s]+)\s*\]/);
  if (match && match[1]) {
    const rawRoot = match[1].trim();
    if (rawRoot.length >= 2 && rawRoot.length <= 10) {
      return normalizeArabic(rawRoot);
    }
  }
  return null;
}

// Map Arabic letter to standard ASCII / Unicode filename safe code
const ARABIC_LETTERS = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ',
  'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق',
  'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'
];

const LETTER_FILENAMES = {
  'ا': 'alif', 'ب': 'ba', 'ت': 'ta', 'ث': 'tsa', 'ج': 'jim',
  'ح': 'ha_pedas', 'خ': 'kha', 'د': 'dal', 'ذ': 'dzal', 'ر': 'ra',
  'ز': 'zai', 'س': 'sin', 'ش': 'syin', 'ص': 'shad', 'ض': 'dhad',
  'ط': 'tha', 'ظ': 'zha', 'ع': 'ain', 'غ': 'ghain', 'ف': 'fa',
  'ق': 'qaf', 'ك': 'kaf', 'ل': 'lam', 'م': 'mim', 'ن': 'nun',
  'ه': 'ha', 'و': 'waw', 'ي': 'ya'
};

console.log('📖 Membuka database SQLite:', SQLITE_PATH);
const db = new DatabaseSync(SQLITE_PATH);

const SOURCES = [
  { table: 'mujamul_wasith', code: 'wasith', name: 'المعجم الوسيط' },
  { table: 'mujamul_shihah', code: 'shihah', name: 'الصحاح للجوهري' },
  { table: 'mujamul_muhith', code: 'muhith', name: 'القاموس المحيط' },
  { table: 'lisanularab', code: 'lisan', name: 'لسان العرب' }
];

// Dictionary storage per letter: { [letter]: { [word_norm]: [ entries ] } }
const chunks = {};
for (const letter of ARABIC_LETTERS) {
  chunks[letter] = {};
}
chunks['_other'] = {};

// Root index: { [root_norm]: Set<word_norm> }
const rootsMap = new Map();

let totalProcessed = 0;

for (const src of SOURCES) {
  console.log(`\nMemproses tabel [${src.table}] (${src.name})...`);
  const rows = db.prepare(`SELECT id, word, meanings FROM "${src.table}"`).all();
  console.log(`  -> Membaca ${rows.length} entri...`);

  for (const row of rows) {
    totalProcessed++;
    const rawWord = (row.word || '').trim();
    if (!rawWord) continue;

    const norm = normalizeArabic(rawWord);
    if (!norm) continue;

    const firstChar = norm[0];
    const targetChunk = chunks[firstChar] || chunks['_other'];

    if (!targetChunk[norm]) {
      targetChunk[norm] = [];
    }

    const root = extractRoot(row.meanings);

    targetChunk[norm].push({
      d: src.code,       // dict code
      n: src.name,       // dict name
      w: rawWord,        // original word with harakat
      r: root || undefined, // root if found
      m: (row.meanings || '').trim() // meanings text
    });

    if (root) {
      if (!rootsMap.has(root)) rootsMap.set(root, new Set());
      rootsMap.get(root).add(norm);
    }
  }
}

console.log(`\nTotal entri diproses: ${totalProcessed}`);
console.log('Menyimpan file chunk ke folder:', OUTPUT_DIR);

let totalBytes = 0;
const summary = [];

for (const [letter, data] of Object.entries(chunks)) {
  const wordCount = Object.keys(data).length;
  if (wordCount === 0) continue;

  const filename = LETTER_FILENAMES[letter] || letter;
  const filePath = path.join(OUTPUT_DIR, `${filename}.json`);
  const jsonStr = JSON.stringify(data);
  fs.writeFileSync(filePath, jsonStr, 'utf-8');

  const sizeKb = (Buffer.byteLength(jsonStr, 'utf-8') / 1024).toFixed(1);
  totalBytes += Buffer.byteLength(jsonStr, 'utf-8');
  summary.push({ letter, filename: `${filename}.json`, wordCount, sizeKb: `${sizeKb} KB` });
}

// Generate letter index mapping for client
const indexMap = {};
for (const letter of ARABIC_LETTERS) {
  indexMap[letter] = LETTER_FILENAMES[letter];
}
fs.writeFileSync(path.join(OUTPUT_DIR, '_index.json'), JSON.stringify(indexMap, null, 2), 'utf-8');

// Generate roots index: root_norm -> array of unique word_norm
const rootsObj = {};
for (const [root, wordsSet] of rootsMap.entries()) {
  rootsObj[root] = Array.from(wordsSet);
}
const rootsJson = JSON.stringify(rootsObj);
fs.writeFileSync(path.join(OUTPUT_DIR, 'roots.json'), rootsJson, 'utf-8');
const rootsSizeKb = (Buffer.byteLength(rootsJson, 'utf-8') / 1024).toFixed(1);

console.table(summary);
console.log(`Indeks akar (roots.json): ${rootsMap.size} akar (${rootsSizeKb} KB)`);
console.log(`\n🎉 Selesai! Total ukuran seluruh file JSON: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
