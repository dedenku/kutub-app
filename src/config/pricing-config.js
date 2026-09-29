import { appConfig } from './app-config';
/**
 * KONFIGURASI HARGA SEWA & BELI KITAB (TERPUSAT)
 * 
 * Anda dapat mengatur nomor WhatsApp Admin, harga standar (default),
 * serta harga khusus/promo untuk masing-masing kitab di file ini.
 */

export const formatRupiah = (amount) => {
    if (typeof amount !== 'number') return 'Rp 0';
    return 'Rp ' + amount.toLocaleString('id-ID');
};

export const pricingConfig = {
    // 1. Kontak WhatsApp Admin Pemesanan
    adminWhatsApp: appConfig?.monetization?.adminWhatsApp || '6283116969991', // Format internasional: 628...
    adminName: appConfig?.monetization?.adminName || "Admin Pemesanan & Aktivasi Sorogan",
    currencySymbol: 'Rp',

    // 2. Paket Akses Seluruh Perpustakaan (VIP All-Access Pass)
    allBooksVIP: {
        id: 'all_books_month',
        durationDays: 30,
        isAllBooks: true,
        label: 'Semua Kitab (1 Bulan VIP)',
        badge: 'Akses Perpustakaan Penuh',
        price: 49000,
        originalPrice: 99000, // Menampilkan harga coret diskon 50%
        description: 'Buka seluruh bab Pro di SEMUA kitab yang ada di perpustakaan selama 30 hari.'
    },

    // 3. Tarif Standar (Default) untuk Kitab yang Belum Diatur Khusus
    defaultBookPricing: {
        lifetime: {
            price: 99000,
            originalPrice: 149000,
            label: 'Beli Kitab Ini (Akses Selamanya)',
            badge: 'Akses Permanen',
            description: 'Beli 1x untuk akses penuh seluruh bab selamanya tanpa batas waktu.'
        },
        oneMonth: {
            price: 25000,
            originalPrice: 40000,
            durationDays: 30,
            label: 'Sewa 1 Bulan (30 Hari)',
            badge: 'Paling Hemat',
            description: 'Akses penuh seluruh bab kitab ini selama 30 hari kalender.'
        },
        oneWeek: {
            price: 10000,
            originalPrice: 15000,
            durationDays: 7,
            label: 'Sewa 1 Minggu (7 Hari)',
            badge: 'Paling Populer',
            description: 'Akses penuh seluruh bab kitab ini selama 7 hari kalender.'
        },
        oneDay: {
            price: 3000,
            originalPrice: 5000,
            durationDays: 1,
            label: 'Sewa 1 Hari (24 Jam)',
            badge: 'Murajaah Kilat',
            description: 'Akses penuh seluruh bab kitab ini selama 24 jam.'
        }
    },

    // 4. Tarif Khusus / Promo per Judul Kitab (Override)
    customBookPricing: {
        'matan-taqrib': {
            lifetime: {
                price: 89000,
                originalPrice: 149000,
                label: 'Beli Kitab Ini (Akses Selamanya)',
                badge: 'Akses Permanen',
                description: 'Beli 1x untuk akses penuh Kitab Matan Taqrib selamanya.'
            },
            oneMonth: { price: 25000, originalPrice: 40000, durationDays: 30, label: 'Sewa 1 Bulan (30 Hari)', badge: 'Paling Hemat' },
            oneWeek: { price: 10000, originalPrice: 15000, durationDays: 7, label: 'Sewa 1 Minggu (7 Hari)', badge: 'Paling Populer' },
            oneDay: { price: 3000, originalPrice: 5000, durationDays: 1, label: 'Sewa 1 Hari (24 Jam)', badge: 'Murajaah Kilat' }
        },

        'safinatun-najah': {
            lifetime: {
                price: 99000,
                originalPrice: 179000,
                label: 'Beli Kitab Ini (Akses Selamanya)',
                badge: 'Akses Permanen',
                description: 'Beli 1x untuk akses penuh Kitab Safinatun Najah selamanya.'
            },
            oneMonth: { price: 15000, originalPrice: 25000, durationDays: 30, label: 'Sewa 1 Bulan (30 Hari)', badge: 'Paling Hemat' },
            oneWeek: { price: 5000, originalPrice: 10000, durationDays: 7, label: 'Sewa 1 Minggu (7 Hari)', badge: 'Paling Populer' },
            oneDay: { price: 2000, originalPrice: 4000, durationDays: 1, label: 'Sewa 1 Hari (24 Jam)', badge: 'Murajaah Kilat' }
        },

        'al-ajurrumiyyah': {
            lifetime: {
                price: 59000,
                originalPrice: 99000,
                label: 'Beli Kitab Ini (Akses Selamanya)',
                badge: 'Akses Permanen',
                description: 'Beli 1x untuk akses penuh Kitab Matan Al-Ajurrumiyyah selamanya.'
            },
            oneMonth: { price: 15000, originalPrice: 25000, durationDays: 30, label: 'Sewa 1 Bulan (30 Hari)', badge: 'Paling Hemat' },
            oneWeek: { price: 5000, originalPrice: 10000, durationDays: 7, label: 'Sewa 1 Minggu (7 Hari)', badge: 'Paling Populer' },
            oneDay: { price: 2000, originalPrice: 4000, durationDays: 1, label: 'Sewa 1 Hari (24 Jam)', badge: 'Murajaah Kilat' }
        }
    }
};

/**
 * Helper untuk mengambil seluruh paket sewa & beli untuk kitab tertentu
 */
export const getBookPricing = (bookSlug, bookMetadata = {}) => {
    const defaultPricing = pricingConfig.defaultBookPricing;
    const custom = pricingConfig.customBookPricing[bookSlug] || {};

    const isRentalOnly = Boolean(
        bookMetadata?.isRentalOnly ?? 
        bookMetadata?.rentalOnly ?? 
        custom?.isRentalOnly ?? 
        custom?.rentalOnly ?? 
        false
    );

    const lifetimeData = custom.lifetime || defaultPricing.lifetime;
    const oneMonthData = custom.oneMonth || defaultPricing.oneMonth;
    const oneWeekData = custom.oneWeek || defaultPricing.oneWeek;
    const oneDayData = custom.oneDay || defaultPricing.oneDay;
    const vipData = pricingConfig.allBooksVIP;

    const allPlans = [
        {
            id: 'lifetime',
            isLifetime: true,
            label: lifetimeData.label,
            badge: lifetimeData.badge,
            price: lifetimeData.price,
            originalPrice: lifetimeData.originalPrice,
            priceFormatted: formatRupiah(lifetimeData.price),
            originalPriceFormatted: lifetimeData.originalPrice ? formatRupiah(lifetimeData.originalPrice) : null,
            description: lifetimeData.description
        },
        {
            id: '1_month',
            durationDays: 30,
            label: oneMonthData.label,
            badge: oneMonthData.badge,
            price: oneMonthData.price,
            originalPrice: oneMonthData.originalPrice,
            priceFormatted: formatRupiah(oneMonthData.price),
            originalPriceFormatted: oneMonthData.originalPrice ? formatRupiah(oneMonthData.originalPrice) : null,
            description: oneMonthData.description || defaultPricing.oneMonth.description
        },
        {
            id: '1_week',
            durationDays: 7,
            label: oneWeekData.label,
            badge: oneWeekData.badge,
            price: oneWeekData.price,
            originalPrice: oneWeekData.originalPrice,
            priceFormatted: formatRupiah(oneWeekData.price),
            originalPriceFormatted: oneWeekData.originalPrice ? formatRupiah(oneWeekData.originalPrice) : null,
            description: oneWeekData.description || defaultPricing.oneWeek.description
        },
        {
            id: '1_day',
            durationDays: 1,
            label: oneDayData.label,
            badge: oneDayData.badge,
            price: oneDayData.price,
            originalPrice: oneDayData.originalPrice,
            priceFormatted: formatRupiah(oneDayData.price),
            originalPriceFormatted: oneDayData.originalPrice ? formatRupiah(oneDayData.originalPrice) : null,
            description: oneDayData.description || defaultPricing.oneDay.description
        },
        {
            id: 'all_books_month',
            durationDays: 30,
            isAllBooks: true,
            label: vipData.label,
            badge: vipData.badge,
            price: vipData.price,
            originalPrice: vipData.originalPrice,
            priceFormatted: formatRupiah(vipData.price),
            originalPriceFormatted: vipData.originalPrice ? formatRupiah(vipData.originalPrice) : null,
            description: vipData.description
        }
    ];

    // Jika kitab hanya bisa sewa, hapus opsi lifetime
    const activePlans = isRentalOnly 
        ? allPlans.filter(p => p.id !== 'lifetime')
        : allPlans;

    return {
        bookSlug,
        isRentalOnly,
        adminWhatsApp: pricingConfig.adminWhatsApp,
        adminName: pricingConfig.adminName,
        lifetime: isRentalOnly ? null : allPlans[0],
        defaultPlanId: isRentalOnly ? '1_month' : 'lifetime',
        plans: activePlans
    };
};
