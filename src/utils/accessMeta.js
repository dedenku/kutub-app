/**
 * Utilitas Tunggal (Single Source of Truth) untuk Status & Metadata Hak Akses Kitab & VIP
 * Digunakan secara konsisten di AdminAccessPage, AdminUsersPage, AdminNotificationsPage, dan UserDrawer.
 */

// Helper konversi Slug Kitab menjadi Judul Kitab Latin yang Rapi
export const formatBookTitleLatin = (slug) => {
    if (!slug) return 'Kitab Kuning';
    const s = String(slug).toLowerCase().trim();
    if (s === 'all' || s === 'vip' || s === 'semua' || s === 'all-books-vip' || s === 'all-books') return 'Semua Kitab (VIP)';
    if (s === 'matan-taqrib' || s === 'taqrib') return 'Matan Taqrib';
    if (s === 'safinatun-najah' || s === 'safinah') return 'Safinatun Najah';
    if (s === 'fathul-qorib' || s === 'fathul-qarib') return 'Fathul Qorib';
    if (s === 'jurumiyah' || s === 'al-jurumiyah') return 'Matan Al-Ajurrumiyyah';
    if (s === 'imrithi' || s === 'al-imrithi') return 'Nazham Al-Imrithi';
    if (s === 'alfiyah' || s === 'alfiyah-ibnu-malik') return 'Alfiyah Ibnu Malik';
    if (s === 'bulughul-maram') return 'Bulughul Maram';
    if (s === 'riyadhus-shalihin') return 'Riyadhus Shalihin';
    if (s === 'arbain-nawawi') return "Hadits Arba'in An-Nawawiyyah";
    if (s === 'aqidatul-awam') return 'Aqidatul Awam';
    if (s === 'bidayatul-hidayah') return 'Bidayatul Hidayah';
    if (s === "ta'lim-muta'allim" || s === 'talim-mutallim') return "Ta'limul Muta'allim";

    return slug
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
};

/**
 * Format tanggal & waktu lengkap Bahasa Indonesia: "25 September 2026 pukul 21:40 WIB"
 */
export const formatDateTimeIndo = (dateStr, fallback = '-') => {
    if (!dateStr) return fallback;
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return fallback;
        const datePart = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const hours = String(d.getHours()).padStart(2, '0');
        const mins = String(d.getMinutes()).padStart(2, '0');
        return `${datePart} pukul ${hours}:${mins} WIB`;
    } catch {
        return fallback;
    }
};

/**
 * Format tanggal pendek Bahasa Indonesia: "25 Sep 2026"
 */
export const formatDateShortIndo = (dateStr, fallback = '-') => {
    if (!dateStr) return fallback;
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return fallback;
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
        return fallback;
    }
};

/**
 * Hitung perkiraan tanggal berakhir baru jika ditambah N hari.
 * Aturan: Jika hak akses dicabut (isRevoked), akumulasi BATAL dan hitung murni dari sekarang.
 *         Jika endsAt lama masih di masa depan dan TIDAK dicabut, tambahkan dari endsAt lama.
 *         Jika endsAt lama sudah lewat / null, tambahkan dari sekarang (Date.now()).
 */
export const calculateNewEndsAt = (currentEndsAt, addedDays = 0, isRevoked = false) => {
    const days = parseInt(addedDays, 10) || 0;
    const now = new Date();
    let baseDate = now;

    if (!isRevoked && currentEndsAt) {
        const d = new Date(currentEndsAt);
        if (!isNaN(d.getTime()) && d > now) {
            baseDate = d;
        }
    }

    const newDate = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    return newDate.toISOString();
};

/**
 * Menghitung status dan metadata hak akses secara presisi
 * URUTAN PENGECEKAN SANGAT KRUSIAL:
 * 1. is_revoked (Dicabut)
 * 2. expired (Kedaluwarsa)
 * 3. expiring_soon (Segera Berakhir <= 7 hari)
 * 4. active (Aktif Selamanya / Masih Aktif)
 */
export const getAccessMeta = (item = {}) => {
    const rawType = (item.access_type || 'rent').toLowerCase();
    
    // 1. Tipe Akses
    const typeLabel = {
        buy: 'Beli Penuh',
        rent: 'Sewa Waktu',
        gift: 'Hibah',
        lifetime: 'Seumur Hidup'
    }[rawType] || rawType.toUpperCase();

    // 2. Hitung Sisa Hari Presisi
    const now = new Date();
    let remainingDays = item.remaining_days;
    const hasEnd = Boolean(item.ends_at);

    if (remainingDays == null && hasEnd) {
        const diffMs = new Date(item.ends_at) - now;
        remainingDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    }

    // 3. Tentukan Kunci Status
    let statusKey = 'active';
    if (item.is_revoked === true || item.status === 'revoked') {
        statusKey = 'revoked';
    } else if (hasEnd && new Date(item.ends_at) <= now) {
        statusKey = 'expired';
    } else if (hasEnd && remainingDays != null && remainingDays <= 7 && remainingDays >= 0) {
        statusKey = 'expiring_soon';
    } else {
        statusKey = 'active';
    }

    // 4. Label Status & Warna Tone
    let statusLabel = 'Aktif';
    let tone = 'success'; // 'success' | 'warning' | 'danger' | 'muted' | 'indigo'

    switch (statusKey) {
        case 'revoked':
            statusLabel = 'Dicabut';
            tone = 'muted';
            break;
        case 'expired':
            statusLabel = 'Kedaluwarsa';
            tone = 'danger';
            break;
        case 'expiring_soon':
            statusLabel = remainingDays <= 1 
                ? '⚠️ Berakhir Besok (H-1)' 
                : `Sisa ${remainingDays} Hari Lagi`;
            tone = remainingDays <= 1 ? 'danger' : 'warning';
            break;
        case 'active':
        default:
            statusLabel = hasEnd 
                ? `Aktif (${remainingDays != null ? `${remainingDays}h` : 'Berwaktu'})` 
                : 'Aktif Selamanya';
            tone = hasEnd ? 'success' : 'indigo';
            break;
    }

    return {
        typeKey: rawType,
        typeLabel,
        hasEnd,
        statusKey,
        statusLabel,
        remainingDays,
        tone,
        formattedEndsAt: formatDateTimeIndo(item.ends_at, '-'),
        formattedEndsAtShort: formatDateShortIndo(item.ends_at, '-'),
        bookTitleLatin: formatBookTitleLatin(item.book_slug)
    };
};
