// Pemetaan Simbol Logat Pesantren (Kutub App) ke Pilihan Kedudukan I'rab Otomatis
// Menggunakan satu sumber kebenaran dari lib/logat/index.js & lib/logat/positions.js
import { normalizeLogatPosition, toShorthand } from '../../logat/positions';
import {
  getActiveLogatIndex,
  parseLogatTokens,
  detectCaseFromWordText,
  getSuggestionFromLogat,
  getLogatFromErab,
} from '../../logat/index';

export function normalizePositionShorthand(pos) {
  return normalizeLogatPosition(pos);
}

export {
  parseLogatTokens,
  detectCaseFromWordText,
  getSuggestionFromLogat,
  getLogatFromErab,
};

/**
 * Dibangun dari daftar rumus logat aktif (rumus-logat-unified.json / Supabase)
 * agar tidak ada tabel statis terpisah yang bertabrakan.
 */
export function getErabToLogatMap() {
  const { byKedudukan } = getActiveLogatIndex();
  const map = {};
  for (const [kedudukanId, item] of byKedudukan.entries()) {
    const anchor = normalizeLogatPosition(item.position || item.makanArab);
    map[kedudukanId] = {
      symbol: item.symbol,
      position: anchor,
      shorthand: toShorthand(anchor),
    };
  }
  return map;
}

export const ERAB_TO_LOGAT_MAP = getErabToLogatMap();

/**
 * Ekstrak taksonomi gramatikal dari data i'rab (pilihan wizard).
 * @param {Object} erabData - Objek pilihan i'rab dari wizard
 * @returns {{ grammar_type: string, irab_status: string, irab_role: string }}
 */
export function extractGrammarTaxonomy(erabData) {
  if (!erabData) return { grammar_type: '', irab_status: '', irab_role: '' };

  const pilihan =
    erabData.pilihan ||
    (Array.isArray(erabData.wujuh) ? erabData.wujuh[erabData.activeWajhIndex || 0]?.pilihan : null) ||
    erabData;

  const jenis = pilihan?.jenis || erabData.jenis || '';
  const status = pilihan?.status || erabData.status || erabData.statusId || '';
  const kedudukan = pilihan?.kedudukan || erabData.kedudukan || erabData.kedudukanId || '';

  let grammar_type = 'isim';
  if (jenis?.startsWith('fiil') || jenis?.startsWith("fi'il")) grammar_type = 'fiil';
  else if (jenis === 'harf' || jenis?.startsWith('harf')) grammar_type = 'harf';
  else if (jenis?.includes('murab') || jenis?.includes('mabni')) grammar_type = 'isim';

  return {
    grammar_type,
    irab_status: status,
    irab_role: kedudukan,
  };
}
