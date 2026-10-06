import React, { useState, useEffect } from 'react';
import { 
    Clock, 
    X, 
    Calendar, 
    CheckCircle2, 
    ArrowRight, 
    BookOpen, 
    AlertCircle,
    Plus
} from 'lucide-react';
import { calculateNewEndsAt, formatDateTimeIndo, formatBookTitleLatin } from '../../utils/accessMeta';

/**
 * ExtendAccessModal
 * Modal perpanjangan masa sewa kitab / VIP dengan pratinjau tanggal baru secara live.
 */
const ExtendAccessModal = ({
    isOpen,
    onClose,
    onExtend,
    entitlement = null, // Objek hak akses
    user = null,        // Atau objek santri jika perpanjang VIP
    isVipMode = false,
    loading = false
}) => {
    const [days, setDays] = useState(30);
    const [reason, setReason] = useState('Perpanjangan masa sewa oleh admin');

    useEffect(() => {
        if (isOpen) {
            setDays(30);
            setReason('Perpanjangan masa sewa oleh admin');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const currentEndsAt = isVipMode ? user?.pro_expires_at : entitlement?.ends_at;
    const targetName = user?.full_name || user?.display_name || user?.email || entitlement?.user_name || entitlement?.user_email || 'Santri';
    const bookTitle = isVipMode ? 'Langganan Seluruh Kitab (VIP)' : formatBookTitleLatin(entitlement?.book_slug);

    const isRevoked = isVipMode ? !user?.is_pro : Boolean(entitlement?.is_revoked);
    const newEndsAtIso = calculateNewEndsAt(currentEndsAt, days, isRevoked);
    const formattedOld = formatDateTimeIndo(currentEndsAt, 'Sudah Habis / Belum Ada');
    const formattedNew = formatDateTimeIndo(newEndsAtIso);

    const handleSubmit = (e) => {
        e.preventDefault();
        const duration = parseInt(days, 10);
        if (isNaN(duration) || duration <= 0) {
            alert('Masukkan durasi hari yang valid (minimal 1 hari)');
            return;
        }

        onExtend({
            days: duration,
            reason: reason.trim(),
            newEndsAt: newEndsAtIso,
            entitlementId: entitlement?.id,
            userId: user?.id || entitlement?.user_id
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200">
            <div 
                className="relative w-full max-w-lg bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-5"
                role="dialog"
                aria-modal="true"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20">
                            <Clock size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-foreground">
                                {isVipMode ? 'Perpanjang Langganan VIP' : 'Perpanjang Masa Sewa Kitab'}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {targetName} · <strong>{bookTitle}</strong>
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Live Preview Perubahan Tanggal */}
                    <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                            Pratinjau Masa Aktif Baru
                        </span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center text-xs">
                            <div className="p-2.5 rounded-xl bg-background border border-border/80">
                                <span className="text-[10px] text-muted-foreground block">Masa Aktif Sekarang:</span>
                                <strong className="text-foreground text-[11px] truncate block">{formattedOld}</strong>
                            </div>

                            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-950 dark:text-amber-200">
                                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 block flex items-center gap-1">
                                    <ArrowRight size={10} /> Menjadi (+{days || 0} hari):
                                </span>
                                <strong className="text-amber-800 dark:text-amber-300 text-[11px] truncate block">{formattedNew}</strong>
                            </div>
                        </div>

                        <p className="text-[10px] text-muted-foreground">
                            *Jika masa sewa masih aktif, durasi akan ditambahkan langsung dari tanggal berakhir lama.
                        </p>
                    </div>

                    {/* Quick Duration Buttons */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground block">
                            Pilih Tambahan Durasi (Hari)
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                            {[7, 14, 30, 90].map(d => (
                                <button
                                    key={d}
                                    type="button"
                                    onClick={() => setDays(d)}
                                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                        days === d
                                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                            : 'bg-background hover:bg-muted border-border text-foreground'
                                    }`}
                                >
                                    +{d} Hari
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Custom Days Input */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                            <label className="font-bold text-muted-foreground block mb-1">Durasi Kustom (Hari)</label>
                            <input
                                type="number"
                                min="1"
                                required
                                value={days}
                                onChange={(e) => setDays(parseInt(e.target.value, 10) || '')}
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                            />
                        </div>

                        <div>
                            <label className="font-bold text-muted-foreground block mb-1">Catatan / Alasan</label>
                            <input
                                type="text"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Contoh: Pembayaran transfer via WA"
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs"
                            />
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !days}
                            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-lg shadow-amber-600/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            <span>Konfirmasi Perpanjangan</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ExtendAccessModal;
