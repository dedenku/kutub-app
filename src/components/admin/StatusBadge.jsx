import React from 'react';
import { 
    CheckCircle2, 
    Clock, 
    XCircle, 
    AlertTriangle, 
    ShieldAlert, 
    Crown, 
    BookOpen,
    Gift,
    Sparkles
} from 'lucide-react';
import { getAccessMeta } from '../../utils/accessMeta';

/**
 * StatusBadge Komponen Terstandarisasi
 * Digunakan untuk menampilkan badge tipe akses (Beli/Sewa/Hibah/VIP) & status masa aktif secara konsisten.
 */
export const StatusBadge = ({ item, variant = 'status', className = '' }) => {
    if (!item) return null;

    const meta = getAccessMeta(item);

    // Varian Tipe Akses
    if (variant === 'type') {
        const typeStyles = {
            buy: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
            rent: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
            gift: 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20',
            lifetime: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20'
        }[meta.typeKey] || 'bg-muted text-muted-foreground border-border';

        const TypeIcon = {
            buy: CheckCircle2,
            rent: Clock,
            gift: Gift,
            lifetime: Sparkles
        }[meta.typeKey] || BookOpen;

        return (
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${typeStyles} ${className}`}>
                <TypeIcon size={12} className="shrink-0" />
                <span>{meta.typeLabel}</span>
            </span>
        );
    }

    // Varian Status Masa Berlaku
    const toneStyles = {
        success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
        warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
        danger: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
        muted: 'bg-muted text-muted-foreground border-border/80',
        indigo: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20'
    }[meta.tone] || 'bg-muted text-muted-foreground border-border';

    const StatusIcon = {
        active: meta.hasEnd ? Clock : CheckCircle2,
        expiring_soon: AlertTriangle,
        expired: XCircle,
        revoked: ShieldAlert
    }[meta.statusKey] || Clock;

    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${toneStyles} ${className}`}>
            <StatusIcon size={12} className="shrink-0" />
            <span>{meta.statusLabel}</span>
        </span>
    );
};

/**
 * VIPBadge Khusus Langganan Perpustakaan VIP
 */
export const VIPBadge = ({ isPro, proExpiresAt, className = '' }) => {
    if (!isPro) {
        return (
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-muted/60 text-muted-foreground border border-border/60 ${className}`}>
                <span>Reguler</span>
            </span>
        );
    }

    const hasEnd = Boolean(proExpiresAt);
    const now = new Date();
    const isExpired = hasEnd && new Date(proExpiresAt) <= now;

    if (isExpired) {
        return (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20 ${className}`}>
                <XCircle size={11} />
                <span>VIP Habis</span>
            </span>
        );
    }

    if (!hasEnd) {
        return (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 ${className}`}>
                <Crown size={11} />
                <span>VIP Permanen</span>
            </span>
        );
    }

    const diffMs = new Date(proExpiresAt) - now;
    const remDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    return (
        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 ${className}`}>
            <Crown size={11} />
            <span>VIP Aktif ({remDays}h)</span>
        </span>
    );
};

export default StatusBadge;
