import { appConfig } from '../config/app-config';

/**
 * Format angka ke format mata uang Rupiah (contoh: Rp 49.000)
 */
export const formatRupiah = (number) => {
    if (number === null || number === undefined || isNaN(number)) return 'Rp 0';
    return `Rp ${Number(number).toLocaleString('id-ID')}`;
};

export const DEFAULT_VIP_PLANS = {
    30: {
        id: 'vip_30',
        durationDays: 30,
        isAllBooks: true,
        price: 49000,
        originalPrice: 99000,
        label: 'VIP 1 Bulan (30 Hari)',
        badge: 'Uji Coba',
        enabled: true,
        description: 'Buka seluruh bab Pro di SEMUA kitab yang ada di perpustakaan selama 30 hari.'
    },
    90: {
        id: 'vip_90',
        durationDays: 90,
        isAllBooks: true,
        price: 119000,
        originalPrice: 220000,
        label: 'VIP 3 Bulan (90 Hari)',
        badge: '1 Triwulan',
        enabled: true,
        description: 'Akses seluruh bab Pro di SEMUA kitab selama 3 bulan (90 hari).'
    },
    180: {
        id: 'vip_180',
        durationDays: 180,
        isAllBooks: true,
        price: 199000,
        originalPrice: 390000,
        label: 'VIP 6 Bulan (180 Hari)',
        badge: '1 Semester',
        enabled: true,
        description: 'Akses seluruh bab Pro di SEMUA kitab selama 6 bulan (180 hari).'
    },
    365: {
        id: 'vip_365',
        durationDays: 365,
        isAllBooks: true,
        price: 349000,
        originalPrice: 690000,
        label: 'VIP 1 Tahun (365 Hari)',
        badge: 'Super Hemat',
        enabled: true,
        description: 'Akses perpustakaan penuh selama 1 tahun (365 hari).'
    }
};

/**
 * Mendapatkan seluruh daftar paket VIP multi-durasi dari cache/settings
 */
export const getVIPPlans = (customSettings = null) => {
    let rawPlans = DEFAULT_VIP_PLANS;

    try {
        if (customSettings?.vip_plans?.plans) {
            rawPlans = { ...DEFAULT_VIP_PLANS, ...customSettings.vip_plans.plans };
        } else {
            const local = localStorage.getItem('kutub_admin_vip_plans');
            if (local) {
                const parsed = JSON.parse(local);
                if (parsed && typeof parsed === 'object') {
                    rawPlans = { ...DEFAULT_VIP_PLANS, ...parsed };
                }
            }
        }
    } catch (e) {
        console.warn('Failed parsing VIP plans settings:', e);
    }

    const durations = [30, 90, 180, 365];
    const all = durations.map(days => {
        const raw = rawPlans[days] || DEFAULT_VIP_PLANS[days];
        const price = Number(raw.price || DEFAULT_VIP_PLANS[days].price);
        const originalPrice = Number(raw.originalPrice || DEFAULT_VIP_PLANS[days].originalPrice);
        const discountPercent = originalPrice > price ? Math.round((1 - (price / originalPrice)) * 100) : 0;
        const dailyPrice = Math.round(price / days);

        return {
            ...raw,
            id: raw.id || `vip_${days}`,
            durationDays: days,
            isAllBooks: true,
            price,
            originalPrice: originalPrice > 0 ? originalPrice : null,
            discountPercent,
            dailyPrice,
            priceFormatted: formatRupiah(price),
            originalPriceFormatted: originalPrice > 0 ? formatRupiah(originalPrice) : null,
            dailyPriceFormatted: formatRupiah(dailyPrice),
            enabled: raw.enabled !== false
        };
    });

    return {
        allPlans: all,
        enabledPlans: all.filter(p => p.enabled)
    };
};

/**
 * Mendapatkan Konfigurasi Paket VIP / Akses Semua Kitab secara Dinamis
 */
export const getVIPPlan = (durationDays = 30, customSettings = null) => {
    const { allPlans } = getVIPPlans(customSettings);
    const matched = allPlans.find(p => p.durationDays === Number(durationDays)) || allPlans[0];
    return matched;
};

/**
 * Export default VIP Plan object
 */
export const allBooksVIPPlan = getVIPPlan(30);

/**
 * Helper untuk menyusun seluruh paket sewa & beli untuk sebuah kitab secara dinamis dari data Supabase.
 * Menggunakan data dari kolom `pricing_data` / `pricing` / `price` yang tersimpan di Supabase.
 */
export const getBookPricing = (bookOrSlug, bookMetadata = {}) => {
    let book = (typeof bookOrSlug === 'object' && bookOrSlug !== null)
        ? bookOrSlug
        : (typeof bookMetadata === 'object' && bookMetadata !== null ? bookMetadata : {});

    const bookSlug = (typeof bookOrSlug === 'string') ? bookOrSlug : (book?.slug || '');

    // Jika book metadata kosong atau tidak memiliki data harga, coba cari dari localStorage cache
    if ((!book.pricing && !book.pricing_data && !book.price) && bookSlug) {
        try {
            const cached = localStorage.getItem('kutub_books_cache');
            if (cached) {
                const list = JSON.parse(cached);
                const found = Array.isArray(list) ? list.find(b => b.slug === bookSlug) : null;
                if (found) {
                    book = { ...found, ...book };
                }
            }
        } catch (_) {}
    }

    const pricing = book?.pricing_data || book?.pricing || {};
    const isRentalOnly = Boolean(book?.isRentalOnly ?? book?.rentalOnly ?? pricing?.isRentalOnly ?? false);

    const lifetimePrice = Number(pricing?.lifetime?.price ?? book?.price ?? 0);
    const lifetimeOriginalPrice = Number(pricing?.lifetime?.originalPrice ?? 0);

    const oneMonthPrice = Number(pricing?.oneMonth?.price ?? 0);
    const oneMonthOriginalPrice = Number(pricing?.oneMonth?.originalPrice ?? 0);

    const oneWeekPrice = Number(pricing?.oneWeek?.price ?? 0);
    const oneWeekOriginalPrice = Number(pricing?.oneWeek?.originalPrice ?? 0);

    const oneDayPrice = Number(pricing?.oneDay?.price ?? 0);
    const oneDayOriginalPrice = Number(pricing?.oneDay?.originalPrice ?? 0);

    const plans = [];

    // 1. Paket Beli Lifetime
    if (!isRentalOnly && lifetimePrice > 0) {
        plans.push({
            id: 'lifetime',
            isLifetime: true,
            label: pricing?.lifetime?.label || 'Beli Kitab Ini (Akses Selamanya)',
            badge: pricing?.lifetime?.badge || 'Akses Permanen',
            price: lifetimePrice,
            originalPrice: lifetimeOriginalPrice > 0 ? lifetimeOriginalPrice : null,
            priceFormatted: formatRupiah(lifetimePrice),
            originalPriceFormatted: lifetimeOriginalPrice > 0 ? formatRupiah(lifetimeOriginalPrice) : null,
            description: pricing?.lifetime?.description || 'Beli 1x untuk akses penuh seluruh bab selamanya.'
        });
    }

    // 2. Paket Sewa 1 Bulan (30 Hari)
    if (oneMonthPrice > 0) {
        plans.push({
            id: '1_month',
            durationDays: 30,
            label: pricing?.oneMonth?.label || 'Sewa 1 Bulan (30 Hari)',
            badge: pricing?.oneMonth?.badge || 'Paling Hemat',
            price: oneMonthPrice,
            originalPrice: oneMonthOriginalPrice > 0 ? oneMonthOriginalPrice : null,
            priceFormatted: formatRupiah(oneMonthPrice),
            originalPriceFormatted: oneMonthOriginalPrice > 0 ? formatRupiah(oneMonthOriginalPrice) : null,
            description: pricing?.oneMonth?.description || 'Akses penuh seluruh bab kitab ini selama 30 hari kalender.'
        });
    }

    // 3. Paket Sewa 1 Minggu (7 Hari)
    if (oneWeekPrice > 0) {
        plans.push({
            id: '1_week',
            durationDays: 7,
            label: pricing?.oneWeek?.label || 'Sewa 1 Minggu (7 Hari)',
            badge: pricing?.oneWeek?.badge || 'Paling Populer',
            price: oneWeekPrice,
            originalPrice: oneWeekOriginalPrice > 0 ? oneWeekOriginalPrice : null,
            priceFormatted: formatRupiah(oneWeekPrice),
            originalPriceFormatted: oneWeekOriginalPrice > 0 ? formatRupiah(oneWeekOriginalPrice) : null,
            description: pricing?.oneWeek?.description || 'Akses penuh seluruh bab kitab ini selama 7 hari kalender.'
        });
    }

    // 4. Paket Sewa 1 Hari (24 Jam)
    if (oneDayPrice > 0) {
        plans.push({
            id: '1_day',
            durationDays: 1,
            label: pricing?.oneDay?.label || 'Sewa 1 Hari (24 Jam)',
            badge: pricing?.oneDay?.badge || 'Murajaah Kilat',
            price: oneDayPrice,
            originalPrice: oneDayOriginalPrice > 0 ? oneDayOriginalPrice : null,
            priceFormatted: formatRupiah(oneDayPrice),
            originalPriceFormatted: oneDayOriginalPrice > 0 ? formatRupiah(oneDayOriginalPrice) : null,
            description: pricing?.oneDay?.description || 'Akses penuh seluruh bab kitab ini selama 24 jam.'
        });
    }

    // Jika kitab berbayar tapi belum ada durasi yang terisi (fallback default)
    if (plans.length === 0 && !book?.isFree) {
        const fallbackLifetime = Number(book?.price || 50000);
        if (!isRentalOnly && fallbackLifetime > 0) {
            plans.push({
                id: 'lifetime',
                isLifetime: true,
                label: 'Beli Kitab Ini (Akses Selamanya)',
                badge: 'Akses Permanen',
                price: fallbackLifetime,
                originalPrice: Math.round(fallbackLifetime * 1.5),
                priceFormatted: formatRupiah(fallbackLifetime),
                originalPriceFormatted: formatRupiah(Math.round(fallbackLifetime * 1.5)),
                description: 'Beli 1x untuk akses penuh seluruh bab selamanya.'
            });
        }
        plans.push({
            id: '1_month',
            durationDays: 30,
            label: 'Sewa 1 Bulan (30 Hari)',
            badge: 'Paling Hemat',
            price: 19000,
            originalPrice: 35000,
            priceFormatted: formatRupiah(19000),
            originalPriceFormatted: formatRupiah(35000),
            description: 'Akses penuh seluruh bab kitab ini selama 30 hari kalender.'
        });
        plans.push({
            id: '1_week',
            durationDays: 7,
            label: 'Sewa 1 Minggu (7 Hari)',
            badge: 'Paling Populer',
            price: 9000,
            originalPrice: 15000,
            priceFormatted: formatRupiah(9000),
            originalPriceFormatted: formatRupiah(15000),
            description: 'Akses penuh seluruh bab kitab ini selama 7 hari kalender.'
        });
        plans.push({
            id: '1_day',
            durationDays: 1,
            label: 'Sewa 1 Hari (24 Jam)',
            badge: 'Murajaah Kilat',
            price: 3000,
            originalPrice: 5000,
            priceFormatted: formatRupiah(3000),
            originalPriceFormatted: formatRupiah(5000),
            description: 'Akses penuh seluruh bab kitab ini selama 24 jam.'
        });
    }

    const adminWhatsApp = appConfig?.monetization?.adminWhatsApp || '6283116969991';
    const adminName = appConfig?.monetization?.adminName || 'Admin Pemesanan';

    return {
        bookSlug,
        isRentalOnly,
        adminWhatsApp,
        adminName,
        lifetime: plans.find(p => p.id === 'lifetime') || null,
        defaultPlanId: plans[0]?.id || (isRentalOnly ? '1_month' : 'lifetime'),
        plans
    };
};
