/**
 * Sorogan App - Service Worker for PWA & Push Notifications
 */

const SW_VERSION = 'v1.0.3';

// Install event - langsung aktifkan service worker baru
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

// Activate event - ambil alih kontrol seluruh klien yang terbuka
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// Push event - mendengarkan pesan dari Push Service (FCM/APNs)
self.addEventListener('push', (event) => {
    let payload = {
        title: 'Sorogan App',
        message: 'Ada pemberitahuan baru di akun santri Anda.',
        url: '/',
        icon: '/ICONS/icon_push.png',
        badge: '/ICONS/badge_push.png',
        tag: 'sorogan-notification'
    };

    if (event.data) {
        try {
            const json = event.data.json();
            payload = { ...payload, ...json };
        } catch (err) {
            payload.message = event.data.text() || payload.message;
        }
    }

    // Pastikan icon menggunakan format raster PNG (bukan SVG) karena Android & Windows notification manager menolak SVG
    let iconUrl = payload.icon || '/ICONS/icon_push.png';
    let badgeUrl = payload.badge || '/ICONS/badge_push.png';
    if (typeof iconUrl === 'string' && iconUrl.endsWith('.svg')) {
        iconUrl = iconUrl.replace(/\.svg$/, '.png');
    }
    if (typeof badgeUrl === 'string' && badgeUrl.endsWith('.svg')) {
        badgeUrl = badgeUrl.replace(/\.svg$/, '.png');
    }

    const title = payload.title || 'Sorogan App';
    const notificationOptions = {
        body: payload.message || payload.body || '',
        icon: iconUrl,
        badge: badgeUrl,
        tag: payload.tag || 'sorogan-notif-' + Date.now(),
        data: {
            url: payload.url || payload.link || '/'
        },
        vibrate: [200, 100, 200],
        requireInteraction: false
    };

    event.waitUntil(
        self.registration.showNotification(title, notificationOptions).catch((err) => {
            console.warn('[SW] showNotification gagal dengan opsi lengkap, mencoba fallback dasar:', err);
            // Fallback jika icon/badge ditolak oleh sistem operasi perangkat
            return self.registration.showNotification(title, {
                body: notificationOptions.body,
                data: notificationOptions.data
            });
        })
    );
});

// Notification click event - buka aplikasi atau arahkan ke URL terkait saat notifikasi diklik
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const targetUrl = (event.notification.data && event.notification.data.url) 
        ? event.notification.data.url 
        : '/';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
            // Jika ada tab yang sudah terbuka, fokuskan tab tersebut
            for (let i = 0; i < windowClients.length; i++) {
                const client = windowClients[i];
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    client.navigate(targetUrl);
                    return client.focus();
                }
            }
            // Jika belum ada tab yang terbuka, buka tab baru
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});

// Push subscription change - tangani pembaruan token otomatis oleh browser
self.addEventListener('pushsubscriptionchange', (event) => {
    // Browser memperbarui subscription di latar belakang
    console.log('[SW] Push subscription expired/changed');
});
