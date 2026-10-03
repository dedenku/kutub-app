import React from 'react';
import { Sparkles, Receipt } from 'lucide-react';

export const CatalogHero = ({ user, onOpenOrders }) => {
    return (
        <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-center gap-2 flex-wrap mb-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 shadow-xs">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Katalog Kitab & Pilihan Langganan</span>
                </div>
                {user && onOpenOrders && (
                    <button
                        type="button"
                        onClick={onOpenOrders}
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
                Tersedia pilihan beli putus akses selamanya (<em>Lifetime</em>) serta opsi sewa fleksibel (1 Hari, 1 Minggu, 1 Bulan) sesuai kebutuhan belajar Anda.
            </p>
        </div>
    );
};

export default CatalogHero;
