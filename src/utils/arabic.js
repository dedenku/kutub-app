// Utility helper untuk teks Arab, deteksi arah (RTL), dan manipulasi teks Markdown

export const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

/**
 * Menghitung rasio karakter Arab dalam teks (0.0 sampai 1.0)
 */
export const arabicRatio = (text = '') => {
    if (!text) return 0;
    const str = typeof text === 'string' ? text : String(text || '');
    // Hilangkan spasi, angka, dan tanda baca agar perhitungan akurat pada hurufnya saja
    const letters = str.replace(/[\s\d\p{P}\p{S}]/gu, '');
    if (!letters) return 0;
    const arabicMatches = letters.match(ARABIC_RE);
    return (arabicMatches ? arabicMatches.length : 0) / letters.length;
};

/**
 * Mengecek apakah teks mengandung huruf Arab
 */
export const hasArabic = (text = '') => {
    return ARABIC_RE.test(typeof text === 'string' ? text : String(text || ''));
};

/**
 * Ekstraksi teks murni dari AST Hast node react-markdown secara rekursif
 */
export const extractNodeText = (node) => {
    if (!node) return '';
    if (node.type === 'text') return node.value || '';
    if (Array.isArray(node.children)) {
        return node.children.map(extractNodeText).join('');
    }
    return '';
};

/**
 * Slugify nama file yang aman untuk huruf Latin dan nama Arab
 */
export const slugifyUnicode = (text = '', fallback = 'naskah') => {
    if (!text) return fallback;
    const clean = String(text)
        .trim()
        .toLowerCase()
        // Ganti spasi & underscore jadi dash
        .replace(/[\s_]+/g, '-')
        // Izinkan huruf Latin, Angka, dan huruf Arab
        .replace(/[^\w\-\u0600-\u06FF]/g, '')
        // Hilangkan dash bertumpuk
        .replace(/--+/g, '-')
        .replace(/^-+|-+$/g, '');
    return clean || fallback;
};

/**
 * Helper penyisipan teks ke textarea tanpa merusak riwayat Undo (Ctrl+Z)
 */
export const replaceRangeInTextarea = (ta, start, end, text, selectInner) => {
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(start, end);

    // Coba execCommand terlebih dahulu untuk mempertahankan undo stack native browser
    const executed = document.execCommand?.('insertText', false, text);
    if (!executed) {
        // Fallback ke setRangeText standar
        ta.setRangeText(text, start, end, 'end');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
    }

    if (selectInner) {
        const newStart = start + selectInner.offset;
        const newEnd = newStart + selectInner.length;
        ta.setSelectionRange(newStart, newEnd);
    }
};

/**
 * Helper pembungkus teks terpilih (misal: **tebal**)
 */
export const wrapSelectionInTextarea = (ta, before, after = '', placeholder = '') => {
    if (!ta) return;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const val = ta.value;
    const selected = val.slice(s, e) || placeholder;
    replaceRangeInTextarea(ta, s, e, before + selected + after, {
        offset: before.length,
        length: selected.length
    });
};
