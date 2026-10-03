import React, { useState, useEffect } from 'react';
import {
    X,
    Receipt,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    MessageCircle,
    Copy,
    Check,
    Loader2,
    RefreshCw,
    BookOpen,
    Crown
} from 'lucide-react';
import { fetchUserOrders, cancelUserOrder, generateWhatsAppOrderUrl } from '../../utils/orderService';
import { formatRupiah } from '../../utils/pricing';

export const UserOrdersModal = ({ isOpen, onClose, user }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [copiedId, setCopiedId] = useState(null);

    const loadOrders = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const data = await fetchUserOrders(user.id);
            setOrders(data);
        } catch (err) {
            console.error('Error fetching user orders:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && user?.id) {
            loadOrders();
        }
    }, [isOpen, user?.id]);

    if (!isOpen) return null;

    const handleCopy = (text, id) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleCancel = async (orderId) => {
        if (!confirm('Apakah Anda yakin ingin membatalkan pesanan ini?')) return;
        setCancellingId(orderId);
        try {
            await cancelUserOrder(orderId, user.id);
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
        } catch (err) {
            alert('Gagal membatalkan pesanan: ' + err.message);
        } finally {
            setCancellingId(null);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'confirmed':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Lunas & Aktif
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 animate-pulse">
                        <Clock className="w-3.5 h-3.5" />
                        Menunggu Verifikasi
                    </span>
                );
            case 'rejected':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        <XCircle className="w-3.5 h-3.5" />
                        Ditolak
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground border border-border">
                        Dibatalkan
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-5 py-4 border-b border-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-primary/20 text-primary">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">Riwayat Pesanan Saya</h3>
                            <p className="text-xs text-muted-foreground">Daftar transaksi dan status verifikasi akses kitab</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={loadOrders}
                            title="Segarkan data"
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
                    {loading ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground text-sm">
                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                            <span>Memuat riwayat pesanan...</span>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="py-12 text-center space-y-3 text-muted-foreground">
                            <Receipt className="w-12 h-12 mx-auto text-muted-foreground/40" />
                            <div className="text-sm font-semibold text-foreground">Belum Ada Riwayat Pesanan</div>
                            <p className="text-xs max-w-sm mx-auto">
                                Anda belum memiliki transaksi pesanan kitab. Silakan jelajahi katalog untuk memesan kitab.
                            </p>
                        </div>
                    ) : (
                        orders.map((order) => {
                            const isPending = order.status === 'pending';
                            const isVip = order.order_type === 'vip';
                            const dateStr = new Date(order.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            });

                            return (
                                <div 
                                    key={order.id}
                                    className="p-4 rounded-xl bg-card border border-border/80 hover:border-border transition-all shadow-xs space-y-3"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border">
                                                {order.order_number}
                                            </span>
                                            <button 
                                                onClick={() => handleCopy(order.order_number, order.id)}
                                                className="text-muted-foreground hover:text-primary transition-colors text-xs"
                                                title="Salin No Invoice"
                                            >
                                                {copiedId === order.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[11px] text-muted-foreground">{dateStr}</span>
                                            {getStatusBadge(order.status)}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <div className="font-bold text-sm text-foreground flex items-center gap-1.5">
                                                {isVip ? <Crown className="w-4 h-4 text-amber-500" /> : <BookOpen className="w-4 h-4 text-primary" />}
                                                <span>{order.book_slug === 'all-books-vip' ? 'Semua Kitab (VIP)' : order.book_slug}</span>
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Tipe: {order.order_type === 'buy' ? 'Beli Permanen' : order.order_type === 'rent' ? ('Sewa (' + order.duration_days + ' Hari)') : 'VIP Perpustakaan'}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-extrabold text-sm text-foreground">{formatRupiah(order.amount)}</div>
                                            {order.discount_amount > 0 && (
                                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400">Hemat {formatRupiah(order.discount_amount)}</div>
                                            )}
                                        </div>
                                    </div>

                                    {isPending && (
                                        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleCancel(order.id)}
                                                disabled={cancellingId === order.id}
                                                className="text-xs text-rose-500 hover:text-rose-600 hover:underline disabled:opacity-50"
                                            >
                                                {cancellingId === order.id ? 'Membatalkan...' : 'Batalkan Pesanan'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const waUrl = generateWhatsAppOrderUrl({
                                                        orderNumber: order.order_number,
                                                        bookTitle: order.book_slug,
                                                        planLabel: order.order_type === 'buy' ? 'Beli Permanen' : ('Sewa ' + order.duration_days + ' Hari'),
                                                        amount: order.amount,
                                                        userName: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri',
                                                        userEmail: user?.email || '-'
                                                    });
                                                    window.open(waUrl, '_blank');
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                                            >
                                                <MessageCircle className="w-3.5 h-3.5" />
                                                <span>Kirim Bukti via WA</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-4 border-t border-border bg-card/80 text-right">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
};