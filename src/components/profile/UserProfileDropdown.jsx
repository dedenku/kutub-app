import React from 'react';
import { Link } from 'react-router-dom';
import { 
    User, Crown, BookMarked, Sparkles, Receipt, 
    SlidersHorizontal, LogOut, Phone 
} from 'lucide-react';

export const UserProfileDropdown = ({
    isOpen,
    onClose,
    user,
    profile,
    isPro,
    isAdmin,
    hasPhoneNumber,
    accessibleBooksCount,
    onOpenProfile,
    onOpenBooks,
    onOpenOrders,
    onOpenSettings,
    onSignOut,
}) => {
    if (!isOpen || !user) return null;

    const displayName = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Santri';

    return (
        <div 
            className="absolute right-0 mt-2 w-64 rounded-2xl bg-card border border-border shadow-xl z-50 p-2 text-foreground animate-in fade-in zoom-in-95 duration-150"
            role="menu"
            aria-orientation="vertical"
        >
            {/* User Info Header */}
            <div className="p-3 border-b border-border/60 mb-2">
                <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-foreground truncate">{displayName}</span>
                    {isPro ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold border border-amber-500/30">
                            <Crown className="w-3 h-3" /> PRO
                        </span>
                    ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground text-[10px] font-semibold">
                            Santri
                        </span>
                    )}
                </div>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>

            {/* Alert / Pengingat Lengkapi WhatsApp jika belum diisi */}
            {!hasPhoneNumber && (
                <button
                    type="button"
                    onClick={() => {
                        onClose();
                        onOpenProfile();
                    }}
                    className="w-full mb-2 p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 text-left transition-colors cursor-pointer group animate-in fade-in"
                >
                    <div className="flex items-center justify-between text-amber-700 dark:text-amber-300 font-bold text-xs mb-0.5">
                        <span className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Lengkapi Nomor WA</span>
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-200 font-extrabold">
                            PENTING
                        </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                        Untuk mempermudah konfirmasi aktivasi pembelian kitab.
                    </p>
                </button>
            )}

            {/* Menu Profil Saya */}
            <button
                type="button"
                onClick={() => {
                    onClose();
                    onOpenProfile();
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted/80 rounded-xl transition-colors flex items-center justify-between mb-1 cursor-pointer"
            >
                <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <User className="w-3.5 h-3.5" />
                    </div>
                    <span>Profil Akun Saya</span>
                </div>
                {!hasPhoneNumber && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/25">
                        Belum Lengkap
                    </span>
                )}
            </button>

            {/* Menu Kitab Saya & Status Sewa */}
            <button
                type="button"
                onClick={() => {
                    onClose();
                    onOpenBooks();
                }}
                className="w-full px-3 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-primary/10 rounded-xl transition-colors flex items-center justify-between group mb-1 border border-primary/20 bg-primary/5 cursor-pointer"
            >
                <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <BookMarked className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-bold">Kitab Saya & Masa Sewa</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/20 text-primary font-extrabold">
                    {isPro ? 'VIP' : accessibleBooksCount}
                </span>
            </button>

            {/* Menu Khusus Admin: Sorogan Studio */}
            {isAdmin && (
                <Link
                    to="/studio"
                    onClick={onClose}
                    className="w-full px-3 py-2.5 text-left text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 rounded-xl transition-colors flex items-center justify-between group mb-1 border border-emerald-500/30 bg-emerald-500/10 cursor-pointer"
                >
                    <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                            <Sparkles className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bold">Sorogan Studio (Admin)</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-extrabold">
                        EDITOR
                    </span>
                </Link>
            )}

            {/* Tombol Riwayat Pesanan Saya */}
            <button
                type="button"
                onClick={() => {
                    onClose();
                    onOpenOrders();
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted/80 rounded-xl transition-colors flex items-center gap-2.5 mb-1 cursor-pointer"
            >
                <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Receipt className="w-3.5 h-3.5" />
                </div>
                <span>Riwayat Pesanan</span>
            </button>

            {/* Tombol Pengaturan Umum */}
            <button
                type="button"
                onClick={() => {
                    onClose();
                    onOpenSettings();
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted/80 rounded-xl transition-colors flex items-center gap-2.5 mb-1 cursor-pointer"
            >
                <div className="w-6 h-6 rounded-lg bg-muted text-muted-foreground flex items-center justify-center">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
                <span>Pengaturan Umum</span>
            </button>

            <div className="my-1 border-t border-border/60" />

            {/* Logout Button */}
            <button
                type="button"
                onClick={() => {
                    onClose();
                    onSignOut();
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
            >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
            </button>
        </div>
    );
};

export default UserProfileDropdown;
