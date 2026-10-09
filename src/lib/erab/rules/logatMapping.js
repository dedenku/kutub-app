// Pemetaan Simbol Logat Pesantren (Kutub App) ke Pilihan Kedudukan I'rab Otomatis
// Mendukung pemetaan berbasis posisi spesifik (position:symbol) dan fallback simbol umum

export const POSITIONAL_LOGAT_MAP = {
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
    'N': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Na\'at / Sifat'
    },
    'ن': {
        kedudukanId: 'tabi_marfu_naat',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Na\'at / Sifat'
    },
    'A': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Ma\'thuf / \'Athaf'
    },
    'ع': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Ma\'thuf / \'Athaf'
    },
    'با': {
        kedudukanId: 'tabi_marfu_athaf',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: '\'Athaf Bayan'
    },
    'Tk': {
        kedudukanId: 'tabi_marfu_taukid',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Taukid'
    },
    'تك': {
        kedudukanId: 'tabi_marfu_taukid',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Taukid'
    },
    'B': {
        kedudukanId: 'tabi_marfu_badal',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Badal'
    },
    'بد': {
        kedudukanId: 'tabi_marfu_badal',
        jenisId: 'isim_murab',
        statusId: 'rafa',
        label: 'Badal'
    }
};

/**
 * Parsing struktur simbol logat (bisa format array objek, atau teks CSV seperti "top-right:U., bottom:M")
 */
export function parseLogatTokens(rawSimbolLogat) {
    if (!rawSimbolLogat) return [];
    if (Array.isArray(rawSimbolLogat)) {
        return rawSimbolLogat.map(item => {
            if (typeof item === 'string') {
                const parts = item.split(':');
                return parts.length > 1 
                    ? { position: parts[0].trim(), symbol: parts.slice(1).join(':').trim() }
                    : { position: '', symbol: item.trim() };
            }
            return { position: item?.position || '', symbol: item?.symbol || '' };
        }).filter(e => e.symbol);
    }
    const str = String(rawSimbolLogat).trim();
    const items = str.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    const parsed = [];
    for (const item of items) {
        const parts = item.split(':');
        if (parts.length >= 2) {
            parsed.push({ position: parts[0].trim(), symbol: parts.slice(1).join(':').trim() });
        } else {
            parsed.push({ position: '', symbol: item });
        }
    }
    return parsed;
}

/**
 * Mencari rekomendasi i'rab berdasarkan simbol logat yang tersimpan di kata
 * Sadar posisi: membedakan 'bottom:M' (muta'alliq) dan 'top-right:M' (maf'ul muthlaq)
 */
export function getSuggestionFromLogat(rawSimbolLogat) {
    if (!rawSimbolLogat) return null;
    const tokens = parseLogatTokens(rawSimbolLogat);
    if (!tokens || tokens.length === 0) return null;

    for (const token of tokens) {
        const cleanSymbol = (token.symbol || '').replace(/^\[|\]$/g, '').trim();

        // 1. Cek kecocokan berbasis posisi spesifik jika tersedia
        if (token.position) {
            const posKey = `${token.position}:${token.symbol}`;
            const cleanPosKey = `${token.position}:${cleanSymbol}`;
            const matchedPos = POSITIONAL_LOGAT_MAP[posKey] || POSITIONAL_LOGAT_MAP[cleanPosKey];
            if (matchedPos) {
                return {
                    simbol: token.symbol,
                    position: token.position,
                    ...matchedPos
                };
            }
        }

        // 2. Fallback kecocokan simbol umum
        const matchedGeneral = LOGAT_TO_ERAB_MAP[token.symbol] || LOGAT_TO_ERAB_MAP[cleanSymbol];
        if (matchedGeneral) {
            return {
                simbol: token.symbol,
                position: token.position,
                ...matchedGeneral
            };
        }
    }

    return null;
}
