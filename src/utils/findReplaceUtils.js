import { removeHarakat } from './studioUtils';

/**
 * Normalisasi teks Arab untuk pencarian fleksibel
 * - Menghapus harakat & tatweel
 * - Menyeragamkan variasi Alif/Hamzah, Ta Marbuthah, Ya/Alif Maqshurah
 */
export function normalizeArabicText(text = '', options = {}) {
    if (!text) return '';
    let str = String(text);

    if (options.ignoreHarakat !== false) {
        str = str.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    }

    if (options.normalizeAlef !== false) {
        str = str.replace(/[أإآٱ]/g, 'ا');
    }
    if (options.normalizeTaMarbutha !== false) {
        str = str.replace(/ة/g, 'ه');
    }
    if (options.normalizeYa !== false) {
        str = str.replace(/[ىي]/g, 'ي');
    }

    return str.trim();
}

/**
 * Deteksi apakah teks input mengandung karakter aksara Arab / Pegon
 */
export function isArabicText(text = '') {
    if (!text) return false;
    // Rentang blok Unicode Arab, Arab Supplement, Arab Extended-A
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

/**
 * Escape karakter spesial regex
 */
export function escapeRegExp(string) {
    return String(string).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Bangun ekspresi reguler (RegExp) untuk pencarian teks
 * Mendukung opsi:
 * - ignoreHarakat: pencocokan harakat fleksibel untuk teks Arab/Pegon
 * - matchCase: sensitif huruf besar/kecil (untuk teks Latin)
 * - wholeWord: pencocokan batas kata utuh
 */
export function buildSearchRegex(query = '', options = {}) {
    if (!query) return null;

    const {
        matchCase = false,
        wholeWord = false,
        ignoreHarakat = true
    } = options;

    const isArab = isArabicText(query);
    const flags = matchCase && !isArab ? 'g' : 'gi';

    if (isArab && ignoreHarakat) {
        // Hapus harakat dari query pencari
        const cleanQuery = query.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
        if (!cleanQuery) return null;

        const diacritics = '[\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640]*';

        // Susun pola dengan menyisipkan slot harakat di antara tiap karakter
        let pattern = '';
        for (let i = 0; i < cleanQuery.length; i++) {
            const ch = cleanQuery[i];
            let charClass = escapeRegExp(ch);

            // Fleksibilitas huruf Arab umum jika opsi diaktifkan
            if (/[اأإآٱ]/.test(ch)) {
                charClass = '[اأإآٱ]';
            } else if (/[هة]/.test(ch)) {
                charClass = '[هة]';
            } else if (/[يى]/.test(ch)) {
                charClass = '[يى]';
            }

            pattern += charClass + diacritics;
        }

        if (wholeWord) {
            // Batas kata non-Arab / spasi / tanda baca
            pattern = `(?:^|[\\s\\p{P}])${pattern}(?=[\\s\\p{P}]|$)`;
        }

        return new RegExp(pattern, flags);
    }

    // Pola pencarian teks Latin / pencocokan eksak
    let escaped = escapeRegExp(query);
    if (wholeWord) {
        // Gunakan batas kata Unicode \b
        escaped = `\\b${escaped}\\b`;
    }

    return new RegExp(escaped, flags);
}

/**
 * Ambil teks dari field kata sesuai kategori target
 */
export function getWordFieldText(word, field) {
    if (!word) return '';

    switch (field) {
        case 'arab':
            // Prioritas berharakat, jika kosong gunakan gundul
            return word.berharakat || word.gundul || '';
        case 'id_latin': {
            if (typeof word.terjemahan === 'object' && word.terjemahan !== null) {
                return word.terjemahan.indonesia || '';
            }
            return word.terjemahan || '';
        }
        case 'pegon_id':
            return word.pegon_id || word.pegon || '';
        case 'pegon_su':
            return word.pegon_su || '';
        case 'pegon_jv':
            return word.pegon_jv || '';
        default:
            return '';
    }
}

/**
 * Buat snippet kalimat sekitar kata yang cocok untuk pratinjau daftar hasil
 */
export function buildContextSnippet(paragraph = [], targetWIndex, maxLength = 60) {
    if (!Array.isArray(paragraph) || targetWIndex < 0 || targetWIndex >= paragraph.length) {
        return '';
    }

    const start = Math.max(0, targetWIndex - 2);
    const end = Math.min(paragraph.length - 1, targetWIndex + 2);
    const words = [];

    for (let i = start; i <= end; i++) {
        const w = paragraph[i];
        if (!w) continue;
        const arab = w.berharakat || w.gundul || '';
        if (arab) words.push(arab);
    }

    let snippet = words.join(' ');
    if (snippet.length > maxLength) {
        snippet = snippet.substring(0, maxLength) + '...';
    }
    return snippet;
}

/**
 * Cari seluruh kecocokan dalam struktur textData (array of paragraphs)
 *
 * @param {Array} textData - array of paragraph arrays
 * @param {string} query - kata yang dicari
 * @param {Object} options - { targetField, matchCase, wholeWord, ignoreHarakat }
 *   targetField bisa berupa string ('all', 'arab', dll.) atau array string ['arab', 'pegon_id']
 * @returns {Array} array of match objects
 */
export function findMatchesInChapter(textData = [], query = '', options = {}) {
    if (!Array.isArray(textData) || !query || !query.trim()) {
        return [];
    }

    // Normalisasi targetField ke array
    const rawTarget = options.targetField || 'all';
    const targetArr = Array.isArray(rawTarget) ? rawTarget : [rawTarget];
    const isAllMode = targetArr.includes('all') || targetArr.length === 0;

    const regex = buildSearchRegex(query.trim(), options);
    if (!regex) return [];

    const matches = [];
    const fieldsToInspect = isAllMode
        ? ['arab', 'id_latin', 'pegon_id', 'pegon_su', 'pegon_jv']
        : targetArr;

    textData.forEach((paragraph, pIndex) => {
        if (!Array.isArray(paragraph)) return;

        paragraph.forEach((word, wIndex) => {
            if (!word) return;

            for (const field of fieldsToInspect) {
                const textVal = getWordFieldText(word, field);
                if (!textVal || typeof textVal !== 'string') continue;

                // Reset lastIndex regex
                regex.lastIndex = 0;
                const matchResult = regex.exec(textVal);

                if (matchResult) {
                    const matchedText = matchResult[0];
                    const snippet = buildContextSnippet(paragraph, wIndex);

                    matches.push({
                        id: `${pIndex}-${wIndex}-${field}`,
                        pIndex,
                        wIndex,
                        field,
                        originalVal: textVal,
                        matchedText,
                        snippet,
                        wordArab: word.berharakat || word.gundul || '...'
                    });

                    // Jika mode 'all', cukup catat 1 kecocokan per kata (field pertama yang cocok)
                    if (isAllMode) {
                        break;
                    }
                }
            }
        });
    });

    return matches;
}

/**
 * Terapkan penggantian teks pada satu kata tertentu
 *
 * @param {Object} word - objek kata yang akan dimodifikasi
 * @param {string} field - 'arab' | 'id_latin' | 'pegon_id' | 'pegon_su' | 'pegon_jv'
 * @param {string} searchQuery - kata pencarian
 * @param {string} replaceQuery - kata pengganti
 * @param {Object} options - opsi pencarian (ignoreHarakat, matchCase, wholeWord)
 * @returns {Object} objek kata baru setelah penggantian
 */
export function applyReplacementToWord(word, field, searchQuery, replaceQuery = '', options = {}) {
    if (!word) return word;

    const updatedWord = { ...word };
    const regex = buildSearchRegex(searchQuery.trim(), options);
    if (!regex) return word;

    switch (field) {
        case 'arab': {
            const currentArab = updatedWord.berharakat || updatedWord.gundul || '';
            const newArab = currentArab.replace(regex, replaceQuery);
            updatedWord.berharakat = newArab;
            updatedWord.gundul = removeHarakat(newArab);
            break;
        }
        case 'id_latin': {
            if (typeof updatedWord.terjemahan === 'object' && updatedWord.terjemahan !== null) {
                const cur = updatedWord.terjemahan.indonesia || '';
                updatedWord.terjemahan = {
                    ...updatedWord.terjemahan,
                    indonesia: cur.replace(regex, replaceQuery)
                };
            } else {
                const cur = String(updatedWord.terjemahan || '');
                updatedWord.terjemahan = cur.replace(regex, replaceQuery);
            }
            break;
        }
        case 'pegon_id': {
            const cur = String(updatedWord.pegon_id || updatedWord.pegon || '');
            const replaced = cur.replace(regex, replaceQuery);
            updatedWord.pegon_id = replaced;
            updatedWord.pegon = replaced;
            break;
        }
        case 'pegon_su': {
            const cur = String(updatedWord.pegon_su || '');
            updatedWord.pegon_su = cur.replace(regex, replaceQuery);
            break;
        }
        case 'pegon_jv': {
            const cur = String(updatedWord.pegon_jv || '');
            updatedWord.pegon_jv = cur.replace(regex, replaceQuery);
            break;
        }
        default:
            break;
    }

    return updatedWord;
}

