import { removeHarakat } from './studioUtils';

/**
 * Hapus format simbol logat internal ({sym:pos} atau [sym:pos]) dari teks Arab
 * agar tidak tampil mentah saat dirender sebagai string.
 */
export const stripEmbeddedSimbolLogat = (text) => {
  if (!text || typeof text !== 'string') return text || '';
  return text
    .replace(/\{[^}:]+:[^}]+\}/g, '')
    .replace(/\[[^\]:]+:[^\]]+\]/g, '')
    .trim();
};

/**
 * Normalisasi teks Arab untuk perbandingan (hapus simbol logat, harakat, dan tatwil).
 */
export const normalizeArabicForCompare = (text = '') =>
  removeHarakat(stripEmbeddedSimbolLogat(String(text || '')), { tasydid: false, tanwin: false })
    .replace(/\u0640/g, '')
    .trim();
