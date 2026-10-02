import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, Copy, Check, ExternalLink, X } from 'lucide-react';
import { generateActivationMessage, openWhatsApp } from '../../utils/whatsappTemplates';

const OrderConfirmationSuccessModal = ({ isOpen, onClose, order }) => {
    const [copied, setCopied] = useState(false);
    const [phoneInput, setPhoneInput] = useState('');

    if (!isOpen || !order) return null;

    const bookTitle = order.book_slug === 'matan-taqrib' ? "Matan Taqrib (Ghayah wa al-Taqrib)" : order.book_slug;
    const endsAt = order.order_type === 'rent' && order.duration_days 
        ? new Date(Date.now() + order.duration_days * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const encodedMessage = generateActivationMessage({
        userName: order.user_email?.split('@')[0] || 'Santri',
        userEmail: order.user_email || order.user_id,
        bookTitle,
        accessType: order.order_type || 'buy',
        endsAt
    });

    const rawMessage = decodeURIComponent(encodedMessage);

    const handleCopy = () => {
        navigator.clipboard.writeText(rawMessage);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSendWA = () => {
        openWhatsApp(phoneInput, encodedMessage);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-card border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-5 animate-in zoom-in-95">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                            <CheckCircle2 size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">Pesanan Berhasil Dikonfirmasi!</h3>
                            <p className="text-[11px] text-muted-foreground">Hak akses kitab santri telah aktif detik ini</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer">
                        <X size={16} />
                    </button>
                </div>

                {/* Info Card */}
                <div className="p-3.5 rounded-2xl bg-muted/30 border border-border text-xs space-y-1.5">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">No. Pesanan:</span>
                        <span className="font-mono font-bold text-foreground">{order.order_number}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Santri:</span>
                        <span className="font-bold text-foreground">{order.user_email || order.user_id}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Kitab & Tipe:</span>
                        <span className="font-bold text-primary">{bookTitle} ({order.order_type === 'buy' ? 'Beli Permanen' : `Sewa ${order.duration_days} Hari`})</span>
                    </div>
                </div>

                {/* WA Quick Send */}
                <div className="space-y-3 pt-1">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <MessageSquare size={14} className="text-emerald-500" />
                        <span>Kirim Notifikasi Aktivasi ke WhatsApp Santri:</span>
                    </label>

                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={phoneInput}
                            onChange={(e) => setPhoneInput(e.target.value)}
                            placeholder="Nomor WA (contoh: 08123456789)..."
                            className="flex-1 px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground"
                        />
                        <button
                            onClick={handleSendWA}
                            className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer shrink-0"
                        >
                            <span>Buka WA</span>
                            <ExternalLink size={13} />
                        </button>
                    </div>

                    <div className="relative">
                        <pre className="text-[10px] text-muted-foreground font-sans bg-muted/40 p-3 rounded-2xl max-h-28 overflow-y-auto whitespace-pre-wrap border border-border">
                            {rawMessage}
                        </pre>
                        <button
                            onClick={handleCopy}
                            className="absolute right-2 top-2 py-1 px-2.5 rounded-lg bg-card border border-border text-[10px] font-bold text-foreground hover:bg-muted transition flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                            {copied ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                            <span>{copied ? 'Tersalin' : 'Salin Pesan'}</span>
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end pt-2">
                    <button
                        onClick={onClose}
                        className="w-full py-2.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                    >
                        Selesai
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderConfirmationSuccessModal;
