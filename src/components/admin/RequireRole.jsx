import React from 'react';
import { Link } from 'react-router-dom';
import { useAdminRole } from '../../hooks/useAdminRole';
import { ShieldAlert, Loader2, ArrowLeft, Home, BookOpen, LayoutDashboard } from 'lucide-react';

const RequireRole = ({ children, requiredRole = 'admin', requiredAccess = null, requiredCapability = null }) => {
    const { 
        isAdmin, 
        isSuperAdmin, 
        isStudioEditor,
        canAccessAdmin, 
        canAccessStudio,
        canManageBlog,
        loading, 
        role 
    } = useAdminRole();

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 space-y-4">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs font-semibold text-muted-foreground animate-pulse">
                    Memverifikasi kredensial otoritas akun...
                </p>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-3xl shadow-xl text-center space-y-5 animate-in zoom-in-95">
                    <div className="w-16 h-16 rounded-3xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-foreground">Akses Terbatas (403 Otoritas)</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Akun Anda belum terdaftar di Tim Admin atau Editor. Silakan hubungi Super Admin untuk pendaftaran hak akses.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                        <Link
                            to="/"
                            className="w-full py-2.5 px-4 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2"
                        >
                            <Home className="w-4 h-4" />
                            <span>Ke Beranda Santri</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    // Pengecekan Khusus Super Admin
    if (requiredRole === 'super_admin' && !isSuperAdmin) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-3xl shadow-xl text-center space-y-5">
                    <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-foreground">Khusus Super Administrator</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Halaman ini memuat konfigurasi sensitif yang hanya dapat diakses oleh akun bertingkat Super Admin.
                        </p>
                    </div>
                    <Link
                        to="/admin"
                        className="w-full py-2.5 px-4 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition inline-flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Dashboard Admin</span>
                    </Link>
                </div>
            </div>
        );
    }

    // Pengecekan Khusus Kapabilitas Blog
    if (requiredCapability === 'blog' && !canManageBlog) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-3xl shadow-xl text-center space-y-5">
                    <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                        <ShieldAlert className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-foreground">Akses Redaksi Blog Dibatasi</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Hanya Super Administrator dan Admin Redaksi yang memiliki izin untuk mengelola dan menerbitkan artikel blog.
                        </p>
                    </div>
                    <Link
                        to="/admin"
                        className="w-full py-2.5 px-4 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition inline-flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Dashboard Admin</span>
                    </Link>
                </div>
            </div>
        );
    }

    // Jika pengguna mencoba membuka portal admin tapi perannya hanya studio_editor
    if (!canAccessAdmin && isStudioEditor) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border p-8 rounded-3xl shadow-xl text-center space-y-5 animate-in zoom-in-95">
                    <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
                        <BookOpen className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-foreground">Akun Editor Studio</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Peran Anda difokuskan pada redaksi naskah & syarah kitab. Anda dapat langsung membuka Studio Kitab melalui tombol di bawah.
                        </p>
                    </div>
                    <div className="pt-2 space-y-2">
                        <Link
                            to="/studio"
                            className="w-full py-2.5 px-4 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2"
                        >
                            <BookOpen className="w-4 h-4" />
                            <span>Buka Studio Redaksi Kitab</span>
                        </Link>
                        <Link
                            to="/"
                            className="w-full py-2.5 px-4 bg-muted text-muted-foreground font-bold text-xs rounded-xl transition flex items-center justify-center gap-2"
                        >
                            <Home className="w-4 h-4" />
                            <span>Ke Beranda Santri</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return children;
};

export default RequireRole;
