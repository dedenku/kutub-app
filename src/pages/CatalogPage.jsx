import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useLibrary } from '../hooks/useLibrary';
import { useAuth } from '../contexts/AuthContext';
import { getBookPricing, formatRupiah, getVIPPlan, allBooksVIPPlan } from '../utils/pricing';
import { 
    BookOpen, Crown, CheckCircle2, MessageCircle, Sparkles, 
    Clock, ShieldCheck, ChevronRight, Search, Layers, Lock, LockOpen, 
    ArrowRight, HelpCircle, Check, Zap, Smartphone, RefreshCw, Tag
} from 'lucide-react';
import { appConfig } from '../config/app-config';
import { CheckoutModal } from '../components/checkout/CheckoutModal';
import { UserOrdersModal } from '../components/orders/UserOrdersModal';
import { Receipt } from 'lucide-react';

// Warna badge fan harmonis mengikuti warna tema aktif aplikasi
const fanBadgeStyle = 'bg-primary/10 text-primary border-primary/25 dark:bg-primary/15 dark:text-primary dark:border-primary/30';

const CatalogPage = () => {
    const navigate = useNavigate();
    const { books } = useLibrary();
    const { user, isPro, hasBookAccess, getRentalStatus } = useAuth();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFan, setSelectedFan] = useState('Semua Fan');
    const [selectedPlans, setSelectedPlans] = useState({});
    const [checkoutData, setCheckoutData] = useState({ isOpen: false, book: null, plan: null });
    const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);

    const fans = ['Semua Fan', ...Array.from(new Set(books.map(b => b.fan || 'Fikih')))];

    const { isAdmin } = useAuth();

    const filteredBooks = books.filter(book => {
        // Cek Visibilitas Kitab
        const isHidden = book.visibility === 'hidden' || book.isVisible === false;
        if (isHidden && !isAdmin) return false;

        const isSubscribersOnly = book.visibility === 'subscribers_only';
        if (isSubscribersOnly && !isAdmin) {
            const hasAccess = isPro || hasBookAccess(book.slug);
            if (!hasAccess) return false;
        }

        const matchesSearch = 
            book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (book.titleArabic && book.titleArabic.includes(searchQuery)) ||
            (book.author && book.author.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (book.description && book.description.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesFan = selectedFan === 'Semua Fan' || book.fan === selectedFan;
        return matchesSearch && matchesFan;
    });

    const handleSelectPlan = (bookSlug, planId) => {
        setSelectedPlans(prev => ({
            ...prev,
            [bookSlug]: planId
        }));
    };

    const handleOrderWhatsApp = (book, plan) => {
        if (!user) {
            alert('Silakan login terlebih dahulu untuk memesan kitab.');
            return;
        }
        setCheckoutData({
            isOpen: true,
            book: book,
            plan: plan
        });
    };

    const vipPlan = getVIPPlan();
    const vipDiscountPercent = vipPlan.originalPrice ? Math.round((1 - (vipPlan.price / vipPlan.originalPrice)) * 100) : 0;

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 animate-fade-in">
            
            {/* --- HERO HEADER --- */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
                <div className="flex items-center justify-center gap-2 flex-wrap mb-2">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Katalog Kitab & Pilihan Langganan</span>
                </div>
                {user && (
                    <button
                        onClick={() => setIsOrdersModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card hover:bg-muted text-foreground text-xs font-bold border border-border shadow-xs transition-colors cursor-pointer"
                    >
                        <Receipt className="w-3.5 h-3.5 text-amber-500" />
                        <span>Riwayat Pesanan Saya</span>
                    </button>
                )}
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">
                    Katalog Kitab & Tarif Belajar
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Tersedia pilihan beli putus akses selamanya (*Lifetime*) serta opsi sewa fleksibel (1 Hari, 1 Minggu, 1 Bulan) sesuai kebutuhan belajar Anda.
                </p>
            </div>

            {/* --- VIP PASS ALL-ACCESS HERO BANNER --- */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/20 via-primary/10 to-card border-2 border-amber-500/40 p-6 sm:p-8 shadow-xl">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                
                <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                    <div className="space-y-3 max-w-2xl">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-500 text-amber-950 uppercase tracking-wider shadow-sm">
                            <Crown className="w-3.5 h-3.5" />
                            <span>Paket Paling Direkomendasikan</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-foreground">
                            {vipPlan.label}
                        </h2>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {vipPlan.description} Akses semua naskah kitab kuning, mode tasykil, rumus kedudukan nahwu, makna gandul, serta fitur uji pemahaman tanpa batas.
                        </p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                            <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                <span>Akses ke seluruh kitab saat ini & mendatang</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                <span>Simbol rumus logat nahwu & makna gandul</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                <span>Mode latihan baca & tasykil interaktif</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                <span>Bebas iklan & prioritas update</span>
                            </div>
                        </div>
                    </div>

                    <div className="w-full lg:w-auto flex-shrink-0 bg-card/90 backdrop-blur border border-amber-500/30 rounded-2xl p-6 flex flex-col items-center text-center shadow-lg min-w-[270px]">
                        <span className="text-xs font-semibold text-muted-foreground mb-1">Tarif Berlangganan VIP</span>
                        
                        {/* Slashed Original Price & Discount Badge */}
                        {vipPlan.originalPrice && (
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm text-muted-foreground line-through font-semibold">
                                    {formatRupiah(vipPlan.originalPrice)}
                                </span>
                                <span className="text-[10px] font-extrabold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded-md">
                                    HEMAT {vipDiscountPercent}%
                                </span>
                            </div>
                        )}

                        <div className="text-3xl sm:text-4xl font-extrabold text-foreground mb-1 text-primary">
                            {formatRupiah(vipPlan.price)}
                        </div>
                        <span className="text-xs text-muted-foreground mb-5">per 30 hari (1 bulan)</span>

                        {isPro ? (
                            <div className="w-full py-3 px-6 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-sm flex items-center justify-center gap-2">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Akun Anda Sudah VIP Aktif</span>
                            </div>
                        ) : (
                            <button
                                onClick={() => handleOrderWhatsApp(null, { ...vipPlan, priceFormatted: formatRupiah(vipPlan.price) })}
                                className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group"
                            >
                                <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                <span>Pesan VIP via WhatsApp</span>
                            </button>
                        )}
                        <p className="text-[10px] text-muted-foreground mt-2">Aktivasi manual langsung oleh Admin</p>
                    </div>
                </div>
            </div>

            {/* --- FILTER & SEARCH BAR --- */}
            <div className="space-y-4 pt-4">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        {fans.map(fan => (
                            <button
                                key={fan}
                                onClick={() => setSelectedFan(fan)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                                    selectedFan === fan
                                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                        : 'bg-card text-foreground/80 border-border hover:bg-muted'
                                }`}
                            >
                                {fan}
                            </button>
                        ))}
                    </div>

                    <div className="relative flex items-center min-w-[260px]">
                        <Search className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kitab atau muallif..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-card text-foreground text-xs border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm outline-none transition-all"
                        />
                    </div>
                </div>
            </div>

            {/* --- BOOK PRICING CARDS GRID --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBooks.map(book => {
                    const pricingData = getBookPricing(book.slug, book);
                    const isRentalOnly = Boolean(book.isRentalOnly || pricingData.isRentalOnly);
                    const currentPlanId = selectedPlans[book.slug] || pricingData.defaultPlanId || (isRentalOnly ? '1_month' : 'lifetime');
                    const activePlan = pricingData.plans.find(p => p.id === currentPlanId) || pricingData.plans[0];

                    const catStyle = { className: fanBadgeStyle };
                    const hasAccess = hasBookAccess(book.slug, book.isFree);
                    const rentalStatus = getRentalStatus(book.slug);

                    const plan1Month = pricingData.plans.find(p => p.id === '1_month');
                    const plan1Week = pricingData.plans.find(p => p.id === '1_week');
                    const plan1Day = pricingData.plans.find(p => p.id === '1_day');

                    return (
                        <div 
                            key={book.slug}
                            className="bg-card rounded-2xl border border-border hover:border-primary/40 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden"
                        >
                            {/* Card Header */}
                            <div className="p-6 space-y-4">
                                <div className="flex items-start justify-between gap-3">
                                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${fanBadgeStyle} shadow-2xs`}>
                                        {book.fan || 'Kitab'}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {book.isComingSoon ? (
                                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                                                <Sparkles className="w-3 h-3" /> SEGERA HADIR
                                            </span>
                                        ) : book.isFree ? (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                                GRATIS
                                            </span>
                                        ) : isRentalOnly ? (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 flex items-center gap-1">
                                                <Crown className="w-3 h-3" /> KHUSUS SEWA
                                            </span>
                                        ) : (
                                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                                <Crown className="w-3 h-3" /> PRO
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-2xl font-bold font-arabic text-primary mb-1 text-right" dir="rtl">
                                        {book.titleArabic || book.title}
                                    </h3>
                                    <h4 className="text-lg font-bold text-foreground">
                                        {book.title}
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Oleh: <span className="text-foreground/80 font-medium">{book.author}</span>
                                    </p>
                                </div>

                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                    {book.description}
                                </p>

                                {/* Access Status Banner if already owned/rented */}
                                {hasAccess && !book.isFree && (
                                    <div className="py-2.5 px-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs animate-fade-in">
                                        <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                                            <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                            <span>
                                                {rentalStatus?.badgeText || (rentalStatus?.isLifetime || isPro ? 'Akses Penuh Aktif' : 'Sewa Aktif')}
                                            </span>
                                        </span>
                                        <button
                                            onClick={() => navigate(`/book/${book.slug}`)}
                                            className="font-bold text-primary hover:underline text-[11px] flex items-center gap-0.5"
                                        >
                                            <span>Buka Kitab</span>
                                            <span>→</span>
                                        </button>
                                    </div>
                                )}

                                {/* Expired Notice if previously rented */}
                                {rentalStatus?.isExpired && !hasAccess && !book.isFree && (
                                    <div className="py-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs flex items-center justify-between">
                                        <span>⏳ Masa sewa kitab ini telah berakhir</span>
                                        <span className="text-[10px] font-bold underline">Pilih durasi sewa</span>
                                    </div>
                                )}

                                {book.isComingSoon ? (
                                    <div className="pt-2 border-t border-border space-y-2">
                                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center justify-between">
                                            <span>⏳ {book.releaseInfo || 'Tahap Digitalisasi'}</span>
                                            <span className="text-[10px] uppercase opacity-75">Naskah</span>
                                        </div>
                                    </div>
                                ) : !book.isFree && (
                                    <div className="space-y-2 pt-2 border-t border-border">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                                                Pilih Durasi Akses:
                                            </label>
                                            <span className="text-[10px] font-semibold text-primary">
                                                {activePlan.badge || 'Pilihan Anda'}
                                            </span>
                                        </div>

                                        {isRentalOnly ? (
                                            <div className="space-y-2">
                                                {/* 1 Month Plan (Featured Top Full Width) */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectPlan(book.slug, '1_month')}
                                                    className={`w-full p-2.5 sm:p-3 rounded-xl border text-left transition-all relative flex items-center justify-between gap-2 ${
                                                        currentPlanId === '1_month'
                                                            ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary shadow-xs'
                                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-bold text-foreground">1 Bulan (30 Hari)</span>
                                                        <span className="inline-flex items-center justify-center text-[9px] leading-none bg-purple-500/15 text-purple-700 dark:text-purple-300 font-extrabold px-2 py-1 rounded-full uppercase tracking-wider text-center">
                                                            Paling Hemat
                                                        </span>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 shrink-0">
                                                        <span className="text-xs sm:text-sm font-extrabold text-primary">
                                                            {plan1Month?.priceFormatted}
                                                        </span>
                                                        {plan1Month?.originalPriceFormatted && (
                                                            <span className="text-[10px] text-muted-foreground line-through">
                                                                {plan1Month?.originalPriceFormatted}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>

                                                {/* 1 Week & 1 Day Plans (2 Columns Bottom Row) */}
                                                <div className="grid grid-cols-2 gap-2">
                                                    {/* 1 Week Plan */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectPlan(book.slug, '1_week')}
                                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                            currentPlanId === '1_week'
                                                                ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                                : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-1 mb-1">
                                                            <span className="text-xs sm:text-sm font-bold text-foreground">1 Minggu</span>
                                                            <span className="text-[10px] text-muted-foreground font-medium">7 Hari</span>
                                                        </div>
                                                        <div className="flex items-baseline gap-1.5 flex-wrap">
                                                            <span className="text-xs font-extrabold text-foreground">
                                                                {plan1Week?.priceFormatted}
                                                            </span>
                                                            {plan1Week?.originalPriceFormatted && (
                                                                <span className="text-[10px] text-muted-foreground line-through">
                                                                    {plan1Week?.originalPriceFormatted}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>

                                                    {/* 1 Day Plan */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectPlan(book.slug, '1_day')}
                                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                            currentPlanId === '1_day'
                                                                ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                                : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-1 mb-1">
                                                            <span className="text-xs sm:text-sm font-bold text-foreground">1 Hari</span>
                                                            <span className="text-[10px] text-muted-foreground font-medium">24 Jam</span>
                                                        </div>
                                                        <div className="flex items-baseline gap-1.5 flex-wrap">
                                                            <span className="text-xs font-extrabold text-foreground">
                                                                {plan1Day?.priceFormatted}
                                                            </span>
                                                            {plan1Day?.originalPriceFormatted && (
                                                                <span className="text-[10px] text-muted-foreground line-through">
                                                                    {plan1Day?.originalPriceFormatted}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-2 gap-2">
                                                {/* Lifetime Plan */}
                                                {pricingData.lifetime && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectPlan(book.slug, 'lifetime')}
                                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                            currentPlanId === 'lifetime'
                                                                ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                                : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-1 mb-1">
                                                            <span className="text-xs sm:text-sm font-bold text-foreground">Selamanya</span>
                                                            {pricingData.lifetime.originalPriceFormatted && (
                                                                <span className="text-[9px] bg-red-500/10 text-red-600 dark:text-red-400 font-extrabold px-1 py-0.5 rounded">PROMO</span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-baseline gap-1.5 flex-wrap">
                                                            <span className="text-xs font-extrabold text-primary">
                                                                {pricingData.lifetime.priceFormatted}
                                                            </span>
                                                            {pricingData.lifetime.originalPriceFormatted && (
                                                                <span className="text-[10px] text-muted-foreground line-through">
                                                                    {pricingData.lifetime.originalPriceFormatted}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </button>
                                                )}

                                                {/* 1 Month Plan */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectPlan(book.slug, '1_month')}
                                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                        currentPlanId === '1_month'
                                                            ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-1 mb-1">
                                                        <span className="text-xs sm:text-sm font-bold text-foreground">1 Bulan</span>
                                                        <span className="text-[10px] text-muted-foreground font-medium">30 Hari</span>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                                        <span className="text-xs font-extrabold text-foreground">
                                                            {plan1Month?.priceFormatted}
                                                        </span>
                                                        {plan1Month?.originalPriceFormatted && (
                                                            <span className="text-[10px] text-muted-foreground line-through">
                                                                {plan1Month?.originalPriceFormatted}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>

                                                {/* 1 Week Plan */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectPlan(book.slug, '1_week')}
                                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                        currentPlanId === '1_week'
                                                            ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-1 mb-1">
                                                        <span className="text-xs font-bold text-foreground">1 Minggu</span>
                                                        <span className="text-[10px] text-muted-foreground font-medium">7 Hari</span>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                                        <span className="text-xs font-extrabold text-foreground">
                                                            {plan1Week?.priceFormatted}
                                                        </span>
                                                        {plan1Week?.originalPriceFormatted && (
                                                            <span className="text-[10px] text-muted-foreground line-through">
                                                                {plan1Week?.originalPriceFormatted}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>

                                                {/* 1 Day Plan */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectPlan(book.slug, '1_day')}
                                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                                                        currentPlanId === '1_day'
                                                            ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-1 mb-1">
                                                        <span className="text-xs font-bold text-foreground">1 Hari</span>
                                                        <span className="text-[10px] text-muted-foreground font-medium">24 Jam</span>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                                        <span className="text-xs font-extrabold text-foreground">
                                                            {plan1Day?.priceFormatted}
                                                        </span>
                                                        {plan1Day?.originalPriceFormatted && (
                                                            <span className="text-[10px] text-muted-foreground line-through">
                                                                {plan1Day?.originalPriceFormatted}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Card Footer Actions */}
                            <div className="p-3.5 sm:p-4 bg-muted/30 border-t border-border flex items-center gap-2">
                                {book.isComingSoon ? (
                                    <button
                                        disabled
                                        className="w-full py-2.5 px-4 rounded-xl bg-muted text-muted-foreground text-xs font-bold cursor-not-allowed flex items-center justify-center gap-2 border border-border opacity-80"
                                    >
                                        <span>⏳ Segera Hadir</span>
                                    </button>
                                ) : book.isFree ? (
                                    <button
                                        onClick={() => navigate(`/book/${book.slug}`)}
                                        className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm"
                                    >
                                        <BookOpen className="w-4 h-4" />
                                        <span>Mulai Baca (Gratis)</span>
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => handleOrderWhatsApp(book, activePlan)}
                                            className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-xs group active:scale-98"
                                        >
                                            <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                            <div className="flex items-baseline gap-1.5">
                                                <span>Pesan ({activePlan.priceFormatted})</span>
                                                {activePlan.originalPriceFormatted && (
                                                    <span className="text-[10px] line-through text-white/70">
                                                        {activePlan.originalPriceFormatted}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                        <button
                                            onClick={() => navigate(`/book/${book.slug}/daftar-isi`)}
                                            className="py-2.5 px-3 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-semibold transition-all flex items-center justify-center"
                                            title="Lihat Daftar Isi"
                                        >
                                            <Layers className="w-4 h-4 text-muted-foreground" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* --- FAQ SECTION --- */}
            <div className="bg-card border border-border rounded-3xl p-6 sm:p-10 space-y-6 shadow-sm">
                <div className="text-center max-w-xl mx-auto space-y-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                        <HelpCircle className="w-6 h-6 text-primary" />
                        <span>Pertanyaan yang Sering Diajukan (FAQ)</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                        Informasi lengkap mengenai aktivasi, metode pembayaran, dan keamanan akun Anda.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <MessageCircle className="w-4 h-4 text-primary" />
                            Bagaimana cara memesan dan melakukan pembayaran?
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Klik tombol pesan pada paket atau kitab yang Anda inginkan. Anda akan diarahkan ke WhatsApp Admin dengan template pesan otomatis. Pembayaran dapat dilakukan via Transfer Bank atau QRIS.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Zap className="w-4 h-4 text-primary" />
                            Berapa lama proses aktivasi setelah transfer?
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Setelah Anda mengirimkan bukti transfer ke Admin, hak akses akan langsung diaktifkan dalam waktu 1-5 menit pada email Google yang Anda gunakan untuk login.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Smartphone className="w-4 h-4 text-primary" />
                            Apakah 1 akun bisa digunakan di banyak HP/Laptop?
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Aplikasi menggunakan sistem keamanan <strong>1 Akun = 1 Perangkat Aktif</strong>. Anda dapat berpindah perangkat kapan saja, namun perangkat sebelumnya akan otomatis keluar (*logout*) demi keamanan data.
                        </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <RefreshCw className="w-4 h-4 text-primary" />
                            Apakah masa sewa bisa diperpanjang sebelum habis?
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Bisa. Jika Anda memperpanjang masa sewa sebelum kedaluwarsa, durasi paket baru akan otomatis diakumulasikan ke sisa hari yang sedang berjalan.
                        </p>
                    </div>
                </div>
            </div>

                    {/* Modal Checkout & Riwayat Pesanan */}
            <CheckoutModal
                isOpen={checkoutData.isOpen}
                onClose={() => setCheckoutData({ isOpen: false, book: null, plan: null })}
                book={checkoutData.book}
                plan={checkoutData.plan}
                user={user}
            />

            <UserOrdersModal
                isOpen={isOrdersModalOpen}
                onClose={() => setIsOrdersModalOpen(false)}
                user={user}
            />
        </div>
    );
};

export default CatalogPage;
