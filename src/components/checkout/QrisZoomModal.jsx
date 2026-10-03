import React from 'react';
import { createPortal } from 'react-dom';
import { X, QrCode, Download } from 'lucide-react';

export const QrisZoomModal = ({
    isOpen,
    onClose,
    qrisImageUrl,
    bankName,
    accountHolder,
    onDownload
}) => {
    if (!isOpen || !qrisImageUrl) return null;

    return createPortal(
        <div 
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div 
                className="bg-card border border-border rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-center relative animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                    <h4 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-primary" />
                        <span>Scan QRIS Pembayaran</span>
                    </h4>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                        title="Tutup"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-border flex items-center justify-center">
                    <img 
                        src={qrisImageUrl} 
                        alt="QRIS Fullscreen"
                        className="w-full h-auto object-contain max-h-[55vh] rounded-lg"
                    />
                </div>

                <div className="space-y-2">
                    <div className="text-xs font-bold text-foreground">
                        {bankName} {accountHolder ? `- ${accountHolder}` : ''}
                    </div>
                    {onDownload && (
                        <button
                            type="button"
                            onClick={() => onDownload(qrisImageUrl, 'QRIS-Pembayaran-Sorogan.png')}
                            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                            <Download size={14} />
                            <span>Download Gambar QRIS</span>
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default QrisZoomModal;
