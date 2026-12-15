import unifiedData from '../../data/rumus-logat-unified.json';
import { fromDb } from './adapter';
import { normalizeLogatPosition, toShorthand } from './positions';
import {
  KEDUDUKAN_LIST,
  findKedudukanGroup,
  resolveKedudukanFromGroup,
} from '../erab/rules/grammaticalData';

const HARAKAT_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const KEDUDUKAN_BY_ID = new Map(KEDUDUKAN_LIST.map((k) => [k.id, k]));

let cachedDefaultIndex = null;
let activeCustomIndex = null;

function inferStatusFromKedudukan(kedudukanId, item) {
  const kInfo = KEDUDUKAN_BY_ID.get(kedudukanId);
  if (kInfo?.status) return kInfo.status;
  if (kInfo?.statusDefault) return kInfo.statusDefault;
  const irab = (item?.alIrab || '').trim();
  if (irab.includes('مَرْفُوع')) return 'rafa';
  if (irab.includes('مَنْصُوب')) return 'nashab';
  if (irab.includes('مَجْرُور')) return 'jar';
  if (irab.includes('مَجْزُوم')) return 'jazm';
  return 'rafa';
}

function inferJenisFromKedudukan(kedudukanId) {
  const kInfo = KEDUDUKAN_BY_ID.get(kedudukanId);
  if (!kInfo) return 'isim_murab';
  if (kInfo.kategori === 'fiil_mudhari') return 'fiil_mudhari_murab';
  return 'isim_murab';
}

/**
 * Bangun indeks pencarian dua arah dari daftar rumus logat (single source of truth).
 */
export function buildLogatIndex(rumuzList = []) {
  const bySymbolPos = new Map();
  const bySymbol = new Map();
  const byKedudukan = new Map();

  (rumuzList || []).forEach((raw, idx) => {
    const item = fromDb(raw, idx);
    const sym = (item.symbol || '').trim();
    if (!sym) return;

    const anchor = normalizeLogatPosition(item.position || item.makanArab);
    const key = `${anchor}:${sym}`;
    if (!bySymbolPos.has(key)) bySymbolPos.set(key, item);
    if (!bySymbol.has(sym)) bySymbol.set(sym, item);

    if (item.kedudukanId) {
      if (!byKedudukan.has(item.kedudukanId)) {
        byKedudukan.set(item.kedudukanId, item);
      }
      const group = findKedudukanGroup(item.kedudukanId);
      if (group && !byKedudukan.has(group.id)) {
        byKedudukan.set(group.id, item);
      }
    }
  });

  return { bySymbolPos, bySymbol, byKedudukan };
}

export function getActiveLogatIndex(rumuzList = null) {
  if (Array.isArray(rumuzList) && rumuzList.length > 0) {
    return buildLogatIndex(rumuzList);
  }
  if (activeCustomIndex) return activeCustomIndex;
  if (!cachedDefaultIndex) {
    cachedDefaultIndex = buildLogatIndex(unifiedData?.rumuzList || []);
  }
  return cachedDefaultIndex;
}

export function setActiveRumuzList(rumuzList) {
  if (Array.isArray(rumuzList) && rumuzList.length > 0) {
    activeCustomIndex = buildLogatIndex(rumuzList);
  }
}

/**
 * Parsing struktur simbol logat (array objek atau string CSV "top-right:م, br:مف").
 */
export function parseLogatTokens(rawSimbolLogat) {
  if (!rawSimbolLogat) return [];
  if (Array.isArray(rawSimbolLogat)) {
    return rawSimbolLogat
      .map((item) => {
        if (typeof item === 'string') {
          const parts = item.split(':');
          if (parts.length > 1) {
            const rawPos = parts[0].trim();
            return {
              position: normalizeLogatPosition(rawPos),
              shorthand: rawPos,
              symbol: parts.slice(1).join(':').trim(),
            };
          }
          return { position: '', symbol: item.trim() };
        }
        const rawPos = item?.position || '';
        return {
          position: rawPos ? normalizeLogatPosition(rawPos) : '',
          shorthand: item?.shorthand || rawPos,
          symbol: item?.symbol || '',
        };
      })
      .filter((e) => e.symbol);
  }

  const str = String(rawSimbolLogat).trim();
  if (!str) return [];
  return str
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((item) => {
      const parts = item.split(':');
      if (parts.length >= 2) {
        const rawPos = parts[0].trim();
        return {
          position: normalizeLogatPosition(rawPos),
          shorthand: rawPos,
          symbol: parts.slice(1).join(':').trim(),
        };
      }
      return { position: '', symbol: item };
    });
}

/**
 * Deteksi perkiraan status i'rab kata Arab:
 * cek akhiran mutsanna / jamak mudzakkar salim (ان / ين / ون) pada teks tanpa harakat lebih dulu,
 * lalu jatuh ke harakat terakhir kata.
 */
export function detectCaseFromWordText(wordText) {
  if (!wordText || typeof wordText !== 'string') return null;
  const clean = wordText.trim();
  if (!clean) return null;

  const bare = clean.replace(HARAKAT_REGEX, '');
  if (/ون$/.test(bare)) return 'rafa';
  if (/ين$/.test(bare)) return 'jar';
  if (/ان$/.test(bare)) return 'rafa';

  for (let i = clean.length - 1; i >= 0; i--) {
    const code = clean.charCodeAt(i);
    if (code === 0x064f || code === 0x064c) return 'rafa';
    if (code === 0x064e || code === 0x064b) return 'nashab';
    if (code === 0x0650 || code === 0x064d) return 'jar';
    if (code === 0x0652) return 'jazm';
  }

  if (bare.endsWith('ي')) return 'jar';
  if (bare.endsWith('ا') || bare.endsWith('ى')) return 'nashab';
  return null;
}

/**
 * Cari rekomendasi i'rab berdasarkan simbol logat dan konteks kata.
 */
export function getSuggestionFromLogat(rawSimbolLogat, wordContext = '', rumuzList = null) {
  if (!rawSimbolLogat) return null;
  const tokens = parseLogatTokens(rawSimbolLogat);
  if (!tokens.length) return null;

  const wordStr =
    typeof wordContext === 'object' && wordContext !== null
      ? wordContext.berharakat || wordContext.gundul || ''
      : String(wordContext || '');

  const index = getActiveLogatIndex(rumuzList);

  for (const token of tokens) {
    const cleanSymbol = (token.symbol || '').replace(/^\[|\]$/g, '').trim();
    const anchor = token.position ? normalizeLogatPosition(token.position) : '';

    const matched =
      (anchor && (index.bySymbolPos.get(`${anchor}:${token.symbol}`) || index.bySymbolPos.get(`${anchor}:${cleanSymbol}`))) ||
      index.bySymbol.get(token.symbol) ||
      index.bySymbol.get(cleanSymbol);

    if (!matched || !matched.kedudukanId) continue;

    let kedudukanId = matched.kedudukanId;
    let statusId = inferStatusFromKedudukan(kedudukanId, matched);
    const group = findKedudukanGroup(kedudukanId);
    const isGroup = Boolean(group && (kedudukanId.startsWith('group_') || group.roles.includes(kedudukanId)));

    if (isGroup) {
      const detected =
        detectCaseFromWordText(wordStr) ||
        (anchor === 'bottom-right' || anchor === 'bottom' || token.shorthand === 'br' ? 'jar' : 'rafa');
      kedudukanId = resolveKedudukanFromGroup(group.id, detected);
      statusId = detected;
    }

    const kInfo = KEDUDUKAN_BY_ID.get(kedudukanId);
    return {
      simbol: token.symbol,
      position: anchor || normalizeLogatPosition(matched.position),
      kedudukanId,
      jenisId: inferJenisFromKedudukan(kedudukanId),
      statusId,
      label: kInfo?.namaId || matched.kedudukanLatin || matched.alMusyarIlaih || cleanSymbol,
      isMultiIrab: isGroup,
      baseRole: group?.baseRole || null,
    };
  }

  return null;
}

/**
 * Dapatkan rekomendasi simbol logat berdasarkan data i'rab dari wizard.
 */
export function getLogatFromErab(erabData, rumuzList = null) {
  if (!erabData) return null;

  const pilihan =
    erabData.pilihan ||
    (Array.isArray(erabData.wujuh) ? erabData.wujuh[erabData.activeWajhIndex || 0]?.pilihan : null) ||
    erabData;

  const kedudukanId = pilihan?.kedudukan || erabData.kedudukan || erabData.kedudukanId || '';
  const statusId = pilihan?.status || erabData.status || erabData.statusId || '';
  if (!kedudukanId) return null;

  const index = getActiveLogatIndex(rumuzList);
  let item = index.byKedudukan.get(kedudukanId);
  let isGroupMatch = false;

  if (!item) {
    const group = findKedudukanGroup(kedudukanId);
    if (group) {
      item = index.byKedudukan.get(group.id);
      if (!item) {
        for (const rId of group.roles) {
          if (index.byKedudukan.has(rId)) {
            item = index.byKedudukan.get(rId);
            break;
          }
        }
      }
      isGroupMatch = Boolean(item);
    }
  } else if (item.kedudukanId?.startsWith('group_')) {
    isGroupMatch = true;
  }

  if (!item) return null;

  let anchor = normalizeLogatPosition(item.position || item.makanArab);
  if (isGroupMatch && (statusId === 'nashab' || statusId === 'jar')) {
    anchor = 'bottom-right';
  }

  return {
    symbol: item.symbol,
    position: anchor,
    shorthand: toShorthand(anchor),
    irabStatus: statusId || inferStatusFromKedudukan(kedudukanId, item),
  };
}
