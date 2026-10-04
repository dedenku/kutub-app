import React, { useState } from 'react';

/**
 * UserAvatarWithCrown
 * Komponen foto profil dengan outline / frame dinamis eksklusif:
 * - VIP Sewa (berwaktu): Frame Golden Glow bercahaya emas hangat
 * - VIP Permanen (selamanya): Frame Amethyst Glow bercahaya ungu royal mewah
 * - Non-VIP: Frame netral standar
 * Avatar tetap 100% bersih dan proporsional tanpa ikon yang menutupi foto.
 */
export const UserAvatarWithCrown = ({
    avatarUrl = null,
    displayName = 'Santri',
    isPro = false,
    proExpiresAt = null,
    size = 'sm', // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
    showTooltip = true,
    showPhoneAlert = false,
    className = ''
}) => {
    const [imgError, setImgError] = useState(false);

    // Hitung status VIP
    const now = new Date();
    const isVipActive = Boolean(
        isPro && (!proExpiresAt || new Date(proExpiresAt) > now)
    );
    const isVipPermanent = Boolean(isVipActive && !proExpiresAt);
    const isVipRental = Boolean(isVipActive && proExpiresAt);

    let remainingDays = 0;
    if (isVipRental) {
        const diffMs = new Date(proExpiresAt) - now;
        remainingDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    // Keterangan Tooltip
    let tooltipText = displayName;
    if (showTooltip) {
        if (isVipPermanent) {
            tooltipText = `${displayName} • VIP Permanen Amethyst (Akses Selamanya)`;
        } else if (isVipRental) {
            tooltipText = `${displayName} • VIP Sewa Golden Glow (Sisa ${remainingDays} hari)`;
        }
    }

    // Konfigurasi Ukuran Avatar
    const sizeConfig = {
        xs: 'w-6 h-6 text-[10px]',
        sm: 'w-7 h-7 text-xs',
        md: 'w-9 h-9 sm:w-10 sm:h-10 text-sm font-bold',
        lg: 'w-16 h-16 text-2xl font-black rounded-2xl',
        xl: 'w-20 h-20 text-3xl font-black rounded-3xl'
    };

    const currentAvatarSize = sizeConfig[size] || sizeConfig.sm;

    // Outline / Frame Style sesuai status VIP:
    // VIP Permanen = Ungu Amethyst Glow
    // VIP Sewa = Golden Glow
    // Regular = Normal border
    let outlineClass = 'border border-primary/20';
    if (isVipPermanent) {
        outlineClass = 'ring-2 ring-purple-500 dark:ring-purple-400 ring-offset-1 ring-offset-background shadow-[0_0_12px_rgba(168,85,247,0.5)]';
    } else if (isVipRental) {
        outlineClass = 'ring-2 ring-amber-400 dark:ring-amber-300 ring-offset-1 ring-offset-background shadow-[0_0_10px_rgba(251,191,36,0.45)]';
    }

    const initial = (displayName || 'S').trim().charAt(0).toUpperCase();
    const isBoxy = size === 'lg' || size === 'xl';
    const roundedClass = isBoxy ? 'rounded-2xl' : 'rounded-full';

    return (
        <div 
            className={`relative inline-flex shrink-0 ${className}`} 
            title={tooltipText}
        >
            {/* Foto Profil / Inisial dengan Frame Berwarna */}
            {avatarUrl && !imgError ? (
                <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    onError={() => setImgError(true)}
                    className={`${currentAvatarSize} ${roundedClass} object-cover ${outlineClass} transition-all duration-200`}
                />
            ) : (
                <div 
                    className={`${currentAvatarSize} ${roundedClass} flex items-center justify-center font-bold ${
                        isVipPermanent
                            ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                            : isVipRental
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'bg-primary/10 text-primary'
                    } ${outlineClass} transition-all duration-200`}
                >
                    <span>{initial}</span>
                </div>
            )}

            {/* Dot Pengingat WhatsApp di Pojok Kanan Atas jika dibutuhkan */}
            {showPhoneAlert && (
                <span 
                    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-background animate-pulse z-20"
                    title="Nomor WhatsApp belum dilengkapi"
                />
            )}
        </div>
    );
};

export default UserAvatarWithCrown;
