import React, { useEffect } from 'react';
import {
    X, BookOpen, Crown, ShieldCheck, LockOpen, Layers,
    Sparkles, MessageCircle, CheckCircle2
} from 'lucide-react';
import { getBookPricing } from '../../utils/pricing';
import BookCover from '../book/BookCover';

export const BookQuickViewModal = ({
    isOpen,
    book,
    isPro,
    hasAccess,
    rentalStatus,
    selectedPlanId,
    onSelectPlan,
    onOrder,
    onNavigateBook,
    onNavigateDaftarIsi,
    onClose
}) => {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !book) return null;

    const pricingData = getBookPricing(book.slug, book);
    const isRentalOnly = Boolean(book.isRentalOnly || pricingData.isRentalOnly);
    const currentPlanId = selectedPlanId || pricingData.defaultPlanId || (isRentalOnly ? '1_month' : 'lifetime');
    const activePlan = pricingData.plans.find((p) => p.id === currentPlanId) || pricingData.plans[0];
    const hasFreePreview = !hasAccess && !book.isFree && !book.isComingSoon && (Number(book.freeChaptersCount || 0) > 0 || Number(book.freeChaptersWithoutLogin || 0) > 0);

    const activeFeatures = [
        book.features?.irab !== false && "I'rab",
        book.features?.latin_translation !== false && 'Terjemah',
        (book.features?.pegon_id !== false || book.features?.pegon_jv !== false || book.features?.pegon_su !== false) && 'Makna Pegon',
        book.features?.tasykil !== false && 'Tasykil',
        book.features?.quiz !== false && 'Kuis',
    ].filter(Boolean);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
        >
            <div
                className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl p-5 sm:p-6 space-y-5 animate-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup pratinjau kitab"
                    className="absolute top-4 right-4 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                    <X className="w-4 h-4" />
                </button>

                {/* Header Kitab */}
                <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                    <BookCover
                        book={book}
                        size="md"
                        showStatusBadge
                        hasAccess={hasAccess}
                        className="shrink-0"
                    />

                    <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pr-6">
                            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-primary/10 text-primary border border-primary/25">
                                {book.fan || 'Kitab'}
                            </span>
                            {book.isComingSoon ? (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" /> SEGERA HADIR
                                </span>
                            ) : isPro ? (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                                    <Crown className="w-3 h-3 text-amber-500" /> VIP AKTIF
                                </span>
                            ) : rentalStatus?.isLifetime ? (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> DIMILIKI
                                </span>
                            ) : book.isFree ? (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                    GRATIS
                                </span>
                            ) : isRentalOnly ? (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 flex items-center gap-1">
                                    <Crown className="w-3 h-3" /> KHUSUS SEWA
                                </span>
                            ) : (
                                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                    <Crown className="w-3 h-3" /> PRO
                                </span>
                            )}
                        </div>

                        {book.titleArabic && (
                            <h3 className="text-xl font-bold font-arabic text-primary leading-snug sm:text-right" dir="rtl">
                                {book.titleArabic}
                            </h3>
                        )}
                        <h2 id="quick-view-title" className="text-lg font-extrabold text-foreground leading-snug">
                            {book.title}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Oleh: <span className="font-semibold text-foreground/85">{book.author || '-'}</span>
                        </p>
                        {book.description && (
                            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 pt-1">
                                {book.description}
                            </p>
                        )}

                        {activeFeatures.length > 0 && (
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                                {activeFeatures.map((feat) => (
                                    <span
                                        key={feat}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground border border-border/60"
                                    >
                                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                                        {feat}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Status Akses / Pilihan Paket */}
                {book.isComingSoon ? (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center justify-between">
                        <span>⏳ {book.releaseInfo || 'Sedang dalam tahap digitalisasi naskah.'}</span>
                        <span className="text-[10px] uppercase tracking-wider opacity-80">Segera Hadir</span>
                    </div>
                ) : hasAccess || book.isFree ? (
                    <div className="space-y-3 pt-2 border-t border-border">
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                            <LockOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>
                                {book.isFree
                                    ? 'Kitab ini gratis dan dapat langsung dibaca penuh.'
                                    : rentalStatus?.badgeText || (isPro ? 'Terbuka penuh dengan akses VIP Perpustakaan.' : 'Anda sudah memiliki akses penuh untuk kitab ini.')}
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onNavigateBook(book.slug);
                                }}
                                className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <BookOpen className="w-4 h-4" />
                                <span>Baca Kitab Sekarang</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onNavigateDaftarIsi(book.slug);
                                }}
                                className="py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs sm:text-sm border border-border transition flex items-center gap-1.5 cursor-pointer"
                            >
                                <Layers className="w-4 h-4" />
                                <span>Daftar Isi</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 pt-3 border-t border-border">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                Pilih Paket Akses:
                            </span>
                            {activePlan?.badge && (
                                <span className="text-[10px] font-semibold text-primary">
                                    {activePlan.badge}
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {pricingData.plans.map((plan) => {
                                const isSelected = activePlan?.id === plan.id;
                                return (
                                    <button
                                        key={plan.id}
                                        type="button"
                                        onClick={() => onSelectPlan(book.slug, plan.id)}
                                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                            isSelected
                                                ? 'bg-primary/10 border-primary ring-1 ring-primary text-foreground'
                                                : 'bg-background border-border hover:bg-muted/60 text-muted-foreground'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-foreground truncate">{plan.label}</div>
                                            {plan.badge && (
                                                <div className="text-[10px] text-primary font-semibold mt-0.5">{plan.badge}</div>
                                            )}
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="text-xs sm:text-sm font-extrabold text-foreground">
                                                {plan.priceFormatted}
                                            </div>
                                            {plan.originalPriceFormatted && (
                                                <div className="text-[10px] text-muted-foreground line-through">
                                                    {plan.originalPriceFormatted}
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {activePlan && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onClose();
                                        onOrder(book, activePlan);
                                    }}
                                    className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <MessageCircle className="w-4 h-4" />
                                    <span>Pesan ({activePlan.priceFormatted})</span>
                                </button>
                            )}
                            {hasFreePreview && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onClose();
                                        onNavigateBook(book.slug);
                                    }}
                                    className="py-2.5 px-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                                >
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>Pratinjau Gratis</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onNavigateDaftarIsi(book.slug);
                                }}
                                className="py-2.5 px-3.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs border border-border transition flex items-center gap-1.5 cursor-pointer"
                            >
                                <Layers className="w-3.5 h-3.5" />
                                <span>Daftar Isi</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookQuickViewModal;
