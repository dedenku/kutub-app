import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { fetchOrders } from '../../utils/adminService';
import { 
    LayoutDashboard, 
    ShoppingCart, 
    Users, 
    Ticket, 
    BarChart3, 
    MessageSquare, 
    BellRing,
    Settings, 
    KeyRound, 
    History, 
    ShieldCheck, 
    BookOpen, 
    ExternalLink, 
    Crown, 
    Home, 
    LogOut, 
    Sparkles,
    Newspaper,
    Palette
} from 'lucide-react';
import { useAdminRole } from '../../hooks/useAdminRole';
import { useAuth } from '../../contexts/AuthContext';

const AdminLayout = () => {
    const location = useLocation();
    const { 
        role, 
        isSuperAdmin, 
        isAdminBasic, 
        isAdminStudio, 
        canAccessStudio,
        canManageTeam, 
        canViewFinance, 
        canManageBlog,
        adminUser 
    } = useAdminRole();
    const { user, signOut } = useAuth();
    const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

    useEffect(() => {
        const checkPending = async () => {
            try {
                const orders = await fetchOrders({ statusFilter: 'pending' });
                setPendingOrdersCount((orders || []).length);
            } catch (e) {
                // ignore
            }
        };
        checkPending();
        const interval = setInterval(checkPending, 30000);
        return () => clearInterval(interval);
    }, [location.pathname]);

    // Role Label & Style
    const getRoleBadge = () => {
        if (isSuperAdmin) return { label: '👑 Super Admin', bg: 'bg-amber-500/10 text-amber-600 border-amber-500/20' };
        if (isAdminStudio) return { label: '💼 Admin + Studio', bg: 'bg-purple-500/10 text-purple-600 border-purple-500/20' };
        return { label: '🛡️ Admin Dasar', bg: 'bg-primary/10 text-primary border-primary/20' };
    };

    const roleBadge = getRoleBadge();

    const navItems = [
        { path: '/admin', label: 'Ringkasan', icon: LayoutDashboard, exact: true },
        { path: '/admin/orders', label: 'Pesanan Santri', icon: ShoppingCart, badge: pendingOrdersCount },
        { path: '/admin/users', label: 'Santri & Pengguna', icon: Users },
        { path: '/admin/access', label: 'Hak Akses Kitab', icon: KeyRound },
        { path: '/admin/notifications', label: 'Dispatcher Notifikasi', icon: BellRing },
        { path: '/admin/vouchers', label: 'Voucher Promo', icon: Ticket },
        { path: '/admin/books', label: 'Katalog Kitab', icon: BookOpen },
        ...(canManageBlog ? [{ path: '/admin/blog', label: 'Artikel Blog', icon: Newspaper }] : []),
        ...((isSuperAdmin || isAdminStudio) ? [{ path: '/studio/rumus', label: 'Editor Rumus Logat', icon: Palette }] : []),
        ...(canViewFinance ? [{ path: '/admin/reports', label: 'Laporan Keuangan', icon: BarChart3 }] : []),
        ...(isSuperAdmin ? [{ path: '/admin/settings', label: 'Pengaturan Sistem', icon: Settings }] : []),
        { path: '/admin/guides', label: 'Panduan Sistem', icon: ShieldCheck },
        { path: '/admin/audit', label: 'Log Aktivitas', icon: History },
        ...(canManageTeam ? [{ path: '/admin/team', label: 'Tim Admin', icon: Crown }] : [])
    ];

    const isActive = (item) => {
        if (item.exact) return location.pathname === item.path;
        return location.pathname.startsWith(item.path);
    };

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            {/* Sidebar Desktop */}
            <aside className="w-full md:w-64 bg-card border-r border-border p-4 md:p-6 flex flex-col justify-between shrink-0">
                <div className="space-y-6">
                    {/* Header Logo & Role Badge */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-base shadow-xs">
                                🏛️
                            </div>
                            <div>
                                <h1 className="font-bold text-sm tracking-tight text-foreground">Admin Portal</h1>
                                <p className="text-[10px] text-muted-foreground font-medium">Sorogan Taqrib OS</p>
                            </div>
                        </div>

                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${roleBadge.bg}`}>
                            <ShieldCheck size={13} />
                            <span>{roleBadge.label}</span>
                        </div>
                    </div>

                    {/* Navigation Links */}
                    <nav className="space-y-1">
                        {navItems.map((item) => {
                            const Icon = item.icon || Sparkles;
                            const active = isActive(item);
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                                        active
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                    }`}
                                >
                                    <Icon size={16} />
                                    <span className="flex-1">{item.label}</span>
                                    {Boolean(item.badge && item.badge > 0) && (
                                        <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black">
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Quick Link ke Studio Redaksi jika memiliki akses */}
                    {canAccessStudio && (
                        <div className="pt-4 border-t border-border space-y-1">
                            <span className="text-[10px] font-bold text-muted-foreground px-3 uppercase tracking-wider block">
                                Area Redaksi
                            </span>
                            <Link
                                to="/studio"
                                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition"
                            >
                                <div className="flex items-center gap-2.5">
                                    <BookOpen size={15} />
                                    <span>Studio Kitab</span>
                                </div>
                                <ExternalLink size={13} />
                            </Link>
                        </div>
                    )}
                </div>

                {/* Footer User Info & Logout */}
                <div className="pt-4 border-t border-border mt-6 space-y-3">
                    <div className="flex items-center gap-2.5 px-2">
                        <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center font-bold text-xs text-foreground shrink-0">
                            {(adminUser?.display_name || user?.email || 'A')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-foreground truncate">
                                {adminUser?.display_name || 'Admin'}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                                {user?.email}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            to="/"
                            className="flex-1 py-2 px-3 rounded-xl bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-bold transition flex items-center justify-center gap-1.5"
                            title="Ke Aplikasi Santri"
                        >
                            <Home size={13} />
                            <span>Santri App</span>
                        </Link>
                        <button
                            onClick={() => signOut()}
                            className="p-2 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive transition cursor-pointer"
                            title="Keluar"
                        >
                            <LogOut size={14} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 min-w-0 p-4 md:p-8 max-w-7xl mx-auto w-full">
                <Outlet />
            </main>
        </div>
    );
};

export default AdminLayout;
