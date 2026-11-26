import fs from 'node:fs';
import path from 'node:path';

// 5 Frasa pasti chip amber
const CHIP_WORDS = ['(ج)', 'والجمع', 'وَالْجَمْعُ', 'والمصدر', 'المصدر', 'ويقال', 'يقال'];
const CHIP_REGEX = new RegExp(
  `((?:^|(?<=[\\s،.؛:]))(?:${CHIP_WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=[\\s،.؛:]|$))`,
  'g'
);

/**
 * Tokenisasi potongan teks menjadi token bertipe
 */
function tokenizeLineText(text, dictCode, isStartOfEntry = false) {
  if (!text) return [];

  const tokens = [];
  let remaining = text;

  // Level 1 Wasith: Kata dalam kurung di awal baris ^\(...\)
  if (dictCode === 'wasith') {
    const lemmaMatch = remaining.match(/^\s*(\([^)]+\))/);
    if (lemmaMatch) {
      tokens.push({ type: 'lemma', text: lemmaMatch[1] });
      remaining = remaining.slice(lemmaMatch[0].length);
    }
  }

  let lastIndex = 0;
  let match;

  CHIP_REGEX.lastIndex = 0;
  while ((match = CHIP_REGEX.exec(remaining)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', text: remaining.slice(lastIndex, match.index) });
    }

    tokens.push({ type: 'chip', text: match[0] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < remaining.length) {
    tokens.push({ type: 'text', text: remaining.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Fungsi murni pemformat teks leksikon
 */
export function formatMeaning(dictCode, rawText) {
  if (!rawText) return [];

  // Prinsip pengaman: Cek keseimbangan kurung [[ dan ]]
  const openNotes = (rawText.match(/\[\[/g) || []).length;
  const closeNotes = (rawText.match(/\]\]/g) || []).length;
  if (openNotes !== closeNotes) {
    // Gagal keseimbangan -> Tampil polos 100%
    return [{ tokens: [{ type: 'text', text: rawText }] }];
  }

  try {
    let lines = [];

    if (dictCode === 'wasith') {
      // Wasith: Pisah di <br> atau \n
      const rawLines = rawText.split(/<br\s*\/?>|\n/gi);
      lines = rawLines
        .map(l => l.trim())
        .filter(Boolean)
        .map((lineText, idx) => ({
          tokens: tokenizeLineText(lineText, 'wasith', idx === 0)
        }));
    } else if (dictCode === 'muhith') {
      // Muhith: Pisah di .-: dan :-
      const rawLines = rawText.split(/\s*(?:\.-:|:-)\s*|\n/g);
      lines = rawLines
        .map(l => l.trim())
        .filter(Boolean)
        .map(lineText => ({
          tokens: [{ type: 'text', text: lineText }] // Teks isi di Muhith tetap polos
        }));
    } else if (dictCode === 'shihah' || dictCode === 'lisan') {
      // Shihah & Lisan: Pisah di | kecuali di dalam [[ ]]
      const notePlaceholders = [];
      const protectedText = rawText.replace(/\[\[[\s\S]*?\]\]/g, (match) => {
        notePlaceholders.push(match);
        return `___NOTE_${notePlaceholders.length - 1}___`;
      });

      const rawLines = protectedText.split(/\||\n/);

      lines = rawLines
        .map(l => l.trim())
        .filter(Boolean)
        .map(lineText => {
          // Kembalikan placeholder [[ ]] sebagai token note
          const lineTokens = [];
          const noteSplitRegex = /___NOTE_(\d+)___/g;
          let lastIdx = 0;
          let nMatch;

          while ((nMatch = noteSplitRegex.exec(lineText)) !== null) {
            if (nMatch.index > lastIdx) {
              const normalChunk = lineText.slice(lastIdx, nMatch.index);
              lineTokens.push(...tokenizeLineText(normalChunk, dictCode));
            }

            const noteIdx = parseInt(nMatch[1], 10);
            lineTokens.push({ type: 'note', text: notePlaceholders[noteIdx] });
            lastIdx = nMatch.index + nMatch[0].length;
          }

          if (lastIdx < lineText.length) {
            const normalChunk = lineText.slice(lastIdx);
            lineTokens.push(...tokenizeLineText(normalChunk, dictCode));
          }

          return { tokens: lineTokens };
        });
    } else {
      lines = [{ tokens: [{ type: 'text', text: rawText }] }];
    }

    return lines.length > 0 ? lines : [{ tokens: [{ type: 'text', text: rawText }] }];
  } catch (err) {
    // Prinsip pengaman: Gagal = tampil polos persis
    return [{ tokens: [{ type: 'text', text: rawText }] }];
  }
}

// ==========================================
// Uji Invarian Otomatis pada public/dict/ain.json
// ==========================================
console.log('🧪 Memulai Uji Invarian pada public/dict/ain.json...');
const ainPath = path.resolve('public/dict/ain.json');
const ainData = JSON.parse(fs.readFileSync(ainPath, 'utf-8'));

let totalEntries = 0;
let passedEntries = 0;

for (const [word, entries] of Object.entries(ainData)) {
  for (const entry of entries) {
    totalEntries++;
    const raw = entry.m;
    const formatted = formatMeaning(entry.d, raw);

    const formattedTextCombined = formatted
      .map(line => line.tokens.map(t => t.text).join(''))
      .join('')
      .replace(/\s+/g, '');

    // Normalisasi raw dengan memproteksi [[ ]] sebelum menghapus pemisah delimiter
    const ph = [];
    const protectedRaw = raw.replace(/\[\[[\s\S]*?\]\]/g, (m) => {
      ph.push(m);
      return `__P_${ph.length - 1}__`;
    });

    let cleanedRaw = protectedRaw
      .replace(/<br\s*\/?>/gi, '')
      .replace(/\|/g, '')
      .replace(/\.-:/g, '')
      .replace(/:-/g, '');

    cleanedRaw = cleanedRaw.replace(/__P_(\d+)__/g, (_, idx) => ph[parseInt(idx, 10)]);
    const rawNormalized = cleanedRaw.replace(/\s+/g, '');

    if (formattedTextCombined === rawNormalized) {
      passedEntries++;
    } else {
      console.error(`❌ Gagal invarian pada kata [${word}] (dict: ${entry.d}):`);
      console.error('Raw normalized (preview 100):', rawNormalized.slice(0, 100));
      console.error('Formatted combined (preview 100):', formattedTextCombined.slice(0, 100));
      process.exit(1);
    }
  }
}

console.log(`\n✅ HASIL UJI INVARIAN:`);
console.log(`Total entri diuji: ${totalEntries}`);
console.log(`Lolos invarian 100%: ${passedEntries}/${totalEntries} (${((passedEntries/totalEntries)*100).toFixed(2)}%)`);
console.log(`Teks asli terbukti 100% UTUH tanpa ada teks yang terpotong, hilang, atau berubah!`);
