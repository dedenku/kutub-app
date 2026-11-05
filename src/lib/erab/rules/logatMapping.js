// Pemetaan Simbol Logat Pesantren (Kutub App) ke Pilihan Kedudukan I'rab Otomatis
// Mendukung pemetaan berbasis posisi spesifik (position:symbol), grup multi-i'rab, dan fallback simbol umum
import { findKedudukanGroup, resolveKedudukanFromGroup } from './grammaticalData';

// Tabel konversi shorthand <-> kanonik (untuk kompatibilitas format inline {simbol:posisi})
const POS_SHORTHAND = {
    'tr': 'top-right',
    'br': 'bottom-right',
    'tl': 'top-left',
    'bl': 'bottom-left',
    'top': 'top',
    'bottom': 'bottom',
    'fawqaha': 'top-right',
    'tahtaha': 'bottom-right',
    'hidzaaha': 'top-right'
};

export function normalizePositionShorthand(pos) {
    if (!pos) return 'top-right';
    const lower = String(pos).toLowerCase().trim();
    return POS_SHORTHAND[lower] || lower;
}

export const POSITIONAL_LOGAT_MAP = {
    // Posisi Bawah / Kanan-Bawah: ج = Majrur bi Harf
    'bottom-right:ج': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },
    'br:ج': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },
    'bottom:ج': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },

    // Posisi Bawah (bawah/kiri-bawah/kanan-bawah): M = Muta'alliq
    'bottom:M': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        isTaalluq: true,
        label: "Muta'alliq (Syibhul Jumlah Jar Majrur)"
    },
    'bl:M': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        isTaalluq: true,
        label: "Muta'alliq (Syibhul Jumlah Jar Majrur)"
    },
    'br:M': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        isTaalluq: true,
        label: "Muta'alliq (Syibhul Jumlah Jar Majrur)"
    },

    // Posisi Atas Kanan: M = Maf'ul Muthlaq
    'top-right:M': {
        kedudukanId: 'maful_muthlaq',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: "Maf'ul Muthlaq (Manshub)"
    },
    'tr:M': {
        kedudukanId: 'maful_muthlaq',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: "Maf'ul Muthlaq (Manshub)"
    }
};

export const LOGAT_TO_ERAB_MAP = {
    // Marfu'at (Latin & Arab)
    'U.': {
        kedudukanId: 'mubtada',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Mubtada\' (Marfu\')'
    },
    'م': {
        kedudukanId: 'mubtada',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Mubtada\' (Marfu\')'
    },
    'Or': {
        kedudukanId: 'khabar',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Khabar Mubtada\' (Marfu\')'
    },
    'خ': {
        kedudukanId: 'khabar',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Khabar Mubtada\' (Marfu\')'
    },
    'U?': {
        kedudukanId: 'fail',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Fa\'il (Marfu\')'
    },
    'ف': {
        kedudukanId: 'fail',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Fa\'il (Marfu\')'
    },
    'U+': {
        kedudukanId: 'naibul_fail',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Na\'ibul Fa\'il (Marfu\')'
    },
    'نف': {
        kedudukanId: 'naibul_fail',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Na\'ibul Fa\'il (Marfu\')'
    },
    'فا': {
        kedudukanId: 'ismu_kana',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Isim Kaana (Marfu\')'
    },
    'خإ': {
        kedudukanId: 'khabaru_inna',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Khabar Inna (Marfu\')'
    },

    // Manshubat (Latin & Arab)
    'E': {
        kedudukanId: 'maful_bih',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Maf\'ul Bih (Manshub)'
    },
    'مف': {
        kedudukanId: 'maful_bih',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Maf\'ul Bih (Manshub)'
    },
    'H': {
        kedudukanId: 'hal',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Hal (Manshub)'
    },
    'حا': {
        kedudukanId: 'hal',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Hal (Manshub)'
    },
    'ح': {
        kedudukanId: 'hal',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Hal (Manshub)'
    },
    'T': {
        kedudukanId: 'tamyiz',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Tamyiz (Manshub)'
    },
    'تم': {
        kedudukanId: 'tamyiz',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Tamyiz (Manshub)'
    },
    'D': {
        kedudukanId: 'zharf_zaman',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Zharf / Maf\'ul Fih (Manshub)'
    },
    'ظ': {
        kedudukanId: 'zharf_zaman',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Zharf / Maf\'ul Fih (Manshub)'
    },
    'M': {
        kedudukanId: 'maful_muthlaq',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Maf\'ul Muthlaq (Manshub)'
    },
    'مط': {
        kedudukanId: 'maful_muthlaq',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Maf\'ul Muthlaq (Manshub)'
    },
    'مل': {
        kedudukanId: 'maful_liahlih',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Maf\'ul Li Ajlih (Manshub)'
    },
    'خا': {
        kedudukanId: 'khabaru_kana',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Khabar Kaana (Manshub)'
    },
    'فإ': {
        kedudukanId: 'ismu_inna',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: 'Isim Inna (Manshub)'
    },

    // Majrurat & Majzumat (Latin & Arab)
    'I': {
        kedudukanId: 'mudhaf_ilaih',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Mudhaf Ilaih (Majrur)'
    },
    'إ': {
        kedudukanId: 'mudhaf_ilaih',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Mudhaf Ilaih (Majrur)'
    },
    'J': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },
    'ج': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },
    'جر': {
        kedudukanId: 'majrur_bil_harf',
        jenisId: 'isim_murab',
        statusId: 'jar',
        label: 'Majrur bil Harf (Majrur)'
    },
    'Jz': {
        kedudukanId: 'mudhari_majzum',
        jenisId: 'fiil_mudhari_murab',
        statusId: 'jazm',
        label: 'Fi\'il Mudhari\' Majzum'
    },
    'جز': {
        kedudukanId: 'mudhari_majzum',
        jenisId: 'fiil_mudhari_murab',
        statusId: 'jazm',
        label: 'Fi\'il Mudhari\' Majzum'
    },

    // Tawabi' (Latin & Arab)
    'ص': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'naat',
        label: 'Na\'at / Sifat (Tawabi\')'
    },
    'S': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'naat',
        label: 'Na\'at / Sifat (Tawabi\')'
    },
    'N': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'naat',
        label: 'Na\'at / Sifat'
    },
    'ن': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'naat',
        label: 'Na\'at / Sifat'
    },
    'A': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'athaf',
        label: 'Ma\'thuf / \'Athaf'
    },
    'ع': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'athaf',
        label: 'Ma\'thuf / \'Athaf'
    },
    'با': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'athaf',
        label: '\'Athaf Bayan'
    },
    'Tk': {
        kedudukanId: 'tabi_marfu_taukid',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'taukid',
        label: 'Taukid'
    },
    'تك': {
        kedudukanId: 'tabi_marfu_taukid',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'taukid',
        label: 'Taukid'
    },
    'كد': {
        kedudukanId: 'tabi_marfu_taukid',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'taukid',
        label: 'Taukid'
    },
    'B': {
        kedudukanId: 'tabi_marfu_badal',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'badal',
        label: 'Badal'
    },
    'بد': {
        kedudukanId: 'tabi_marfu_badal',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        baseRole: 'badal',
        label: 'Badal'
    },

    // Maf'ul Ma'ah
    'مم': {
        kedudukanId: 'maful_maah',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: "Maf'ul Ma'ah (Objek Kebersamaan)"
    },
    'MM': {
        kedudukanId: 'maful_maah',
        jenisId: 'isim_murab',
        statusId: 'nashab',
        label: "Maf'ul Ma'ah (Objek Kebersamaan)"
    }
};

/**
 * Parsing struktur simbol logat (bisa format array objek, atau teks CSV seperti "top-right:U., bottom:M", atau shorthand "br:ج")
 */
export function parseLogatTokens(rawSimbolLogat) {
    if (!rawSimbolLogat) return [];
    if (Array.isArray(rawSimbolLogat)) {
        return rawSimbolLogat.map(item => {
            if (typeof item === 'string') {
                const parts = item.split(':');
                if (parts.length > 1) {
                    const rawPos = parts[0].trim();
                    const canonical = normalizePositionShorthand(rawPos);
                    return { position: canonical, shorthand: rawPos, symbol: parts.slice(1).join(':').trim() };
                }
                return { position: '', symbol: item.trim() };
            }
            const rawPos = item?.position || '';
            const canonical = normalizePositionShorthand(rawPos);
            return {
                position: canonical,
                shorthand: item?.shorthand || rawPos,
                symbol: item?.symbol || ''
            };
        }).filter(e => e.symbol);
    }
    const str = String(rawSimbolLogat).trim();
    const items = str.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    const parsed = [];
    for (const item of items) {
        const parts = item.split(':');
        if (parts.length >= 2) {
            const rawPos = parts[0].trim();
            const canonical = normalizePositionShorthand(rawPos);
            parsed.push({
                position: canonical,
                shorthand: rawPos,
                symbol: parts.slice(1).join(':').trim()
            });
        } else {
            parsed.push({ position: '', symbol: item });
        }
    }
    return parsed;
}

/**
 * Mendeteksi perkiraan status i'rab dari harakat/karakter di akhir kata Arab.
 * @param {string} wordText - Teks kata Arab berharakat
 * @returns {'rafa' | 'nashab' | 'jar' | 'jazm' | null}
 */
export function detectCaseFromWordText(wordText) {
    if (!wordText || typeof wordText !== 'string') return null;
    const clean = wordText.trim();
    if (!clean) return null;

    // Cek huruf paling akhir berharakat
    let lastHarakat = null;
    for (let i = clean.length - 1; i >= 0; i--) {
        const code = clean.charCodeAt(i);
        // Dhammah / Dhammatain (0x064F / 0x064C)
        if (code === 0x064F || code === 0x064C) { lastHarakat = 'rafa'; break; }
        // Fathah / Fathatain (0x064E / 0x064B)
        if (code === 0x064E || code === 0x064B) { lastHarakat = 'nashab'; break; }
        // Kasrah / Kasratain (0x0650 / 0x064D)
        if (code === 0x0650 || code === 0x064D) { lastHarakat = 'jar'; break; }
        // Sukun (0x0652)
        if (code === 0x0652) { lastHarakat = 'jazm'; break; }
    }

    if (lastHarakat) return lastHarakat;

    // Deteksi tanda huruf akhir jamak/mutsanna tanpa harakat lengkap
    if (clean.endsWith('ين') || clean.endsWith('ي')) return 'jar';
    if (clean.endsWith('ون') || clean.endsWith('ان')) return 'rafa';
    if (clean.endsWith('ا') || clean.endsWith('ى')) return 'nashab';

    return null;
}

/**
 * Mencari rekomendasi i'rab berdasarkan simbol logat yang tersimpan di kata
 * Sadar posisi & cerdas konteks harakat untuk simbol multi-i'rab (Tawabi' & Mudhari')
 * @param {any} rawSimbolLogat - Simbol logat mentah
 * @param {string|Object} wordContext - Kata Arab (string atau objek kata) untuk resolusi kasus
 */
export function getSuggestionFromLogat(rawSimbolLogat, wordContext = '') {
    if (!rawSimbolLogat) return null;
    const tokens = parseLogatTokens(rawSimbolLogat);
    if (!tokens || tokens.length === 0) return null;

    const wordStr = typeof wordContext === 'object' && wordContext !== null
        ? (wordContext.berharakat || wordContext.gundul || '')
        : String(wordContext || '');

    for (const token of tokens) {
        const cleanSymbol = (token.symbol || '').replace(/^\[|\]$/g, '').trim();

        // 1. Cek kecocokan berbasis posisi spesifik jika tersedia (coba kanonik dan shorthand)
        if (token.position || token.shorthand) {
            const keysToTry = [
                `${token.position}:${token.symbol}`,
                `${token.position}:${cleanSymbol}`,
                token.shorthand ? `${token.shorthand}:${token.symbol}` : null,
                token.shorthand ? `${token.shorthand}:${cleanSymbol}` : null,
            ].filter(Boolean);

            for (const key of keysToTry) {
                const matchedPos = POSITIONAL_LOGAT_MAP[key];
                if (matchedPos) {
                    return {
                        simbol: token.symbol,
                        position: token.position,
                        ...matchedPos
                    };
                }
            }
        }

        // 2. Fallback kecocokan simbol umum
        const matchedGeneral = LOGAT_TO_ERAB_MAP[token.symbol] || LOGAT_TO_ERAB_MAP[cleanSymbol];
        if (matchedGeneral) {
            let kedudukanId = matchedGeneral.kedudukanId;
            let statusId = matchedGeneral.statusId;

            // Jika simbol ini mewakili grup Tabi' / Multi-I'rab, sesuaikan status berdasarkan konteks kata!
            if (matchedGeneral.baseRole) {
                const detectedStatus = detectCaseFromWordText(wordStr) || 
                    (token.position === 'bottom-right' || token.position === 'bottom' || token.shorthand === 'br' ? 'jar' : 'rafa');
                kedudukanId = resolveKedudukanFromGroup(`group_${matchedGeneral.baseRole}`, detectedStatus);
                statusId = detectedStatus;
            }

            return {
                simbol: token.symbol,
                position: token.position,
                ...matchedGeneral,
                kedudukanId,
                statusId,
                isMultiIrab: Boolean(matchedGeneral.baseRole),
                baseRole: matchedGeneral.baseRole || null
            };
        }
    }

    return null;
}

/**
 * Pemetaan ID Kedudukan I'rab -> simbol logat & posisi yang direkomendasikan
 * Sesuai spesifikasi tabel di docs/plans/sinkronisasi-logat-dan-irab.md
 */
export const ERAB_TO_LOGAT_MAP = {
    // Marfu'at
    'mubtada':           { symbol: 'م',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'khabar':            { symbol: 'خ',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'fail':              { symbol: 'ف',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'naibul_fail':       { symbol: 'نف',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'ismu_kana':         { symbol: 'فا',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'khabaru_inna':      { symbol: 'خإ',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'khabar_inna':       { symbol: 'خإ',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },

    // Manshubat
    'maful_bih':         { symbol: 'مف',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'maful_muthlaq':     { symbol: 'مط',     position: 'top-right',    shorthand: 'tr', irabStatus: 'nashab' },
    'maful_fih_zhaman':  { symbol: 'زم',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'zharf_zaman':       { symbol: 'زم',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'maful_fih_makan':   { symbol: 'مك',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'zharf_makan':       { symbol: 'مك',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'hal':               { symbol: 'ح',      position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'tamyiz':            { symbol: 'تم',     position: 'top-right',    shorthand: 'tr', irabStatus: 'nashab' },
    'ismu_inna':         { symbol: 'فإ',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'khabaru_kana':      { symbol: 'خا',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'khabar_kana':       { symbol: 'خا',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'maful_liahlih':     { symbol: 'مل',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'maful_maah':        { symbol: 'مم',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },

    // Majrurat
    'mudhaf_ilaih':      { symbol: 'مض',     position: 'bottom-right', shorthand: 'br', irabStatus: 'jar' },
    'majrur_bil_harf':   { symbol: 'ج',      position: 'bottom-right', shorthand: 'br', irabStatus: 'jar' },

    // Tawabi'
    'tabi_marfu_naat':   { symbol: 'ن',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_manshub_naat': { symbol: 'ن',      position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'tabi_majrur_naat':  { symbol: 'ن',      position: 'bottom-right', shorthand: 'br', irabStatus: 'jar' },
    'naat':              { symbol: 'ن',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_marfu_athaf':  { symbol: 'ع',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_manshub_athaf':{ symbol: 'ع',      position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'tabi_majrur_athaf': { symbol: 'ع',      position: 'bottom-right', shorthand: 'br', irabStatus: 'jar' },
    'athaf':             { symbol: 'ع',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_marfu_taukid': { symbol: 'كد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'taukid':            { symbol: 'كد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_marfu_badal':  { symbol: 'بد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'tabi_manshub_badal':{ symbol: 'بد',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'tabi_majrur_badal': { symbol: 'بد',     position: 'bottom-right', shorthand: 'br', irabStatus: 'jar' },
    'badal':             { symbol: 'بد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },

    // Fi'il Mudhari'
    'mudhari_tajarrud':  { symbol: 'مض',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'mudhari_manshub':   { symbol: 'مض',     position: 'top-right',    shorthand: 'tr', irabStatus: 'nashab' },
    'mudhari_majzum':    { symbol: 'مض',     position: 'top-right',    shorthand: 'tr', irabStatus: 'jazm' },

    // Mustatsna & Munada
    'mustatsna':         { symbol: 'مس',     position: 'bottom-right', shorthand: 'br', irabStatus: 'nashab' },
    'munada':            { symbol: 'من',     position: 'top-right',    shorthand: 'tr', irabStatus: 'nashab' },

    // Grup Multi-I'rab (Menghubungkan 1 Simbol ke Seluruh Status I'rab Terkait)
    'group_naat':        { symbol: 'ص',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'group_athaf':       { symbol: 'ع',      position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'group_taukid':      { symbol: 'كد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'group_badal':       { symbol: 'بد',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
    'group_mudhari':     { symbol: 'مض',     position: 'top-right',    shorthand: 'tr', irabStatus: 'rafa' },
};

/**
 * Ekstrak taksonomi gramatikal dari data i'rab (pilihan wizard).
 * @param {Object} erabData - Objek pilihan i'rab dari wizard
 * @returns {{ grammar_type: string, irab_status: string, irab_role: string }}
 */
export function extractGrammarTaxonomy(erabData) {
    if (!erabData) return { grammar_type: '', irab_status: '', irab_role: '' };

    const pilihan = erabData.pilihan ||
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
        irab_role: kedudukan
    };
}

/**
 * Dapatkan rekomendasi simbol logat berdasarkan data i'rab dari wizard.
 * Mendukung pencarian ke grup multi-i'rab (Tawabi' & Mudhari').
 * @param {Object} erabData - Objek pilihan i'rab (hasil wizard)
 * @returns {{ symbol: string, position: string, shorthand: string } | null}
 */
export function getLogatFromErab(erabData) {
    if (!erabData) return null;

    const pilihan = erabData.pilihan ||
        (Array.isArray(erabData.wujuh) ? erabData.wujuh[erabData.activeWajhIndex || 0]?.pilihan : null) ||
        erabData;

    const kedudukanId = pilihan?.kedudukan || erabData.kedudukan || erabData.kedudukanId || '';
    const statusId = pilihan?.status || erabData.status || erabData.statusId || '';

    // 1. Cek langsung dari ID kedudukan
    const mapped = ERAB_TO_LOGAT_MAP[kedudukanId];
    if (mapped) return mapped;

    // 2. Cek apakah kedudukan ini anggota dari grup multi-i'rab (Tawabi' / Mudhari')
    const group = findKedudukanGroup(kedudukanId);
    if (group && ERAB_TO_LOGAT_MAP[group.id]) {
        const groupMapped = ERAB_TO_LOGAT_MAP[group.id];
        const isLower = statusId === 'nashab' || statusId === 'jar';
        return {
            ...groupMapped,
            position: isLower ? 'bottom-right' : groupMapped.position,
            shorthand: isLower ? 'br' : groupMapped.shorthand,
            irabStatus: statusId || groupMapped.irabStatus
        };
    }

    // 3. Fallback: kombinasi kedudukan + status (misal untuk tawabi' jika id-nya naat dan statusnya nashab/jar)
    if (kedudukanId && statusId) {
        const compositeKey = `${kedudukanId}_${statusId}`;
        if (ERAB_TO_LOGAT_MAP[compositeKey]) return ERAB_TO_LOGAT_MAP[compositeKey];

        const tabiKey = `tabi_${statusId}_${kedudukanId}`;
        if (ERAB_TO_LOGAT_MAP[tabiKey]) return ERAB_TO_LOGAT_MAP[tabiKey];
    }

    return null;
}

