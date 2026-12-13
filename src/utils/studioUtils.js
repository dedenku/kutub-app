import * as XLSX from 'xlsx';
import { serializeStructuredErabForExcel } from './erabExcelUtils';

/**
 * Daftar harakat Arab yang dapat dikontrol saat penghapusan.
 * Gunakan opsi `keep` untuk mempertahankan harakat tertentu.
 */
export const HARAKAT_OPTIONS = [
    { id: 'tasydid',   label: 'Tasydid (شدّة)',          unicode: '\u0651', defaultKeep: true },
    { id: 'sukun',    label: 'Sukun (سُكون)',            unicode: '\u0652', defaultKeep: false },
    { id: 'tanwin',   label: 'Tanwin (ـً ـٍ ـٌ)',         unicode: null,     defaultKeep: false, codepoints: ['\u064B','\u064C','\u064D'] },
    { id: 'madda',    label: 'Maddah atas (ـٓ)',          unicode: '\u0653', defaultKeep: false },
    { id: 'hamzaAbove', label: 'Hamzah atas (ـٔ)',       unicode: '\u0654', defaultKeep: false },
    { id: 'hamzaBelow', label: 'Hamzah bawah (ـٕ)',      unicode: '\u0655', defaultKeep: false },
    { id: 'superAlef', label: 'Alef kecil atas (ـٰ)',    unicode: '\u0670', defaultKeep: false },
];

/**
 * Hapus harakat dari teks Arab.
 * @param {string} text - Teks Arab input.
 * @param {Object} keepOptions - Objek { [id]: boolean } menentukan harakat yang TETAP dipertahankan.
 *   Secara default tasydid selalu dipertahankan.
 * @returns {string}
 */
export function removeHarakat(text, keepOptions = {}) {
    if (!text) return "";

    // Gabungkan defaultKeep dengan opsi user
    const keep = {};
    HARAKAT_OPTIONS.forEach(h => {
        keep[h.id] = h.id in keepOptions ? keepOptions[h.id] : h.defaultKeep;
    });

    // Bangun set codepoint yang akan dihapus
    const removeSet = new Set();
    // Semua harakat standar (U+064B–U+065F) + Quranic (U+06D6–U+06ED)
    for (let cp = 0x064B; cp <= 0x065F; cp++) removeSet.add(String.fromCharCode(cp));
    for (let cp = 0x06D6; cp <= 0x06ED; cp++) removeSet.add(String.fromCharCode(cp));
    removeSet.add('\u0670'); // Superscript Alef

    // Hapus codepoint yang ingin dipertahankan dari set
    HARAKAT_OPTIONS.forEach(h => {
        if (keep[h.id]) {
            if (h.unicode) removeSet.delete(h.unicode);
            if (h.codepoints) h.codepoints.forEach(cp => removeSet.delete(cp));
        }
    });

    return [...text].filter(ch => !removeSet.has(ch)).join('');
}

export function downloadFile(content, fileName, contentType) {
    const a = document.createElement("a");
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
}

export function downloadJSON(data, fileName) {
    downloadFile(JSON.stringify(data, null, 2), fileName, "application/json");
}

export function exportLessonToXLSX(lessonData, fileName) {
    if (!lessonData) return false;

    try {
        const workbook = XLSX.utils.book_new();

        // 1. Sheet Info (Metadata Pelajaran)
        const infoRows = [
            ["Kunci", "Nilai"],
            ["Judul Latin", lessonData.title || ""],
            ["Judul Arab", lessonData.titleArabic || ""],
            ["Terjemahan Lengkap", lessonData.fullTranslation || ""],
            ["Referensi", lessonData.reference || lessonData.sumber || ""],
            
            ["Premium", lessonData.isPremium ? "TRUE" : "FALSE"],
            ["Kitab", lessonData.bookSlug || "matan-taqrib"]
        ];
        const infoSheet = XLSX.utils.aoa_to_sheet(infoRows);
        XLSX.utils.book_append_sheet(workbook, infoSheet, "Info");

        // 2. Sheet Materi (Naskah Per-Kata)
        const materiRows = [
            ["Teks Arab", "Terjemahan", "Simbol Logat", "Pegon Indonesia", "I'rab", "Opsi Tasykil", "Kamus", "Pegon Sunda", "Pegon Jawa", "erab_data_json"]
        ];

        const textList = lessonData.textData || lessonData.content?.text || [];
        if (Array.isArray(textList)) {
            textList.forEach((paragraph, pIndex) => {
                if (!Array.isArray(paragraph)) return;

                let inSyairBlock = false;

                paragraph.forEach((word) => {
                    if (word.isShatrDivider) {
                        materiRows.push([word.isDecoratedShatr ? "|*|" : "||"]);
                        return;
                    }

                    if (word.isBaitDivider) {
                        materiRows.push(["||||"]);
                        return;
                    }

                    if (word.isSyair && !inSyairBlock) {
                        materiRows.push(["[SYAIR]"]);
                        inSyairBlock = true;
                    } else if (!word.isSyair && inSyairBlock) {
                        materiRows.push(["[/SYAIR]"]);
                        inSyairBlock = false;
                    }

                    if (word.isTasykilBreak || (typeof word.gundul === 'string' && word.gundul.startsWith('[TASYKIL_BREAK'))) {
                        const title = word.tasykilBreakTitle || (word.gundul && word.gundul.includes(':') ? word.gundul.replace(/^\[TASYKIL_BREAK\s*:\s*/i, '').replace(/\]$/, '').trim() : '');
                        materiRows.push([title ? `[TASYKIL_BREAK: ${title}]` : '[TASYKIL_BREAK]']);
                        return;
                    }

                    if (word.isNewLine) {
                        // 1 baris kosong untuk line-break di dalam paragraf
                        materiRows.push([]);
                        return;
                    }

                    let arabic = word.berharakat || word.gundul || "";
                    if (word.isDecoratedTitle) {
                        arabic = `=== ${arabic} ===`;
                    } else if (word.isTitle) {
                        arabic = `--- ${arabic} ---`;
                    }

                    const translation = word.terjemahan || "";

                    // Format Simbol Logat: "م:top-right;فاعِل:top-left"
                    const simbolList = word.simbol_logat || [];
                    const simbolLogatStr = Array.isArray(simbolList)
                        ? simbolList
                            .filter(s => s && s.symbol)
                            .map(s => `${s.symbol}:${s.position || 'top-right'}`)
                            .join(';')
                        : "";

                    const pegonId = word.pegon_id || word.pegon || "";
                    const irab = word.irab || "";
                    const tasykilStr = Array.isArray(word.tasykil_options)
                        ? word.tasykil_options.join(',')
                        : (word.tasykil_options || "");
                    const kamus = word.kamus || "";
                    const pegonSu = word.pegon_su || "";
                    const pegonJv = word.pegon_jv || "";

                    materiRows.push([
                        arabic,
                        translation,
                        simbolLogatStr,
                        pegonId,
                        irab,
                        tasykilStr,
                        kamus,
                        pegonSu,
                        pegonJv,
                        ...serializeStructuredErabForExcel(word)
                    ]);
                });

                if (inSyairBlock) {
                    materiRows.push(["[/SYAIR]"]);
                    inSyairBlock = false;
                }

                // 2 baris kosong sebagai pemisah antar-paragraf
                if (pIndex < textList.length - 1) {
                    materiRows.push([]);
                    materiRows.push([]);
                }
            });
        }

        const materiSheet = XLSX.utils.aoa_to_sheet(materiRows);
        XLSX.utils.book_append_sheet(workbook, materiSheet, "Materi");

        // 3. Sheet Kuis (Evaluasi Pilihan Ganda)
        const quizRows = [
            ["question", "context", "opt1", "opt2", "opt3", "opt4", "correct", "explanation"]
        ];

        const quizList = lessonData.quizData || lessonData.quiz || lessonData.content?.quiz || [];
        if (Array.isArray(quizList) && quizList.length > 0) {
            quizList.forEach((q) => {
                quizRows.push([
                    q.question || "",
                    q.context || "",
                    q.options?.[0] || "",
                    q.options?.[1] || "",
                    q.options?.[2] || "",
                    q.options?.[3] || "",
                    q.correctAnswer !== undefined ? q.correctAnswer : 0,
                    q.explanation || ""
                ]);
            });
        }

        const kuisSheet = XLSX.utils.aoa_to_sheet(quizRows);
        XLSX.utils.book_append_sheet(workbook, kuisSheet, "Kuis");

        // Nama file unduhan
        let cleanName = (fileName || lessonData.title || "pelajaran").toString();
        cleanName = cleanName.replace(/\.json$/i, '').replace(/\.xlsx$/i, '');
        const downloadName = `${cleanName}.xlsx`;

        XLSX.writeFile(workbook, downloadName);
        return true;
    } catch (err) {
        console.error("Gagal export materi ke XLSX:", err);
        return false;
    }
}

export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        console.error('Failed to copy: ', err);
        return false;
    }
};

export const readWorkbook = async (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const workbook = XLSX.read(e.target.result, { type: 'binary' });
                resolve(workbook);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsBinaryString(file);
    });
};

export const sheetToJson = (sheet) => {
    return XLSX.utils.sheet_to_json(sheet, { header: 1 });
};

// =============================================================================
// INLINE LOGAT MARKUP PARSER & SERIALIZER
// Format: {simbol:posisi}kata atau kata{simbol:posisi}
// Shorthand posisi: tr=top-right, br=bottom-right, tl=top-left, bl=bottom-left
// =============================================================================

/** Tabel konversi shorthand posisi ke nama kanonik */
export const POSITION_SHORTHAND_MAP = {
    'tr': 'top-right',
    'br': 'bottom-right',
    'tl': 'top-left',
    'bl': 'bottom-left',
    'top': 'top',
    'bottom': 'bottom',
    'fawqaha': 'top-right',
    'tahtaha': 'bottom-right',
    'hidzaaha': 'top-right', // samping -> top-right sebagai visual default
};

/** Tabel kebalikan: nama kanonik -> shorthand */
export const POSITION_CANONICAL_MAP = {
    'top-right': 'tr',
    'bottom-right': 'br',
    'top-left': 'tl',
    'bottom-left': 'bl',
    'top': 'top',
    'bottom': 'bottom',
};

/**
 * Normalisasi shorthand posisi ke nama kanonik.
 * @param {string} pos - Kode posisi (shorthand atau kanonik)
 * @returns {string} - Nama posisi kanonik
 */
export function normalizePosition(pos) {
    if (!pos) return 'top-right';
    const lower = String(pos).toLowerCase().trim();
    return POSITION_SHORTHAND_MAP[lower] || lower;
}

/**
 * Parse satu token kata naskah mentah yang mungkin mengandung markup inline logat.
 * Mendukung format:
 *   - Prefix: {simbol:posisi}kata  (kurung kurawal)
 *   - Suffix: kata{simbol:posisi}
 *   - Bracket: [simbol:posisi]kata (kurung siku, format alternatif)
 *   - Multiple: {م:tr}{خ:tr}kata
 *
 * @param {string} rawWord - String kata mentah
 * @returns {{ cleanArabic: string, simbolLogat: Array<{symbol: string, position: string, shorthand: string}> }}
 */
export function parseInlineLogatToken(rawWord) {
    if (!rawWord || typeof rawWord !== 'string') {
        return { cleanArabic: rawWord || '', simbolLogat: [] };
    }

    const simbolLogat = [];
    let text = rawWord.trim();

    // Regex untuk ekstrak semua token {simbol:posisi} atau [simbol:posisi]
    const INLINE_REGEX = /\{([^}:]+):([^}]+)\}|\[([^\]:]+):([^\]]+)\]/g;
    const extractedTokens = [];

    let match;
    while ((match = INLINE_REGEX.exec(rawWord)) !== null) {
        const symbol = (match[1] || match[3] || '').trim();
        const posShorthand = (match[2] || match[4] || '').trim();
        if (symbol) {
            extractedTokens.push({
                symbol,
                position: normalizePosition(posShorthand),
                shorthand: posShorthand
            });
        }
    }

    if (extractedTokens.length > 0) {
        simbolLogat.push(...extractedTokens);
        // Bersihkan semua markup dari teks
        text = text.replace(/\{[^}]+\}|\[[^\]]+\]/g, '').trim();
    }

    return { cleanArabic: text, simbolLogat };
}

/**
 * Serializer: ubah objek kata kembali ke teks ber-tag inline.
 * Format output: {simbol:shorthand}kata
 *
 * @param {Object} word - Objek kata dengan `berharakat` dan `simbol_logat`
 * @returns {string} - Teks berformat inline markup
 */
export function formatInlineLogatToken(word) {
    if (!word) return '';
    const text = word.berharakat || word.gundul || '';
    const simbolList = Array.isArray(word.simbol_logat) ? word.simbol_logat : [];

    if (simbolList.length === 0) return text;

    const tags = simbolList
        .filter(s => s && s.symbol)
        .map(s => {
            const shorthand = POSITION_CANONICAL_MAP[s.position] || s.position || 'tr';
            return `{${s.symbol}:${shorthand}}`;
        })
        .join('');

    return `${tags}${text}`;
}

/**
 * Serialize teks dari array kata (paragraph) ke format inline markup.
 * @param {Array} words - Array objek kata
 * @returns {string} - Teks dengan markup inline, dipisah spasi
 */
export function serializeParagraphToRaw(words) {
    if (!Array.isArray(words)) return '';
    return words
        .filter(w => !w.isNewLine && !w.isShatrDivider && !w.isBaitDivider)
        .map(w => formatInlineLogatToken(w))
        .join(' ');
}

