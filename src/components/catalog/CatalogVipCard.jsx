import React from 'react';
import { Crown, CheckCircle2, MessageCircle } from 'lucide-react';
import { formatRupiah } from '../../utils/pricing';

export const CatalogVipCard = ({
    vipPlan,
    vipDiscountPercent,
    isPro,
    onOrderVip
}) => {
    if (!vipPlan) return null;

    return (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/20 via-primary/10 to-card border-2 border-amber-500/40 p-6 sm:p-8 shadow-xl">
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold bg-amber-500 text-amber-950 uppercase tracking-wider shadow-xs">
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
                            <span>Bebas iklan & prioritas update</span>
                        </div>
                    </div>
                </div>

                <div className="w-full lg:w-auto shrink-0 bg-card/90 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6 flex flex-col items-center text-center shadow-lg min-w-[270px]">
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
                            type="button"
                            onClick={() => onOrderVip({ ...vipPlan, priceFormatted: formatRupiah(vipPlan.price) })}
                            className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group cursor-pointer"
                        >
                            <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            <span>Pesan VIP via WhatsApp</span>
                        </button>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-2">Aktivasi manual langsung oleh Admin</p>
                </div>
            </div>
        </div>
    );
};

export default CatalogVipCard;
