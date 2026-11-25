/**
 * localDictionaryService.js
 * Service pencarian kamus Arab-Arab lokal (Zero-Supabase) berbasis chunk per huruf hijaiyah.
 * Dilengkapi normalisasi NFKC, penyaring kata fungsi, serta stemmer morfologi berbiaya (cost-based).
 */

const LETTER_FILENAMES = {
  'ا': 'alif', 'ء': 'alif', 'ؤ': 'alif', 'ئ': 'alif',
  'ب': 'ba', 'ت': 'ta', 'ث': 'tsa', 'ج': 'jim',
  'ح': 'ha_pedas', 'خ': 'kha', 'د': 'dal', 'ذ': 'dzal', 'ر': 'ra',
  'ز': 'zai', 'س': 'sin', 'ش': 'syin', 'ص': 'shad', 'ض': 'dhad',
  'ط': 'tha', 'ظ': 'zha', 'ع': 'ain', 'غ': 'ghain', 'ف': 'fa',
  'ق': 'qaf', 'ك': 'kaf', 'ل': 'lam', 'م': 'mim', 'ن': 'nun',
  'ه': 'ha', 'و': 'waw', 'ي': 'ya'
};

// Daftar kata fungsi (harf, dhomir, isim isyarah, maushul) dalam bentuk ternormalisasi
const FUNCTION_WORDS = new Set([
  'في', 'من', 'الي', 'علي', 'عن', 'ان', 'ما', 'لا', 'لم', 'لن', 'قد', 'ثم', 'او', 'ام',
  'هو', 'هي', 'هم', 'هذا', 'هذه', 'ذلك', 'تلك', 'الذي', 'التي', 'الذين', 'اذا', 'كل',
  'مع', 'بين', 'حتي', 'الا', 'و', 'ف', 'ب', 'ل', 'ك'
]);

const JUNK_CHARS = /[\u060C\u061B\u061F\u06D4\u0660-\u0669\d.,;:!?()[\]«»"'“”\-–—…]/g;

// In-memory cache: Map<letter, chunkData>
const chunkCache = new Map();
let rootsIndexCache = null;

/**
 * Memuat indeks akar kata (roots.json) secara on-demand + cache
 */
export async function loadRootsIndex() {
  if (rootsIndexCache) return rootsIndexCache;

  if (typeof window === 'undefined') {
    try {
      const fsName = 'node:' + 'fs';
      const pathName = 'node:' + 'path';
      const fs = await import(/* @vite-ignore */ fsName);
      const path = await import(/* @vite-ignore */ pathName);
      const filePath = path.resolve('public/dict/roots.json');
      if (fs.existsSync(filePath)) {
        rootsIndexCache = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        return rootsIndexCache;
      }
    } catch {
      // lanjut ke fetch
    }
  }

  try {
    const basePath = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
    const cleanBasePath = basePath.endsWith('/') ? basePath : `${basePath}/`;
    const res = await fetch(`${cleanBasePath}dict/roots.json`);
    if (!res.ok) return null;
    rootsIndexCache = await res.json();
    return rootsIndexCache;
  } catch {
    return null;
  }
}

/**
 * Membersihkan markup simbol logat internal ({...}, [...], ||, |, <sup>, dll)
 */
export function stripArabicMarkup(rawText = '') {
  if (!rawText) return '';
  return rawText
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<sub[^>]*>[\s\S]*?<\/sub>/gi, '')
    .replace(/\{[^}]+\}/g, ' ')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/\|\|?/g, ' ')
    .replace(/\^[^\^\s]+?\^/g, '')
    .replace(/~[^~\s]+?~/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Memecah teks/frasa menjadi daftar kata Arab bersih berharakat
 */
export function extractArabicWords(rawText = '') {
  if (!rawText) return [];
  const clean = stripArabicMarkup(rawText)
    .normalize('NFKC')
    .replace(JUNK_CHARS, ' ');
  return clean
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => normalizeArabic(w).length >= 1);
}

/**
 * Mengecek apakah sebuah kata termasuk kata fungsi
 */
export function isFunctionWord(word = '') {
  const norm = normalizeArabic(word);
  return !norm || FUNCTION_WORDS.has(norm);
}

/**
 * Normalisasi teks Arab
 */
export function normalizeArabic(text = '') {
  if (!text) return '';
  const clean = stripArabicMarkup(text).normalize('NFKC');
  return clean
    .replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '') // harakat & tatwil
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A]/g, '') // hanya huruf Arab standar
    .trim();
}

/**
 * Mengambil chunk file untuk satu huruf pertama (on-demand + cache)
 */
export async function loadLetterChunk(firstLetter) {
  if (!firstLetter) return null;
  const filename = LETTER_FILENAMES[firstLetter];
  if (!filename) return null;

  if (chunkCache.has(firstLetter)) {
    return chunkCache.get(firstLetter);
  }

  // Node.js environment fallback (untuk unit tests & gold-set evaluation)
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
      // lanjutkan ke fetch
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

// ===== ATURAN MORFOLOGI & STEMMER BERBIAYA (COST-BASED) =====

const SUFFIXES = [
  'هما', 'كما', 'نا', 'هم', 'هن', 'كم', 'ها', 'ني', 'وا', 'تم',
  'ان', 'ين', 'ون', 'ات', 'ت', 'ك', 'ه', 'ي', 'ن'
];

const WAZAN_TEMPLATES = [
  'فاعل', 'مفعول', 'تفعيل', 'تفاعل', 'انفعال', 'افتعال', 'استفعال',
  'مفاعله', 'مفعل', 'مفعله', 'فعلاء', 'فعائل', 'مفاعيل', 'فواعل',
  'افعال', 'فعول', 'فعال', 'فعيل'
];

const WAZAN_REGEXES = WAZAN_TEMPLATES.map(
  tpl => new RegExp('^' + tpl.replace('ف', '(.)').replace('ع', '(.)').replace('ل', '(.)') + '$')
);

function rootsFromWazan(f) {
  const out = [];
  for (const re of WAZAN_REGEXES) {
    const m = f.match(re);
    if (m) {
      out.push(m[1] + m[2] + m[3]);
    }
  }
  return out;
}

function weakVariants(f) {
  const out = [];
  // Ajwaf: قال -> قول / قيل
  if (f.length === 3 && f[1] === 'ا') {
    out.push(f[0] + 'و' + f[2], f[0] + 'ي' + f[2]);
  }
  // Naqish: دعا / رمى -> دعو / دعي
  if (f.length === 3 && (f[2] === 'ا' || f[2] === 'ي')) {
    out.push(f.slice(0, 2) + 'و', f.slice(0, 2) + 'ي');
  }
  return out;
}

function hamzahVariants(f) {
  const out = [];
  if (f.includes('ؤ')) out.push(f.replace(/ؤ/g, 'ئ'), f.replace(/ؤ/g, 'ء'), f.replace(/ؤ/g, 'و'));
  if (f.includes('ئ')) out.push(f.replace(/ئ/g, 'ؤ'), f.replace(/ئ/g, 'ء'), f.replace(/ئ/g, 'ي'));
  if (f.includes('ء')) out.push(f.replace(/ء/g, 'ئ'), f.replace(/ء/g, 'ؤ'));
  return out;
}

const STEM_RULES = [
  { name: 'ال',       cost: 1, apply: f => (f.startsWith('ال') && f.length > 3) ? [f.slice(2)] : [] },
  { name: 'لل',       cost: 1, apply: f => (f.startsWith('لل') && f.length > 3) ? ['ال' + f.slice(2), f.slice(2)] : [] },
  { name: 'klitik+ال', cost: 1, apply: f => {
    const m = f.match(/^(?:وب|فب|وك|فك|ول|فل|و|ف|ب|ك)ال(.{2,})$/);
    return m ? [m[1]] : [];
  }},
  { name: 'klitik',   cost: 2, apply: f => (/^[وفبكلس]/.test(f) && f.length > 3) ? [f.slice(1)] : [] },
  { name: 'ات→ة',     cost: 1, apply: f => (f.endsWith('ات') && f.length > 3) ? [f.slice(0, -2) + 'ه'] : [] },
  { name: 'sufiks',   cost: 1, apply: f => SUFFIXES.filter(s => f.endsWith(s) && f.length - s.length >= 2).map(s => f.slice(0, -s.length)) },
  { name: 'istafala', cost: 1, apply: f => {
    if (f.length >= 5 && /^[ينت]ست/.test(f)) {
      const base = 'است' + f.slice(3);
      return base.includes('ي') ? [base, base.replace(/ي/g, 'ا')] : [base];
    }
    return [];
  }},
  { name: 'mudhari',  cost: 2, apply: f => (/^[ينت]/.test(f) && f.length >= 4) ? [f.slice(1)] : [] },
  { name: 'wazan',    cost: 2, apply: rootsFromWazan },
  { name: "mu'tal",   cost: 1, apply: weakVariants },
  { name: 'mudhaaf',  cost: 1, apply: f => (f.length === 2) ? [f[0] + f[1] + f[1]] : [] },
  { name: 'hamzah',   cost: 1, apply: hamzahVariants }
];

const MAX_STEM_STEPS = 3;
const MAX_STEM_COST = 5;

/**
 * Menghitung sinyal harakat dari teks Arab asli sebagai tie-breaker skor (±0.2)
 */
function extractHarakatSignals(rawWord = '') {
  const clean = stripArabicMarkup(rawWord).normalize('NFKC');
  const hasTanwin = /[\u064B-\u064D]/.test(clean);
  const hasAl = /(?:^|\s)(?:[وفبكل]?)ال/.test(clean.replace(/[\u064B-\u065F\u0670]/g, ''));
  const hasJarKasrah = /^[لب]\u0650/.test(clean);
  return { isLikelyNoun: hasTanwin || hasAl, hasJarKasrah };
}

function scorePenalty(trail, signals) {
  let adj = 0;
  if (signals.hasJarKasrah && (trail.includes('klitik') || trail.includes('لل') || trail.includes('klitik+ال'))) {
    adj -= 0.2;
  }
  if (signals.isLikelyNoun) {
    if (trail.includes('mudhari')) adj += 0.25;
    if (trail.includes('ات→ة') || trail.includes('ال')) adj -= 0.15;
  }
  return adj;
}

function expandCandidates(norm, signals = {}) {
  const out = new Map();
  const queue = [{ form: norm, cost: 0, trail: [] }];
  out.set(norm, { form: norm, cost: 0, trail: [] });

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr.trail.length >= MAX_STEM_STEPS) continue;

    for (const rule of STEM_RULES) {
      const nextCost = curr.cost + rule.cost;
      if (nextCost > MAX_STEM_COST) continue;

      const results = rule.apply(curr.form);
      for (const nextForm of results) {
        if (!nextForm || nextForm.length < 2) continue;
        const nextTrail = [...curr.trail, rule.name];
        const effectiveCost = nextCost + scorePenalty(nextTrail, signals);
        const existing = out.get(nextForm);
        if (!existing || effectiveCost < existing.cost) {
          const item = { form: nextForm, cost: effectiveCost, trail: nextTrail };
          out.set(nextForm, item);
          queue.push(item);
        }
      }
    }
  }

  return Array.from(out.values()).sort(
    (a, b) => a.cost - b.cost || b.form.length - a.form.length
  );
}

/**
 * Mencari kata di kamus dengan skoring kandidat berbiaya, sinyal harakat, & prefetch paralel.
 */
export async function lookupWord(rawWord = '') {
  if (!rawWord) return null;

  const norm = normalizeArabic(rawWord);
  if (!norm) return null;

  const firstLetter = norm[0];
  const signals = extractHarakatSignals(rawWord);
  const candidates = expandCandidates(norm, signals);

  // Prefetch semua chunk yang mungkin dibutuhkan secara paralel
  const uniqueLetters = Array.from(new Set(candidates.map(c => c.form[0]).filter(Boolean)));
  await Promise.all(uniqueLetters.map(loadLetterChunk));

  const hits = [];
  for (const c of candidates) {
    const chunk = await loadLetterChunk(c.form[0]);
    const entries = chunk?.[c.form];
    if (entries && entries.length > 0) {
      hits.push({ ...c, entries });
    }
  }

  if (hits.length > 0) {
    const primary = hits[0];
    return {
      query: rawWord,
      normalized: norm,
      matchedWord: primary.form,
      isExact: primary.cost === 0,
      isStemmed: primary.cost > 0,
      trail: primary.trail,
      entries: primary.entries,
      alternatives: hits.slice(1, 4),
      suggestions: []
    };
  }

  // Fallback 1: Indeks Akar (roots.json) untuk kandidat wazan/akar yang tidak ada sebagai lema langsung
  const rootsIndex = await loadRootsIndex();
  if (rootsIndex) {
    for (const c of candidates) {
      const rootWords = rootsIndex[c.form];
      if (rootWords && rootWords.length > 0) {
        const targetLemma = rootWords[0];
        const targetChunk = await loadLetterChunk(targetLemma[0]);
        const targetEntries = targetChunk?.[targetLemma];
        if (targetEntries && targetEntries.length > 0) {
          return {
            query: rawWord,
            normalized: norm,
            matchedWord: targetLemma,
            isExact: false,
            isStemmed: true,
            trail: [...c.trail, 'akar'],
            entries: targetEntries,
            alternatives: [],
            suggestions: []
          };
        }
      }
    }
  }

  // Fallback: Prefix search pada chunk utama
  const primaryChunk = await loadLetterChunk(firstLetter);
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
    isStemmed: false,
    trail: [],
    entries: [],
    alternatives: [],
    suggestions
  };
}
