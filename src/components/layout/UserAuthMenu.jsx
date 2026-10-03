import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
    User, LogIn, LogOut, Crown, CheckCircle2, Shield, 
    ChevronDown, Palette, SlidersHorizontal, BookMarked, Sparkles, Receipt 
} from 'lucide-react';
import GeneralSettingsModal from '../ui/GeneralSettingsModal';
import UserBooksModal from '../profile/UserBooksModal';
import { UserOrdersModal } from '../orders/UserOrdersModal';
import { useLibrary } from '../../hooks/useLibrary';

const UserAuthMenu = () => {
    const { 
        user, 
        profile, 
        isPro, 
        isAdmin, 
        isSupabaseConfigured, 
        userPurchases, 
        hasBookAccess, 
        signInWithGoogle, 
        signOut, 
        isLoading 
    } = useAuth();
    
    const { books = [] } = useLibrary();
    const [isOpen, setIsOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isUserBooksOpen, setIsUserBooksOpen] = useState(false);
    const [isUserOrdersOpen, setIsUserOrdersOpen] = useState(false);
    const [imgError, setImgError] = useState(false);
    const menuRef = useRef(null);

    // Reset imgError if user changes
    useEffect(() => {
        setImgError(false);
    }, [user?.id, profile?.avatar_url]);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (isLoading) {
        return <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />;
    }

    if (!user) {
        return (
            <button
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-sm active:scale-95 cursor-pointer"
                title="Masuk dengan Google"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                </svg>
                <span>Masuk</span>
            </button>
        );
    }

    const displayName = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Santri';
    const rawAvatar = profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture;
    const avatarUrl = !imgError && rawAvatar ? rawAvatar : null;

    const accessibleBooksCount = isPro 
        ? books.length 
        : books.filter(b => hasBookAccess ? hasBookAccess(b.slug, b.isFree) : false).length;

    return (
        <>
            <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-1.5 p-1 rounded-full border border-border hover:border-primary/50 transition-all bg-card shadow-sm cursor-pointer"
                    title={displayName}
                >
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            crossOrigin="anonymous"
                            onError={() => setImgError(true)}
                            className="w-7 h-7 rounded-full object-cover border border-primary/20"
                        />
                    ) : (
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                            {displayName.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground mr-1" />
                </button>

                {/* Dropdown Menu */}
                {isOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-card border border-border shadow-xl z-50 p-2 text-foreground animate-in fade-in zoom-in-95">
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

                        {/* Status Akun */}
                        <div className="px-3 py-2 bg-muted/40 rounded-xl mb-2 text-xs">
                            <div className="flex items-center justify-between text-muted-foreground mb-1">
                                <span>Status Akses:</span>
                                <span className="font-bold text-foreground">
                                    {isPro ? 'Akses Penuh (VIP)' : 'Akses Standar'}
                                </span>
                            </div>
                        </div>

                        {/* Menu Kitab Saya & Status Sewa */}
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                setIsUserBooksOpen(true);
                            }}
                            className="w-full px-3 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-primary/10 rounded-xl transition-colors flex items-center justify-between group mb-1 border border-primary/20 bg-primary/5 cursor-pointer"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-6 h-6 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                                    <BookMarked className="w-3.5 h-3.5" />
                                </div>
                                <span className="font-bold">Kitab Saya & Status Sewa</span>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/20 text-primary font-extrabold">
                                {isPro ? 'VIP' : accessibleBooksCount}
                            </span>
                        </button>

                        {/* Menu Khusus Admin: Akses Sorogan Studio */}
                        {isAdmin && (
                            <Link
                                to="/studio"
                                onClick={() => setIsOpen(false)}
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
                            onClick={() => {
                                setIsOpen(false);
                                setIsUserOrdersOpen(true);
                            }}
                            className="w-full px-3 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-muted/80 rounded-xl transition-colors flex items-center justify-between group mb-1 border border-border/40 cursor-pointer"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                                    <Receipt className="w-3.5 h-3.5" />
                                </div>
                                <span>Riwayat Pesanan</span>
                            </div>
                        </button>

                        {/* Tombol Pengaturan Tema & Warna */}
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                setIsSettingsOpen(true);
                            }}
                            className="w-full px-3 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-muted/80 rounded-xl transition-colors flex items-center justify-between group mb-1 border border-border/40 cursor-pointer"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                </div>
                                <span>Pengaturan Umum</span>
                            </div>
                        </button>

                        {/* Logout Button */}
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                signOut();
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Keluar Akun</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Modal Pengaturan Tampilan & Warna */}
            <GeneralSettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <UserBooksModal isOpen={isUserBooksOpen} onClose={() => setIsUserBooksOpen(false)} />
            <UserOrdersModal isOpen={isUserOrdersOpen} onClose={() => setIsUserOrdersOpen(false)} user={user} />
        </>
    );
};

export default UserAuthMenu;
