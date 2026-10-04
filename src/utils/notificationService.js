import { supabase } from '../lib/supabaseClient';
import { formatBookTitleLatin } from './accessMeta';

/**
 * Service Pengelola Notifikasi In-App & Broadcast Santri
 * Mendukung:
 * 1. Info Transaksi & Aktivasi
 * 2. Peringatan Sisa Waktu Sewa (Auto-detected & Database)
 * 3. Pesan Broadcast Admin (dengan batasan masa kedaluwarsa / expires_at)
 * 4. Tracking Status Baca (notification_reads)
 */

// Local storage fallback key jika migration database belum dijalankan
const LOCAL_READS_KEY = 'kutub_notification_reads';
const LOCAL_DISMISSED_PREFIX = 'kutub_notification_dismissed_';

export const getLocalDismissedIds = (userId = null) => {
    try {
        const key = LOCAL_DISMISSED_PREFIX + (userId || 'guest');
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

export const addLocalDismissedId = (id, userId = null) => {
    try {
        const key = LOCAL_DISMISSED_PREFIX + (userId || 'guest');
        const dismissed = getLocalDismissedIds(userId);
        if (!dismissed.includes(id)) {
            dismissed.push(id);
            localStorage.setItem(key, JSON.stringify(dismissed));
        }
    } catch {
        // ignore
    }
};

export const dismissUserNotification = async (notificationId, userId = null) => {
    addLocalDismissedId(notificationId, userId);

    if (supabase && userId && !String(notificationId).startsWith('virt-') && !String(notificationId).startsWith('order-')) {
        try {
            // Jika notifikasi personal milik user sendiri, hapus dari database
            await supabase
                .from('notifications')
                .delete()
                .eq('id', notificationId)
                .eq('user_id', userId);
        } catch (_) {}

        try {
            // Tandai sudah dibaca di notification_reads
            await supabase
                .from('notification_reads')
                .upsert({ notification_id: notificationId, user_id: userId, read_at: new Date().toISOString() }, { onConflict: 'notification_id,user_id' });
        } catch (_) {}
    }
};

const getLocalReadIds = () => {
    try {
        const stored = localStorage.getItem(LOCAL_READS_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

const addLocalReadId = (id) => {
    try {
        const reads = getLocalReadIds();
        if (!reads.includes(id)) {
            reads.push(id);
            localStorage.setItem(LOCAL_READS_KEY, JSON.stringify(reads));
        }
    } catch {
        // ignore
    }
};

/**
 * Ambil daftar notifikasi untuk user (gabungan notifikasi personal + broadcast + deteksi sisa waktu sewa)
 */
export const fetchUserNotifications = async (userId, userPurchases = []) => {
    let dbNotifications = [];
    let readNotifIds = new Set(getLocalReadIds());

    if (supabase && userId) {
        try {
            const nowIso = new Date().toISOString();

            // 1. Ambil notifikasi dari Supabase
            const { data, error } = await supabase
                .from('notifications')
                .select('*')
                .or(`user_id.eq.${userId},user_id.is.null`)
                .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
                .order('created_at', { ascending: false })
                .limit(40);

            if (!error && Array.isArray(data)) {
                dbNotifications = data;
            }

            // 2. Ambil status baca
            const { data: readsData, error: readsErr } = await supabase
                .from('notification_reads')
                .select('notification_id')
                .eq('user_id', userId);

            if (!readsErr && Array.isArray(readsData)) {
                readsData.forEach(r => readNotifIds.add(r.notification_id));
            }

            // 2b. Ambil data pesanan langsung dari tabel orders agar notifikasi transaksi selalu 100% muncul
            try {
                const { data: userOrders, error: ordersErr } = await supabase
                    .from('orders')
                    .select('id, order_number, book_slug, order_type, amount, status, admin_note, created_at, updated_at, confirmed_at')
                    .eq('user_id', userId)
                    .order('created_at', { ascending: false })
                    .limit(20);

                if (!ordersErr && Array.isArray(userOrders)) {
                    userOrders.forEach(ord => {
                        const bookName = formatBookTitleLatin ? formatBookTitleLatin(ord.book_slug) : (ord.book_slug || 'Akses Kitab');
                        const isVip = ord.order_type === 'vip' || ord.book_slug === 'all-books-vip';
                        const itemName = isVip ? 'Akses VIP Seluruh Kitab' : bookName;

                        if (ord.status === 'pending') {
                            const alreadyInDb = dbNotifications.some(n => 
                                (n.metadata?.order_id === ord.id || n.metadata?.order_number === ord.order_number) &&
                                (n.metadata?.status === 'pending' || n.title.toLowerCase().includes('menunggu'))
                            );
                            if (!alreadyInDb) {
                                dbNotifications.push({
                                    id: `order-pending-${ord.id}`,
                                    user_id: userId,
                                    title: 'Menunggu Konfirmasi Pembayaran',
                                    message: `Pesanan #${ord.order_number} (${itemName}) berhasil dibuat. Silakan transfer dan kirim bukti pembayaran via WhatsApp. Menunggu verifikasi admin.`,
                                    type: 'transaction',
                                    link: '/profil',
                                    metadata: { order_id: ord.id, order_number: ord.order_number, status: 'pending' },
                                    created_at: ord.created_at,
                                    is_virtual: true
                                });
                            }
                        } else if (ord.status === 'confirmed') {
                            const alreadyInDb = dbNotifications.some(n => 
                                (n.metadata?.order_id === ord.id || n.metadata?.order_number === ord.order_number) &&
                                (n.title.toLowerCase().includes('berhasil') || n.title.toLowerCase().includes('dikonfirmasi'))
                            );
                            if (!alreadyInDb) {
                                dbNotifications.push({
                                    id: `order-confirmed-${ord.id}`,
                                    user_id: userId,
                                    title: 'Transaksi Berhasil! Pembayaran Dikonfirmasi 🎉',
                                    message: `Alhamdulillah! Pesanan #${ord.order_number} (${itemName}) telah dikonfirmasi oleh Admin. Hak akses kitab Anda sudah aktif!`,
                                    type: 'transaction',
                                    link: '/profil',
                                    metadata: { order_id: ord.id, order_number: ord.order_number, status: 'confirmed' },
                                    created_at: ord.confirmed_at || ord.updated_at || ord.created_at,
                                    is_virtual: true
                                });
                            }
                        } else if (ord.status === 'rejected') {
                            const alreadyInDb = dbNotifications.some(n => 
                                (n.metadata?.order_id === ord.id || n.metadata?.order_number === ord.order_number) &&
                                (n.title.toLowerCase().includes('ditolak') || n.title.toLowerCase().includes('dibatalkan'))
                            );
                            if (!alreadyInDb) {
                                dbNotifications.push({
                                    id: `order-rejected-${ord.id}`,
                                    user_id: userId,
                                    title: 'Pesanan Dibatalkan / Ditolak',
                                    message: `Pesanan #${ord.order_number} (${itemName}) tidak dapat diproses: ${ord.admin_note || 'Bukti pembayaran tidak sesuai'}.`,
                                    type: 'transaction',
                                    link: '/profil',
                                    metadata: { order_id: ord.id, order_number: ord.order_number, status: 'rejected' },
                                    created_at: ord.updated_at || ord.created_at,
                                    is_virtual: true
                                });
                            }
                        }
                    });
                }
            } catch (ordErr) {
                console.warn('Gagal membaca data pesanan untuk notifikasi transaksi:', ordErr.message);
            }
        } catch (err) {
            console.warn('Tabel notifications belum terpasang di Supabase atau offline:', err.message);
        }
    }

    // 3. Deteksi otomatis sisa waktu sewa kitab (Virtual Expiry Alerts)
    // Jika ada kitab sewa yang tersisa <= 3 hari dan belum berakhir, buat notifikasi virtual
    const virtualExpiryNotifs = [];
    if (Array.isArray(userPurchases) && userPurchases.length > 0) {
        const now = new Date();
        userPurchases.forEach(p => {
            if (p.rental_plan === 'rent' && p.expires_at) {
                const expDate = new Date(p.expires_at);
                const diffTime = expDate - now;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays > 0 && diffDays <= 3) {
                    const virtualId = `virt-expiry-${p.book_slug}-${expDate.toISOString().split('T')[0]}`;
                    const bookTitle = formatBookTitleLatin ? formatBookTitleLatin(p.book_slug) : p.book_slug;
                    const dateFormatted = expDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

                    virtualExpiryNotifs.push({
                        id: virtualId,
                        user_id: userId,
                        title: diffDays === 1 ? 'Masa Sewa Berakhir Besok!' : `Sisa Masa Sewa: ${diffDays} Hari`,
                        message: `Masa sewa kitab ${bookTitle} Anda akan berakhir pada ${dateFormatted}. Segera perpanjang agar akses kitab tidak terputus.`,
                        type: 'expiry',
                        link: '/katalog',
                        created_at: new Date(expDate.getTime() - (3 * 24 * 60 * 60 * 1000)).toISOString(),
                        is_virtual: true
                    });
                }
            }
        });
    }

    // Gabungkan notifikasi DB dan notifikasi masa sewa
    const combined = [...virtualExpiryNotifs, ...dbNotifications];

    // Petakan status is_read dan filter notifikasi yang sudah di-close oleh santri
    const dismissedIds = new Set(getLocalDismissedIds(userId));
    return combined
        .filter(item => !dismissedIds.has(item.id))
        .map(item => ({
            ...item,
            is_read: readNotifIds.has(item.id)
        })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

/**
 * Tandai satu notifikasi sudah dibaca
 */
export const markNotificationAsRead = async (notificationId, userId) => {
    addLocalReadId(notificationId);

    // Jika notifikasi virtual, cukup simpan di local storage
    if (String(notificationId).startsWith('virt-') || String(notificationId).startsWith('order-')) {
        return { success: true };
    }

    if (supabase && userId) {
        try {
            await supabase
                .from('notification_reads')
                .upsert(
                    { notification_id: notificationId, user_id: userId, read_at: new Date().toISOString() },
                    { onConflict: 'notification_id,user_id' }
                );
        } catch (err) {
            console.warn('Gagal menyimpan status baca ke Supabase:', err.message);
        }
    }
    return { success: true };
};

/**
 * Tandai semua notifikasi sudah dibaca
 */
export const markAllNotificationsAsRead = async (notifications, userId) => {
    if (!Array.isArray(notifications) || notifications.length === 0) return { success: true };

    notifications.forEach(n => addLocalReadId(n.id));

    if (supabase && userId) {
        const dbRecords = notifications
            .filter(n => !String(n.id).startsWith('virt-') && !String(n.id).startsWith('order-'))
            .map(n => ({
                notification_id: n.id,
                user_id: userId,
                read_at: new Date().toISOString()
            }));

        if (dbRecords.length > 0) {
            try {
                await supabase
                    .from('notification_reads')
                    .upsert(dbRecords, { onConflict: 'notification_id,user_id' });
            } catch (err) {
                console.warn('Gagal bulk mark read ke Supabase:', err.message);
            }
        }
    }

    return { success: true };
};

/**
 * Resolusi ID penerima notifikasi berdasarkan kriteria target audiens
 */
export const resolveTargetRecipientIds = async ({
    targetType = 'all',
    targetUserIds = [],
    targetBookSlug = null
}) => {
    if (!supabase) return [];
    const nowIso = new Date().toISOString();

    if (targetType === 'all') {
        const { data: allProfiles, error } = await supabase.from('profiles').select('id');
        if (error) throw error;
        return (allProfiles || []).map(p => p.id);
    }

    if (targetType === 'single') {
        const targetId = Array.isArray(targetUserIds) ? targetUserIds[0] : targetUserIds;
        return targetId ? [targetId] : [];
    }

    if (targetType === 'selected') {
        return Array.isArray(targetUserIds) ? targetUserIds : [];
    }

    if (targetType === 'vip') {
        const { data: vipUsers, error: vipErr } = await supabase
            .from('profiles')
            .select('id')
            .or('is_pro.eq.true,pro_expires_at.gt.now()');
        if (vipErr) throw vipErr;
        return (vipUsers || []).map(u => u.id);
    }

    if (targetType === 'active_rent') {
        const { data: rentEnts, error: rentErr } = await supabase
            .from('entitlements')
            .select('user_id')
            .eq('access_type', 'rent')
            .eq('is_revoked', false)
            .gt('ends_at', nowIso);
        if (rentErr) throw rentErr;
        const uniqueSet = new Set((rentEnts || []).map(e => e.user_id));
        return Array.from(uniqueSet);
    }

    if (targetType === 'regular' || targetType === 'free_only') {
        const { data: allProfiles, error: profErr } = await supabase
            .from('profiles')
            .select('id, is_pro, pro_expires_at');
        if (profErr) throw profErr;

        const { data: allEnts, error: entErr } = await supabase
            .from('entitlements')
            .select('user_id, access_type, ends_at, is_revoked')
            .eq('is_revoked', false);
        if (entErr) throw entErr;

        const paidUserIds = new Set();
        (allEnts || []).forEach(e => {
            if (!e.user_id) return;
            if (e.access_type === 'buy' || e.access_type === 'lifetime' || e.access_type === 'gift') {
                paidUserIds.add(e.user_id);
            } else if (e.access_type === 'rent' && e.ends_at && new Date(e.ends_at) > new Date(nowIso)) {
                paidUserIds.add(e.user_id);
            }
        });

        return (allProfiles || [])
            .filter(p => {
                const isVipActive = p.is_pro && (
                    !p.pro_expires_at ||
                    new Date(p.pro_expires_at) > new Date(nowIso)
                );
                if (isVipActive) return false;
                if (paidUserIds.has(p.id)) return false;
                return true;
            })
            .map(p => p.id);
    }

    if (targetType === 'missing_book') {
        if (!targetBookSlug) return [];

        const { data: allProfiles, error: profErr } = await supabase
            .from('profiles')
            .select('id, is_pro, pro_expires_at');
        if (profErr) throw profErr;

        const { data: bookEnts, error: bookErr } = await supabase
            .from('entitlements')
            .select('user_id, access_type, ends_at, is_revoked')
            .in('book_slug', [targetBookSlug, 'all', 'all-books-vip'])
            .eq('is_revoked', false);
        if (bookErr) throw bookErr;

        const hasBookSet = new Set();
        (bookEnts || []).forEach(e => {
            if (!e.user_id) return;
            if (!e.ends_at || e.access_type === 'buy' || e.access_type === 'lifetime' || e.access_type === 'gift') {
                hasBookSet.add(e.user_id);
            } else if (e.access_type === 'rent' && new Date(e.ends_at) > new Date(nowIso)) {
                hasBookSet.add(e.user_id);
            }
        });

        return (allProfiles || [])
            .filter(p => {
                const isVipActive = p.is_pro && (
                    !p.pro_expires_at ||
                    new Date(p.pro_expires_at) > new Date(nowIso)
                );
                if (isVipActive) return false;
                if (hasBookSet.has(p.id)) return false;
                return true;
            })
            .map(p => p.id);
    }

    if (targetType === 'owns_book') {
        if (!targetBookSlug) return [];

        const { data: bookEnts, error: bookErr } = await supabase
            .from('entitlements')
            .select('user_id, access_type, ends_at, is_revoked')
            .eq('book_slug', targetBookSlug)
            .eq('is_revoked', false);
        if (bookErr) throw bookErr;

        const ownersSet = new Set();
        (bookEnts || []).forEach(e => {
            if (!e.user_id) return;
            if (!e.ends_at || e.access_type === 'buy' || e.access_type === 'lifetime' || e.access_type === 'gift') {
                ownersSet.add(e.user_id);
            } else if (e.access_type === 'rent' && new Date(e.ends_at) > new Date(nowIso)) {
                ownersSet.add(e.user_id);
            }
        });
        return Array.from(ownersSet);
    }

    if (targetType === 'expired_rent') {
        const { data: allProfiles, error: profErr } = await supabase
            .from('profiles')
            .select('id, is_pro, pro_expires_at');
        if (profErr) throw profErr;

        const { data: rentEnts, error: rentErr } = await supabase
            .from('entitlements')
            .select('user_id, access_type, ends_at, is_revoked')
            .eq('access_type', 'rent')
            .eq('is_revoked', false);
        if (rentErr) throw rentErr;

        const activeRentUsers = new Set();
        const expiredRentUsers = new Set();

        (rentEnts || []).forEach(e => {
            if (!e.user_id) return;
            if (e.ends_at && new Date(e.ends_at) > new Date(nowIso)) {
                activeRentUsers.add(e.user_id);
            } else if (e.ends_at && new Date(e.ends_at) <= new Date(nowIso)) {
                expiredRentUsers.add(e.user_id);
            }
        });

        return (allProfiles || [])
            .filter(p => {
                const isVipActive = p.is_pro && (
                    !p.pro_expires_at ||
                    new Date(p.pro_expires_at) > new Date(nowIso)
                );
                if (isVipActive) return false;
                if (activeRentUsers.has(p.id)) return false;
                return expiredRentUsers.has(p.id);
            })
            .map(p => p.id);
    }

    if (targetType === 'expiring_soon') {
        const sevenDaysAheadIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data: rentEnts, error: rentErr } = await supabase
            .from('entitlements')
            .select('user_id')
            .eq('access_type', 'rent')
            .eq('is_revoked', false)
            .gt('ends_at', nowIso)
            .lte('ends_at', sevenDaysAheadIso);
        if (rentErr) throw rentErr;

        return Array.from(new Set((rentEnts || []).map(e => e.user_id)));
    }

    if (targetType === 'new_users') {
        const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data: newUsers, error: newUsersErr } = await supabase
            .from('profiles')
            .select('id')
            .gte('created_at', sevenDaysAgoIso);
        if (newUsersErr) throw newUsersErr;

        return (newUsers || []).map(u => u.id);
    }

    return [];
};

/**
 * Mengambil profil lengkap santri yang masuk ke dalam target audiens (untuk preview daftar penerima)
 */
export const resolveTargetAudienceProfiles = async ({
    targetType = 'all',
    targetUserIds = [],
    targetBookSlug = null
}) => {
    if (!supabase) return [];

    let profiles = [];
    if (targetType === 'all') {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, email, full_name, avatar_url, is_pro, pro_expires_at, created_at')
            .order('created_at', { ascending: false });
        if (error) throw error;
        profiles = data || [];
    } else {
        const userIds = await resolveTargetRecipientIds({ targetType, targetUserIds, targetBookSlug });
        if (!userIds || userIds.length === 0) return [];

        // Supabase query with chunking if userIds is large
        const chunkSize = 150;
        for (let i = 0; i < userIds.length; i += chunkSize) {
            const chunk = userIds.slice(i, i + chunkSize);
            const { data, error } = await supabase
                .from('profiles')
                .select('id, email, full_name, avatar_url, is_pro, pro_expires_at, created_at')
                .in('id', chunk);
            if (error) throw error;
            if (data) profiles.push(...data);
        }
    }

    const now = new Date();
    return profiles.map(p => {
        const isVip = Boolean(
            p.is_pro && (
                !p.pro_expires_at ||
                new Date(p.pro_expires_at) > now
            )
        );
        return {
            id: p.id,
            email: p.email,
            name: p.full_name || (p.email ? p.email.split('@')[0] : 'Santri'),
            avatar_url: p.avatar_url,
            is_vip: isVip,
            created_at: p.created_at
        };
    }).sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Buat notifikasi dengan target audiens fleksibel:
 * - 'all': Broadcast global ke seluruh santri (user_id = null)
 * - 'single': Ke 1 santri spesifik (user_id = targetUserIds[0])
 * - 'selected': Ke daftar santri terpilih (bulk insert)
 * - 'vip': Otomatis ke seluruh santri VIP
 * - 'active_rent': Otomatis ke santri yang sedang memiliki sewa aktif
 */
export const createTargetedNotification = async ({
    targetType = 'all',
    targetUserIds = [],
    targetBookSlug = null,
    title,
    message,
    type = 'broadcast',
    link = null,
    durationDays = 30,
    customExpiresAt = null,
    canClose = true
}) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    let expiresAt = null;
    if (customExpiresAt) {
        const customDate = new Date(customExpiresAt);
        if (!isNaN(customDate.getTime())) {
            expiresAt = customDate.toISOString();
        }
    } else if (durationDays && durationDays > 0) {
        const exp = new Date();
        exp.setDate(exp.getDate() + parseInt(durationDays, 10));
        expiresAt = exp.toISOString();
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    const trimmedLink = link ? link.trim() : null;
    const nowIso = new Date().toISOString();
    const batchId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('batch_' + Date.now());
    const trimmedMetadata = {
        can_close: Boolean(canClose),
        target_type: targetType,
        batch_id: batchId
    };

    // 1. Target: Seluruh Santri (Global)
    if (targetType === 'all') {
        const { data, error } = await supabase
            .from('notifications')
            .insert([{
                user_id: null,
                title: trimmedTitle,
                message: trimmedMessage,
                type: type || 'broadcast',
                link: trimmedLink,
                expires_at: expiresAt,
                metadata: trimmedMetadata,
                created_at: nowIso
            }])
            .select()
            .single();

        if (error) throw error;
        return { success: true, count: 1, data };
    }

    // 2. Target: 1 Santri Tunggal
    if (targetType === 'single') {
        const targetId = Array.isArray(targetUserIds) ? targetUserIds[0] : targetUserIds;
        if (!targetId) throw new Error('User ID penerima tidak ditemukan');

        const { data, error } = await supabase
            .from('notifications')
            .insert([{
                user_id: targetId,
                title: trimmedTitle,
                message: trimmedMessage,
                type: type || 'info',
                link: trimmedLink,
                expires_at: expiresAt,
                metadata: trimmedMetadata,
                created_at: nowIso
            }])
            .select()
            .single();

        if (error) throw error;
        return { success: true, count: 1, data, recipientIds: [targetId] };
    }

    // 3. Resolusi ID Penerima berdasarkan Target
    const recipientIds = await resolveTargetRecipientIds({
        targetType,
        targetUserIds,
        targetBookSlug
    });

    if (recipientIds.length === 0) {
        throw new Error('Tidak ditemukan santri yang sesuai dengan target audiens tersebut.');
    }

    // Lakukan bulk insert
    const insertPayload = recipientIds.map(uid => ({
        user_id: uid,
        title: trimmedTitle,
        message: trimmedMessage,
        type: type || 'broadcast',
        link: trimmedLink,
        expires_at: expiresAt,
        metadata: trimmedMetadata,
        created_at: nowIso
    }));

    const { data, error } = await supabase
        .from('notifications')
        .insert(insertPayload);

    if (error) throw error;
    return { success: true, count: recipientIds.length, data, recipientIds };
};

/**
 * Buat notifikasi broadcast ke seluruh santri (Hanya Admin)
 */
export const createBroadcastNotification = async (params) => {
    return createTargetedNotification({ ...params, targetType: 'all' });
};

/**
 * Buat notifikasi personal ke santri tertentu (Misal transaksi dikonfirmasi / ditolak)
 */
export const createUserNotification = async ({
    userId,
    title,
    message,
    type = 'transaction',
    link = null,
    metadata = {}
}) => {
    if (!supabase || !userId) return null;

    try {
        const { data, error } = await supabase
            .from('notifications')
            .insert([{
                user_id: userId,
                title: title.trim(),
                message: message.trim(),
                type: type || 'transaction',
                link: link ? link.trim() : null,
                metadata: metadata || {},
                created_at: new Date().toISOString()
            }])
            .select()
            .single();

        if (error) {
            console.warn('Gagal insert notifikasi ke Supabase:', error.message);
            return null;
        }
        return data;
    } catch (err) {
        console.warn('Exception saat createUserNotification:', err);
        return null;
    }
};

/**
 * Ambil seluruh broadcast / notifikasi untuk dikelola oleh Admin
 */
export const fetchAllNotificationsForAdmin = async () => {
    if (!supabase) return [];

    try {
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.warn('Gagal mengambil daftar notifikasi admin:', err.message);
        return [];
    }
};

/**
 * Hapus notifikasi (Admin)
 */
export const deleteNotification = async (notificationId) => {
    if (!supabase || !notificationId) return false;

    if (Array.isArray(notificationId)) {
        if (notificationId.length === 0) return true;
        const { error } = await supabase
            .from('notifications')
            .delete()
            .in('id', notificationId);

        if (error) throw error;
        return true;
    }

    const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

    if (error) throw error;
    return true;
};
