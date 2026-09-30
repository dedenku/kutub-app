import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ShieldAlert, LogIn, Lock, ArrowLeft, ShieldCheck } from 'lucide-react';

const AdminRoute = ({ children }) => {
    const { user, isAdmin, isLoading, signInWithGoogle, signOut } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="text-xs text-muted-foreground font-medium">Memverifikasi otorisasi admin...</p>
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
                            Halaman Studio Naskah Kitab hanya dapat diakses oleh Asatidz & Editor Redaksi yang memiliki hak Admin di Supabase.
                        </p>
                    </div>

                    <div className="space-y-2.5 pt-2">
                        <button
                            onClick={signInWithGoogle}
                            className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-98"
                        >
                            <LogIn className="w-4 h-4" />
                            <span>Masuk dengan Google (Akun Admin)</span>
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

    // 2. Jika sudah login tetapi akun bukan admin (is_admin === false)
    if (!isAdmin) {
        return (
            <div className="min-h-[75vh] flex items-center justify-center p-4">
                <div className="bg-card text-card-foreground border border-red-500/30 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center shadow-inner">
                        <ShieldAlert className="w-7 h-7" />
                    </div>

                    <div className="space-y-1.5">
                        <h2 className="text-xl font-bold text-foreground">Akses Ditolak (Bukan Admin)</h2>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Akun Anda <strong className="text-foreground">{user.email}</strong> belum memiliki status <strong>Admin / Editor</strong> di tabel profil Supabase.
                        </p>
                    </div>

                    <div className="p-3 bg-muted/40 rounded-xl border border-border text-[11px] text-muted-foreground text-left space-y-1">
                        <p className="font-semibold text-foreground flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                            Petunjuk Pengelola:
                        </p>
                        <p>
                            Buka Supabase Table Editor ➔ Tabel <code className="text-primary font-bold">profiles</code> ➔ Ubah kolom <code className="text-primary font-bold">is_admin</code> menjadi <code className="text-emerald-500 font-bold">true</code> untuk email ini.
                        </p>
                    </div>

                    <div className="space-y-2.5 pt-2">
                        <Link
                            to="/"
                            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Kembali ke Beranda</span>
                        </Link>

                        <button
                            onClick={signOut}
                            className="w-full py-2 px-4 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                        >
                            Ganti Akun Lain
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // 3. Pengguna adalah Admin yang sah -> Izinkan masuk
    return children;
};

export default AdminRoute;
