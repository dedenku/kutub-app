import React, { useState, useEffect } from 'react';
import { 
    BarChart3, 
    TrendingUp, 
    DollarSign, 
    ShoppingCart, 
    Users, 
    Download, 
    RefreshCw, 
    Calendar,
    Loader2
} from 'lucide-react';
import { fetchOrders, exportOrdersToCsv } from '../../utils/adminService';

const AdminReportsPage = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState('all'); // 'all' | 'month' | '30days'

    const loadData = async () => {
        setLoading(true);
        try {
            const ords = await fetchOrders({ statusFilter: 'all' });
            setOrders(ords || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const now = new Date();
    const filteredOrders = orders.filter(o => {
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

    const confirmedOrders = filteredOrders.filter(o => o.status === 'confirmed');
    const totalRevenue = confirmedOrders.reduce((sum, o) => sum + Number(o.amount || 0), 0);
    const totalBuyOrders = confirmedOrders.filter(o => o.order_type === 'buy').length;
    const totalRentOrders = confirmedOrders.filter(o => o.order_type === 'rent').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <BarChart3 className="w-6 h-6 text-primary" />
                        <span>Laporan Keuangan & Penjualan</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Rekap omzet pembayaran sewa dan pembelian kitab santri
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <select
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        className="px-3 py-2.5 bg-card border border-border rounded-2xl text-xs font-bold text-foreground cursor-pointer"
                    >
                        <option value="all">Semua Waktu</option>
                        <option value="month">Bulan Ini</option>
                        <option value="30days">30 Hari Terakhir</option>
                    </select>

                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={() => exportOrdersToCsv(filteredOrders)}
                        className="py-2.5 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Download size={14} />
                        <span>Unduh CSV</span>
                    </button>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Total Omzet Terverifikasi</span>
                        <DollarSign size={16} className="text-emerald-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                        Rp {totalRevenue.toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        Dari {confirmedOrders.length} pesanan terkonfirmasi
                    </p>
                </div>

                <div className="bg-card border border-border p-5 rounded-3xl shadow-xs space-y-2">
                    <div className="flex items-center justify-between text-muted-foreground text-xs font-bold">
                        <span>Pembelian Kitab (Permanen)</span>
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
                    <p className="text-[11px] text-muted-foreground">Paket 7, 30, 90, 365 hari</p>
                </div>
            </div>

            {/* Orders Breakdown Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="p-4 border-b border-border font-bold text-xs text-foreground">
                    Rincian Transaksi Terkonfirmasi ({confirmedOrders.length})
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4">Tanggal</th>
                                <th className="p-4">No. Order</th>
                                <th className="p-4">Santri</th>
                                <th className="p-4">Kitab</th>
                                <th className="p-4">Tipe</th>
                                <th className="p-4 text-right">Nominal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                                        <span>Memuat data laporan...</span>
                                    </td>
                                </tr>
                            ) : confirmedOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-muted-foreground">
                                        Belum ada transaksi terkonfirmasi pada rentang waktu ini.
                                    </td>
                                </tr>
                            ) : (
                                confirmedOrders.map((o) => (
                                    <tr key={o.id} className="hover:bg-muted/30 transition">
                                        <td className="p-4 text-muted-foreground">
                                            {new Date(o.created_at).toLocaleDateString('id-ID')}
                                        </td>
                                        <td className="p-4 font-mono font-bold text-foreground">{o.order_number}</td>
                                        <td className="p-4 text-foreground">{o.user_email || o.user_id}</td>
                                        <td className="p-4 font-bold text-foreground">{o.book_slug}</td>
                                        <td className="p-4">
                                            <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                                                o.order_type === 'buy' ? 'bg-purple-500/10 text-purple-600' : 'bg-blue-500/10 text-blue-600'
                                            }`}>
                                                {o.order_type === 'buy' ? 'Beli Permanen' : `Sewa ${o.duration_days}h`}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right font-bold text-foreground">
                                            Rp {Number(o.amount || 0).toLocaleString('id-ID')}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminReportsPage;
