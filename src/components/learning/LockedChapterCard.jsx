import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Lock, 
    Sparkles, 
    CheckCircle2, 
    ShieldCheck, 
    UserCheck, 
    ArrowRight, 
    CreditCard, 
    Crown, 
    ChevronRight,
    BookOpen
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLibrary } from '../../hooks/useLibrary';
import { getBookPricing, getVIPPlans, formatRupiah } from '../../utils/pricing';
import { CheckoutModal } from '../checkout/CheckoutModal';

const LockedChapterCard = ({
    book,
    bookSlug,
    bookTitle,
    chapterTitle,
    isRentalOnly = false,
    requireLoginOnly = false
}) => {
    const navigate = useNavigate();
    const { user, isPro, signInWithGoogle } = useAuth();
    const { books = [] } = useLibrary();

    const effectiveBook = book || books.find(b => b.slug === bookSlug) || {
        slug: bookSlug,
        title: bookTitle,
        isRentalOnly
    };

    const pricing = getBookPricing(effectiveBook.slug, effectiveBook);
    const isBookRentalOnly = Boolean(effectiveBook.isRentalOnly || pricing.isRentalOnly);

    const [selectedPlanId, setSelectedPlanId] = useState(
        isBookRentalOnly ? '1_month' : (pricing.plans[0]?.id || 'lifetime')
    );
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

    // Dapatkan info harga termurah VIP dari cache / database settings
    const vipInfo = useMemo(() => {
        try {
            const { enabledPlans } = getVIPPlans();
            const cheapest = enabledPlans && enabledPlans.length > 0
                ? [...enabledPlans].sort((a, b) => a.price - b.price)[0]
                : null;
            return {
                minPriceFormatted: cheapest ? formatRupiah(cheapest.price) : 'Rp 49.000',
                durationDays: cheapest ? cheapest.durationDays : 30
            };
        } catch {
            return { minPriceFormatted: 'Rp 49.000', durationDays: 30 };
        }
    }, []);

    // Sinkronkan paket terpilih jika data harga baru termuat
    useEffect(() => {
        if (pricing.plans.length > 0 && !pricing.plans.some(p => p.id === selectedPlanId)) {
            setSelectedPlanId(isBookRentalOnly ? '1_month' : pricing.plans[0].id);
        }
    }, [pricing.plans, isBookRentalOnly, selectedPlanId]);

    const selectedPlan = pricing.plans.find(p => p.id === selectedPlanId) || pricing.plans[0] || {
        id: 'lifetime',
        label: 'Akses Kitab',
        price: effectiveBook.price || 50000,
        priceFormatted: formatRupiah(effectiveBook.price || 50000)
    };

    // Mode 1: Khusus Ajakan Login (Untuk Bab Gratis yang Melebihi Batas Akses Tamu)
    if (requireLoginOnly) {
        return (
            <div className="w-full max-w-xl mx-auto my-4 sm:my-6 px-3 sm:px-4">
                <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-primary/30 bg-gradient-to-b from-primary/10 via-card to-card p-4 sm:p-7 text-center shadow-lg flex flex-col items-center">
                    {/* Badge */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider mb-3 sm:mb-4 border border-primary/25">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Akses Member Terdaftar</span>
                    </div>

                    {/* Lock Icon */}
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25 mb-3 sm:mb-4 animate-pulse">
                        <Lock className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>

                    <h3 className="text-lg sm:text-2xl font-extrabold text-foreground tracking-tight mb-1.5 sm:mb-2 px-2">
                        Masuk Akun untuk Melanjutkan
                    </h3>

                    <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed mb-4 sm:mb-6 px-2">
                        Bab <span className="font-semibold text-foreground">"{chapterTitle}"</span> dapat dibaca gratis oleh santri yang telah masuk akun. Masuk dengan akun Google Anda untuk melanjutkan membaca dan menyimpan progres belajar.
                    </p>

                    {/* Benefits List */}
                    <div className="w-full bg-card/80 border border-border/80 rounded-xl sm:rounded-2xl p-3 sm:p-4 mb-4 sm:mb-6 text-left text-xs space-y-2">
                        <div className="flex items-start gap-2.5 text-foreground/90 font-medium">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>Akses gratis seluruh materi terbuka untuk santri terdaftar</span>
                        </div>
                        <div className="flex items-start gap-2.5 text-foreground/90 font-medium">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>Simpan catatan, riwayat kuis, dan progres membaca</span>
                        </div>
                        <div className="flex items-start gap-2.5 text-foreground/90 font-medium">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>Bebas akses di laptop, tablet, maupun smartphone</span>
                        </div>
                    </div>

                    {/* Login CTA */}
                    <button
                        onClick={signInWithGoogle}
                        className="w-full py-3 sm:py-3.5 px-5 rounded-xl sm:rounded-2xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2.5 shadow-md shadow-primary/20 active:scale-98 cursor-pointer"
                    >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                            <path
                                fill="currentColor"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                                fill="currentColor"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            />
                        </svg>
                        <span>Masuk dengan Akun Google</span>
                    </button>
                </div>
            </div>
        );
    }

    // Mode 2: Bab Berbayar (Premium)
    return (
        <div className="w-full max-w-xl mx-auto my-4 sm:my-6 px-3 sm:px-4">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-card to-card p-3.5 sm:p-6 text-center shadow-xl flex flex-col items-center">
                {/* Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider mb-2.5 sm:mb-3 border border-amber-500/25">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Materi Khusus Pembaca Pro</span>
                </div>

                {/* Lock Icon */}
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 mb-2.5 sm:mb-3 animate-pulse">
                    <Lock className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>

                <h3 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight mb-1 px-1 line-clamp-2">
                    Buka Akses Bab "{chapterTitle}"
                </h3>

                <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md leading-relaxed mb-3.5 sm:mb-4 px-1">
                    Pilih paket akses kitab ini di bawah atau pilih langganan VIP untuk membuka semua kitab di perpustakaan.
                </p>

                {/* Pilihan Paket Kitab Ini */}
                <div className="w-full space-y-2 mb-3.5 text-left">
                    <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-0.5">
                        <span>Pilihan Paket Kitab Ini:</span>
                        <span className="text-[10px] lowercase text-muted-foreground/80 font-normal">
                            (khusus {effectiveBook.title || 'kitab ini'})
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                        {pricing.plans.map((plan) => {
                            const isSelected = selectedPlanId === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    onClick={() => setSelectedPlanId(plan.id)}
                                    className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                                        isSelected
                                            ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/40 shadow-xs'
                                            : 'bg-card/70 border-border/80 hover:bg-muted/40 hover:border-border'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2.5">
                                        <div className="min-w-0 flex-1 flex items-start gap-2">
                                            {/* Radio Circle Indicator */}
                                            <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 transition-all ${
                                                isSelected 
                                                    ? 'border-amber-500 bg-amber-500' 
                                                    : 'border-muted-foreground/40 bg-background'
                                            }`}>
                                                {isSelected && (
                                                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className={`text-[9px] sm:text-[10px] font-extrabold px-1.5 py-0.5 rounded-md leading-none ${
                                                        isSelected
                                                            ? 'bg-amber-500 text-white'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}>
                                                        {plan.badge || (plan.isLifetime ? 'Akses Permanen' : 'Sewa Berjangka')}
                                                    </span>
                                                </div>
                                                <h4 className="font-bold text-xs sm:text-sm text-foreground mt-1 leading-snug break-words">
                                                    {plan.label}
                                                </h4>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="font-extrabold text-xs sm:text-sm text-amber-600 dark:text-amber-400 block whitespace-nowrap">
                                                {plan.priceFormatted}
                                            </span>
                                            {plan.originalPriceFormatted && (
                                                <span className="text-[9px] sm:text-[10px] text-muted-foreground line-through block whitespace-nowrap">
                                                    {plan.originalPriceFormatted}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {plan.description && (
                                        <p className="text-[10px] sm:text-[11px] text-muted-foreground line-clamp-2 leading-relaxed mt-1 pl-6">
                                            {plan.description}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Tombol Aksi Beli / Sewa Kitab Ini */}
                {!user ? (
                    <div className="w-full mb-3">
                        <button
                            onClick={signInWithGoogle}
                            className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-md active:scale-98 cursor-pointer"
                        >
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                <path
                                    fill="currentColor"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                                />
                                <path
                                    fill="currentColor"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                                />
                            </svg>
                            <span>Masuk Akun untuk Memesan Akses</span>
                        </button>
                    </div>
                ) : (
                    <div className="w-full mb-3 space-y-1.5">
                        <button
                            onClick={() => setIsCheckoutOpen(true)}
                            className="w-full py-3 sm:py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 active:scale-98 cursor-pointer"
                        >
                            <CreditCard className="w-4 h-4" />
                            <span>
                                Pesan Kitab Ini ({selectedPlan.priceFormatted})
                            </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-muted-foreground">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate max-w-[260px]">Akun: <strong className="text-foreground">{user.email}</strong></span>
                        </div>
                    </div>
                )}

                {/* Pemisah Simpel: Opsi VIP Lebih Hemat */}
                {!isPro && (
                    <div className="w-full my-2.5 sm:my-3">
                        <div className="relative flex items-center justify-center my-2">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-border/80" />
                            </div>
                            <span className="relative bg-card px-2.5 text-[9px] sm:text-[10px] font-extrabold tracking-wider text-muted-foreground uppercase">
                                Atau Solusi Lebih Hemat
                            </span>
                        </div>

                        {/* Kartu Opsi VIP Simpel -> Arahkan ke Halaman Katalog */}
                        <div
                            onClick={() => navigate('/katalog')}
                            className="w-full group text-left rounded-xl sm:rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 p-3 sm:p-3.5 transition-all hover:border-amber-500 hover:shadow-md hover:shadow-amber-500/10 cursor-pointer active:scale-98"
                        >
                            <div className="flex items-center gap-2.5 sm:gap-3">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-amber-950 flex items-center justify-center shrink-0 shadow-xs">
                                    <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-950" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <h5 className="font-extrabold text-xs sm:text-sm text-foreground">
                                            Langganan VIP All-Access
                                        </h5>
                                        <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-amber-500 text-amber-950">
                                            Semua Kitab
                                        </span>
                                    </div>
                                    <p className="text-[10px] sm:text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                                        Buka akses Pro ke SELURUH kitab perpustakaan sekaligus tanpa batas
                                    </p>
                                </div>
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-amber-500/20 flex items-center justify-between gap-2 text-xs">
                                <div className="text-[11px] text-muted-foreground">
                                    Mulai <strong className="text-amber-600 dark:text-amber-400 font-extrabold text-xs">{vipInfo.minPriceFormatted}</strong>
                                </div>
                                <div className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 group-hover:text-amber-800 dark:group-hover:text-amber-300 text-xs transition-colors">
                                    <span>Pilih Opsi VIP di Katalog</span>
                                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Benefits List Ringkas */}
                <div className="w-full bg-card/60 border border-border/80 rounded-xl p-2.5 sm:p-3 text-left text-[11px] sm:text-xs space-y-1.5 mt-1">
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Buka akses instan ke seluruh bab & naskah lanjutan</span>
                    </div>
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Makna gandul pegon miring, rumus nahwu & terjemahan utuh</span>
                    </div>
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Aktivasi cepat dengan nomor invoice resmi & verifikasi WhatsApp</span>
                    </div>
                </div>
            </div>

            {/* Modal Checkout In-App */}
            <CheckoutModal
                isOpen={isCheckoutOpen}
                onClose={() => setIsCheckoutOpen(false)}
                book={{
                    slug: effectiveBook.slug || bookSlug,
                    title: effectiveBook.title || bookTitle || bookSlug,
                    ...effectiveBook
                }}
                plan={selectedPlan}
                user={user}
            />
        </div>
    );
};

export default LockedChapterCard;

