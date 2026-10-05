import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
    AlertTriangle, 
    CheckCircle2, 
    Info, 
    XCircle, 
    HelpCircle, 
    X,
    Loader2
} from 'lucide-react';

/**
 * ConfirmationModal - Komponen Dialog, Alert & Konfirmasi Modern
 * Mendukung:
 * 1. Mode Konfirmasi (Dua Tombol: Batal & Ya)
 * 2. Mode Pemberitahuan/Alert (Satu Tombol: Mengerti / OK)
 * 3. Varian: 'danger' | 'warning' | 'info' | 'success'
 * 4. Animasi halus, keyboard Esc listener, dan portal z-[99999]
 */
export const ConfirmationModal = ({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText,
    cancelText,
    variant = 'info', // 'danger' | 'warning' | 'info' | 'success'
    isAlert = false, // Jika true, hanya 1 tombol OK (tanpa tombol batal)
    loading = false,
    showCloseButton = true
}) => {
    // Handle tombol Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                if (onCancel) onCancel();
                else if (onConfirm) onConfirm();
            }
        };
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onCancel, onConfirm]);

    if (!isOpen) return null;

    // Konfigurasi varian warna & ikon
    const variantConfig = {
        primary: {
            icon: AlertTriangle,
            defaultTitle: 'Konfirmasi Tindakan',
            iconBg: 'bg-primary/15 text-primary border border-primary/30',
            buttonClass: 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20 shadow-md',
            defaultConfirmText: 'Ya, Lanjutkan'
        },
        danger: {
            icon: AlertTriangle,
            defaultTitle: 'Peringatan Penting',
            iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30',
            buttonClass: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20 shadow-md',
            defaultConfirmText: 'Ya, Lanjutkan'
        },
        warning: {
            icon: AlertTriangle,
            defaultTitle: 'Konfirmasi Tindakan',
            iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30',
            buttonClass: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20 shadow-md',
            defaultConfirmText: 'Ya, Lanjutkan'
        },
        success: {
            icon: CheckCircle2,
            defaultTitle: 'Berhasil',
            iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30',
            buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 shadow-md',
            defaultConfirmText: 'Selesai'
        },
        info: {
            icon: Info,
            defaultTitle: 'Informasi',
            iconBg: 'bg-primary/15 text-primary border border-primary/30',
            buttonClass: 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/20 shadow-md',
            defaultConfirmText: isAlert ? 'Saya Mengerti' : 'Lanjutkan'
        }
    }[variant] || {
        icon: Info,
        defaultTitle: 'Pemberitahuan',
        iconBg: 'bg-muted text-foreground border border-border',
        buttonClass: 'bg-primary hover:bg-primary/90 text-primary-foreground',
        defaultConfirmText: 'OK'
    };

    const Icon = variantConfig.icon;
    const finalTitle = title || variantConfig.defaultTitle;
    const finalConfirmText = confirmText || (isAlert ? 'Saya Mengerti' : variantConfig.defaultConfirmText);
    const finalCancelText = cancelText !== undefined ? cancelText : 'Batal';

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget && !loading) {
            if (onCancel) onCancel();
            else if (onConfirm) onConfirm();
        }
    };

    return createPortal(
        <div 
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={handleBackdropClick}
            role="dialog"
            aria-modal="true"
        >
            <div 
                className="relative w-full max-w-sm sm:max-w-md bg-card text-card-foreground border border-border rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Tombol Tutup X jika diizinkan */}
                {showCloseButton && !loading && (
                    <button
                        type="button"
                        onClick={onCancel || onConfirm}
                        className="absolute top-4 right-4 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                        title="Tutup"
                    >
                        <X size={16} />
                    </button>
                )}

                {/* Konten Utama Dialog */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 pt-1">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${variantConfig.iconBg}`}>
                        <Icon size={24} />
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-foreground">
                            {finalTitle}
                        </h3>
                        <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed break-words">
                            {message}
                        </div>
                    </div>
                </div>

                {/* Tombol Aksi */}
                <div className={`flex items-center gap-2.5 pt-2 border-t border-border/60 ${isAlert ? 'justify-end' : 'justify-end'}`}>
                    {/* Tombol Batal hanya muncul jika bukan mode Alert */}
                    {!isAlert && onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {finalCancelText}
                        </button>
                    )}

                    {/* Tombol Konfirmasi / OK */}
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-98 ${variantConfig.buttonClass}`}
                    >
                        {loading && <Loader2 size={14} className="animate-spin" />}
                        <span>{finalConfirmText}</span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ConfirmationModal;
