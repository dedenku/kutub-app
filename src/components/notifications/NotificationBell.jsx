import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Bell, 
    CheckCheck, 
    CreditCard, 
    Clock, 
    Megaphone, 
    Sparkles, 
    AlertTriangle, 
    Info, 
    Trash2, 
    ExternalLink,
    X,
    BellRing
} from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';
import { UserOrdersModal } from '../orders/UserOrdersModal';
import { 
    isPushNotificationSupported, 
    getPushPermissionState, 
    subscribeToPushNotification 
} from '../../utils/pushNotificationService';

// Helper format waktu relatif ramah Indonesia
const formatRelativeTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} mnt lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays === 1) return 'Kemarin';
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

// Ikon dan gaya warna berdasarkan jenis notifikasi
const getNotifMeta = (type) => {
    switch (type) {
        case 'transaction':
            return {
                icon: CreditCard,
                color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
                badgeText: 'Transaksi'
            };
        case 'expiry':
            return {
                icon: Clock,
                color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
                badgeText: 'Sisa Waktu'
            };
        case 'broadcast':
            return {
                icon: Megaphone,
                color: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
                badgeText: 'Pengumuman'
            };
        case 'promo':
            return {
                icon: Sparkles,
                color: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
                badgeText: 'Promo'
            };
        case 'warning':
            return {
                icon: AlertTriangle,
                color: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
                badgeText: 'Penting'
            };
        default:
            return {
                icon: Info,
                color: 'text-primary bg-primary/10 border-primary/20',
                badgeText: 'Info'
            };
    }
};

export const NotificationBell = () => {
    const { user } = useAuth();
    const { 
        notifications, 
        unreadCount, 
        loading, 
        markAsRead, 
        markAllAsRead, 
        deleteNotificationItem 
    } = useNotifications();

    const [isOpen, setIsOpen] = useState(false);
    const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
    const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'transaction' | 'expiry' | 'broadcast'
    const [pushPermission, setPushPermission] = useState(() => getPushPermissionState());
    const [subscribingPush, setSubscribingPush] = useState(false);
    const [pushFeedback, setPushFeedback] = useState('');
    const bellRef = useRef(null);
    const navigate = useNavigate();

    const handleEnablePush = async () => {
        setSubscribingPush(true);
        try {
            const res = await subscribeToPushNotification(user?.id);
            if (res.success) {
                setPushPermission('granted');
                setPushFeedback('Notifikasi push berhasil diaktifkan! 🎉');
                setTimeout(() => setPushFeedback(''), 4000);
            }
        } catch (err) {
            setPushFeedback(err.message || 'Gagal mengaktifkan');
            setTimeout(() => setPushFeedback(''), 4000);
        } finally {
            setSubscribingPush(false);
        }
    };

    // Tutup dropdown saat klik di luar
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (bellRef.current && !bellRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Filter list notifikasi
    const filteredNotifications = notifications.filter(n => {
        if (activeFilter === 'unread') return !n.is_read;
        if (activeFilter === 'transaction') return n.type === 'transaction';
        if (activeFilter === 'expiry') return n.type === 'expiry';
        if (activeFilter === 'broadcast') return n.type === 'broadcast' || n.type === 'promo';
        return true;
    });

    if (!user) return null;

    const handleItemClick = (notif) => {
        if (!notif.is_read) {
            markAsRead(notif.id);
        }
        setIsOpen(false);
        if (notif.type === 'transaction') {
            setIsOrdersModalOpen(true);
        } else if (notif.link && notif.link !== '/profil') {
            navigate(notif.link);
        }
    };

    return (
        <div className="relative" ref={bellRef}>
            {/* Tombol Lonceng */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`relative p-2 rounded-full border transition-all cursor-pointer flex items-center justify-center ${
                    isOpen 
                        ? 'bg-primary/10 border-primary/40 text-primary' 
                        : 'border-border/80 hover:border-primary/40 text-muted-foreground hover:text-foreground bg-card shadow-xs'
                }`}
                title="Notifikasi"
                aria-label="Lihat Notifikasi"
                aria-expanded={isOpen}
            >
                <Bell className="w-4 h-4" />
                
                {/* Badge Unread Count */}
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-extrabold text-white ring-2 ring-background animate-in zoom-in">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Notifikasi */}
            {isOpen && (
                <div className="absolute right-0 sm:right-auto sm:-left-36 md:right-0 md:left-auto mt-2 w-[calc(100vw-2rem)] sm:w-88 md:w-96 rounded-2xl bg-card border border-border shadow-2xl z-50 overflow-hidden text-foreground animate-in fade-in zoom-in-95 duration-150">
                    
                    {/* Header Dropdown */}
                    <div className="p-3.5 border-b border-border/80 bg-muted/30 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">Notifikasi</span>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-extrabold border border-rose-500/20">
                                    {unreadCount} baru
                                </span>
                            )}
                        </div>

                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={markAllAsRead}
                                className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                                title="Tandai semua sudah dibaca"
                            >
                                <CheckCheck className="w-3.5 h-3.5" />
                                <span>Tandai Semua Dibaca</span>
                            </button>
                        )}
                    </div>

                    {/* Push Notification Enablement Banner */}
                    {pushPermission === 'default' && isPushNotificationSupported() && (
                        <div className="p-3 bg-primary/10 border-b border-primary/20 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2">
                                <BellRing className="w-4 h-4 text-primary shrink-0" />
                                <div className="text-[11px] leading-tight">
                                    <strong className="text-foreground block font-bold">Aktifkan Notifikasi HP/Layar</strong>
                                    <span className="text-muted-foreground">Info transaksi & sisa waktu muncul di layar Anda.</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleEnablePush}
                                disabled={subscribingPush}
                                className="px-2.5 py-1 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[10px] shrink-0 cursor-pointer shadow-xs transition disabled:opacity-50"
                            >
                                {subscribingPush ? 'Memproses...' : 'Aktifkan'}
                            </button>
                        </div>
                    )}

                    {pushFeedback && (
                        <div className="px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border-b border-emerald-500/20 text-center">
                            {pushFeedback}
                        </div>
                    )}

                    {/* Filter Tabs Mini */}
                    <div className="flex items-center gap-1 p-2 border-b border-border/60 bg-card overflow-x-auto no-scrollbar text-xs">
                        {[
                            { id: 'all', label: 'Semua' },
                            { id: 'unread', label: `Belum Dibaca ${unreadCount > 0 ? `(${unreadCount})` : ''}` },
                            { id: 'transaction', label: 'Transaksi' },
                            { id: 'expiry', label: 'Sisa Waktu' },
                            { id: 'broadcast', label: 'Pengumuman' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveFilter(tab.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap cursor-pointer ${
                                    activeFilter === tab.id
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* List Notifikasi */}
                    <div className="max-h-84 overflow-y-auto divide-y divide-border/40">
                        {loading && notifications.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground">
                                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                                <span>Memuat notifikasi...</span>
                            </div>
                        ) : filteredNotifications.length === 0 ? (
                            <div className="p-8 text-center">
                                <div className="w-10 h-10 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto mb-2">
                                    <Bell className="w-5 h-5 opacity-40" />
                                </div>
                                <p className="text-xs font-semibold text-foreground">Tidak ada notifikasi</p>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {activeFilter === 'unread' 
                                        ? 'Semua notifikasi sudah Anda baca.' 
                                        : 'Belum ada pesan atau pembaruan baru.'}
                                </p>
                            </div>
                        ) : (
                            filteredNotifications.map((notif) => {
                                const meta = getNotifMeta(notif.type);
                                const IconComp = meta.icon;
                                const isBroadcast = !notif.user_id || notif.type === 'broadcast' || notif.type === 'promo';
                                const canClose = notif.metadata?.can_close !== false;

                                return (
                                    <div
                                        key={notif.id}
                                        onClick={() => handleItemClick(notif)}
                                        className={`group relative p-3 transition flex items-start gap-3 cursor-pointer ${
                                            !notif.is_read 
                                                ? 'bg-primary/5 hover:bg-primary/10' 
                                                : 'hover:bg-muted/50'
                                        }`}
                                    >
                                        {/* Ikon Kategori */}
                                        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 shadow-xs ${meta.color}`}>
                                            <IconComp className="w-4 h-4" />
                                        </div>

                                        {/* Konten Notifikasi */}
                                        <div className="flex-1 min-w-0 pr-4">
                                            <div className="flex items-center gap-1.5 mb-0.5">
                                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${meta.color}`}>
                                                    {meta.badgeText}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground">
                                                    • {formatRelativeTime(notif.created_at)}
                                                </span>
                                                {!notif.is_read && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 ml-auto shrink-0" />
                                                )}
                                            </div>

                                            <h4 className={`text-xs font-bold leading-snug truncate ${!notif.is_read ? 'text-foreground' : 'text-foreground/80'}`}>
                                                {notif.title}
                                            </h4>

                                            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                                                {notif.message}
                                            </p>

                                            {notif.link && (
                                                <div className="mt-1.5 flex items-center gap-1 text-[10px] text-primary font-semibold group-hover:underline">
                                                    <span>Lihat detail</span>
                                                    <ExternalLink className="w-2.5 h-2.5" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Tombol Tutup / Dismiss (X) */}
                                        {canClose && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    deleteNotificationItem(notif.id);
                                                }}
                                                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-muted transition cursor-pointer"
                                                title="Tutup notifikasi ini"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Footer Info */}
                    <div className="p-2 border-t border-border/80 bg-muted/20 text-center">
                        <p className="text-[10px] text-muted-foreground">
                            Notifikasi kedaluwarsa otomatis dibersihkan secara berkala.
                        </p>
                    </div>
                </div>
            )}

            {/* Modal Riwayat Pesanan jika notifikasi transaksi diklik */}
            <UserOrdersModal 
                isOpen={isOrdersModalOpen}
                onClose={() => setIsOrdersModalOpen(false)}
                user={user}
            />
        </div>
    );
};

export default NotificationBell;
