import React from 'react';
import { 
    BookOpen, Crown, CheckCircle2, MessageCircle, Sparkles, 
    ShieldCheck, Layers, LockOpen, RefreshCw 
} from 'lucide-react';
import { getBookPricing } from '../../utils/pricing';
import BookCover from '../book/BookCover';

const fanBadgeStyle = 'bg-primary/10 text-primary border-primary/25 dark:bg-primary/15 dark:text-primary dark:border-primary/30';

export const BookCatalogCard = ({
    book,
    isPro,
    hasAccess,
    rentalStatus,
    selectedPlanId,
    onSelectPlan,
    onOrder,
    onQuickView,
    onNavigateBook,
    onNavigateDaftarIsi
}) => {
    const pricingData = getBookPricing(book.slug, book);
    const isRentalOnly = Boolean(book.isRentalOnly || pricingData.isRentalOnly);
    const currentPlanId = selectedPlanId || pricingData.defaultPlanId || (isRentalOnly ? '1_month' : 'lifetime');
    const activePlan = pricingData.plans.find(p => p.id === currentPlanId) || pricingData.plans[0];

    const plan1Month = pricingData.plans.find(p => p.id === '1_month');
    const plan1Week = pricingData.plans.find(p => p.id === '1_week');
    const plan1Day = pricingData.plans.find(p => p.id === '1_day');

    return (
        <div className="bg-card rounded-2xl border border-border hover:border-primary/40 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden">
            {/* Card Header & Content */}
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
                        ) : isPro ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                                <Crown className="w-3 h-3 text-amber-500" /> VIP AKTIF
                            </span>
                        ) : rentalStatus?.isLifetime ? (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3" /> DIMILIKI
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

                <div className="flex items-start gap-4">
                    <BookCover
                        book={book}
                        size="sm"
                        onClick={onQuickView ? () => onQuickView(book) : undefined}
                        className="shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                        <h3 className="text-xl font-bold font-arabic text-primary text-right leading-snug" dir="rtl">
                            {book.titleArabic || book.title}
                        </h3>
                        <h4 className="text-base font-bold text-foreground leading-snug line-clamp-2">
                            {book.title}
                        </h4>
                        <p className="text-xs text-muted-foreground truncate">
                            Oleh: <span className="text-foreground/80 font-medium">{book.author}</span>
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pt-0.5">
                            {book.description}
                        </p>
                    </div>
                </div>

                {/* Status Banner jika sudah punya akses */}
                {hasAccess && !book.isFree && (
                    <div className="py-2.5 px-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs animate-in fade-in">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>
                                {rentalStatus?.badgeText || (rentalStatus?.isLifetime || isPro ? 'Akses Penuh Aktif' : 'Sewa Aktif')}
                            </span>
                        </span>
                        <button
                            type="button"
                            onClick={() => onNavigateBook(book.slug)}
                            className="font-bold text-primary hover:underline text-[11px] flex items-center gap-0.5 cursor-pointer"
                        >
                            <span>Buka Kitab</span>
                            <span>→</span>
                        </button>
                    </div>
                )}

                {/* Info Sewa Kedaluwarsa */}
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
                ) : isPro ? (
                    <div className="pt-2 border-t border-border">
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs">
                            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                            <span className="text-amber-900 dark:text-amber-200 font-semibold leading-relaxed">
                                Kitab ini terbuka penuh karena Anda memiliki akses VIP Perpustakaan Aktif.
                            </span>
                        </div>
                    </div>
                ) : rentalStatus?.isLifetime ? (
                    <div className="pt-2 border-t border-border">
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="text-emerald-900 dark:text-emerald-200 font-semibold leading-relaxed">
                                Anda memiliki akses penuh selamanya (Lifetime) untuk kitab ini.
                            </span>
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
                                {/* 1 Bulan */}
                                <button
                                    type="button"
                                    onClick={() => onSelectPlan(book.slug, '1_month')}
                                    className={`w-full p-2.5 sm:p-3 rounded-xl border text-left transition-all relative flex items-center justify-between gap-2 cursor-pointer ${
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

                                {/* 1 Minggu & 1 Hari */}
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onSelectPlan(book.slug, '1_week')}
                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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

                                    <button
                                        type="button"
                                        onClick={() => onSelectPlan(book.slug, '1_day')}
                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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
                                {/* Lifetime */}
                                {pricingData.lifetime && (
                                    <button
                                        type="button"
                                        onClick={() => onSelectPlan(book.slug, 'lifetime')}
                                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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

                                {/* 1 Bulan */}
                                <button
                                    type="button"
                                    onClick={() => onSelectPlan(book.slug, '1_month')}
                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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

                                {/* 1 Minggu */}
                                <button
                                    type="button"
                                    onClick={() => onSelectPlan(book.slug, '1_week')}
                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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

                                {/* 1 Hari */}
                                <button
                                    type="button"
                                    onClick={() => onSelectPlan(book.slug, '1_day')}
                                    className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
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
                        )}
                    </div>
                )}
            </div>

            {/* Card Footer Actions */}
            <div className="p-3.5 sm:p-4 bg-muted/30 border-t border-border flex items-center gap-2">
                {book.isComingSoon ? (
                    <button
                        type="button"
                        disabled
                        className="w-full py-2.5 px-4 rounded-xl bg-muted text-muted-foreground text-xs font-bold cursor-not-allowed flex items-center justify-center gap-2 border border-border opacity-80"
                    >
                        <span>⏳ Segera Hadir</span>
                    </button>
                ) : (book.isFree || hasAccess) ? (
                    <>
                        <button
                            type="button"
                            onClick={() => onNavigateBook(book.slug)}
                            className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-98 cursor-pointer"
                        >
                            <BookOpen className="w-4 h-4" />
                            <span>
                                {book.isFree 
                                    ? 'Mulai Baca (Gratis)' 
                                    : isPro 
                                        ? 'Buka Kitab (VIP)' 
                                        : 'Buka Kitab (Aktif)'}
                            </span>
                        </button>
                        {hasAccess && !isPro && !rentalStatus?.isLifetime && !book.isFree && (
                            <button
                                type="button"
                                onClick={() => onOrder(book, activePlan)}
                                className="py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                                title="Perpanjang Masa Sewa"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Perpanjang</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => onNavigateDaftarIsi(book.slug)}
                            className="py-2.5 px-3 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-semibold transition-all flex items-center justify-center cursor-pointer"
                            title="Lihat Daftar Isi"
                        >
                            <Layers className="w-4 h-4 text-muted-foreground" />
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            onClick={() => onOrder(book, activePlan)}
                            className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-xs group active:scale-98 cursor-pointer"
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
                            type="button"
                            onClick={() => onNavigateDaftarIsi(book.slug)}
                            className="py-2.5 px-3 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-semibold transition-all flex items-center justify-center cursor-pointer"
                            title="Lihat Daftar Isi"
                        >
                            <Layers className="w-4 h-4 text-muted-foreground" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default BookCatalogCard;
