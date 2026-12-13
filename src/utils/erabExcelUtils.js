import { resolveIrab, resolveSegmentedWord, formatMultiWujuhArab } from '../lib/erab/engine';
import { getActiveProfile, getErabProfiles, withDefaults } from '../lib/erab/profileManager';
import { DEFAULT_PROFILES } from '../lib/erab/rules/defaultProfiles';
import { extractGrammarTaxonomy } from '../lib/erab/rules/logatMapping';

/**
 * Parse & normalisasi JSON erab_data dari kolom J Excel (`erab_data_json`).
 * Mendukung JSON penuh (dengan `wujuh`) maupun JSON ringkas buatan AI (tanpa `wujuh`/`taxonomy`).
 */
export const parseStructuredErabFromExcel = (input = '') => {
  const rawStr = typeof input === 'object' && input !== null ? input.jsonStr : input;
  const cleanJson = String(rawStr || '').trim();
  if (!cleanJson.startsWith('{')) return null;

  let parsed;
  try {
    parsed = JSON.parse(cleanJson);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  // Jika sudah memiliki array wujuh (format penuh atau format multi-wajh dari AI)
  if (Array.isArray(parsed.wujuh) && parsed.wujuh.length > 0) {
    const normalizedWujuh = parsed.wujuh.map((w, idx) => ({
      id: w?.id || `wajh_${idx + 1}`,
      label: w?.label || (idx === 0 ? 'الْوَجْهُ الْأَوَّلُ' : `الْوَجْهُ ${idx + 1}`),
      catatan: w?.catatan || '',
      pilihan: w?.pilihan || (w?.isSegmented ? {} : w) || {},
      isSegmented: Boolean(w?.isSegmented),
      segments: Array.isArray(w?.segments) ? w.segments : [],
    }));

    const activeWajhIndex = Number.isInteger(parsed.activeWajhIndex) ? parsed.activeWajhIndex : 0;
    const includeAllWujuhInIrab = typeof parsed.includeAllWujuhInIrab === 'boolean'
      ? parsed.includeAllWujuhInIrab
      : normalizedWujuh.length > 1;
    const activeWajh = normalizedWujuh[activeWajhIndex] || normalizedWujuh[0];

    const normalized = {
      ...parsed,
      wujuh: normalizedWujuh,
      activeWajhIndex,
      includeAllWujuhInIrab,
      isSegmented: Boolean(activeWajh?.isSegmented),
      segments: activeWajh?.isSegmented ? activeWajh.segments : (parsed.segments ?? null),
    };

    if (!normalized.taxonomy) {
      normalized.taxonomy = extractGrammarTaxonomy(normalized);
    }

    return normalized;
  }

  // Format ringkas buatan AI (tanpa wrapper `wujuh`)
  const isSegmented = Boolean(parsed.isSegmented && Array.isArray(parsed.segments) && parsed.segments.length > 0);
  const pilihan = isSegmented ? {} : (parsed.pilihan || parsed);
  const segments = isSegmented ? parsed.segments : [];

  const wujuh = [
    {
      id: 'wajh_1',
      label: 'الْوَجْهُ الْأَوَّلُ',
      catatan: parsed.catatan || '',
      pilihan,
      isSegmented,
      segments,
    },
  ];

  const taxonomy = parsed.taxonomy || extractGrammarTaxonomy({
    wujuh,
    activeWajhIndex: 0,
    pilihan,
    ...pilihan,
  });

  return {
    ...parsed,
    wujuh,
    activeWajhIndex: 0,
    includeAllWujuhInIrab: false,
    isSegmented,
    segments: isSegmented ? segments : null,
    taxonomy,
    ...pilihan,
  };
};

/**
 * Serialisasi erab_data kata menjadi 1 kolom Excel J (`erab_data_json`) setelah Pegon Jawa.
 */
export const serializeStructuredErabForExcel = (word = {}) => {
  const erabData = word?.erab_data;
  if (!erabData || typeof erabData !== 'object') {
    return [''];
  }

  try {
    return [JSON.stringify(erabData)];
  } catch {
    return [''];
  }
};

/**
 * Menentukan profil gaya I'rab untuk sebuah kitab berdasarkan pengaturan features kitab.
 */
export const resolveErabProfileForBook = (bookFeatures = null) => {
  if (bookFeatures?.irabProfileData && typeof bookFeatures.irabProfileData === 'object') {
    return withDefaults(bookFeatures.irabProfileData);
  }
  const profileId = bookFeatures?.irabProfileId;
  if (profileId) {
    const allProfiles = getErabProfiles();
    const found = allProfiles.find((p) => p.id === profileId)
      || DEFAULT_PROFILES.find((p) => p.id === profileId);
    if (found) return found;
  }
  return getActiveProfile();
};

/**
 * Generate kalimat Arab I'rab dari objek erab_data menggunakan engine + profil kitab/aktif.
 */
export const resolveIrabFromData = (erabData, rawWord = '', profileOverride = null) => {
  if (!erabData || typeof erabData !== 'object') return '';
  let profile = getActiveProfile();
  if (profileOverride && typeof profileOverride === 'object') {
    profile = profileOverride.templates ? profileOverride : resolveErabProfileForBook(profileOverride);
  } else if (typeof profileOverride === 'string' && profileOverride) {
    profile = resolveErabProfileForBook({ irabProfileId: profileOverride });
  }

  const resolveSingleWajh = (wajh) => {
    if (!wajh) return null;
    if (wajh.isSegmented && Array.isArray(wajh.segments) && wajh.segments.length > 0) {
      return resolveSegmentedWord(wajh.segments, rawWord, profile) || null;
    }
    return resolveIrab(wajh.pilihan || erabData, rawWord, profile) || null;
  };

  const wujuh = Array.isArray(erabData.wujuh) ? erabData.wujuh : [];
  if (wujuh.length === 0) {
    return resolveIrab(erabData, rawWord, profile)?.arabText || '';
  }

  if (erabData.includeAllWujuhInIrab && wujuh.length > 1) {
    const results = wujuh
      .map((w) => {
        const res = resolveSingleWajh(w);
        if (!res?.arabText) return null;
        return {
          label: w?.label || '',
          catatan: w?.catatan || '',
          arabText: res.arabText,
        };
      })
      .filter(Boolean);
    return results.length > 0 ? formatMultiWujuhArab(results, rawWord) : '';
  }

  const idx = Number(erabData.activeWajhIndex || 0);
  return resolveSingleWajh(wujuh[idx] || wujuh[0])?.arabText || '';
};

/**
 * Menentukan teks I'rab yang ditampilkan ke pembaca berdasarkan pengaturan Studio (features.irabDisplayMode):
 * - 'wizard' (default): tampilkan hasil generate erab_data (Wizard) jika tersedia, fallback ke manual (Kolom E)
 * - 'manual': tampilkan teks manual (Kolom E), fallback ke Wizard jika kosong
 * - 'both': tampilkan keduanya (Wizard + Manual) jika tersedia
 */
export const resolveWordIrabDisplay = (wordData, bookFeatures = null) => {
  const mode = bookFeatures?.irabDisplayMode || 'wizard';
  const rawArab = (wordData?.berharakat || wordData?.gundul || '').trim();
  const manualText = (wordData?.irab || '').trim();
  const bookProfile = resolveErabProfileForBook(bookFeatures);
  const wizardText = wordData?.erab_data ? resolveIrabFromData(wordData.erab_data, rawArab, bookProfile).trim() : '';

  if (mode === 'manual') {
    const primary = manualText || wizardText;
    return { mode, primary, secondary: '', hasAny: Boolean(primary) };
  }

  if (mode === 'both') {
    if (wizardText && manualText && wizardText !== manualText) {
      return { mode, primary: wizardText, secondary: manualText, hasAny: true };
    }
    const primary = wizardText || manualText;
    return { mode, primary, secondary: '', hasAny: Boolean(primary) };
  }

  // Default: 'wizard' (gunakan wizard jika tersedia, fallback ke manual)
  const primary = wizardText || manualText;
  return { mode, primary, secondary: '', hasAny: Boolean(primary) };
};
