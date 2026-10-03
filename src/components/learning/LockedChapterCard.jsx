import React, { useState } from 'react';
import { Lock, Sparkles, CheckCircle2, ShieldCheck, MessageSquare, UserCheck, ArrowRight, BookOpen, ShoppingBag, CreditCard } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getBookPricing, formatRupiah } from '../../utils/pricing';
import { CheckoutModal } from '../checkout/CheckoutModal';

const LockedChapterCard = ({ bookSlug, bookTitle, chapterTitle, isRentalOnly = false, requireLoginOnly = false }) => {
    const { user, signInWithGoogle } = useAuth();
    const pricing = getBookPricing(bookSlug, { isRentalOnly });
    const [selectedPlanId, setSelectedPlanId] = useState(isRentalOnly ? '1_month' : 'lifetime');
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

    const selectedPlan = pricing.plans.find(p => p.id === selectedPlanId) || pricing.plans[0] || {
        id: 'lifetime',
        label: 'Akses Kitab',
        price: 25000,
        priceFormatted: 'Rp 25.000'
    };

    // Mode 1: Khusus Ajakan Login (Untuk Bab Gratis yang Melebihi Batas Akses Tamu)
    if (requireLoginOnly) {
        return (
            <div className="w-full max-w-xl mx-auto my-6 px-4">
                <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-b from-primary/10 via-card to-card p-6 sm:p-8 text-center shadow-xl flex flex-col items-center">
                    {/* Badge */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary text-[11px] font-extrabold uppercase tracking-wider mb-4 border border-primary/25">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Akses Member Terdaftar</span>
                    </div>

                    {/* Lock Icon */}
                    <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25 mb-4 animate-pulse">
                        <Lock className="w-7 h-7" />
                    </div>

                    <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
                        Masuk Akun untuk Melanjutkan
                    </h3>

                    <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed mb-6">
                        Bab <span className="font-semibold text-foreground">"{chapterTitle}"</span> dapat dibaca gratis oleh santri yang telah masuk akun. Masuk dengan akun Google Anda untuk melanjutkan membaca dan menyimpan progres belajar.
                    </p>

                    {/* Benefits List */}
                    <div className="w-full bg-card/80 border border-border/80 rounded-2xl p-4 mb-6 text-left text-xs space-y-2">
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
                        className="w-full py-3.5 px-6 rounded-2xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-primary/20 active:scale-95"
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
        <div className="w-full max-w-xl mx-auto my-6 px-4">
            <div className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-card to-card p-4 sm:p-6 text-center shadow-xl flex flex-col items-center">
                {/* Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-extrabold uppercase tracking-wider mb-3 border border-amber-500/25">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Materi Khusus Pembaca Pro</span>
                </div>

                {/* Lock Icon */}
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 mb-3 animate-pulse">
                    <Lock className="w-6 h-6" />
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight mb-1">
                    Buka Akses Bab "{chapterTitle}"
                </h3>

                <p className="text-xs text-muted-foreground max-w-md leading-relaxed mb-4">
                    Pilih paket akses kitab di bawah ini untuk membuka seluruh bab dan terjemahan lengkap.
                </p>

                {/* Pilihan Paket */}
                <div className="w-full space-y-2 mb-4 text-left">
                    <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                        Pilihan Paket Akses:
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                        {pricing.plans.map((plan) => {
                            const isSelected = selectedPlanId === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    onClick={() => setSelectedPlanId(plan.id)}
                                    className={`p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                                        isSelected
                                            ? 'bg-amber-500/10 border-amber-500/80 ring-2 ring-amber-500/40 shadow-sm'
                                            : 'bg-card/60 border-border/80 hover:bg-muted/40 hover:border-border'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                                    isSelected
                                                        ? 'bg-amber-500 text-white'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}>
                                                    {plan.badge || (plan.isLifetime ? 'Akses Permanen' : 'Sewa Berjangka')}
                                                </span>
                                            </div>
                                            <h4 className="font-bold text-xs sm:text-sm text-foreground mt-0.5 leading-snug break-words">
                                                {plan.label}
                                            </h4>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="font-bold text-xs sm:text-sm text-amber-600 dark:text-amber-400 block whitespace-nowrap">
                                                {plan.priceFormatted}
                                            </span>
                                            {plan.originalPriceFormatted && (
                                                <span className="text-[9px] text-muted-foreground line-through block whitespace-nowrap">
                                                    {plan.originalPriceFormatted}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {plan.description && (
                                        <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed mt-0.5">
                                            {plan.description}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Benefits List */}
                <div className="w-full bg-card/80 border border-border/80 rounded-xl p-3 mb-4 text-left text-xs space-y-1.5">
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Buka akses instan ke seluruh bab & naskah lanjutan</span>
                    </div>
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Makna gandul pegon miring, rumus nahwu & terjemahan utuh</span>
                    </div>
                    <div className="flex items-start gap-2 text-foreground/90 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">Aktivasi cepat dengan nomor invoice resmi & verifikasi Admin</span>
                    </div>
                </div>

                {/* CTA Buttons */}
                {!user ? (
                    <div className="w-full space-y-2.5">
                        <button
                            onClick={signInWithGoogle}
                            className="w-full py-3 px-4 sm:px-5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-md active:scale-95"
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
                            <span className="leading-snug">1. Masuk Akun Terlebih Dahulu</span>
                        </button>
                    </div>
                ) : (
                    <div className="w-full space-y-2">
                        <button
                            onClick={() => setIsCheckoutOpen(true)}
                            className="w-full py-3 sm:py-3.5 px-4 sm:px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-95 text-center cursor-pointer"
                        >
                            <CreditCard className="w-4 h-4" />
                            <span className="leading-snug">
                                Pesan Akses ({selectedPlan.priceFormatted})
                            </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="break-all">Terhubung sebagai: <strong className="text-foreground">{user.email}</strong></span>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Checkout In-App */}
            <CheckoutModal
                isOpen={isCheckoutOpen}
                onClose={() => setIsCheckoutOpen(false)}
                book={{ slug: bookSlug, title: bookTitle || bookSlug }}
                plan={selectedPlan}
                user={user}
            />
        </div>
    );
};

export default LockedChapterCard;
