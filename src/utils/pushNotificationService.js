import { supabase } from '../lib/supabaseClient';

// VAPID Public Key standar untuk Web Push (dapat dikonfigurasi via env VITE_VAPID_PUBLIC_KEY)
export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || 'BLrO_u-0mitUqDTEgGSEaYW_wDYqknCf688SkLJIG9iaI-kRTRRVs4IDp0Zxy12FohGfq_Qq5uDUfvw3yZiKFys';

/**
 * Konversi URL-safe base64 ke Uint8Array (standar Web Push ApplicationServerKey)
 */
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

/**
 * Periksa apakah browser saat ini mendukung Service Worker dan Web Push API
 */
export const isPushNotificationSupported = () => {
    return (
        typeof window !== 'undefined' &&
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window
    );
};

/**
 * Cek status izin notifikasi sistem saat ini
 * @returns {'granted' | 'denied' | 'default' | 'unsupported'}
 */
export const getPushPermissionState = () => {
    if (!isPushNotificationSupported()) return 'unsupported';
    return Notification.permission;
};

/**
 * Daftarkan Service Worker (/sw.js)
 */
export const registerServiceWorker = async () => {
    if (!isPushNotificationSupported()) return null;

    try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
            scope: '/'
        });
        return registration;
    } catch (err) {
        console.error('Gagal mendaftarkan Service Worker:', err);
        return null;
    }
};

/**
 * Cek apakah perangkat ini sudah memiliki langganan push aktif
 */
export const getExistingPushSubscription = async () => {
    if (!isPushNotificationSupported()) return null;

    try {
        const registration = await navigator.serviceWorker.ready;
        return await registration.pushManager.getSubscription();
    } catch (err) {
        console.warn('Gagal membaca langganan push perangkat:', err);
        return null;
    }
};

/**
 * Berlangganan Web Push Notification (Minta Izin & Simpan ke Supabase)
 * @param {string|null} userId - ID Santri (opsional jika belum login)
 */
export const subscribeToPushNotification = async (userId = null) => {
    if (!isPushNotificationSupported()) {
        throw new Error('Browser atau perangkat ini belum mendukung Web Push Notification.');
    }

    // 1. Minta izin ke pengguna (Pop-up browser)
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
        throw new Error(
            permission === 'denied'
                ? 'Izin notifikasi diblokir oleh browser. Harap izinkan notifikasi di pengaturan situs.'
                : 'Izin notifikasi belum diberikan.'
        );
    }

    // 2. Pastikan Service Worker siap
    let registration = await registerServiceWorker();
    if (!registration) {
        registration = await navigator.serviceWorker.ready;
    }

    // 3. Daftarkan langganan ke PushManager menggunakan VAPID Public Key
    const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey
    });

    // 4. Ekstrak p256dh dan auth key
    const rawP256dh = subscription.getKey('p256dh');
    const rawAuth = subscription.getKey('auth');

    const p256dh = rawP256dh
        ? btoa(String.fromCharCode.apply(null, new Uint8Array(rawP256dh)))
        : '';
    const auth = rawAuth
        ? btoa(String.fromCharCode.apply(null, new Uint8Array(rawAuth)))
        : '';

    // 5. Simpan / perbarui ke tabel push_subscriptions di Supabase
    if (supabase) {
        try {
            const { error } = await supabase
                .from('push_subscriptions')
                .upsert(
                    {
                        user_id: userId || null,
                        endpoint: subscription.endpoint,
                        p256dh,
                        auth,
                        user_agent: navigator.userAgent,
                        updated_at: new Date().toISOString()
                    },
                    { onConflict: 'endpoint' }
                );

            if (error) {
                console.warn('Gagal menyimpan push subscription ke Supabase:', error.message);
            }
        } catch (dbErr) {
            console.warn('Exception saat simpan push subscription:', dbErr);
        }
    }

    return {
        success: true,
        subscription
    };
};

/**
 * Batalkan langganan Web Push Notification di perangkat ini
 * @param {string|null} userId
 */
export const unsubscribeFromPushNotification = async (userId = null) => {
    if (!isPushNotificationSupported()) return false;

    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
            const endpoint = subscription.endpoint;
            await subscription.unsubscribe();

            // Hapus dari Supabase
            if (supabase && endpoint) {
                await supabase
                    .from('push_subscriptions')
                    .delete()
                    .eq('endpoint', endpoint);
            }
            return true;
        }
        return false;
    } catch (err) {
        console.error('Gagal membatalkan langganan push:', err);
        return false;
    }
};

/**
 * Kirim Push Notification ke santri melalui Cloudflare Pages Function (/api/send-push)
 */
export const sendWebPushNotification = async ({
    title,
    message,
    link = '/',
    targetType = 'all',
    targetUserIds = [],
    icon = '/ICONS/icon_push.png',
    badge = '/ICONS/badge_push.png'
}) => {
    try {
        // Pastikan URL selalu merujuk ke PNG raster
        const safeIcon = (typeof icon === 'string' && icon.endsWith('.svg'))
            ? icon.replace(/\.svg$/, '.png')
            : (icon || '/ICONS/icon_push.png');
        const safeBadge = (typeof badge === 'string' && badge.endsWith('.svg'))
            ? badge.replace(/\.svg$/, '.png')
            : (badge || '/ICONS/badge_push.png');

        const response = await fetch('/api/send-push', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                message,
                link,
                targetType,
                targetUserIds,
                icon: safeIcon,
                badge: safeBadge
            })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}: Gagal memanggil push dispatcher`);
        }

        return await response.json();
    } catch (err) {
        console.warn('Peringatan saat mengirim web push notification:', err.message);
        return { success: false, error: err.message };
    }
};
