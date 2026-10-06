/**
 * Aturan Visibilitas & Hak Akses Kitab Terpusat
 * Mengatur hak akses untuk kitab berstatus:
 * 1. 'public': Dapat dilihat dan diakses publik (bab berbayar diproteksi terpisah)
 * 2. 'subscribers_only': Khusus santri berbayar/VIP/pemilik sewa/beli permanen
 * 3. 'hidden' (atau isVisible === false): Mode draft/arsip, hanya dapat dilihat oleh Admin
 */

/**
 * Memeriksa apakah suatu kitab boleh tampil dalam daftar (Katalog, Beranda, Dropdown Sidebar, dsb)
 * @param {Object} book Objek kitab
 * @param {Object} auth Objek status autentikasi { isAdmin, isPro, hasBookAccess }
 * @returns {boolean}
 */
export const canUserSeeBookInList = (book, auth = {}) => {
    if (!book) return false;

    const { isAdmin = false, isPro = false, hasBookAccess } = auth;

    // 1. Kitab tersembunyi (Hidden / Draft / Arsip)
    const isHidden = book.visibility === 'hidden' || book.isVisible === false;
    if (isHidden) {
        return Boolean(isAdmin);
    }

    // 2. Kitab khusus pelanggan / penyewa (Subscribers Only)
    const isSubscribersOnly = book.visibility === 'subscribers_only';
    if (isSubscribersOnly) {
        if (isAdmin || isPro) return true;
        if (hasBookAccess && typeof hasBookAccess === 'function') {
            return Boolean(hasBookAccess(book.slug, Boolean(book.isFree)));
        }
        return false;
    }

    // 3. Kitab publik
    return true;
};

/**
 * Memeriksa apakah pengguna diizinkan membuka isi konten halaman baca / daftar isi kitab via URL langsung
 * @param {Object} book Objek kitab
 * @param {Object} auth Objek status autentikasi { isAdmin, isPro, hasBookAccess }
 * @returns {{ allowed: boolean, reason: 'hidden' | 'subscribers_only' | 'not_found' | null }}
 */
export const canUserAccessBookContent = (book, auth = {}) => {
    if (!book) {
        return { allowed: false, reason: 'not_found' };
    }

    const { isAdmin = false, isPro = false, hasBookAccess } = auth;

    // 1. Kitab tersembunyi (Hidden / Draft / Arsip)
    const isHidden = book.visibility === 'hidden' || book.isVisible === false;
    if (isHidden) {
        if (isAdmin) {
            return { allowed: true, reason: null };
        }
        return { allowed: false, reason: 'hidden' };
    }

    // 2. Kitab khusus pelanggan / penyewa (Subscribers Only)
    const isSubscribersOnly = book.visibility === 'subscribers_only';
    if (isSubscribersOnly) {
        if (isAdmin || isPro) {
            return { allowed: true, reason: null };
        }
        const hasAccess = hasBookAccess && typeof hasBookAccess === 'function'
            ? hasBookAccess(book.slug, Boolean(book.isFree))
            : false;

        if (hasAccess) {
            return { allowed: true, reason: null };
        }
        return { allowed: false, reason: 'subscribers_only' };
    }

    // 3. Kitab publik
    return { allowed: true, reason: null };
};

/**
 * Helper untuk menyaring array daftar kitab sesuai hak akses pengguna
 * @param {Array} books Daftar kitab mentah
 * @param {Object} auth Objek autentikasi { isAdmin, isPro, hasBookAccess }
 * @returns {Array} Daftar kitab yang diizinkan tampil
 */
export const filterBooksForUser = (books = [], auth = {}) => {
    if (!Array.isArray(books)) return [];
    return books.filter(b => canUserSeeBookInList(b, auth));
};
