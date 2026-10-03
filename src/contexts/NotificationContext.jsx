import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabaseClient';
import { 
    fetchUserNotifications, 
    markNotificationAsRead as apiMarkAsRead, 
    markAllNotificationsAsRead as apiMarkAllAsRead,
    deleteNotification as apiDeleteNotification,
    dismissUserNotification
} from '../utils/notificationService';

const NotificationContext = createContext({
    notifications: [],
    unreadCount: 0,
    loading: false,
    isOpen: false,
    setIsOpen: () => {},
    markAsRead: async () => {},
    markAllAsRead: async () => {},
    deleteNotificationItem: async () => {},
    refreshNotifications: async () => {}
});

export const NotificationProvider = ({ children }) => {
    const { user, userPurchases } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    // Ambil data notifikasi
    const loadNotifications = useCallback(async () => {
        if (!user?.id) {
            setNotifications([]);
            return;
        }

        setLoading(true);
        try {
            const data = await fetchUserNotifications(user.id, userPurchases);
            setNotifications(data);
        } catch (err) {
            console.warn('Gagal memuat notifikasi:', err);
        } finally {
            setLoading(false);
        }
    }, [user?.id, userPurchases]);

    useEffect(() => {
        loadNotifications();
    }, [loadNotifications]);

    // Listener Realtime Supabase untuk notifikasi baru
    useEffect(() => {
        if (!supabase || !user?.id) return;

        let channel = null;
        try {
            channel = supabase
                .channel(`user_notifications_${user.id}`)
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'notifications'
                    },
                    (payload) => {
                        const newNotif = payload.new;
                        // Periksa apakah notifikasi untuk user ini atau broadcast global
                        if (!newNotif.user_id || newNotif.user_id === user.id) {
                            // Cek apakah belum kedaluwarsa
                            if (!newNotif.expires_at || new Date(newNotif.expires_at) > new Date()) {
                                setNotifications((prev) => [
                                    { ...newNotif, is_read: false },
                                    ...prev.filter(n => n.id !== newNotif.id)
                                ]);
                            }
                        }
                    }
                )
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'orders',
                        filter: `user_id=eq.${user.id}`
                    },
                    () => {
                        loadNotifications();
                    }
                )
                .subscribe();
        } catch (err) {
            console.warn('Realtime channel notifications tidak dapat diinisialisasi:', err);
        }

        return () => {
            if (channel && supabase) {
                supabase.removeChannel(channel);
            }
        };
    }, [user?.id]);

    // Tandai satu notifikasi sudah dibaca
    const markAsRead = useCallback(async (notificationId) => {
        if (!user?.id) return;

        // Optimistic update
        setNotifications((prev) =>
            prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
        );

        try {
            await apiMarkAsRead(notificationId, user.id);
        } catch (err) {
            console.error('Gagal mark read notifikasi:', err);
        }
    }, [user?.id]);

    // Tandai semua notifikasi sudah dibaca
    const markAllAsRead = useCallback(async () => {
        if (!user?.id || notifications.length === 0) return;

        // Optimistic update
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

        try {
            await apiMarkAllAsRead(notifications, user.id);
        } catch (err) {
            console.error('Gagal mark all read notifikasi:', err);
        }
    }, [user?.id, notifications]);

    // Hapus / Dismiss notifikasi item (Bisa untuk notifikasi personal maupun broadcast)
    const deleteNotificationItem = useCallback(async (notificationId) => {
        // Optimistic remove
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

        try {
            await dismissUserNotification(notificationId, user?.id);
        } catch (err) {
            console.error('Gagal menutup notifikasi:', err);
        }
    }, [user?.id]);

    // Hitung jumlah belum dibaca
    const unreadCount = useMemo(() => {
        return notifications.filter((n) => !n.is_read).length;
    }, [notifications]);

    const value = {
        notifications,
        unreadCount,
        loading,
        isOpen,
        setIsOpen,
        markAsRead,
        markAllAsRead,
        deleteNotificationItem,
        refreshNotifications: loadNotifications
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications harus digunakan di dalam NotificationProvider');
    }
    return context;
};

export default NotificationContext;
