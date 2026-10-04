import React, { useState } from 'react';
import { Crown, CheckCircle2, MessageCircle, Sparkles, Clock } from 'lucide-react';
import { formatRupiah } from '../../utils/pricing';

export const CatalogVipCard = ({
    vipPlans = [],
    vipPlan: fallbackPlan,
    isPro,
    onOrderVip
}) => {
    // Kumpulkan seluruh paket yang tersedia
    const plans = vipPlans && vipPlans.length > 0 
        ? vipPlans 
        : (fallbackPlan ? [fallbackPlan] : []);

    const [selectedDays, setSelectedDays] = useState(() => {
        // Rekomendasikan 365 hari jika ada, atau paket pertama
        const annual = plans.find(p => p.durationDays === 365);
        return annual ? 365 : (plans[0]?.durationDays || 30);
    });

    if (plans.length === 0) return null;

    const currentPlan = plans.find(p => p.durationDays === selectedDays) || plans[0];
    const discountPercent = currentPlan.originalPrice && currentPlan.originalPrice > currentPlan.price
        ? Math.round((1 - (currentPlan.price / currentPlan.originalPrice)) * 100)
        : (currentPlan.discountPercent || 0);

    const dailyPrice = currentPlan.dailyPrice || Math.round(currentPlan.price / currentPlan.durationDays);

    return (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/20 via-primary/10 to-card border-2 border-amber-500/40 p-4 sm:p-6 lg:p-8 shadow-xl max-w-full">
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 lg:gap-8">
                {/* Info & Keunggulan VIP */}
                <div className="space-y-4 max-w-2xl flex-1 w-full">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-500 text-amber-950 uppercase tracking-wider shadow-xs">
                        <Crown className="w-3.5 h-3.5" />
                        <span>Akses Perpustakaan Penuh (VIP All-Access)</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black text-foreground">
                        {currentPlan.label || 'Langganan VIP Seluruh Kitab'}
                    </h2>

                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {currentPlan.description || 'Buka seluruh bab Pro di SEMUA kitab yang ada di perpustakaan.'} Akses bebas ke seluruh naskah kitab kuning, mode tasykil interaktif, rumus kedudukan nahwu, makna gandul, dan uji pemahaman tanpa batas.
                    </p>

                    {/* Selector Durasi Multi-Tier */}
                    <div className="pt-1 sm:pt-2">
                        <div className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-500" />
                            <span>Pilih Durasi Paket Langganan:</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                            {plans.map(p => {
                                const isSelected = p.durationDays === currentPlan.durationDays;
                                return (
                                    <button
                                        key={p.durationDays}
                                        type="button"
                                        onClick={() => setSelectedDays(p.durationDays)}
                                        className={`relative p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                            isSelected
                                                ? 'bg-amber-500/15 border-amber-500 shadow-sm ring-1 ring-amber-500'
                                                : 'bg-card/70 border-border/80 hover:border-amber-500/40 hover:bg-card'
                                        }`}
                                    >
                                        {p.badge && (
                                            <span className={`inline-block text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md mb-1 w-fit ${
                                                isSelected 
                                                    ? 'bg-amber-500 text-amber-950' 
                                                    : 'bg-muted text-muted-foreground'
                                            }`}>
                                                {p.badge}
                                            </span>
                                        )}
                                        <div className="font-extrabold text-foreground text-xs sm:text-sm">
                                            {p.durationDays === 30 ? '30 Hari' : p.durationDays === 90 ? '3 Bulan' : p.durationDays === 180 ? '6 Bulan' : '1 Tahun'}
                                        </div>
                                        <div className="text-xs font-bold text-primary mt-0.5">
                                            {formatRupiah(p.price)}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground mt-0.5">
                                            ~{formatRupiah(Math.round(p.price / p.durationDays))}/hari
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Benefit List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 pt-1 sm:pt-2">
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Akses ke seluruh kitab saat ini & mendatang</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Simbol rumus logat nahwu & makna gandul</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Mode latihan baca & tasykil interaktif</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>Bebas iklan & prioritas update naskah</span>
                        </div>
                    </div>
                </div>

                {/* Box Tarif & Checkout Action (Terpusat di mobile & adaptif) */}
                <div className="w-full max-w-sm sm:max-w-md mx-auto lg:mx-0 lg:w-80 shrink-0 bg-card/95 backdrop-blur-sm border border-amber-500/30 rounded-3xl p-5 sm:p-7 flex flex-col items-center text-center shadow-xl self-center lg:self-auto">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                        Paket {currentPlan.durationDays} Hari
                    </span>
                    
                    {/* Slashed Original Price & Discount Badge */}
                    {currentPlan.originalPrice && currentPlan.originalPrice > currentPlan.price && (
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm text-muted-foreground line-through font-semibold">
                                {formatRupiah(currentPlan.originalPrice)}
                            </span>
                            <span className="text-[10px] font-black bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full">
                                HEMAT {discountPercent}%
                            </span>
                        </div>
                    )}

                    <div className="text-3xl sm:text-4xl font-black text-foreground mb-1 text-primary">
                        {formatRupiah(currentPlan.price)}
                    </div>
                    
                    <span className="text-xs text-muted-foreground mb-1">
                        Hanya <strong className="text-foreground">{formatRupiah(dailyPrice)}</strong> / hari
                    </span>
                    <span className="text-[11px] text-muted-foreground mb-5">
                        Aktif selama {currentPlan.durationDays} hari kalender
                    </span>

                    {isPro ? (
                        <div className="w-full py-3.5 px-6 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-sm flex items-center justify-center gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Akun Anda Sudah VIP Aktif</span>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onOrderVip({
                                ...currentPlan,
                                id: currentPlan.id || `vip_${currentPlan.durationDays}`,
                                durationDays: currentPlan.durationDays,
                                isAllBooks: true,
                                price: currentPlan.price,
                                priceFormatted: formatRupiah(currentPlan.price)
                            })}
                            className="w-full py-3.5 px-5 sm:px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group cursor-pointer"
                        >
                            <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform shrink-0" />
                            <span className="truncate">Pesan Paket {currentPlan.durationDays} Hari</span>
                        </button>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-2.5">
                        Proses cepat • Pembayaran Transfer Bank & QRIS
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CatalogVipCard;
