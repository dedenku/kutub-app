import React, { useState, useEffect } from 'react';
import { 
    LayoutDashboard, 
    KeyRound, 
    ShoppingCart, 
    Users, 
    TrendingUp, 
    Clock, 
    CheckCircle2, 
    ShieldAlert, 
    History, 
    RefreshCw, 
    Plus, 
    ArrowRight, 
    ExternalLink,
    DollarSign,
    Sparkles,
    Crown,
    BookOpen
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchAdminDashboardStats } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import GrantAccessModal from '../../components/admin/GrantAccessModal';

const initialStats = {
    totalRevenue: 0,
    pendingOrders: 0,
    successOrders: 0,
    totalUsers: 0,
    totalVipUsers: 0,
    totalVipPermanent: 0,
    totalVipActive: 0,
    totalActive: 0,
    activeEntitlements: 0,
    totalExpiringSoon: 0,
    totalExpired: 0,
    totalRevoked: 0,
    permanentEntitlements: 0,
    rentalEntitlements: 0,
    totalEntitlements: 0,
    expiringSoonList: []
};

const AdminDashboard = () => {
    const { isSuperAdmin, adminUser } = useAdminRole();
    const [stats, setStats] = useState(initialStats);
    const [loading, setLoading] = useState(true);
    const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);

    const loadStats = async () => {
        setLoading(true);
        try {
            const data = await fetchAdminDashboardStats();
            setStats(prev => ({
                ...prev,
                ...(data || {}),
                expiringSoonList: (data?.expiringSoonList || [])
            }));
        } catch (err) {
            console.error('Failed to load dashboard stats:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStats();
    }, []);

    const expiringList = stats.expiringSoonList || [];

    return (
        <div className="space-y-8 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2.5">
                        <LayoutDashboard className="w-7 h-7 text-primary" />
                        <span>Ringkasan Eksekutif Admin</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Monitoring pesanan santri, hak akses aktif, pendapatan, dan masa sewa kitab real-time
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadStats}
                        disabled={loading}
                        className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={() => setIsGrantModalOpen(true)}
                        className="py-2.5 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus size={15} />
                        <span>Beri Hak Akses / Hibah</span>
                    </button>
                </div>
            </div>

            {/* KPI Grid Utama */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Pesanan Menunggu Konfirmasi */}
                <Link
                    to="/admin/orders"
                    className="bg-card border border-border hover:border-amber-500/50 p-5 rounded-3xl shadow-xs space-y-3 transition group cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 group-hover:scale-105 transition">
                            <ShoppingCart size={18} />
                        </span>
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span>Perlu Diproses</span>
                            <ArrowRight size={10} />
                        </span>
                    </div>
                    <div>
                        <div className="text-2xl font-black text-foreground">{stats.pendingOrders || 0}</div>
                        <div className="text-xs text-muted-foreground font-semibold">Pesanan Transfer Masuk</div>
                    </div>
                </Link>

                {/* 2. Santri VIP Perpustakaan Global */}
                <Link
                    to="/admin/users"
                    className="bg-card border border-border hover:border-amber-500/50 p-5 rounded-3xl shadow-xs space-y-3 transition group cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 group-hover:scale-105 transition">
                            <Crown size={18} />
                        </span>
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-full">
                            Semua Kitab Pro
                        </span>
                    </div>
                    <div>
                        <div className="text-2xl font-black text-amber-600">{stats.totalVipUsers || 0}</div>
                        <div className="text-xs text-muted-foreground font-semibold">
                            Santri VIP ({stats.totalVipPermanent || 0} Permanen)
                        </div>
                    </div>
                </Link>

                {/* 3. Hak Akses Kitab Aktif */}
                <Link
                    to="/admin/access"
                    className="bg-card border border-border hover:border-emerald-500/50 p-5 rounded-3xl shadow-xs space-y-3 transition group cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 group-hover:scale-105 transition">
                            <CheckCircle2 size={18} />
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            Kitab Mandiri
                        </span>
                    </div>
                    <div>
                        <div className="text-2xl font-black text-foreground">{stats.totalActive || stats.activeEntitlements || 0}</div>
                        <div className="text-xs text-muted-foreground font-semibold">
                            {stats.permanentEntitlements || 0} Beli • {stats.rentalEntitlements || 0} Sewa
                        </div>
                    </div>
                </Link>

                {/* 4. Total Omset / Pendapatan */}
                <Link
                    to="/admin/reports"
                    className="bg-card border border-border hover:border-indigo-500/40 p-5 rounded-3xl shadow-xs space-y-3 transition group cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <span className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 group-hover:scale-105 transition">
                            <DollarSign size={18} />
                        </span>
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                            Keuangan
                        </span>
                    </div>
                    <div>
                        <div className="text-xl font-black text-foreground">
                            Rp {Number(stats.totalRevenue || 0).toLocaleString('id-ID')}
                        </div>
                        <div className="text-xs text-muted-foreground font-semibold">Total Omset Terkonfirmasi</div>
                    </div>
                </Link>
            </div>

            {/* Panel Perlu Tindakan: Sewa Segera Habis (H-7) */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-amber-500" />
                        <div>
                            <h3 className="text-sm font-bold text-foreground">
                                Santri dengan Sewa Segera Berakhir (≤ 7 Hari)
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                Hubungi atau perpanjang akses santri sebelum masa sewa terputus
                            </p>
                        </div>
                    </div>
                    <Link
                        to="/admin/access"
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                        <span>Lihat Semua Hak Akses</span>
                        <ArrowRight size={13} />
                    </Link>
                </div>

                {expiringList.length > 0 ? (
                    <div className="divide-y divide-border">
                        {expiringList.map((item) => (
                            <div key={item.id} className="py-3 flex items-center justify-between text-xs">
                                <div>
                                    <div className="font-bold text-foreground">{item.user_email}</div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Kitab: <span className="font-semibold text-foreground">{item.book_slug}</span> • Sisa: <span className="text-amber-600 font-bold">{item.remaining_days} hari</span>
                                    </div>
                                </div>
                                <Link
                                    to="/admin/access"
                                    className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary font-bold hover:bg-primary/20 transition cursor-pointer"
                                >
                                    Perpanjang
                                </Link>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="p-6 text-center text-xs text-muted-foreground bg-muted/20 rounded-2xl">
                        Tidak ada masa sewa yang akan berakhir dalam 7 hari ke depan. Semua hak akses santri aktif normal!
                    </div>
                )}
            </div>

            {/* Modal Beri Hak Akses / Hibah */}
            <GrantAccessModal
                isOpen={isGrantModalOpen}
                onClose={() => setIsGrantModalOpen(false)}
                onSuccess={loadStats}
            />
        </div>
    );
};

export default AdminDashboard;
