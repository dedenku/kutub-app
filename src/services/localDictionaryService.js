/**
 * localDictionaryService.js
 * Service pencarian kamus Arab-Arab lokal (Zero-Supabase) berbasis chunk per huruf hijaiyah.
 * Data di-load on-demand via fetch('/dict/[huruf].json') dan di-cache dalam memory.
 */

const LETTER_FILENAMES = {
  'ا': 'alif', 'ب': 'ba', 'ت': 'ta', 'ث': 'tsa', 'ج': 'jim',
  'ح': 'ha_pedas', 'خ': 'kha', 'د': 'dal', 'ذ': 'dzal', 'ر': 'ra',
  'ز': 'zai', 'س': 'sin', 'ش': 'syin', 'ص': 'shad', 'ض': 'dhad',
  'ط': 'tha', 'ظ': 'zha', 'ع': 'ain', 'غ': 'ghain', 'ف': 'fa',
  'ق': 'qaf', 'ك': 'kaf', 'ل': 'lam', 'م': 'mim', 'ن': 'nun',
  'ه': 'ha', 'و': 'waw', 'ي': 'ya'
};

// In-memory cache: Map<letter, chunkData>
const chunkCache = new Map();

/**
 * Membersihkan markup simbol logat internal ({...}, [...], ||, |, <sup>, dll)
 * agar teks Arab bebas dari kode anotasi i'rab/sorogan.
 */
export function stripArabicMarkup(rawText = '') {
  if (!rawText) return '';
  return rawText
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<sub[^>]*>[\s\S]*?<\/sub>/gi, '')
    .replace(/\{[^}]+\}/g, '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/\|\|?/g, '')
    .replace(/\^[^\^\s]+?\^/g, '')
    .replace(/~[^~\s]+?~/g, '')
    .trim();
}

/**
 * Memecah teks/frasa menjadi daftar kata Arab bersih berharakat (tanpa markup)
 */
export function extractArabicWords(rawText = '') {
  if (!rawText) return [];
  const clean = stripArabicMarkup(rawText);
  return clean.split(/\s+/).map(w => w.trim()).filter(Boolean);
}

/**
 * Normalisasi teks Arab:
 * - Bersihkan simbol markup logat terlebih dahulu
 * - Hapus harakat, tanda waqaf, tatwil
 * - Samakan alif (أ, إ, آ, ٱ -> ا)
 * - Samakan ya / alif maqshurah (ى -> ي)
 * - Samakan ta marbutah (ة -> ه)
 * - Buang karakter non-Arab
 */
export function normalizeArabic(text = '') {
  if (!text) return '';
  const clean = stripArabicMarkup(text);
  return clean
    .replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '') // harakat & tatwil
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '') // hanya huruf Arab standar
    .trim();
}

/**
 * Mengambil chunk file untuk satu huruf pertama.
 * Di-load on-demand jika belum ada di cache.
 */
export async function loadLetterChunk(firstLetter) {
  if (!firstLetter) return null;
  const filename = LETTER_FILENAMES[firstLetter];
  if (!filename) return null;

  if (chunkCache.has(firstLetter)) {
    return chunkCache.get(firstLetter);
  }

  // Node.js environment fallback (untuk tests & SSR)
  if (typeof window === 'undefined') {
    try {
      const fsName = 'node:' + 'fs';
      const pathName = 'node:' + 'path';
      const fs = await import(/* @vite-ignore */ fsName);
      const path = await import(/* @vite-ignore */ pathName);
      const filePath = path.resolve('public/dict', `${filename}.json`);
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const data = JSON.parse(raw);
        chunkCache.set(firstLetter, data);
        return data;
      }
    } catch {
      // lanjutkan ke fetch biasa
    }
  }

  try {
    const basePath = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
    const cleanBasePath = basePath.endsWith('/') ? basePath : `${basePath}/`;
    const res = await fetch(`${cleanBasePath}dict/${filename}.json`);
    if (!res.ok) {
      console.warn(`[Kamus] Gagal memuat chunk huruf ${firstLetter} (${filename}.json):`, res.status);
      return null;
    }
    const data = await res.json();
    chunkCache.set(firstLetter, data);
    return data;
  } catch (err) {
    console.error(`[Kamus] Error fetching /dict/${filename}.json:`, err);
    return null;
  }
}

/**
 * Cari entri kamus langsung di satu chunk data
 */
function findInChunk(chunk, wordNorm) {
  if (!chunk || !wordNorm) return null;
  return chunk[wordNorm] || null;
}

/**
 * Menghasilkan kandidat bentuk dasar dari kata berimbuhan:
 * - Hapus awalan: 'ال'
 * - Hapus awalan wawu/fa/ba/lam: 'و', 'ف', 'ب', 'ل'
 * - Hapus akhiran dhomir: 'نا', 'هم', 'كم', 'ها', 'ه', 'ي', 'ان', 'ين', 'ون', 'ات'
 */
function generateStemCandidates(norm) {
  const candidates = [];
  if (!norm || norm.length < 2) return candidates;

  // 1. Buang awalan 'ال'
  if (norm.startsWith('ال') && norm.length > 3) {
    candidates.push(norm.slice(2));
  }

  // 2. Buang awalan 'و', 'ف', 'ب', 'ل'
  const prefixes1 = ['و', 'ف', 'ب', 'ل'];
  for (const p of prefixes1) {
    if (norm.startsWith(p) && norm.length > 3) {
      const stripped = norm.slice(1);
      candidates.push(stripped);
      if (stripped.startsWith('ال') && stripped.length > 3) {
        candidates.push(stripped.slice(2));
      }
    }
  }

  // 3. Buang akhiran dhomir/jamak umum
  const suffixes = ['نا', 'هم', 'كم', 'ها', 'هن', 'هما', 'ه', 'ي', 'ان', 'ين', 'ون', 'ات'];
  for (const c of [norm, ...candidates]) {
    for (const s of suffixes) {
      if (c.endsWith(s) && c.length - s.length >= 2) {
        candidates.push(c.slice(0, -s.length));
      }
    }
  }

  // 4. Pola Jamak Taksir umum & Fi'il Mudhari'
  for (const c of [norm, ...candidates]) {
    // Pola فُعُول (4 huruf, sisipan 'و' di posisi ke-3): امور -> امر, علوم -> علم, قلوب -> قلب
    if (c.length === 4 && c[2] === 'و') {
      candidates.push(c[0] + c[1] + c[3]);
    }
    // Pola أَفْعَال (5 huruf, diawali 'ا' dan huruf ke-4 'ا'): اعمال -> عمل, اقوال -> قول
    if (c.length === 5 && c[0] === 'ا' && c[3] === 'ا') {
      candidates.push(c[1] + c[2] + c[4]);
    }
    // Awalan Fi'il Mudhari' (يـ, تـ, نـ): يكتب -> كتب, تفهم -> فهم, ندرس -> درس
    if (c.length === 4 && (c.startsWith('ي') || c.startsWith('ت') || c.startsWith('ن'))) {
      candidates.push(c.slice(1));
    }
    // Awalan Istaf'ala mudhari' (يستـ, نستـ, تستـ): نستعين -> استعان, يستغفر -> استغفر
    if (c.length >= 5 && (c.startsWith('يست') || c.startsWith('نست') || c.startsWith('تست'))) {
      const base = 'است' + c.slice(3);
      candidates.push(base);
      if (base.includes('ي')) {
        candidates.push(base.replace(/ي/g, 'ا'));
      }
    }
  }

  // Unik & buang yang sama dengan aslinya
  return Array.from(new Set(candidates)).filter(c => c && c !== norm);
}

/**
 * Mencari kata di kamus secara komprehensif.
 * Menerima kata Arab berharakat maupun gundul.
 * 
 * Mengembalikan:
 * {
 *   query: rawWord,
 *   normalized: norm,
 *   matchedWord: lemaYangCocok,
 *   entries: [ { d: 'muhith', n: 'القاموس المحيط', w: '...', r: '...', m: '...' }, ... ],
 *   suggestions: [ { word: '...', entries: [...] } ] // jika exact match tidak ditemukan
 * }
 */
export async function lookupWord(rawWord = '') {
  if (!rawWord) return null;

  const norm = normalizeArabic(rawWord);
  if (!norm) return null;

  const firstLetter = norm[0];
  const primaryChunk = await loadLetterChunk(firstLetter);

  // 1. Coba kecocokan langsung (Exact Match)
  if (primaryChunk) {
    const directMatches = findInChunk(primaryChunk, norm);
    if (directMatches && directMatches.length > 0) {
      return {
        query: rawWord,
        normalized: norm,
        matchedWord: norm,
        isExact: true,
        entries: directMatches,
        suggestions: []
      };
    }
  }

  // 2. Coba kandidat bentuk dasar (Stemming Fallback: buang 'ال', dhomir, huruf athaf)
  const candidates = generateStemCandidates(norm);
  for (const cand of candidates) {
    const candLetter = cand[0];
    const candChunk = (candLetter === firstLetter)
      ? primaryChunk
      : await loadLetterChunk(candLetter);

    if (candChunk) {
      const matches = findInChunk(candChunk, cand);
      if (matches && matches.length > 0) {
        return {
          query: rawWord,
          normalized: norm,
          matchedWord: cand,
          isExact: false,
          isStemmed: true,
          entries: matches,
          suggestions: []
        };
      }
    }
  }

  // 3. Fallback: Prefix search pada chunk utama (mencari lema terdekat yang diawali huruf/kata ini)
  const suggestions = [];
  if (primaryChunk) {
    const keys = Object.keys(primaryChunk);
    for (const key of keys) {
      if (key.startsWith(norm) || (norm.length >= 3 && key.startsWith(norm.slice(0, 3)))) {
        suggestions.push({
          word: key,
          displayWord: primaryChunk[key][0]?.w || key,
          entries: primaryChunk[key]
        });
        if (suggestions.length >= 5) break;
      }
    }
  }

  return {
    query: rawWord,
    normalized: norm,
    matchedWord: null,
    isExact: false,
    entries: [],
    suggestions
  };
}
