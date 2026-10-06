import React, { useState, useEffect, useMemo } from 'react';
import { 
    BarChart3, 
    TrendingUp, 
    DollarSign, 
    ShoppingCart, 
    Users, 
    Download, 
    RefreshCw, 
    Calendar,
    Loader2,
    Edit3,
    Trash2,
    Plus,
    Search,
    Filter,
    ShieldCheck,
    CheckCircle2,
    Clock,
    XCircle,
    Crown,
    BookOpen,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    ChevronDown
} from 'lucide-react';
import { 
    fetchOrders, 
    exportOrdersToCsv, 
    updateOrderAdmin, 
    deleteOrderAdmin, 
    createManualOrderAdmin 
} from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import { formatBookTitleLatin, formatDateShortIndo } from '../../utils/accessMeta';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import EditOrderModal from '../../components/admin/EditOrderModal';

const AdminReportsPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState('all'); // 'all' | 'month' | '30days'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'confirmed' | 'pending' | 'rejected' | 'cancelled'
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'amount_high' | 'amount_low' | 'order_asc' | 'user_asc' | 'status'

    // Modal Edit / Tambah Manual
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null); // null = mode tambah manual
    const [actionLoading, setActionLoading] = useState(false);

    // Modal Konfirmasi / Alert Modern
    const [confirmModalConfig, setConfirmModalConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        variant: 'info',
        isAlert: false,
        confirmText: 'Lanjutkan',
        cancelText: 'Batal',
        onConfirm: () => {},
        onCancel: () => {}
    });

    const loadData = async () => {
        setLoading(true);
        try {
            const ords = await fetchOrders({ statusFilter: 'all' });
            setOrders(ords || []);
        } catch (err) {
            console.error('Gagal memuat data laporan:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Filter Rentang Waktu & Status
    const now = new Date();
    const filteredOrders = orders.filter(o => {
        // 1. Filter Rentang Waktu
        if (timeRange !== 'all') {
            const oDate = new Date(o.created_at);
            if (timeRange === 'month') {
                if (oDate.getMonth() !== now.getMonth() || oDate.getFullYear() !== now.getFullYear()) {
                    return false;
                }
            } else if (timeRange === '30days') {
                const diffDays = (now - oDate) / (1000 * 60 * 60 * 24);
                if (diffDays > 30) return false;
            }
        }

        // 2. Filter Status Pesanan
        if (statusFilter !== 'all') {
            if (o.status !== statusFilter) return false;
        }

        // 3. Filter Pencarian Teks
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const orderNum = (o.order_number || '').toLowerCase();
            const email = (o.user_email || '').toLowerCase();
            const book = (o.book_slug || '').toLowerCase();
            const note = (o.admin_note || '').toLowerCase();
            if (!orderNum.includes(q) && !email.includes(q) && !book.includes(q) && !note.includes(q)) {
                return false;
            }
        }

        return true;
    });

    // Sorted Orders List
    const sortedOrders = useMemo(() => {
        const list = [...filteredOrders];
        return list.sort((a, b) => {
            switch (sortBy) {
                case 'newest': {
                    const timeA = new Date(a.created_at || 0).getTime();
                    const timeB = new Date(b.created_at || 0).getTime();
                    return timeB - timeA;
                }
                case 'oldest': {
                    const timeA = new Date(a.created_at || 0).getTime();
                    const timeB = new Date(b.created_at || 0).getTime();
                    return timeA - timeB;
                }
                case 'amount_high': {
                    return Number(b.amount || 0) - Number(a.amount || 0);
                }
                case 'amount_low': {
                    return Number(a.amount || 0) - Number(b.amount || 0);
                }
                case 'order_asc': {
                    return (a.order_number || '').localeCompare(b.order_number || '');
                }
                case 'user_asc': {
                    const nameA = (a.user_name || a.user_email || '').toLowerCase();
                    const nameB = (b.user_name || b.user_email || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                }
                case 'status': {
                    const rank = { confirmed: 1, pending: 2, rejected: 3, cancelled: 4 };
                    return (rank[a.status] || 5) - (rank[b.status] || 5);
                }
                default:
                    return 0;
            }
        });
    }, [filteredOrders, sortBy]);

    // Statistik hanya menghitung pesanan terkonfirmasi dalam rentang waktu yang dipilih
    const confirmedTimeOrders = orders.filter(o => {
        if (o.status !== 'confirmed') return false;
        if (timeRange === 'all') return true;
        const oDate = new Date(o.created_at);
        if (timeRange === 'month') {
            return oDate.getMonth() === now.getMonth() && oDate.getFullYear() === now.getFullYear();
        }
        if (timeRange === '30days') {
            const diffDays = (now - oDate) / (1000 * 60 * 60 * 24);
            return diffDays <= 30;
        }
        return true;
    });

    const totalRevenue = confirmedTimeOrders.reduce((sum, o) => sum + Number(o.amount || 0), 0);
    const totalBuyOrders = confirmedTimeOrders.filter(o => o.order_type === 'buy').length;
    const totalRentOrders = confirmedTimeOrders.filter(o => o.order_type === 'rent').length;
    const totalVipOrders = confirmedTimeOrders.filter(o => o.order_type === 'vip' || o.book_slug === 'all-books-vip').length;

    // Helper Dialog Alert & Konfirmasi
    const showAlert = (title, message, variant = 'info') => {
        setConfirmModalConfig({
            isOpen: true,
            title,
            message,
            variant,
            isAlert: true,
            confirmText: 'Saya Mengerti',
            cancelText: null,
            onConfirm: () => setConfirmModalConfig(prev => ({ ...prev, isOpen: false })),
            onCancel: () => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))
        });
    };

    // Aksi Edit & Tambah Manual
    const handleOpenEdit = (order) => {
        setSelectedOrder(order);
        setIsEditModalOpen(true);
    };

    const handleOpenCreateManual = () => {
        setSelectedOrder(null);
        setIsEditModalOpen(true);
    };

    const handleSaveOrder = async (formData) => {
        setActionLoading(true);
        try {
            if (selectedOrder) {
                // Update Order Lama
                const res = await updateOrderAdmin(selectedOrder.id, formData);
                if (!res.success) {
                    throw new Error(res.error || 'Gagal menyimpan pembaruan transaksi');
                }
                setIsEditModalOpen(false);
                showAlert('Transaksi Diperbarui', `Data transaksi ${selectedOrder.order_number} berhasil diperbarui di pembukuan keuangan.`, 'success');
            } else {
                // Catat Order Manual Baru
                const res = await createManualOrderAdmin({
                    userEmail: formData.user_email,
                    bookSlug: formData.book_slug,
                    orderType: formData.order_type,
                    amount: formData.amount,
                    durationDays: formData.duration_days,
                    adminNote: formData.admin_note,
                    createdAt: formData.created_at
                });
                if (!res.success) {
                    throw new Error(res.error || 'Gagal mencatat transaksi kas manual');
                }
                setIsEditModalOpen(false);
                showAlert('Transaksi Berhasil Dicatat', 'Transaksi kas/manual baru telah masuk ke laporan keuangan.', 'success');
            }
            await loadData();
        } catch (err) {
            showAlert('Terjadi Kesalahan', err.message, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // Aksi Hapus Order oleh Super Admin
    const handleDeleteOrder = (order) => {
        setConfirmModalConfig({
            isOpen: true,
            title: 'Hapus Transaksi Pembukuan?',
            message: `Apakah Anda yakin ingin menghapus transaksi "${order.order_number}" (${order.user_email || 'Santri'}) senilai Rp ${Number(order.amount || 0).toLocaleString('id-ID')}? Tindakan ini akan menghapus catatan dari laporan keuangan secara permanen.`,
            variant: 'danger',
            isAlert: false,
            confirmText: 'Ya, Hapus Transaksi',
            cancelText: 'Batal',
            onConfirm: async () => {
                setConfirmModalConfig(prev => ({ ...prev, isOpen: false }));
                setActionLoading(true);
                try {
                    const res = await deleteOrderAdmin(order.id);
                    if (!res.success) {
                        throw new Error(res.error || 'Gagal menghapus transaksi');
                    }
                    showAlert('Transaksi Dihapus', `Pesanan ${order.order_number} berhasil dihapus dari laporan keuangan.`, 'success');
                    await loadData();
                } catch (err) {
                    showAlert('Gagal Menghapus', err.message, 'danger');
                } finally {
                    setActionLoading(false);
                }
            },
            onCancel: () => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))
        });
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <BarChart3 className="w-6 h-6 text-primary" />
                        <span>Laporan Keuangan & Penjualan</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                        <span>Rekapitulasi omzet pembayaran sewa, pembelian kitab, dan paket langganan VIP santri</span>
                        {isSuperAdmin && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                <ShieldCheck size={11} /> Super Admin Edit Aktif
                            </span>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Filter Rentang Waktu */}
                    <select
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        className="px-3 py-2 bg-card border border-border rounded-2xl text-xs font-bold text-foreground cursor-pointer"
                    >
                        <option value="all">Semua Waktu</option>
                        <option value="month">Bulan Ini</option>
                        <option value="30days">30 Hari Terakhir</option>
                    </select>

                    {/* Tombol Catat Transaksi Manual (Super Admin) */}
                    {isSuperAdmin && (
                        <button
                            onClick={handleOpenCreateManual}
                            className="py-2 px-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                            title="Catat Transaksi Manual / Kas"
                        >
                            <Plus size={14} />
                            <span>Catat Manual</span>
                        </button>
                    )}

                    {/* Refresh */}
                    <button
                        onClick={loadData}
                        disabled={loading || actionLoading}
                        className="p-2 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>

                    {/* Unduh CSV */}
                    <button
                        onClick={() => exportOrdersToCsv(filteredOrders)}
                        className="py-2 px-3.5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Download size={14} />
                        <span>Unduh CSV</span>
                    </button>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Total Omzet Terverifikasi</span>
                        <DollarSign size={16} className="text-emerald-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                        Rp {totalRevenue.toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Dari {confirmedTimeOrders.length} transaksi terkonfirmasi
                    </p>
                </div>

                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Langganan VIP</span>
                        <Crown size={16} className="text-amber-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                        {totalVipOrders} <span className="text-sm font-semibold text-muted-foreground">Transaksi</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Akses seluruh koleksi kitab</p>
                </div>

                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Pembelian Kitab</span>
                        <ShoppingCart size={16} className="text-purple-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                        {totalBuyOrders} <span className="text-sm font-semibold text-muted-foreground">Transaksi</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Kepemilikan selamanya</p>
                </div>

                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Penyewaan Waktu</span>
                        <Calendar size={16} className="text-blue-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                        {totalRentOrders} <span className="text-sm font-semibold text-muted-foreground">Transaksi</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Paket sewa fleksibel</p>
                </div>
            </div>

            {/* Filter Bar & Pencarian */}
            <div className="bg-card border border-border p-4 rounded-3xl shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari no. order, email, kitab..."
                        className="w-full pl-9 pr-4 py-2 bg-muted/30 border border-border rounded-2xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:border-primary"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    {/* Filter Status */}
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 border border-border rounded-xl text-xs font-bold text-foreground">
                        <Filter size={13} className="text-muted-foreground shrink-0" />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="bg-transparent text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden pr-4"
                        >
                            <option value="all">Semua Status</option>
                            <option value="confirmed">✅ Terkonfirmasi (Omzet)</option>
                            <option value="pending">⏳ Menunggu Konfirmasi</option>
                            <option value="rejected">❌ Ditolak</option>
                            <option value="cancelled">🚫 Dibatalkan</option>
                        </select>
                        <ChevronDown size={13} className="text-muted-foreground pointer-events-none -ml-3" />
                    </div>

                    {/* Sort Dropdown */}
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 border border-border rounded-xl text-xs font-bold text-foreground">
                        <ArrowUpDown size={13} className="text-primary shrink-0" />
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="bg-transparent text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden pr-4"
                        >
                            <option value="newest">Transaksi Terbaru</option>
                            <option value="oldest">Transaksi Terlama</option>
                            <option value="amount_high">Nominal Tertinggi (Omzet)</option>
                            <option value="amount_low">Nominal Terendah</option>
                            <option value="order_asc">No. Order (A - Z)</option>
                            <option value="user_asc">Nama Santri / Email (A - Z)</option>
                            <option value="status">Status Transaksi</option>
                        </select>
                        <ChevronDown size={13} className="text-muted-foreground pointer-events-none -ml-3" />
                    </div>

                    {/* Reset Button */}
                    {(searchQuery || statusFilter !== 'all' || sortBy !== 'newest') && (
                        <button
                            onClick={() => {
                                setSearchQuery('');
                                setStatusFilter('all');
                                setSortBy('newest');
                            }}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition cursor-pointer"
                            title="Reset Filter & Sort"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Orders Breakdown Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="p-4 border-b border-border flex items-center justify-between font-bold text-xs text-foreground bg-muted/15">
                    <span>
                        Rincian Transaksi Pembukuan ({sortedOrders.length} transaksi)
                    </span>
                    {isSuperAdmin && (
                        <span className="text-[11px] text-primary font-normal">
                            💡 Super Admin dapat mengubah nominal, tanggal, status, atau menghapus order keliru.
                        </span>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'newest' ? 'oldest' : 'newest')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan tanggal transaksi"
                                    >
                                        <span>Tanggal</span>
                                        {sortBy === 'newest' ? (
                                            <ArrowDown size={12} className="text-primary" />
                                        ) : sortBy === 'oldest' ? (
                                            <ArrowUp size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="p-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'order_asc' ? 'newest' : 'order_asc')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan nomor order"
                                    >
                                        <span>No. Order</span>
                                        {sortBy === 'order_asc' ? (
                                            <ArrowUp size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="p-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'user_asc' ? 'newest' : 'user_asc')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan nama santri"
                                    >
                                        <span>Santri</span>
                                        {sortBy === 'user_asc' ? (
                                            <ArrowUp size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="p-4">Kitab / Paket</th>
                                <th className="p-4">Tipe & Durasi</th>
                                <th className="p-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'status' ? 'newest' : 'status')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan status pesanan"
                                    >
                                        <span>Status</span>
                                        {sortBy === 'status' ? (
                                            <ArrowDown size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="p-4 text-right">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'amount_high' ? 'amount_low' : 'amount_high')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold ml-auto"
                                        title="Urutkan berdasarkan nominal transaksi"
                                    >
                                        <span>Nominal</span>
                                        {sortBy === 'amount_high' ? (
                                            <ArrowDown size={12} className="text-primary" />
                                        ) : sortBy === 'amount_low' ? (
                                            <ArrowUp size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                {isSuperAdmin && (
                                    <th className="p-4 text-center">Tindakan</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan={isSuperAdmin ? 8 : 7} className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                                        <span>Memuat data laporan...</span>
                                    </td>
                                </tr>
                            ) : sortedOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={isSuperAdmin ? 8 : 7} className="p-8 text-center text-muted-foreground">
                                        Tidak ada transaksi yang cocok dengan filter.
                                    </td>
                                </tr>
                            ) : (
                                sortedOrders.map((o) => {
                                    const isVip = o.order_type === 'vip' || o.book_slug === 'all-books-vip';
                                    const bookTitle = isVip ? 'Langganan VIP (Semua Kitab)' : formatBookTitleLatin(o.book_slug);

                                    return (
                                        <tr key={o.id} className="hover:bg-muted/30 transition">
                                            <td className="p-4 text-muted-foreground whitespace-nowrap">
                                                {formatDateShortIndo(o.created_at, new Date(o.created_at).toLocaleDateString('id-ID'))}
                                            </td>

                                            <td className="p-4 font-mono font-bold text-foreground whitespace-nowrap">
                                                {o.order_number}
                                            </td>

                                            <td className="p-4 max-w-[200px]">
                                                <div className="font-semibold text-foreground truncate" title={o.user_email || o.user_id}>
                                                    {o.user_email || o.user_id}
                                                </div>
                                                {o.user_name && o.user_name !== o.user_email && (
                                                    <div className="text-[10px] text-muted-foreground truncate">
                                                        {o.user_name}
                                                    </div>
                                                )}
                                            </td>

                                            <td className="p-4">
                                                <div className="flex items-center gap-1.5 font-bold text-foreground">
                                                    {isVip ? (
                                                        <Crown size={13} className="text-amber-500 shrink-0" />
                                                    ) : (
                                                        <BookOpen size={13} className="text-primary shrink-0" />
                                                    )}
                                                    <span className="truncate max-w-[170px]" title={bookTitle}>
                                                        {bookTitle}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="p-4 whitespace-nowrap">
                                                <span className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 ${
                                                    isVip
                                                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                                        : o.order_type === 'buy'
                                                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                                                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                                }`}>
                                                    {isVip ? `VIP ${o.duration_days || 30}h` : o.order_type === 'buy' ? 'Beli Permanen' : `Sewa ${o.duration_days || '-'}h`}
                                                </span>
                                            </td>

                                            <td className="p-4 whitespace-nowrap">
                                                <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 ${
                                                    o.status === 'confirmed'
                                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                                        : o.status === 'pending'
                                                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                                            : o.status === 'rejected'
                                                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                                                : 'bg-muted text-muted-foreground'
                                                }`}>
                                                    {o.status === 'confirmed' && <CheckCircle2 size={10} />}
                                                    {o.status === 'pending' && <Clock size={10} />}
                                                    {o.status === 'rejected' && <XCircle size={10} />}
                                                    <span>
                                                        {o.status === 'confirmed' 
                                                            ? 'Terkonfirmasi' 
                                                            : o.status === 'pending' 
                                                                ? 'Menunggu' 
                                                                : o.status === 'rejected' 
                                                                    ? 'Ditolak' 
                                                                    : 'Dibatalkan'}
                                                    </span>
                                                </span>
                                            </td>

                                            <td className="p-4 text-right whitespace-nowrap">
                                                <div className="font-bold text-foreground">
                                                    Rp {Number(o.amount || 0).toLocaleString('id-ID')}
                                                </div>
                                                {Number(o.discount_amount || 0) > 0 && (
                                                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                                        Diskon Rp {Number(o.discount_amount).toLocaleString('id-ID')}
                                                    </div>
                                                )}
                                            </td>

                                            {isSuperAdmin && (
                                                <td className="p-4 text-center whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            onClick={() => handleOpenEdit(o)}
                                                            disabled={actionLoading}
                                                            className="p-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary transition cursor-pointer"
                                                            title="Edit Transaksi (Nominal, Tanggal, Status)"
                                                        >
                                                            <Edit3 size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteOrder(o)}
                                                            disabled={actionLoading}
                                                            className="p-1.5 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition cursor-pointer"
                                                            title="Hapus Transaksi Pembukuan"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Edit / Tambah Manual Transaksi */}
            <EditOrderModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSave={handleSaveOrder}
                order={selectedOrder}
                loading={actionLoading}
            />

            {/* Modal Dialog Alert & Konfirmasi Modern */}
            <ConfirmationModal
                isOpen={confirmModalConfig.isOpen}
                title={confirmModalConfig.title}
                message={confirmModalConfig.message}
                variant={confirmModalConfig.variant}
                isAlert={confirmModalConfig.isAlert}
                confirmText={confirmModalConfig.confirmText}
                cancelText={confirmModalConfig.cancelText}
                onConfirm={confirmModalConfig.onConfirm}
                onCancel={confirmModalConfig.onCancel}
                loading={actionLoading}
            />
        </div>
    );
};

export default AdminReportsPage;
