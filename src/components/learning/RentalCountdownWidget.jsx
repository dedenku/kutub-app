import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
    Clock, ShieldCheck, ChevronUp, ChevronDown, ChevronRight 
} from 'lucide-react';

// Helper untuk menghitung sisa waktu sewa secara presisi (hari, jam, menit, detik)
export function calculateTimeLeft(expiresAt) {
    if (!expiresAt) return null;
    const target = new Date(expiresAt).getTime();
    const now = Date.now();
    const diff = target - now;

    if (diff <= 0) {
        return { isExpired: true, days: 0, hours: 0, minutes: 0, seconds: 0, isUnder24Hours: true };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
        isExpired: false,
        totalSeconds,
        days,
        hours,
        minutes,
        seconds,
        isUnder24Hours: days === 0
    };
}

// Komponen Widget Timer Sewa Sticky (Detail Hari + Jam:Menit:Detik, Minimize Toggle, Kondisional Perpanjang)
export const RentalCountdownWidget = ({ rentalStatus, currentBook }) => {
    const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(rentalStatus?.expiresAt));
    const [isMinimized, setIsMinimized] = useState(false);

    useEffect(() => {
        if (!rentalStatus?.expiresAt || rentalStatus?.isLifetime) return;

        const updateTimer = () => {
            const tl = calculateTimeLeft(rentalStatus.expiresAt);
            setTimeLeft(tl);
        };

        updateTimer();
        const intervalId = setInterval(updateTimer, 1000);
        return () => clearInterval(intervalId);
    }, [rentalStatus?.expiresAt, rentalStatus?.isLifetime]);

    if (currentBook?.isFree) return null;

    if (rentalStatus?.isLifetime) {
        return (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs shadow-xs">
                <div className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Akses Selamanya</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                    {rentalStatus.isVIP ? 'VIP Pass Permanen Aktif' : 'Kitab ini milik Anda selamanya'}
                </p>
            </div>
        );
    }

    if (!timeLeft) return null;

    const { days, hours, minutes, seconds, isExpired, isUnder24Hours } = timeLeft;

    if (isExpired) {
        return (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs shadow-xs">
                <div className="flex items-center justify-between font-bold">
                    <span>Masa Sewa Berakhir</span>
                    <Link to="/katalog" className="underline text-[11px] font-bold text-primary">Perpanjang</Link>
                </div>
            </div>
        );
    }

    // Tampilan Minimized (Ringkas)
    if (isMinimized) {
        return (
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-foreground shadow-xs transition-all animate-in fade-in">
                <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
                    <span className="font-mono text-xs">
                        {days > 0 ? (
                            `${days}h ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
                        ) : (
                            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
                        )}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => setIsMinimized(false)}
                    className="p-1 rounded-md hover:bg-amber-500/20 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Perbesar Tampilan Timer"
                >
                    <ChevronUp size={14} />
                </button>
            </div>
        );
    }

    // Tampilan Penuh (Expanded)
    return (
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card border border-amber-500/30 text-foreground shadow-xs transition-all animate-in fade-in">
            {/* Header Widget dengan Tombol Minimize */}
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    <Clock className="w-3.5 h-3.5 animate-pulse text-amber-600 dark:text-amber-400" />
                    <span>{rentalStatus?.isVIP ? 'VIP All-Access' : 'Sisa Masa Sewa'}</span>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => setIsMinimized(true)}
                        className="p-0.5 rounded hover:bg-amber-500/20 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Perkecil Penanda Waktu"
                    >
                        <ChevronDown size={14} />
                    </button>
                </div>
            </div>

            {/* Tampilan Jam & Hari Digital Monospace Real-Time */}
            <div className="space-y-1">
                <div className="flex items-center justify-center gap-1 py-1.5 bg-background/90 rounded-lg border border-amber-500/20 font-mono text-center">
                    {/* Blok Hari (jika > 0) */}
                    {days > 0 && (
                        <>
                            <div className="flex flex-col items-center min-w-[26px]">
                                <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                                    {days}
                                </span>
                                <span className="text-[7px] text-muted-foreground uppercase font-sans">Hari</span>
                            </div>
                            <span className="text-xs font-bold text-muted-foreground -mt-2">:</span>
                        </>
                    )}

                    {/* Blok Jam */}
                    <div className="flex flex-col items-center min-w-[24px]">
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                            {String(hours).padStart(2, '0')}
                        </span>
                        <span className="text-[7px] text-muted-foreground uppercase font-sans">Jam</span>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground -mt-2">:</span>

                    {/* Blok Menit */}
                    <div className="flex flex-col items-center min-w-[24px]">
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                            {String(minutes).padStart(2, '0')}
                        </span>
                        <span className="text-[7px] text-muted-foreground uppercase font-sans">Mnt</span>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground -mt-2">:</span>

                    {/* Blok Detik */}
                    <div className="flex flex-col items-center min-w-[24px]">
                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                            {String(seconds).padStart(2, '0')}
                        </span>
                        <span className="text-[7px] text-muted-foreground uppercase font-sans">Dtk</span>
                    </div>
                </div>
            </div>

            {/* Pesan Tambah Durasi / Perpanjang: HANYA MUNCUL JIKA SISA WAKTU < 1 HARI (24 JAM) */}
            {isUnder24Hours && (
                <div className="mt-1.5 pt-1.5 border-t border-amber-500/20 flex items-center justify-between text-[10px] animate-in fade-in">
                    <span className="text-muted-foreground">Ingin tambah durasi?</span>
                    <Link to="/katalog" className="font-bold text-primary hover:underline flex items-center gap-0.5">
                        <span>Perpanjang</span>
                        <ChevronRight size={11} />
                    </Link>
                </div>
            )}
        </div>
    );
};

export default RentalCountdownWidget;
