import React, { useState, useEffect } from 'react';
import { 
    ShoppingCart,
    Crown,
    BookOpen, 
    Search, 
    CheckCircle2, 
    XCircle, 
    Clock, 
    Eye, 
    RefreshCw, 
    ExternalLink, 
    FileText, 
    Loader2, 
    Download,
    Edit3,
    Trash2,
    Smartphone
} from 'lucide-react';
import { formatWhatsAppNumber } from '../../utils/whatsappTemplates';
import { 
    fetchOrders, 
    confirmOrderRpc, 
    rejectOrderRpc, 
    exportOrdersToCsv,
    updateOrderAdmin,
    deleteOrderAdmin
} from '../../utils/adminService';
import OrderConfirmationSuccessModal from '../../components/admin/OrderConfirmationSuccessModal';
import EditOrderModal from '../../components/admin/EditOrderModal';
import { useAdminRole } from '../../hooks/useAdminRole';
import { formatBookTitleLatin } from '../../utils/accessMeta';
import { useDialog } from '../../contexts/DialogContext';
import { supabase } from '../../lib/supabaseClient';

const AdminOrdersPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [orders, setOrders] = useState([]);
    const [allOrdersForCount, setAllOrdersForCount] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('pending');
    const [search, setSearch] = useState('');

    // Modal Bukti Pembayaran
    const [previewProofUrl, setPreviewProofUrl] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [confirmedSuccessOrder, setConfirmedSuccessOrder] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [orderToEdit, setOrderToEdit] = useState(null);

    const loadOrders = async () => {
        setLoading(true);
        try {
            const [filteredData, allData] = await Promise.all([
                fetchOrders({ statusFilter, search }),
                fetchOrders({ statusFilter: 'all' })
            ]);
            setOrders(filteredData || []);
            setAllOrdersForCount(allData || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrders();
    }, [statusFilter]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadOrders();
    };

    const { showConfirm, showAlert } = useDialog();

    const handleConfirmOrder = async (order) => {
        const isConfirmed = await showConfirm({
            title: 'Konfirmasi Pembayaran?',
            message: `Verifikasi pembayaran untuk pesanan ${order.order_number}? Hak akses kitab akan langsung diaktifkan ke akun santri (${order.user_email || '-'}).`,
            variant: 'success',
            confirmText: 'Ya, Konfirmasi & Aktifkan'
        });
        if (!isConfirmed) return;

        setActionLoading(true);
        try {
            await confirmOrderRpc({ orderId: order.id });

            // Ambil nomor WhatsApp profil santri paling mutakhir secara instan
            let latestPhone = order.user_phone || order.phone_number || null;
            let latestName = order.user_full_name || order.user_name || null;
            try {
                let q = supabase.from('profiles').select('phone_number, full_name');
                if (order.user_id) q = q.eq('id', order.user_id);
                else if (order.user_email) q = q.eq('email', order.user_email);
                const { data: pData } = await q.maybeSingle();
                if (pData?.phone_number) latestPhone = pData.phone_number;
                if (pData?.full_name) latestName = pData.full_name;
            } catch (_) {}

            setConfirmedSuccessOrder({
                ...order,
                user_phone: latestPhone,
                phone_number: latestPhone,
                user_full_name: latestName
            });
            loadOrders();
        } catch (err) {
            showAlert({
                title: 'Gagal Mengonfirmasi',
                message: 'Gagal mengonfirmasi pesanan: ' + err.message,
                variant: 'danger'
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleRejectSubmit = async (e) => {
        e.preventDefault();
        if (!selectedOrder) return;
        setActionLoading(true);
        try {
            await rejectOrderRpc({ orderId: selectedOrder.id, reason: rejectReason });
            setIsRejectModalOpen(false);
            showAlert({
                title: 'Pesanan Ditolak',
                message: `Pesanan ${selectedOrder.order_number} telah berhasil ditolak.`,
                variant: 'info'
            });
            loadOrders();
        } catch (err) {
            showAlert({
                title: 'Gagal Menolak',
                message: 'Gagal menolak pesanan: ' + err.message,
                variant: 'danger'
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleSaveEditOrder = async (formData) => {
        if (!orderToEdit) return;
        setActionLoading(true);
        try {
            const res = await updateOrderAdmin(orderToEdit.id, formData);
            if (!res.success) throw new Error(res.error || 'Gagal menyimpan perubahan');
            setIsEditModalOpen(false);
            showAlert({
                title: 'Transaksi Diperbarui',
                message: `Data transaksi ${orderToEdit.order_number} berhasil diperbarui.`,
                variant: 'success'
            });
            loadOrders();
        } catch (err) {
            showAlert({
                title: 'Gagal Memperbarui',
                message: err.message,
                variant: 'danger'
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteOrder = async (order) => {
        const isConfirmed = await showConfirm({
            title: 'Hapus Transaksi?',
            message: `Apakah Anda yakin ingin menghapus pesanan ${order.order_number} (${order.user_email || 'Santri'})? Data pembukuan dan relasi voucher/akses pesanan ini akan dihapus.`,
            variant: 'danger',
            confirmText: 'Ya, Hapus Transaksi'
        });
        if (!isConfirmed) return;

        setActionLoading(true);
        try {
            const res = await deleteOrderAdmin(order.id);
            if (!res.success) throw new Error(res.error || 'Gagal menghapus pesanan');
            showAlert({
                title: 'Transaksi Dihapus',
                message: `Pesanan ${order.order_number} berhasil dihapus.`,
                variant: 'success'
            });
            loadOrders();
        } catch (err) {
            showAlert({
                title: 'Gagal Menghapus',
                message: err.message,
                variant: 'danger'
            });
        } finally {
            setActionLoading(false);
        }
    };

    const pendingCount = allOrdersForCount.filter(o => o.status === 'pending').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <ShoppingCart className="w-6 h-6 text-primary" />
                        <span>Pesanan & Konfirmasi Pembayaran</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Verifikasi bukti transfer bank santri untuk aktivasi hak akses kitab otomatis
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadOrders}
                        disabled={loading}
                        className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={() => exportOrdersToCsv(orders)}
                        className="py-2.5 px-4 rounded-2xl bg-card border border-border hover:bg-muted text-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Download size={14} />
                        <span>Ekspor CSV</span>
                    </button>
                </div>
            </div>

            {/* Filter Tabs & Search */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-card border border-border p-4 rounded-3xl shadow-xs">
                {/* Status Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
                    {[
                        { id: 'pending', label: 'Menunggu Konfirmasi', icon: Clock, badge: pendingCount },
                        { id: 'confirmed', label: 'Terkonfirmasi', icon: CheckCircle2 },
                        { id: 'rejected', label: 'Ditolak', icon: XCircle },
                        { id: 'cancelled', label: 'Dibatalkan', icon: XCircle },
                        { id: 'all', label: 'Semua Status' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                statusFilter === tab.id
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {tab.icon && <tab.icon size={13} />}
                            <span>{tab.label}</span>
                            {Boolean(tab.badge && tab.badge > 0) && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">
                                    {tab.badge}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Search Form */}
                <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari no order / email santri..."
                        className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/20"
                    />
                </form>
            </div>

            {/* Orders Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4">No. Order & Waktu</th>
                                <th className="p-4">Santri</th>
                                <th className="p-4">Paket Kitab</th>
                                <th className="p-4">Nominal</th>
                                <th className="p-4">Bukti Transfer</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                                        <span>Memuat daftar pesanan...</span>
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="p-8 text-center text-muted-foreground">
                                        Tidak ada pesanan dengan status "{statusFilter}".
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => (
                                    <tr key={order.id} className="hover:bg-muted/30 transition">
                                        <td className="p-4">
                                            <div className="font-mono font-bold text-foreground">{order.order_number}</div>
                                            <div className="text-[10px] text-muted-foreground">
                                                {new Date(order.created_at).toLocaleString('id-ID')}
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="font-bold text-foreground">
                                                {order.user_full_name ? (
                                                    <span>{order.user_full_name} <span className="text-muted-foreground font-normal text-[11px]">({order.user_email || order.user_id})</span></span>
                                                ) : (
                                                    order.user_email || order.user_id
                                                )}
                                            </div>
                                            {order.user_phone && (
                                                <a 
                                                    href={`https://wa.me/${formatWhatsAppNumber(order.user_phone)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold hover:underline mt-0.5"
                                                    title="Buka WhatsApp Santri"
                                                >
                                                    <Smartphone size={10} className="shrink-0" />
                                                    <span>{order.user_phone}</span>
                                                </a>
                                            )}
                                            <div className="text-[10px] text-muted-foreground font-mono">{order.user_id}</div>
                                        </td>
                                        <td className="p-4">
                                            {(() => {
                                                const isVipOrder = order.order_type === 'vip' || 
                                                    order.book_slug === 'all-books-vip' || 
                                                    (order.admin_note && order.admin_note.includes('VIP'));
                                                return (
                                                    <div className="space-y-0.5">
                                                        <div className="font-bold text-foreground flex items-center gap-1.5">
                                                            {isVipOrder ? (
                                                                <Crown size={14} className="text-amber-500 shrink-0" />
                                                            ) : (
                                                                <BookOpen size={14} className="text-primary shrink-0" />
                                                            )}
                                                            <span>
                                                                {isVipOrder 
                                                                    ? 'Semua Kitab (VIP Perpustakaan)' 
                                                                    : (formatBookTitleLatin ? formatBookTitleLatin(order.book_slug) : order.book_slug)}
                                                            </span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground">
                                                            {isVipOrder ? (
                                                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                                                    👑 Langganan VIP ({order.duration_days || 30} Hari)
                                                                </span>
                                                            ) : (
                                                                order.order_type === 'buy' ? 'Beli Permanen' : `Sewa ${order.duration_days} Hari`
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="p-4">
                                            <div className="font-bold text-foreground">
                                                Rp {Number(order.amount || 0).toLocaleString('id-ID')}
                                            </div>
                                            {Number(order.discount_amount || 0) > 0 && (
                                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                                                    <span>Hemat Rp {Number(order.discount_amount).toLocaleString('id-ID')}</span>
                                                    {order.voucher_code && (
                                                        <span className="font-mono text-[9px] px-1 py-0.2 bg-emerald-500/10 rounded uppercase">
                                                            [{order.voucher_code}]
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            {(() => {
                                                const proofUrl = order.payment_proof_url || order.proof_url;
                                                return proofUrl ? (
                                                    <button
                                                        onClick={() => setPreviewProofUrl(proofUrl)}
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] transition cursor-pointer"
                                                    >
                                                        <Eye size={13} />
                                                        <span>Lihat Bukti</span>
                                                    </button>
                                                ) : (
                                                    <span className="text-[10px] text-muted-foreground italic">Belum diunggah</span>
                                                );
                                            })()}
                                        </td>
                                        <td className="p-4">
                                            <div className="space-y-1">
                                                <span className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 ${
                                                    order.status === 'confirmed'
                                                        ? 'bg-emerald-500/10 text-emerald-600'
                                                        : order.status === 'pending'
                                                            ? 'bg-amber-500/10 text-amber-600'
                                                            : order.status === 'rejected'
                                                                ? 'bg-rose-500/10 text-rose-600'
                                                                : 'bg-muted text-muted-foreground'
                                                }`}>
                                                    {order.status === 'confirmed' && <CheckCircle2 size={11} />}
                                                    {order.status === 'pending' && <Clock size={11} />}
                                                    {order.status === 'rejected' && <XCircle size={11} />}
                                                    <span>
                                                        {order.status === 'confirmed' 
                                                            ? 'Terkonfirmasi' 
                                                            : order.status === 'pending' 
                                                                ? 'Menunggu Konfirmasi' 
                                                                : order.status === 'rejected' 
                                                                    ? 'Ditolak' 
                                                                    : 'Dibatalkan'}
                                                    </span>
                                                </span>
                                                {order.admin_note && (
                                                    <div className="text-[10px] text-muted-foreground line-clamp-1 italic max-w-[150px]" title={order.admin_note}>
                                                        {order.admin_note}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                                            {order.status === 'pending' && (
                                                <>
                                                    <button
                                                        onClick={() => handleConfirmOrder(order)}
                                                        disabled={actionLoading}
                                                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs transition cursor-pointer"
                                                    >
                                                        Konfirmasi
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedOrder(order);
                                                            setIsRejectModalOpen(true);
                                                        }}
                                                        disabled={actionLoading}
                                                        className="px-2.5 py-1.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive font-bold text-[11px] transition cursor-pointer"
                                                    >
                                                        Tolak
                                                    </button>
                                                </>
                                            )}
                                            {isSuperAdmin && (
                                                <span className="inline-flex items-center gap-1 ml-1.5">
                                                    <button
                                                        onClick={() => {
                                                            setOrderToEdit(order);
                                                            setIsEditModalOpen(true);
                                                        }}
                                                        disabled={actionLoading}
                                                        className="p-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary transition cursor-pointer"
                                                        title="Edit Transaksi (Super Admin)"
                                                    >
                                                        <Edit3 size={13} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteOrder(order)}
                                                        disabled={actionLoading}
                                                        className="p-1.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition cursor-pointer"
                                                        title="Hapus Transaksi (Super Admin)"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Preview Bukti Transfer */}
            {previewProofUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-lg w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-foreground">Bukti Transfer Pembayaran</h3>
                            <a
                                href={previewProofUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-primary font-bold flex items-center gap-1 hover:underline"
                            >
                                <span>Buka Asli</span>
                                <ExternalLink size={12} />
                            </a>
                        </div>
                        <div className="rounded-2xl overflow-hidden border border-border bg-black/5 max-h-[70vh] flex items-center justify-center">
                            <img src={previewProofUrl} alt="Bukti Transfer" className="max-w-full max-h-[65vh] object-contain" />
                        </div>
                        <div className="flex justify-end">
                            <button
                                onClick={() => setPreviewProofUrl(null)}
                                className="py-2 px-5 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Sukses Konfirmasi & WA Dispatcher */}
            <OrderConfirmationSuccessModal
                isOpen={Boolean(confirmedSuccessOrder)}
                onClose={() => setConfirmedSuccessOrder(null)}
                order={confirmedSuccessOrder}
            />

            {/* Modal Alasan Tolak */}
            {isRejectModalOpen && selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <h3 className="text-base font-bold text-foreground">Tolak Pesanan {selectedOrder.order_number}</h3>
                        <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Alasan Penolakan</label>
                                <textarea
                                    required
                                    rows={3}
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="Contoh: Bukti transfer buram, mutasi rekening tidak ditemukan..."
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsRejectModalOpen(false)}
                                    className="py-2 px-4 rounded-xl bg-muted text-foreground font-bold text-xs"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="py-2 px-4 rounded-xl bg-destructive text-destructive-foreground font-bold text-xs"
                                >
                                    Tolak Pesanan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Modal Edit Transaksi Super Admin */}
            <EditOrderModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleSaveEditOrder}
                order={orderToEdit}
                loading={actionLoading}
            />
        </div>
    );
};

export default AdminOrdersPage;
