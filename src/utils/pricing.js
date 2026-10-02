import { appConfig } from '../config/app-config';

/**
 * Format angka ke format mata uang Rupiah (contoh: Rp 49.000)
 */
export const formatRupiah = (number) => {
    if (number === null || number === undefined || isNaN(number)) return 'Rp 0';
    return `Rp ${Number(number).toLocaleString('id-ID')}`;
};

/**
 * Mendapatkan Konfigurasi Paket VIP / Akses Semua Kitab secara Dinamis
 */
export const getVIPPlan = () => {
    try {
        const local = localStorage.getItem('kutub_admin_settings');
        if (local) {
            const parsed = JSON.parse(local);
            const price = Number(parsed.vipPrice ?? parsed.allBooksVIPPrice ?? 49000);
            const originalPrice = Number(parsed.vipOriginalPrice ?? parsed.allBooksVIPOriginalPrice ?? 99000);
            return {
                id: 'all_books_month',
                durationDays: 30,
                isAllBooks: true,
                label: parsed.vipLabel || 'Akses Seluruh Kitab (1 Bulan VIP)',
                badge: 'Akses Perpustakaan Penuh',
                price,
                originalPrice: originalPrice > 0 ? originalPrice : null,
                priceFormatted: formatRupiah(price),
                originalPriceFormatted: originalPrice > 0 ? formatRupiah(originalPrice) : null,
                description: parsed.vipDescription || 'Buka seluruh bab Pro di SEMUA kitab yang ada di perpustakaan selama 30 hari.'
            };
        }
    } catch (e) {
        console.error('Failed to parse cached VIP settings:', e);
    }

    return {
        id: 'all_books_month',
        durationDays: 30,
        isAllBooks: true,
        label: 'Akses Seluruh Kitab (1 Bulan VIP)',
        badge: 'Akses Perpustakaan Penuh',
        price: 49000,
        originalPrice: 99000,
        priceFormatted: 'Rp 49.000',
        originalPriceFormatted: 'Rp 99.000',
        description: 'Buka seluruh bab Pro di SEMUA kitab yang ada di perpustakaan selama 30 hari.'
    };
};

/**
 * Export default VIP Plan object
 */
export const allBooksVIPPlan = getVIPPlan();

/**
 * Helper untuk menyusun seluruh paket sewa & beli untuk sebuah kitab secara dinamis dari data Supabase.
 * Menggunakan data dari kolom `pricing_data` / `pricing` / `price` yang tersimpan di Supabase.
 */
export const getBookPricing = (bookOrSlug, bookMetadata = {}) => {
    const book = (typeof bookOrSlug === 'object' && bookOrSlug !== null)
        ? bookOrSlug
        : (typeof bookMetadata === 'object' && bookMetadata !== null ? bookMetadata : {});

    const bookSlug = (typeof bookOrSlug === 'string') ? bookOrSlug : (book?.slug || '');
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
