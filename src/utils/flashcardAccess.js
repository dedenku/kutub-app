/**
 * Single Source of Truth untuk Otorisasi Fitur Flashcard Eksklusif (VIP & Sewa/Beli Kitab).
 * Catatan penting: Kitab gratis (isFree === true) TIDAK otomatis membuka flashcard.
 * Pengguna wajib berlangganan VIP aktif atau memiliki sewa/pembelian aktif pada kitab terkait.
 */

const isPurchaseActive = (purchase, now = new Date()) => {
    if (!purchase) return false;
    if (!purchase.expires_at) return true; // Pembelian penuh / lifetime / hibah permanen
    return new Date(purchase.expires_at) > now;
};

/**
 * Memeriksa apakah pengguna berhak menggunakan flashcard untuk kitab tertentu.
 * @param {string} bookSlug
 * @param {{ user?: object, isAdmin?: boolean, isPro?: boolean, userPurchases?: Array }} auth
 * @returns {boolean}
 */
export const canUseFlashcardForBook = (bookSlug, auth = {}) => {
    if (!auth?.user || !bookSlug) return false;
    if (auth.isAdmin || auth.isPro) return true;

    const now = new Date();
    const purchases = Array.isArray(auth.userPurchases) ? auth.userPurchases : [];
    return purchases.some((p) => p.book_slug === bookSlug && isPurchaseActive(p, now));
};

/**
 * Memeriksa apakah pengguna memiliki akses flashcard untuk minimal satu kitab (VIP, Admin, atau sewa/beli aktif).
 * @param {{ user?: object, isAdmin?: boolean, isPro?: boolean, userPurchases?: Array }} auth
 * @returns {boolean}
 */
export const hasAnyFlashcardAccess = (auth = {}) => {
    if (!auth?.user) return false;
    if (auth.isAdmin || auth.isPro) return true;

    const now = new Date();
    const purchases = Array.isArray(auth.userPurchases) ? auth.userPurchases : [];
    return purchases.some((p) => isPurchaseActive(p, now));
};

/**
 * Memisahkan daftar pointer flashcard menjadi kartu yang dapat diakses vs terkunci (kedaluwarsa).
 * @param {Array} flashcards
 * @param {{ user?: object, isAdmin?: boolean, isPro?: boolean, userPurchases?: Array }} auth
 */
export const partitionFlashcardsByAccess = (flashcards = [], auth = {}) => {
    const accessibleCards = [];
    const lockedCards = [];
    const lockedBookSlugSet = new Set();

    for (const card of flashcards) {
        if (canUseFlashcardForBook(card.bookSlug, auth)) {
            accessibleCards.push(card);
        } else {
            lockedCards.push(card);
            if (card.bookSlug) lockedBookSlugSet.add(card.bookSlug);
        }
    }

    return {
        accessibleCards,
        lockedCards,
        lockedBookSlugs: Array.from(lockedBookSlugSet),
    };
};
