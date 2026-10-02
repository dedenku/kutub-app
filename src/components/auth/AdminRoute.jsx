import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAdminRole } from '../../hooks/useAdminRole';
import { ShieldAlert, LogIn, Lock, ArrowLeft, BookOpen, LayoutDashboard } from 'lucide-react';

const AdminRoute = ({ children }) => {
    const { user, isLoading: authLoading, signInWithGoogle, signOut } = useAuth();
    const { canAccessStudio, canAccessAdmin, role, loading: roleLoading } = useAdminRole();

    const isLoading = authLoading || roleLoading;

    if (isLoading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="text-xs text-muted-foreground font-medium">Memverifikasi otorisasi editor studio...</p>
            </div>
        );
    }

    // 1. Jika pengguna belum login sama sekali
    if (!user) {
        return (
            <div className="min-h-[75vh] flex items-center justify-center p-4">
                <div className="bg-card text-card-foreground border border-border rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center shadow-inner">
                        <Lock className="w-7 h-7" />
                    </div>

                    <div className="space-y-1.5">
                        <h2 className="text-xl font-bold text-foreground">Akses Studio Terkunci</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Halaman Studio Naskah Kitab hanya dapat diakses oleh Asatidz & Tim Editor Redaksi yang memiliki izin.
                        </p>
                    </div>

                    <div className="space-y-2.5 pt-2">
                        <button
                            onClick={signInWithGoogle}
                            className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-98"
                        >
                            <LogIn className="w-4 h-4" />
                            <span>Masuk dengan Google</span>
                        </button>

                        <Link
                            to="/"
                            className="w-full py-2.5 px-4 rounded-xl bg-muted/50 hover:bg-muted text-muted-foreground text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Kembali ke Perpustakaan</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    // 2. Jika login tapi tidak punya akses Studio (misal admin_basic tanpa hak studio)
    if (!canAccessStudio) {
        return (
            <div className="min-h-[75vh] flex items-center justify-center p-4">
                <div className="bg-card text-card-foreground border border-amber-500/30 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center shadow-inner">
                        <ShieldAlert className="w-7 h-7" />
                    </div>

                    <div className="space-y-1.5">
                        <h2 className="text-xl font-bold text-foreground">Hak Akses Terbatas</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Akun Anda terdaftar sebagai <strong className="text-foreground">{role || 'Pengguna'}</strong> dan belum memiliki izin untuk mengedit naskah di Studio.
                        </p>
                    </div>

                    <div className="space-y-2.5 pt-2">
                        {canAccessAdmin ? (
                            <Link
                                to="/admin"
                                className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                            >
                                <LayoutDashboard className="w-4 h-4" />
                                <span>Buka Portal Operasional Admin</span>
                            </Link>
                        ) : (
                            <Link
                                to="/"
                                className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span>Kembali ke Perpustakaan</span>
                            </Link>
                        )}

                        <button
                            onClick={signOut}
                            className="w-full py-2 px-4 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                        >
                            Ganti Akun Lain
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return children;
};

export default AdminRoute;
