import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getBookPricing } from '../../config/pricing-config';
import { Lock, Crown, MessageSquare, CheckCircle2, ShieldCheck, Gem } from 'lucide-react';

const LockedChapterCard = ({ bookSlug, bookTitle, chapterTitle, isRentalOnly: propIsRentalOnly }) => {
    const { user, profile, signInWithGoogle } = useAuth();
    const pricing = getBookPricing(bookSlug || 'matan-taqrib', { isRentalOnly: propIsRentalOnly });
    const isRentalOnly = Boolean(propIsRentalOnly || pricing.isRentalOnly);
    const plans = pricing.plans || [];

    // Default pilih 1_month jika isRentalOnly, atau lifetime jika tersedia
    const [selectedPlanId, setSelectedPlanId] = useState(
        isRentalOnly 
            ? (plans.find(p => p.id === '1_month')?.id || plans[0]?.id)
            : (plans.find(p => p.id === 'lifetime')?.id || plans[0]?.id)
    );

    const adminWA = pricing.adminWhatsApp;
    const selectedPlan = plans.find(p => p.id === selectedPlanId) || plans[0] || {};

    const generateWhatsAppUrl = () => {
        const userName = profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Santri';
        const userEmail = user?.email || '(Harap login Google di web)';

        const isBeli = selectedPlan.id === 'lifetime';
        const intentText = isBeli 
            ? 'MEMBELI KITAB (Akses Selamanya / Beli Putus)' 
            : selectedPlan.isAllBooks 
                ? 'LANGGANAN VIP SEMUA KITAB (1 Bulan)' 
                : `MENYEWA KITAB (${selectedPlan.label})`;

        const message = `Assalamu'alaikum Admin Sorogan App,
Saya ingin ${intentText} dengan rincian berikut:

📖 Kitab: ${selectedPlan.isAllBooks ? 'Semua Kitab di Perpustakaan (VIP All-Access)' : `${bookTitle} (${bookSlug})`}
🏷️ Pilihan Paket: ${selectedPlan.label}
💰 Biaya: ${selectedPlan.priceFormatted}

👤 Data Akun Pembaca:
- Nama: ${userName}
- Email Google: ${userEmail}

Mohon informasi nomor rekening/QRIS untuk pembayaran dan aktivasinya. Terima kasih!`;

        return `https://wa.me/${adminWA}?text=${encodeURIComponent(message)}`;
    };

    return (
        <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-card to-card p-3.5 sm:p-6 md:p-8 text-center my-6 shadow-xl">
            {/* Ambient Background Glow */}
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-xl mx-auto flex flex-col items-center">
                {/* Lock Badge */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center mb-3 shadow-lg shadow-amber-500/25 animate-in zoom-in-75">
                    <Lock className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] sm:text-xs font-bold mb-2 border border-amber-500/30">
                    <Crown className="w-3.5 h-3.5" />
                    <span>{isRentalOnly ? 'Materi Khusus Sewa Pro' : 'Materi Khusus Sorogan Pro'}</span>
                </div>

                <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-foreground mb-1 tracking-tight px-2 break-words">
                    {chapterTitle || 'Bab Khusus Berbayar'}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-5 max-w-md px-1 leading-relaxed">
                    {isRentalOnly ? (
                        <>Bab ini bagian dari <span className="font-semibold text-foreground">{bookTitle}</span>. Materi bab ini memerlukan akses sewa aktif. Pilih paket sewa sesuai kebutuhan Anda:</>
                    ) : (
                        <>Bab ini bagian dari <span className="font-semibold text-foreground">{bookTitle}</span>. Anda dapat <strong className="text-foreground">Membeli Kitab</strong> untuk akses selamanya atau <strong className="text-foreground">Sewa Berwaktu</strong> sesuai kebutuhan:</>
                    )}
                </p>

                {/* Plan Options Selector */}
                <div className="w-full space-y-2.5 mb-5 text-left">
                    {/* 1. Featured Option: Beli Kitab (Lifetime) - Hanya muncul jika BUKAN rental-only */}
                    {!isRentalOnly && plans.filter(p => p.id === 'lifetime').map(plan => {
                        const isSelected = selectedPlanId === plan.id;
                        return (
                            <div
                                key={plan.id}
                                onClick={() => setSelectedPlanId(plan.id)}
                                className={`relative p-3.5 sm:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                                    isSelected
                                        ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 shadow-md ring-2 ring-emerald-500/40'
                                        : 'border-emerald-300 dark:border-emerald-800/60 bg-emerald-50/30 dark:bg-emerald-950/20 hover:border-emerald-400'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2.5 sm:gap-4">
                                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                            isSelected ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                                        }`}>
                                            <Gem className="w-4 h-4 sm:w-5 sm:h-5" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0">
                                                    💎 Beli Permanen
                                                </span>
                                                <span className="text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                                                    Akses Selamanya
                                                </span>
                                            </div>
                                            <h4 className="font-bold text-xs sm:text-sm md:text-base text-foreground leading-snug break-words">
                                                {plan.label}
                                            </h4>
                                            {plan.description && (
                                                <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-normal mt-1 break-words">
                                                    {plan.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Price Column */}
                                    <div className="text-right shrink-0 pl-1">
                                        <span className="font-extrabold text-sm sm:text-base md:text-lg text-emerald-600 dark:text-emerald-400 block whitespace-nowrap">
                                            {plan.priceFormatted}
                                        </span>
                                        {plan.originalPriceFormatted && (
                                            <span className="text-[10px] sm:text-[11px] text-muted-foreground line-through block whitespace-nowrap">
                                                {plan.originalPriceFormatted}
                                            </span>
                                        )}
                                        <span className="text-[9px] sm:text-[10px] text-muted-foreground block whitespace-nowrap">
                                            Sekali Bayar
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {/* 2. Grid Options: Opsi Sewa & VIP */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                        {plans.filter(p => p.id !== 'lifetime').map((plan) => {
                            const isSelected = selectedPlanId === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    onClick={() => setSelectedPlanId(plan.id)}
                                    className={`relative p-2.5 sm:p-3 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                        isSelected
                                            ? 'border-amber-500 bg-amber-50/90 dark:bg-amber-950/40 shadow-sm ring-1 ring-amber-500'
                                            : 'border-border/80 bg-card/60 hover:bg-muted/50 hover:border-border'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2 mb-1.5">
                                        <div className="min-w-0 flex-1">
                                            <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full inline-block ${
                                                isSelected 
                                                    ? 'bg-amber-200 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200' 
                                                    : 'bg-muted text-muted-foreground'
                                            }`}>
                                                {plan.badge || 'Paket Sewa'}
                                            </span>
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
                <div className="w-full bg-card/80 border border-border/80 rounded-xl p-3 sm:p-3.5 mb-4 sm:mb-5 text-left text-xs space-y-1.5">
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
                        <span className="leading-snug">Aktivasi cepat & otomatis oleh Admin via WhatsApp</span>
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
                            <span className="leading-snug">1. Masuk dengan Google Terlebih Dahulu</span>
                        </button>
                        <p className="text-[11px] text-muted-foreground leading-normal">
                            *Masuk dengan akun Google agar email Anda otomatis terhubung saat memesan ke admin.
                        </p>
                    </div>
                ) : (
                    <div className="w-full space-y-2">
                        <a
                            href={generateWhatsAppUrl()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`w-full py-3 sm:py-3.5 px-4 sm:px-6 rounded-xl text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 text-center ${
                                selectedPlan.id === 'lifetime'
                                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30 ring-2 ring-emerald-500/50'
                                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                            }`}
                        >
                            <MessageSquare className="w-4 h-4 fill-white shrink-0" />
                            <span className="leading-snug">
                                {selectedPlan.id === 'lifetime' ? 'Beli Kitab Ini' : 'Sewa Kitab Ini'} ({selectedPlan.priceFormatted}) via WhatsApp
                            </span>
                        </a>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="break-all">Terhubung sebagai: <strong className="text-foreground">{user.email}</strong></span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LockedChapterCard;
