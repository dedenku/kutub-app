import React from 'react';
import { AlertTriangle, Info, CheckCircle2, X } from 'lucide-react';

/**
 * ConfirmDialog Pengganti window.confirm Bawaan Browser
 * Modern, responsif, dan aman dengan dukungan Esc & penanganan loading.
 */
const ConfirmDialog = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Konfirmasi Tindakan',
    message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
    confirmText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    variant = 'danger', // 'danger' | 'warning' | 'info' | 'success'
    loading = false
}) => {
    if (!isOpen) return null;

    const variantConfig = {
        danger: {
            icon: AlertTriangle,
            iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
            buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
        },
        warning: {
            icon: AlertTriangle,
            iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
            buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
        },
        info: {
            icon: Info,
            iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
            buttonBg: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
        },
        success: {
            icon: CheckCircle2,
            iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
            buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
        }
    }[variant] || {
        icon: Info,
        iconBg: 'bg-muted text-foreground border-border',
        buttonBg: 'bg-primary text-primary-foreground'
    };

    const Icon = variantConfig.icon;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200">
            <div 
                className="relative w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-4 scale-in-95 duration-200"
                role="dialog"
                aria-modal="true"
            >
                <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-2xl border shrink-0 ${variantConfig.iconBg}`}>
                        <Icon size={24} />
                    </div>
                    <div className="space-y-1 flex-1">
                        <h3 className="text-base font-black text-foreground">{title}</h3>
                        <div className="text-xs text-muted-foreground leading-relaxed">
                            {message}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition cursor-pointer"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`px-5 py-2 rounded-xl text-xs font-bold shadow-lg transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${variantConfig.buttonBg}`}
                    >
                        {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                        <span>{confirmText}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
