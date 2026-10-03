import React, { useState, useEffect } from 'react';
import { 
    ShieldAlert, 
    X, 
    AlertTriangle, 
    BookOpen, 
    Check
} from 'lucide-react';
import { formatBookTitleLatin } from '../../utils/accessMeta';

/**
 * RevokeAccessModal
 * Modal pencabutan hak akses kitab / VIP dengan kewajiban mengisi alasan (Audit Compliant).
 */
const RevokeAccessModal = ({
    isOpen,
    onClose,
    onRevoke,
    entitlement = null,
    user = null,
    isVipMode = false,
    loading = false
}) => {
    const [reason, setReason] = useState('Pengembalian Dana (Refund)');
    const [customReason, setCustomReason] = useState('');

    const presetReasons = [
        'Pengembalian Dana (Refund)',
        'Pelanggaran Ketentuan',
        'Salah Input oleh Admin',
        'Permintaan Santri',
        'Masa Uji Coba Selesai',
        'Lainnya'
    ];

    useEffect(() => {
        if (isOpen) {
            setReason('Pengembalian Dana (Refund)');
            setCustomReason('');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const targetName = user?.full_name || user?.display_name || user?.email || entitlement?.user_name || entitlement?.user_email || 'Santri';
    const bookTitle = isVipMode ? 'Langganan Seluruh Kitab (VIP)' : formatBookTitleLatin(entitlement?.book_slug);

    const handleSubmit = (e) => {
        e.preventDefault();
        const finalReason = reason === 'Lainnya' ? customReason.trim() : (customReason.trim() ? `${reason}: ${customReason.trim()}` : reason);

        if (!finalReason) {
            alert('Wajib mencantumkan alasan pencabutan hak akses!');
            return;
        }

        onRevoke({
            reason: finalReason,
            entitlementId: entitlement?.id,
            userId: user?.id || entitlement?.user_id
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200">
            <div 
                className="relative w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-5"
                role="dialog"
                aria-modal="true"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-2xl bg-rose-500/10 text-rose-600 border border-rose-500/20">
                            <ShieldAlert size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-foreground">
                                {isVipMode ? 'Cabut Akses VIP Santri' : 'Cabut Hak Akses Kitab'}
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

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                    {/* Warning Alert Box */}
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-800 dark:text-rose-300 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold">
                            <AlertTriangle size={14} className="text-rose-600" />
                            <span>Peringatan Tindakan Destruktif</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-rose-700 dark:text-rose-400">
                            Hak akses santri pada kitab ini akan langsung dinonaktifkan seketika. Santri tidak dapat lagi membuka teks lengkap dan catatan interaktif.
                        </p>
                    </div>

                    {/* Quick Reasons Chips */}
                    <div className="space-y-1.5">
                        <label className="font-bold text-foreground block">
                            Pilih Alasan Pencabutan (Wajib)
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {presetReasons.map(r => (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => setReason(r)}
                                    className={`p-2 rounded-xl text-[11px] font-semibold text-left border transition cursor-pointer flex items-center justify-between ${
                                        reason === r
                                            ? 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300 font-bold'
                                            : 'bg-background hover:bg-muted border-border text-foreground'
                                    }`}
                                >
                                    <span className="truncate">{r}</span>
                                    {reason === r && <Check size={12} className="text-rose-600 shrink-0 ml-1" />}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Additional Notes Field */}
                    <div>
                        <label className="font-bold text-muted-foreground block mb-1">
                            {reason === 'Lainnya' ? 'Tuliskan Alasan Lengkap (Wajib)' : 'Catatan Tambahan (Opsional)'}
                        </label>
                        <textarea
                            rows={3}
                            required={reason === 'Lainnya'}
                            value={customReason}
                            onChange={(e) => setCustomReason(e.target.value)}
                            placeholder={reason === 'Lainnya' ? 'Jelaskan alasan pencabutan secara detail...' : 'Nomor tiket refund atau rincian tambahan...'}
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground resize-none text-xs"
                        />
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
                            disabled={loading}
                            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-lg shadow-rose-600/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            <span>Cabut Hak Akses</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RevokeAccessModal;
