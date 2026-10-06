import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, EyeOff, ArrowLeft, ShoppingBag, Sparkles, BookOpen, Library, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getBookPricing, formatRupiah } from '../../utils/pricing';
import { CheckoutModal } from '../checkout/CheckoutModal';

/**
 * Komponen Layar Proteksi Akses & Visibilitas Kitab
 * Ditampilkan ketika pengguna mencoba mengakses kitab yang:
 * 1. 'hidden' (atau isVisible === false): Disembunyikan / draft / arsip
 * 2. 'subscribers_only': Khusus pemilik sewa / beli permanen / VIP All-Access
 * 3. 'not_found': Kitab tidak ditemukan
 */
export const BookAccessRestricted = ({
    book,
    reason = 'hidden',
    onOrderSuccess
}) => {
    const { user, signInWithGoogle } = useAuth();
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

    const pricing = getBookPricing(book?.slug || '', { isRentalOnly: book?.isRentalOnly });
    const defaultPlan = pricing?.plans?.find(p => p.id === (book?.isRentalOnly ? '1_month' : 'lifetime')) || pricing?.plans?.[0] || {
        id: 'lifetime',
        label: 'Akses Kitab',
        price: 25000,
        priceFormatted: 'Rp 25.000'
    };

    // Kasus 1: Kitab Draft / Hidden / Arsip / Tidak Ditemukan
    if (reason === 'hidden' || reason === 'not_found') {
        return (
            <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
                <div className="max-w-md w-full bg-card border border-border rounded-3xl p-6 sm:p-8 text-center shadow-lg space-y-5 animate-fade-in">
                    <div className="w-16 h-16 rounded-2xl bg-muted text-muted-foreground mx-auto flex items-center justify-center">
                        <EyeOff className="w-8 h-8 opacity-75" />
                    </div>

                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-muted-foreground text-[11px] font-bold uppercase tracking-wider">
                            <span>Status: Tidak Tersedia</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
                            Kitab Sedang Tidak Tersedia
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Kitab yang Anda cari saat ini sedang dalam proses penyuntingan (draft), diarsipkan, atau tidak dapat diakses oleh publik.
                        </p>
                    </div>

                    <div className="pt-2 flex flex-col gap-2.5">
                        <Link
                            to="/"
                            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold shadow-xs hover:bg-primary/90 transition-all"
                        >
                            <Library className="w-4 h-4" />
                            <span>Kembali ke Perpustakaan</span>
                        </Link>
                        <Link
                            to="/katalog"
                            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition-all border border-border"
                        >
                            <BookOpen className="w-4 h-4 text-muted-foreground" />
                            <span>Jelajahi Kitab Lain di Katalog</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    // Kasus 2: Kitab Khusus Pelanggan / Penyewa (Subscribers Only)
    return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-10">
            <div className="max-w-lg w-full bg-card border border-primary/20 rounded-3xl p-6 sm:p-8 text-center shadow-xl space-y-6 animate-fade-in relative overflow-hidden">
                {/* Glow background accent */}
                <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

                {/* Badge */}
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[11px] font-extrabold uppercase tracking-wider border border-amber-500/20">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Akses Khusus Santri Berlangganan</span>
                </div>

                {/* Icon */}
                <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center shadow-inner">
                    <Lock className="w-8 h-8" />
                </div>

                {/* Judul & Info Kitab */}
                <div className="space-y-2">
                    <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                        {book?.title || 'Kitab Terbatas'}
                    </h2>
                    {book?.titleArabic && (
                        <p className="font-arabic text-xl sm:text-2xl text-primary font-bold">
                            {book.titleArabic}
                        </p>
                    )}
                    <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed pt-1">
                        Materi kitab ini dikhususkan bagi santri yang telah memiliki hak sewa, pembelian akses permanen, atau langganan aktif VIP All-Access.
                    </p>
                </div>

                {/* Tombol Aksi */}
                <div className="pt-2 flex flex-col gap-2.5">
                    {user ? (
                        <button
                            onClick={() => setIsCheckoutOpen(true)}
                            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold shadow-md hover:bg-primary/95 transition-all"
                        >
                            <ShoppingBag className="w-4 h-4" />
                            <span>Buka Akses Kitab Ini</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => signInWithGoogle && signInWithGoogle()}
                            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold shadow-md hover:bg-primary/95 transition-all"
                        >
                            <Sparkles className="w-4 h-4" />
                            <span>Masuk Akun untuk Membuka Akses</span>
                        </button>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                        <Link
                            to="/katalog"
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition-all border border-border"
                        >
                            <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Katalog Kitab</span>
                        </Link>
                        <Link
                            to="/"
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition-all border border-border"
                        >
                            <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground" />
                            <span>Beranda</span>
                        </Link>
                    </div>
                </div>

                {/* Modal Transaksi Pembelian Kitab */}
                {isCheckoutOpen && (
                    <CheckoutModal
                        isOpen={isCheckoutOpen}
                        onClose={() => setIsCheckoutOpen(false)}
                        book={book}
                        plan={defaultPlan}
                        user={user}
                        onOrderSuccess={() => {
                            setIsCheckoutOpen(false);
                            if (onOrderSuccess) onOrderSuccess();
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default BookAccessRestricted;
