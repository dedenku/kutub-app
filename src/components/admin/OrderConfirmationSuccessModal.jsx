import React, { useState, useEffect } from 'react';
import { CheckCircle2, MessageSquare, Copy, Check, ExternalLink, X, Smartphone, Loader2, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { generateActivationMessage, openWhatsApp, formatWhatsAppNumber } from '../../utils/whatsappTemplates';
import { formatBookTitleLatin } from '../../utils/accessMeta';

const OrderConfirmationSuccessModal = ({ isOpen, onClose, order }) => {
    const [copied, setCopied] = useState(false);
    const [phoneInput, setPhoneInput] = useState('');
    const [isFetchingPhone, setIsFetchingPhone] = useState(false);
    const [phoneFound, setPhoneFound] = useState(false);
    const [fetchedName, setFetchedName] = useState('');

    // Otomatis deteksi & tambahkan nomor WhatsApp santri saat modal dibuka
    useEffect(() => {
        if (!isOpen || !order) return;

        // Reset state awal
        setPhoneFound(false);
        setFetchedName('');

        // 1. Cek langsung dari data order jika sudah diperkaya
        const directPhone = order.user_phone || order.phone_number || order.whatsapp_number || order.whatsapp;
        if (directPhone) {
            setPhoneInput(directPhone);
            setPhoneFound(true);
            return;
        }

        // 2. Jika belum ada di order, cari langsung ke tabel profiles via Supabase
        let isMounted = true;
        const fetchUserPhone = async () => {
            setIsFetchingPhone(true);
            try {
                let foundNumber = null;
                let foundFullName = null;

                // Coba 1: Query berdasarkan order.user_id
                if (order.user_id) {
                    const { data: pById, error: errById } = await supabase
                        .from('profiles')
                        .select('id, email, full_name, phone_number')
                        .eq('id', order.user_id)
                        .maybeSingle();

                    if (!errById && pById) {
                        foundNumber = pById.phone_number;
                        foundFullName = pById.full_name;
                    }
                }

                // Coba 2: Jika nomor belum ditemukan, cari berdasarkan email santri
                if (!foundNumber && order.user_email) {
                    const { data: pByEmail, error: errByEmail } = await supabase
                        .from('profiles')
                        .select('id, email, full_name, phone_number')
                        .eq('email', order.user_email)
                        .maybeSingle();

                    if (!errByEmail && pByEmail) {
                        foundNumber = pByEmail.phone_number;
                        foundFullName = pByEmail.full_name || foundFullName;
                    }
                }

                if (isMounted) {
                    if (foundNumber) {
                        setPhoneInput(foundNumber);
                        setPhoneFound(true);
                    } else {
                        setPhoneInput('');
                        setPhoneFound(false);
                    }
                    if (foundFullName) {
                        setFetchedName(foundFullName);
                    }
                }
            } catch (err) {
                console.warn('Gagal memuat nomor telepon profil santri:', err);
                if (isMounted) {
                    setPhoneInput('');
                    setPhoneFound(false);
                }
            } finally {
                if (isMounted) setIsFetchingPhone(false);
            }
        };

        fetchUserPhone();

        return () => {
            isMounted = false;
        };
    }, [isOpen, order?.id, order?.user_id, order?.user_email, order?.user_phone, order?.phone_number]);

    if (!isOpen || !order) return null;

    const isVipOrder = order.order_type === 'vip' || 
        order.book_slug === 'all-books-vip' || 
        (order.admin_note && order.admin_note.includes('VIP'));

    const bookTitle = isVipOrder 
        ? "👑 Langganan VIP Perpustakaan (Semua Kitab)" 
        : (formatBookTitleLatin ? formatBookTitleLatin(order.book_slug) : (order.book_slug === 'matan-taqrib' ? "Matan Taqrib (Ghayah wa al-Taqrib)" : order.book_slug));

    const endsAt = (order.order_type === 'rent' || isVipOrder) && order.duration_days 
        ? new Date(Date.now() + order.duration_days * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const santriName = fetchedName || order.user_full_name || order.user_name || order.user_email?.split('@')[0] || 'Santri';

    const encodedMessage = generateActivationMessage({
        userName: santriName,
        userEmail: order.user_email || order.user_id,
        bookTitle,
        accessType: isVipOrder ? 'vip' : (order.order_type || 'buy'),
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
            <div className="bg-card border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shrink-0">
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
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">No. Pesanan:</span>
                        <span className="font-mono font-bold text-foreground">{order.order_number}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Santri:</span>
                        <span className="font-bold text-foreground truncate max-w-[220px]" title={order.user_email || order.user_id}>
                            {santriName} ({order.user_email || order.user_id})
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Kitab & Tipe:</span>
                        <span className="font-bold text-primary truncate max-w-[240px]">
                            {isVipOrder ? (
                                `👑 VIP (${order.duration_days || 30} Hari)`
                            ) : (
                                `${bookTitle} (${order.order_type === 'buy' ? 'Beli Permanen' : `Sewa ${order.duration_days} Hari`})`
                            )}
                        </span>
                    </div>
                    {phoneInput && (
                        <div className="flex justify-between items-center pt-0.5 border-t border-border/50">
                            <span className="text-muted-foreground flex items-center gap-1">
                                <Smartphone size={12} className="text-emerald-500" />
                                <span>No. WhatsApp:</span>
                            </span>
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                {phoneInput}
                            </span>
                        </div>
                    )}
                </div>

                {/* WA Quick Send */}
                <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                            <MessageSquare size={14} className="text-emerald-500" />
                            <span>Kirim Notifikasi Aktivasi WhatsApp:</span>
                        </label>
                        {isFetchingPhone ? (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                <Loader2 size={10} className="animate-spin" />
                                <span>Memeriksa kontak...</span>
                            </span>
                        ) : phoneFound ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                <Check size={10} />
                                <span>Otomatis terisi</span>
                            </span>
                        ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={phoneInput}
                                onChange={(e) => setPhoneInput(e.target.value)}
                                placeholder="Nomor WA (contoh: 08123456789)..."
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-emerald-500/30"
                            />
                        </div>
                        <button
                            onClick={handleSendWA}
                            className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer shrink-0 active:scale-95"
                            title="Buka WhatsApp dengan pesan aktivasi"
                        >
                            <span>Buka WA</span>
                            <ExternalLink size={13} />
                        </button>
                    </div>

                    {!phoneInput && !isFetchingPhone && (
                        <p className="text-[10px] text-amber-600 dark:text-amber-400">
                            * Santri belum mengisi nomor telepon di profilnya. Anda dapat memasukkan nomor secara manual atau menyalin pesan di bawah.
                        </p>
                    )}

                    <div className="relative">
                        <pre className="text-[10px] text-muted-foreground font-sans bg-muted/40 p-3 rounded-2xl max-h-24 overflow-y-auto whitespace-pre-wrap border border-border">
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
                <div className="flex justify-end pt-1">
                    <button
                        onClick={onClose}
                        className="w-full py-2.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-xs hover:bg-primary/95 transition cursor-pointer"
                    >
                        Selesai
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OrderConfirmationSuccessModal;

