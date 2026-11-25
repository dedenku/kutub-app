/**
 * lexiconMemoryService.js
 * Memori koreksi global editor (surface kata Arab -> lema lexicon).
 * Menyimpan hasil tashih editor secara lokal agar kata yang sama di bab lain
 * bisa langsung disarankan atau otomatis digunakan.
 */
import { stripArabicMarkup, normalizeArabic } from './localDictionaryService';

const STORAGE_KEY = 'kutub_lexicon_memory_v1';

// Memori bawaan untuk kosakata kitab kuning yang sering muncul (optional seed)
const DEFAULT_MEMORY = {
  'نستعين': 'استعان',
  'مؤمنين': 'آمن'
};

function readMemoryStore() {
  if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_MEMORY };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MEMORY };
    return { ...DEFAULT_MEMORY, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_MEMORY };
  }
}

function writeMemoryStore(store) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

/**
 * Mengambil lema lexicon yang pernah ditashih untuk kata tertentu
 */
export function getMemorizedLexicon(rawSurfaceWord = '') {
  if (!rawSurfaceWord) return null;
  const cleanSurface = stripArabicMarkup(rawSurfaceWord).trim();
  const norm = normalizeArabic(cleanSurface);
  if (!cleanSurface && !norm) return null;

  const store = readMemoryStore();
  return store[cleanSurface] || store[norm] || null;
}

/**
 * Menyimpan koreksi lema editor ke memori global
 */
export function saveLexiconToMemory(rawSurfaceWord = '', lexiconValue) {
  if (!rawSurfaceWord) return;
  const isEmpty = !lexiconValue || (Array.isArray(lexiconValue) && lexiconValue.length === 0) || (typeof lexiconValue === 'string' && !lexiconValue.trim());
  if (isEmpty) return;

  const cleanSurface = stripArabicMarkup(rawSurfaceWord).trim();
  const norm = normalizeArabic(cleanSurface);
  if (!cleanSurface && !norm) return;

  const store = readMemoryStore();
  if (cleanSurface) store[cleanSurface] = lexiconValue;
  if (norm) store[norm] = lexiconValue;
  writeMemoryStore(store);
}
