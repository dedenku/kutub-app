import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
import { formatBookTitleLatin } from '../../utils/accessMeta';
import { useDialog } from '../../contexts/DialogContext';

export const UserOrdersModal = ({ isOpen, onClose, user }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [copiedId, setCopiedId] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'confirmed' | 'rejected'

    const loadOrders = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const data = await fetchUserOrders(user.id);
            setOrders(data || []);
        } catch (err) {
            console.error('Error fetching user orders:', err);
        } finally {
            setLoading(false);
        }
    };

    // Cegah scroll pada body saat modal terbuka
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            if (user?.id) {
                loadOrders();
            }
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, user?.id]);

    // Handle tombol Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleCopy = (text, id) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const { showConfirm, showAlert } = useDialog();

    const handleCancel = async (orderId) => {
        const isConfirmed = await showConfirm({
            title: 'Batalkan Pesanan?',
            message: 'Apakah Anda yakin ingin membatalkan pesanan ini? Pesanan yang dibatalkan tidak dapat diproses lagi.',
            variant: 'danger',
            confirmText: 'Ya, Batalkan Pesanan',
            cancelText: 'Kembali'
        });

        if (!isConfirmed) return;

        setCancellingId(orderId);
        try {
            await cancelUserOrder(orderId, user.id);
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
            showAlert({
                title: 'Pesanan Dibatalkan',
                message: 'Pesanan telah berhasil dibatalkan.',
                variant: 'info'
            });
        } catch (err) {
            showAlert({
                title: 'Gagal Membatalkan',
                message: 'Terjadi kesalahan saat membatalkan pesanan: ' + err.message,
                variant: 'danger'
            });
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
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
                        {status}
                    </span>
                );
        }
    };

    // Filter pesanan
    const filteredOrders = orders.filter(order => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'pending') return order.status === 'pending';
        if (statusFilter === 'confirmed') return order.status === 'confirmed';
        if (statusFilter === 'rejected') return order.status === 'rejected' || order.status === 'cancelled';
        return true;
    });

    const pendingCount = orders.filter(o => o.status === 'pending').length;

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
            {/* Backdrop untuk klik di luar */}
            <div 
                className="fixed inset-0" 
                onClick={onClose} 
                aria-hidden="true" 
            />

            {/* Modal Box */}
            <div className="relative w-full max-w-2xl bg-card text-card-foreground border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] z-10 animate-in zoom-in-95 duration-200">
                
                {/* Header Modal - fixed at top (shrink-0) */}
                <div className="shrink-0 p-5 sm:p-6 border-b border-border/80 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/20 text-primary flex items-center justify-center shadow-xs">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground">Riwayat Pesanan Saya</h3>
                            <p className="text-xs text-muted-foreground">Daftar transaksi dan status verifikasi akses kitab</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <button 
                            type="button"
                            onClick={loadOrders}
                            disabled={loading}
                            title="Segarkan data"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                            type="button"
                            onClick={onClose}
                            title="Tutup (Esc)"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Filter Tabs jika ada pesanan */}
                {orders.length > 0 && (
                    <div className="shrink-0 px-5 pt-3 pb-1 border-b border-border/60 bg-muted/20 flex gap-2 overflow-x-auto no-scrollbar">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('all')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                statusFilter === 'all'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            Semua ({orders.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('pending')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                                statusFilter === 'pending'
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            <span>Menunggu</span>
                            {pendingCount > 0 && (
                                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                    statusFilter === 'pending' ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                                }`}>
                                    {pendingCount}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('confirmed')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                statusFilter === 'confirmed'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            Selesai & Aktif
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('rejected')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                statusFilter === 'rejected'
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            Ditolak/Batal
                        </button>
                    </div>
                )}

                {/* Isi Modal (Scrollable Area) */}
                <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1">
                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground text-sm">
                            <Loader2 className="w-7 h-7 animate-spin text-primary" />
                            <span className="text-xs">Memuat riwayat pesanan...</span>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="py-16 text-center space-y-3 text-muted-foreground">
                            <div className="w-14 h-14 rounded-2xl bg-muted/60 text-muted-foreground/60 mx-auto flex items-center justify-center">
                                <Receipt className="w-8 h-8" />
                            </div>
                            <div className="text-sm font-semibold text-foreground">Belum Ada Riwayat Pesanan</div>
                            <p className="text-xs max-w-sm mx-auto leading-relaxed">
                                Anda belum memiliki riwayat transaksi pesanan kitab. Silakan jelajahi katalog untuk memesan kitab yang Anda inginkan.
                            </p>
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="py-12 text-center space-y-2 text-muted-foreground">
                            <div className="text-sm font-semibold text-foreground">Tidak Ada Pesanan</div>
                            <p className="text-xs">
                                Tidak ada transaksi yang sesuai dengan filter status yang dipilih.
                            </p>
                        </div>
                    ) : (
                        filteredOrders.map((order) => {
                            const isPending = order.status === 'pending';
                            const isVip = order.order_type === 'vip';
                            const dateStr = new Date(order.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            });

                            const displayTitle = order.book_slug === 'all-books-vip' 
                                ? 'Semua Kitab (VIP Perpustakaan)' 
                                : formatBookTitleLatin(order.book_slug);

                            return (
                                <div 
                                    key={order.id}
                                    className="p-4 rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all shadow-xs space-y-3"
                                >
                                    {/* Baris Atas: Nomor Pesanan & Waktu */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono font-bold text-xs text-foreground bg-muted/70 px-2.5 py-0.5 rounded-lg border border-border">
                                                {order.order_number}
                                            </span>
                                            <button 
                                                type="button"
                                                onClick={() => handleCopy(order.order_number, order.id)}
                                                className="p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-muted/80 transition-colors text-xs cursor-pointer"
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

                                    {/* Detail Item & Nominal */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-1 min-w-0">
                                            <div className="font-bold text-sm text-foreground flex items-center gap-1.5 truncate">
                                                {isVip ? (
                                                    <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                                                ) : (
                                                    <BookOpen className="w-4 h-4 text-primary shrink-0" />
                                                )}
                                                <span className="truncate">{displayTitle}</span>
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                Tipe: <span className="font-semibold text-foreground">
                                                    {order.order_type === 'buy' 
                                                        ? 'Beli Permanen' 
                                                        : order.order_type === 'rent' 
                                                            ? (`Sewa (${order.duration_days || 30} Hari)`) 
                                                            : 'VIP Perpustakaan'
                                                    }
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="font-extrabold text-sm text-foreground">{formatRupiah(order.amount)}</div>
                                            {order.discount_amount > 0 && (
                                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                                    Hemat {formatRupiah(order.discount_amount)}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Catatan Admin jika pesanan ditolak */}
                                    {order.status === 'rejected' && order.admin_note && (
                                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                                            <div>
                                                <span className="font-bold">Alasan Penolakan: </span>
                                                <span>{order.admin_note}</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Buttons jika status pending */}
                                    {isPending && (
                                        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleCancel(order.id)}
                                                disabled={cancellingId === order.id}
                                                className="text-xs text-rose-500 hover:text-rose-600 font-semibold hover:underline disabled:opacity-50 cursor-pointer"
                                            >
                                                {cancellingId === order.id ? 'Membatalkan...' : 'Batalkan Pesanan'}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const waUrl = generateWhatsAppOrderUrl({
                                                        orderNumber: order.order_number,
                                                        bookTitle: displayTitle,
                                                        planLabel: order.order_type === 'buy' ? 'Beli Permanen' : ('Sewa ' + (order.duration_days || 30) + ' Hari'),
                                                        amount: order.amount,
                                                        userName: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri',
                                                        userEmail: user?.email || '-'
                                                    });
                                                    window.open(waUrl, '_blank');
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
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

                {/* Footer Modal - fixed at bottom (shrink-0) */}
                <div className="shrink-0 p-4 border-t border-border bg-muted/20 flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                        {orders.length > 0 ? `${orders.length} total transaksi` : ''}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
                    >
                        Tutup
                    </button>
                </div>

            </div>
        </div>,
        document.body
    );
};

export default UserOrdersModal;