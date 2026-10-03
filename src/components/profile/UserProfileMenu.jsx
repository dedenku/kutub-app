import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLibrary } from '../../hooks/useLibrary';
import { ChevronDown } from 'lucide-react';

import UserProfileDropdown from './UserProfileDropdown';
import UserProfileModal from './UserProfileModal';
import UserBooksModal from './UserBooksModal';
import { UserOrdersModal } from '../orders/UserOrdersModal';
import GeneralSettingsModal from '../ui/GeneralSettingsModal';

export const UserProfileMenu = () => {
    const { 
        user, 
        profile, 
        isPro, 
        isAdmin, 
        hasBookAccess, 
        signInWithGoogle, 
        signOut, 
        isLoading 
    } = useAuth();
    
    const { books = [] } = useLibrary();

    // State dropdown & modal
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isBooksModalOpen, setIsBooksModalOpen] = useState(false);
    const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    
    const [imgError, setImgError] = useState(false);
    const menuRef = useRef(null);

    // Reset error gambar saat user berubah
    useEffect(() => {
        setImgError(false);
    }, [user?.id, profile?.avatar_url]);

    // Handle outside click dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Loading Skeleton
    if (isLoading) {
        return <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />;
    }

    // Unauthenticated State (Tombol Masuk)
    if (!user) {
        return (
            <button
                type="button"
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

    const hasPhoneNumber = Boolean(profile?.phone_number && String(profile.phone_number).trim().length > 0);

    return (
        <>
            <div className="relative" ref={menuRef}>
                {/* Trigger Button Avatar */}
                <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center gap-1.5 p-1 rounded-full border border-border hover:border-primary/50 transition-all bg-card shadow-xs cursor-pointer relative"
                    title={displayName}
                    aria-expanded={isDropdownOpen}
                >
                    <div className="relative">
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

                        {/* Dot Notifikasi jika No. WA belum diisi */}
                        {!hasPhoneNumber && (
                            <span 
                                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-500 rounded-full ring-2 ring-background animate-pulse"
                                title="Nomor WhatsApp belum dilengkapi"
                            />
                        )}
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground mr-1" />
                </button>

                {/* Dropdown Menu Modular */}
                <UserProfileDropdown
                    isOpen={isDropdownOpen}
                    onClose={() => setIsDropdownOpen(false)}
                    user={user}
                    profile={profile}
                    isPro={isPro}
                    isAdmin={isAdmin}
                    hasPhoneNumber={hasPhoneNumber}
                    accessibleBooksCount={accessibleBooksCount}
                    onOpenProfile={() => setIsProfileModalOpen(true)}
                    onOpenBooks={() => setIsBooksModalOpen(true)}
                    onOpenOrders={() => setIsOrdersModalOpen(true)}
                    onOpenSettings={() => setIsSettingsModalOpen(true)}
                    onSignOut={signOut}
                />
            </div>

            {/* Modal-modal Modular Terkait Profil & Pengaturan */}
            <UserProfileModal 
                isOpen={isProfileModalOpen} 
                onClose={() => setIsProfileModalOpen(false)} 
            />

            <UserBooksModal 
                isOpen={isBooksModalOpen} 
                onClose={() => setIsBooksModalOpen(false)} 
            />

            <UserOrdersModal 
                isOpen={isOrdersModalOpen} 
                onClose={() => setIsOrdersModalOpen(false)} 
                user={user} 
            />

            <GeneralSettingsModal 
                isOpen={isSettingsModalOpen} 
                onClose={() => setIsSettingsModalOpen(false)} 
            />
        </>
    );
};

export default UserProfileMenu;
