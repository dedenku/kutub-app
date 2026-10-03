import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import ConfirmationModal from '../components/ui/ConfirmationModal';

export const DialogContext = createContext();

export const DialogProvider = ({ children }) => {
    const [dialogState, setDialogState] = useState({
        isOpen: false,
        title: '',
        message: '',
        variant: 'info',
        confirmText: 'OK',
        cancelText: 'Batal',
        isAlert: false,
        loading: false
    });

    const resolverRef = useRef(null);

    /**
     * Tampilkan Modal Alert Modern (1 Tombol Saja)
     * Mengembalikan Promise yang selesai saat tombol OK diklik
     * Contoh:
     * await showAlert('Voucher berhasil dibuat!');
     * await showAlert({ title: 'Sukses', message: 'Berhasil', variant: 'success' });
     */
    const showAlert = useCallback((options) => {
        return new Promise((resolve) => {
            resolverRef.current = resolve;
            if (typeof options === 'string') {
                setDialogState({
                    isOpen: true,
                    title: 'Pemberitahuan',
                    message: options,
                    variant: 'info',
                    confirmText: 'Saya Mengerti',
                    cancelText: null,
                    isAlert: true,
                    loading: false
                });
            } else {
                setDialogState({
                    isOpen: true,
                    title: options.title || 'Pemberitahuan',
                    message: options.message || '',
                    variant: options.variant || 'info',
                    confirmText: options.confirmText || 'Saya Mengerti',
                    cancelText: null,
                    isAlert: true,
                    loading: false
                });
            }
        });
    }, []);

    /**
     * Tampilkan Modal Konfirmasi Modern (2 Tombol: Batal & Ya)
     * Mengembalikan Promise<boolean> (true jika dikonfirmasi, false jika batal/tutup)
     * Contoh:
     * const isOk = await showConfirm('Yakin ingin membatalkan pesanan ini?');
     * const isOk = await showConfirm({ title: 'Hapus Rekening', message: 'Yakin?', variant: 'danger' });
     */
    const showConfirm = useCallback((options) => {
        return new Promise((resolve) => {
            resolverRef.current = resolve;
            if (typeof options === 'string') {
                setDialogState({
                    isOpen: true,
                    title: 'Konfirmasi Tindakan',
                    message: options,
                    variant: 'warning',
                    confirmText: 'Ya, Lanjutkan',
                    cancelText: 'Batal',
                    isAlert: false,
                    loading: false
                });
            } else {
                setDialogState({
                    isOpen: true,
                    title: options.title || 'Konfirmasi Tindakan',
                    message: options.message || '',
                    variant: options.variant || 'warning',
                    confirmText: options.confirmText || 'Ya, Lanjutkan',
                    cancelText: options.cancelText || 'Batal',
                    isAlert: false,
                    loading: false
                });
            }
        });
    }, []);

    const handleConfirm = () => {
        setDialogState(prev => ({ ...prev, isOpen: false }));
        if (resolverRef.current) {
            resolverRef.current(true);
            resolverRef.current = null;
        }
    };

    const handleCancel = () => {
        setDialogState(prev => ({ ...prev, isOpen: false }));
        if (resolverRef.current) {
            resolverRef.current(false);
            resolverRef.current = null;
        }
    };

    return (
        <DialogContext.Provider value={{ showAlert, showConfirm }}>
            {children}
            <ConfirmationModal
                isOpen={dialogState.isOpen}
                title={dialogState.title}
                message={dialogState.message}
                variant={dialogState.variant}
                confirmText={dialogState.confirmText}
                cancelText={dialogState.cancelText}
                isAlert={dialogState.isAlert}
                loading={dialogState.loading}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
            />
        </DialogContext.Provider>
    );
};

export const useDialog = () => {
    const context = useContext(DialogContext);
    if (!context) {
        // Fallback gracefully jika di luar provider
        return {
            showAlert: async (opt) => window.alert(typeof opt === 'string' ? opt : opt.message),
            showConfirm: async (opt) => window.confirm(typeof opt === 'string' ? opt : opt.message)
        };
    }
    return context;
};

export default DialogContext;
