import React from 'react';
import { BookOpen, Crown, ShieldCheck, Layers, Sparkles } from 'lucide-react';
import { getBookPricing } from '../../utils/pricing';
import BookCover from '../book/BookCover';

export const BookCompactCard = ({
    book,
    isPro,
    hasAccess,
    rentalStatus,
    onQuickView,
    onNavigateBook,
    onNavigateDaftarIsi
}) => {
    const pricingData = getBookPricing(book.slug, book);
    const isRentalOnly = Boolean(book.isRentalOnly || pricingData.isRentalOnly);
    const sortedPlans = [...pricingData.plans].sort((a, b) => a.price - b.price);
    const lowestPlan = sortedPlans[0] || null;
    const lifetimePlan = pricingData.plans.find((p) => p.id === 'lifetime') || null;
    const hasFreePreview = !hasAccess && !book.isFree && !book.isComingSoon && (Number(book.freeChaptersCount || 0) > 0 || Number(book.freeChaptersWithoutLogin || 0) > 0);

    return (
        <div
            className={`bg-card rounded-2xl border border-border hover:border-primary/50 shadow-xs hover:shadow-lg transition-all duration-300 p-3.5 sm:p-4 flex flex-col h-full group ${
                !book.isComingSoon ? 'hover:-translate-y-0.5' : 'opacity-90'
            }`}
        >
            {/* Sampul Kitab: Klik membuka Quick View, BUKAN navigasi ke /book/:slug */}
            <div className="flex justify-center mb-3">
                <BookCover
                    book={book}
                    size="md"
                    interactive={!book.isComingSoon}
                    showStatusBadge
                    hasAccess={hasAccess}
                    onClick={() => onQuickView(book)}
                />
            </div>

            {/* Micro-tagging 1 baris: Fan + Pratinjau / Khusus Sewa */}
            <div className="flex items-center justify-between gap-1.5 mb-1.5 min-h-[20px]">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 truncate max-w-[65%]">
                    {book.fan || 'Kitab'}
                </span>
                {hasFreePreview ? (
                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                        Ada Gratis
                    </span>
                ) : isRentalOnly && !hasAccess && !book.isFree && !book.isComingSoon ? (
                    <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 shrink-0">
                        Sewa
                    </span>
                ) : null}
            </div>

            {/* Judul & Pengarang */}
            <button
                type="button"
                onClick={() => onQuickView(book)}
                className="text-left flex-1 cursor-pointer focus:outline-none"
            >
                <h4 className="text-xs sm:text-sm font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {book.title}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-1 truncate">
                    {book.author}
                </p>
            </button>

            {/* Blok Harga / Status + Aksi Cepat (Selalu Sejajar di Bawah) */}
            <div className="mt-auto pt-3 border-t border-border/60 space-y-2">
                {book.isComingSoon ? (
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        <span className="flex items-center gap-1 truncate">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>Segera Hadir</span>
                        </span>
                    </div>
                ) : isPro ? (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                        <Crown className="w-3.5 h-3.5 shrink-0" />
                        <span>VIP Aktif • Terbuka</span>
                    </div>
                ) : rentalStatus?.isLifetime ? (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Dimiliki (Permanen)</span>
                    </div>
                ) : hasAccess && !book.isFree ? (
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                        {rentalStatus?.badgeText || 'Sewa Aktif'}
                    </div>
                ) : book.isFree ? (
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        Gratis
                    </div>
                ) : (
                    <div className="leading-tight">
                        <div className="text-xs sm:text-sm font-extrabold text-foreground">
                            {lowestPlan ? (
                                <>
                                    {sortedPlans.length > 1 && (
                                        <span className="text-[10px] font-medium text-muted-foreground mr-1">Mulai</span>
                                    )}
                                    <span>{lowestPlan.priceFormatted}</span>
                                </>
                            ) : (
                                'Berbayar'
                            )}
                        </div>
                        {lifetimePlan && lowestPlan && lifetimePlan.id !== lowestPlan.id && (
                            <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                                Beli permanen {lifetimePlan.priceFormatted}
                            </div>
                        )}
                    </div>
                )}

                {/* CTA Bar */}
                {book.isComingSoon ? (
                    <button
                        type="button"
                        onClick={() => onQuickView(book)}
                        className="w-full py-1.5 px-2.5 rounded-xl bg-muted text-muted-foreground text-[11px] font-semibold hover:bg-muted/80 transition cursor-pointer"
                    >
                        Lihat Info
                    </button>
                ) : hasAccess || book.isFree ? (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onNavigateBook(book.slug)}
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-primary text-primary-foreground text-[11px] font-bold hover:opacity-90 transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                            <BookOpen className="w-3 h-3" />
                            <span>Baca</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigateDaftarIsi(book.slug)}
                            title="Daftar Isi"
                            aria-label="Daftar Isi"
                            className="p-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border transition cursor-pointer"
                        >
                            <Layers className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => onQuickView(book)}
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary border border-primary/25 text-[11px] font-bold transition cursor-pointer"
                        >
                            Pilih Paket
                        </button>
                        {hasFreePreview && (
                            <button
                                type="button"
                                onClick={() => onNavigateBook(book.slug)}
                                title="Pratinjau Bab Gratis"
                                className="py-1.5 px-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold transition cursor-pointer"
                            >
                                Coba
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookCompactCard;
