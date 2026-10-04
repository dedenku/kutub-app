import { supabase } from '../lib/supabaseClient';
import { formatWhatsAppNumber } from './whatsappTemplates';
import { createUserNotification } from './notificationService';
import { sendWebPushNotification } from './pushNotificationService';

/**
 * Mengambil ringkasan statistik untuk Dashboard Admin
 */
/**
 * Mengambil ringkasan statistik untuk Dashboard Admin
 */
export const fetchAdminDashboardStats = async () => {
    try {
        const now = new Date();
        const nowIso = now.toISOString();
        const inSevenDays = new Date();
        inSevenDays.setDate(inSevenDays.getDate() + 7);
        const inSevenDaysIso = inSevenDays.toISOString();

        // 1. Total Pendapatan & Pesanan
        const { data: ordersData, error: ordersErr } = await supabase
            .from('orders')
            .select('amount, status, created_at');

        let totalRevenue = 0;
        let pendingOrders = 0;
        let successOrders = 0;

        if (!ordersErr && ordersData) {
            ordersData.forEach(o => {
                if (o.status === 'confirmed' || o.status === 'success') {
                    totalRevenue += Number(o.amount || 0);
                    successOrders++;
                } else if (o.status === 'pending') {
                    pendingOrders++;
                }
            });
        }

        // 2. Total Santri & VIP Users
        const { data: profilesData, error: profErr } = await supabase
            .from('profiles')
            .select('id, is_pro, pro_expires_at');

        const totalUsers = profilesData?.length || 0;
        let totalVipUsers = 0;
        let totalVipPermanent = 0;
        let totalVipActive = 0;

        if (!profErr && profilesData) {
            profilesData.forEach(p => {
                if (p.is_pro) {
                    if (!p.pro_expires_at) {
                        totalVipUsers++;
                        totalVipPermanent++;
                    } else if (p.pro_expires_at > nowIso) {
                        totalVipUsers++;
                        totalVipActive++;
                    }
                }
            });
        }

        // 3. Hak Akses Aktif & Segera Habis
        let entData = [];
        try {
            const { data: viewData, error: viewErr } = await supabase
                .from('entitlements_with_status')
                .select('*');
            if (!viewErr && viewData) {
                entData = viewData;
            } else {
                const { data: rawData } = await supabase.from('entitlements').select('*');
                entData = rawData || [];
            }
        } catch {
            const { data: rawData } = await supabase.from('entitlements').select('*');
            entData = rawData || [];
        }

        let totalActive = 0;
        let totalExpiringSoon = 0;
        let totalExpired = 0;
        let totalRevoked = 0;
        let permanentEntitlements = 0;
        let rentalEntitlements = 0;
        const expiringSoonList = [];

        entData.forEach(e => {
            const isBuy = e.access_type === 'buy' || !e.ends_at;
            const isRevoked = Boolean(e.is_revoked);
            const isEnded = e.ends_at && new Date(e.ends_at) <= now;

            if (isRevoked) {
                totalRevoked++;
            } else if (isEnded) {
                totalExpired++;
            } else {
                totalActive++;
                if (isBuy) {
                    permanentEntitlements++;
                } else {
                    rentalEntitlements++;
                    // Cek apakah berakhir dalam 7 hari
                    if (e.ends_at && new Date(e.ends_at) <= inSevenDays) {
                        totalExpiringSoon++;
                        const remDays = Math.max(0, Math.ceil((new Date(e.ends_at) - now) / (1000 * 60 * 60 * 24)));
                        expiringSoonList.push({
                            id: e.id,
                            user_email: e.user_email || e.user_name || e.user_id,
                            book_slug: e.book_title || e.book_slug,
                            ends_at: e.ends_at,
                            remaining_days: remDays
                        });
                    }
                }
            }
        });

        return {
            totalRevenue,
            pendingOrders,
            successOrders,
            totalUsers,
            totalVipUsers,
            totalVipPermanent,
            totalVipActive,
            totalActive,
            activeEntitlements: totalActive,
            totalExpiringSoon,
            totalExpired,
            totalRevoked,
            permanentEntitlements,
            rentalEntitlements,
            totalEntitlements: entData.length,
            expiringSoonList
        };
    } catch (err) {
        console.error('Error fetching admin dashboard stats:', err);
        return {
            totalRevenue: 0,
            pendingOrders: 0,
            successOrders: 0,
            totalUsers: 0,
            totalVipUsers: 0,
            totalVipPermanent: 0,
            totalVipActive: 0,
            totalActive: 0,
            activeEntitlements: 0,
            totalExpiringSoon: 0,
            totalExpired: 0,
            totalRevoked: 0,
            permanentEntitlements: 0,
            rentalEntitlements: 0,
            totalEntitlements: 0,
            expiringSoonList: []
        };
    }
};

export const fetchUsersWithAccess = async () => {
    try {
        const [profRes, allEntitlements] = await Promise.all([
            supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500),
            fetchEntitlements({ statusFilter: 'all' })
        ]);

        const profiles = profRes.data || [];
        const entitlements = allEntitlements || [];
        const now = new Date();

        return profiles.map(user => {
            const userEnts = entitlements.filter(e => e.user_id === user.id);
            
            // Filter buku milik spesifik (bukan global VIP)
            const ownedBooks = userEnts.filter(e => 
                !e.is_revoked && 
                e.book_slug !== 'all-books-vip' && 
                e.book_slug !== 'all' &&
                (!e.ends_at || e.access_type === 'buy' || e.access_type === 'lifetime' || e.access_type === 'gift')
            );

            // Filter sewa aktif spesifik (bukan global VIP)
            const rentedBooks = userEnts.filter(e => 
                !e.is_revoked && 
                e.book_slug !== 'all-books-vip' && 
                e.book_slug !== 'all' &&
                e.ends_at && 
                new Date(e.ends_at) > now && 
                e.access_type !== 'buy' && 
                e.access_type !== 'lifetime'
            );

            // Seluruh hak akses yang masih aktif
            const activeEnts = [...ownedBooks, ...rentedBooks];
            
            // Analisis Status VIP
            let vipStatus = 'none'; // 'permanent', 'active', 'expired', 'none'
            let vipRemainingDays = null;

            if (user.is_pro) {
                if (!user.pro_expires_at) {
                    vipStatus = 'permanent';
                } else {
                    const exp = new Date(user.pro_expires_at);
                    if (exp > now) {
                        vipStatus = 'active';
                        vipRemainingDays = Math.max(0, Math.ceil((exp - now) / (1000 * 60 * 60 * 24)));
                    } else {
                        vipStatus = 'expired';
                    }
                }
            }

            return {
                ...user,
                vipStatus,
                vipRemainingDays,
                entitlements: userEnts,
                activeEntitlements: activeEnts,
                ownedBooks,
                rentedBooks,
                totalOwnedBooks: ownedBooks.length,
                totalRentedBooks: rentedBooks.length
            };
        });
    } catch (err) {
        console.error('Error fetching users with access:', err);
        return [];
    }
};

/**
 * Mengambil daftar hak akses kitab (entitlements) dari view entitlements_with_status
 */
export const fetchEntitlements = async ({ statusFilter = 'all', accessType = 'all', search = '' } = {}) => {
    try {
        let list = [];
        const now = new Date();

        // Ambil data profil untuk lookup nama, email, dan status VIP santri
        const { data: profiles } = await supabase
            .from('profiles')
            .select('id, email, full_name, is_pro, pro_expires_at');

        const profileMap = new Map();
        (profiles || []).forEach(p => {
            profileMap.set(p.id, p);
        });

        // Coba ambil dari view entitlements_with_status
        const { data: viewData, error: viewError } = await supabase
            .from('entitlements_with_status')
            .select('*')
            .order('created_at', { ascending: false });

        if (!viewError && viewData) {
            list = viewData.map(ent => {
                const profile = profileMap.get(ent.user_id) || {};
                return {
                    ...ent,
                    user_name: ent.user_name || profile.full_name || profile.display_name || '',
                    user_email: ent.user_email || profile.email || 'Tanpa Email',
                    is_pro: Boolean(profile.is_pro),
                    pro_expires_at: profile.pro_expires_at || null
                };
            });
        } else {
            // Fallback: Query raw entitlements
            const { data: rawEnts } = await supabase
                .from('entitlements')
                .select('*')
                .order('created_at', { ascending: false });

            list = (rawEnts || []).map(ent => {
                const profile = profileMap.get(ent.user_id) || {};
                let status = 'active';
                let remaining_days = null;

                if (ent.is_revoked) {
                    status = 'revoked';
                } else if (!ent.ends_at) {
                    status = 'permanent';
                } else {
                    const endsAt = new Date(ent.ends_at);
                    const diffMs = endsAt - now;
                    remaining_days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

                    if (remaining_days < 0) {
                        status = 'expired';
                    } else if (remaining_days <= 7) {
                        status = 'expiring_soon';
                    } else {
                        status = 'active';
                    }
                }

                return {
                    ...ent,
                    user_email: profile.email || ent.notes || 'Tanpa Email',
                    user_name: profile.full_name || profile.display_name || '',
                    is_pro: Boolean(profile.is_pro),
                    pro_expires_at: profile.pro_expires_at || null,
                    status,
                    remaining_days
                };
            });
        }

        if (statusFilter && statusFilter !== 'all') {
            list = list.filter(item => item.status === statusFilter);
        }

        // Filter access_type
        if (accessType && accessType !== 'all') {
            list = list.filter(item => item.access_type === accessType);
        }

        // Filter search
        if (search && search.trim()) {
            const s = search.toLowerCase();
            list = list.filter(item => 
                (item.user_email || '').toLowerCase().includes(s) ||
                (item.user_name || '').toLowerCase().includes(s) ||
                (item.book_slug || '').toLowerCase().includes(s) ||
                (item.notes || '').toLowerCase().includes(s)
            );
        }

        return list;
    } catch (err) {
        console.error('Error in resilient fetchEntitlements:', err);
        return [];
    }
};

/**
 * Memberikan Hak Akses Kitab Spesifik (Beli Permanen / Sewa Berbatas Waktu)
 */
export const grantBookAccess = async ({ userId, bookSlug, accessType = 'buy', durationDays = null, notes = '' }) => {
    return grantBatchBookAccess({
        userIds: [userId],
        bookSlugs: [bookSlug],
        accessType,
        durationDays,
        notes
    });
};

/**
 * BATCH GRANT: Memberikan beberapa kitab ke beberapa santri sekaligus (N User x M Kitab)
 */
/**
 * BATCH GRANT: Memberikan beberapa kitab ke beberapa santri sekaligus (N User x M Kitab)
 * Resilient to databases with or without explicit UNIQUE constraint
 */
export const grantBatchBookAccess = async ({
    userIds = [],
    bookSlugs = [],
    accessType = 'buy',
    durationDays = null,
    notes = '',
    recordOrder = false,
    orderAmount = 0,
    paymentMethod = 'manual'
}) => {
    if (!userIds || userIds.length === 0) throw new Error('Pilih minimal satu santri.');
    if (!bookSlugs || bookSlugs.length === 0) throw new Error('Pilih minimal satu judul kitab.');

    try {
        const { data: adminAuth } = await supabase.auth.getUser();
        const adminId = adminAuth?.user?.id || null;

        const isLifetime = accessType === 'buy' || !durationDays || durationDays <= 0;
        const startsAt = new Date().toISOString();
        let endsAt = null;

        if (!isLifetime) {
            const expDate = new Date();
            expDate.setDate(expDate.getDate() + parseInt(durationDays, 10));
            endsAt = expDate.toISOString();
        }

        const defaultNote = notes.trim() || (isLifetime ? 'Hibah Beli Permanen Kitab' : `Hibah Sewa Kitab (${durationDays} Hari)`);

        // 1. Ambil data entitlement yang sudah ada untuk santri & kitab terkait
        const { data: existingRows } = await supabase
            .from('entitlements')
            .select('id, user_id, book_slug')
            .in('user_id', userIds)
            .in('book_slug', bookSlugs);

        const existingMap = new Map();
        (existingRows || []).forEach(r => {
            const key = `${r.user_id}_${r.book_slug}`;
            existingMap.set(key, r.id);
        });

        const updates = [];
        const inserts = [];

        for (const userId of userIds) {
            for (const slug of bookSlugs) {
                const key = `${userId}_${slug}`;
                const existingId = existingMap.get(key);

                if (existingId) {
                    updates.push(
                        supabase
                            .from('entitlements')
                            .update({
                                access_type: accessType,
                                starts_at: startsAt,
                                ends_at: endsAt,
                                is_revoked: false,
                                revocation_reason: null,
                                notes: defaultNote,
                                updated_at: new Date().toISOString()
                            })
                            .eq('id', existingId)
                    );
                } else {
                    inserts.push({
                        user_id: userId,
                        book_slug: slug,
                        access_type: accessType,
                        starts_at: startsAt,
                        ends_at: endsAt,
                        is_revoked: false,
                        notes: defaultNote,
                        created_by: adminId,
                        created_at: startsAt,
                        updated_at: startsAt
                    });
                }
            }
        }

        // 1.5. Rekam Transaksi Pesanan ke Laporan Keuangan jika diaktifkan
        if (recordOrder && orderAmount > 0) {
            const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const orderInserts = [];
            for (const userId of userIds) {
                for (const slug of bookSlugs) {
                    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
                    orderInserts.push({
                        order_number: 'ORD-' + dateStr + '-' + randomSuffix,
                        user_id: userId,
                        book_slug: slug,
                        order_type: accessType,
                        duration_days: durationDays ? parseInt(durationDays, 10) : null,
                        amount: parseFloat(orderAmount),
                        original_amount: parseFloat(orderAmount),
                        discount_amount: 0,
                        status: 'confirmed',
                        payment_method: paymentMethod || 'manual',
                        admin_note: 'Aktivasi Manual oleh Admin (' + (notes || 'Akses Diberikan') + ')',
                        created_at: startsAt,
                        updated_at: startsAt
                    });
                }
            }
            if (orderInserts.length > 0) {
                promises.push(supabase.from('orders').insert(orderInserts));
            }
        }

        // 2. Eksekusi inserts & updates secara paralel
        const promises = [...updates];
        if (inserts.length > 0) {
            promises.push(supabase.from('entitlements').insert(inserts));
        }

        const results = await Promise.all(promises);
        for (const res of results) {
            if (res.error) throw res.error;
        }

        const totalProcessed = updates.length + inserts.length;

        // 3. Catat ke Audit Log secara ringkas
        await logAdminAction({
            action: 'grant_batch_book_access',
            targetType: 'entitlements_batch',
            targetId: `batch_${Date.now()}`,
            details: {
                totalUsers: userIds.length,
                totalBooks: bookSlugs.length,
                totalAccessCreated: totalProcessed,
                bookSlugs,
                accessType,
                durationDays: isLifetime ? 'lifetime' : durationDays,
                notes: defaultNote
            }
        });

        return { success: true, count: totalProcessed };
    } catch (err) {
        console.error('Error in grantBatchBookAccess:', err);
        throw err;
    }
};

export const grantVipAccess = async ({ userId, durationDays = 30, isPermanent = false, notes = '' }) => {
    return grantBatchVipAccess({
        userIds: [userId],
        durationDays,
        isPermanent,
        notes
    });
};

/**
 * BATCH VIP: Memberikan status VIP Perpustakaan ke banyak santri sekaligus
 */
export const grantBatchVipAccess = async ({ 
    userIds = [], 
    durationDays = 30, 
    isPermanent = false, 
    notes = '' 
}) => {
    if (!userIds || userIds.length === 0) throw new Error('Pilih minimal satu santri.');

    try {
        let proExpiresAt = null;

        if (!isPermanent) {
            const expDate = new Date();
            expDate.setDate(expDate.getDate() + parseInt(durationDays, 10));
            proExpiresAt = expDate.toISOString();
        }

        const defaultNote = notes.trim() || (isPermanent ? 'Aktivasi VIP Permanen' : `Aktivasi VIP ${durationDays} Hari`);

        const { data, error } = await supabase
            .from('profiles')
            .update({
                is_pro: true,
                pro_expires_at: proExpiresAt,
                updated_at: new Date().toISOString()
            })
            .in('id', userIds)
            .select();

        if (error) throw error;

        // Catat ke Audit Log
        await logAdminAction({
            action: 'grant_batch_vip_access',
            targetType: 'profiles_batch',
            targetId: `vip_batch_${Date.now()}`,
            details: {
                totalUsers: userIds.length,
                isPermanent,
                durationDays: isPermanent ? 'lifetime' : durationDays,
                proExpiresAt,
                notes: defaultNote
            }
        });

        return { success: true, count: userIds.length, data };
    } catch (err) {
        console.error('Error in grantBatchVipAccess:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Mencabut Hak Akses VIP Santri
 */
export const revokeVipAccess = async ({ userId, reason = '' }) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .update({
                is_pro: false,
                pro_expires_at: null,
                updated_at: new Date().toISOString()
            })
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;

        await logAdminAction({
            action: 'revoke_vip_access',
            targetType: 'profiles',
            targetId: userId,
            details: { userId, reason }
        });

        return { success: true, data };
    } catch (err) {
        console.error('Error revoking VIP access:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Memperpanjang Masa Sewa Kitab Santri
 */
export const extendBookAccess = async ({ entitlementId, addDays = 30, reason = '' }) => {
    try {
        const { data: current, error: getErr } = await supabase
            .from('entitlements')
            .select('*')
            .eq('id', entitlementId)
            .single();

        if (getErr || !current) throw new Error('Data hak akses tidak ditemukan');

        const now = new Date();
        const baseDate = (current.ends_at && new Date(current.ends_at) > now)
            ? new Date(current.ends_at)
            : now;

        baseDate.setDate(baseDate.getDate() + parseInt(addDays, 10));
        const newEndsAt = baseDate.toISOString();

        const { data, error } = await supabase
            .from('entitlements')
            .update({
                ends_at: newEndsAt,
                is_revoked: false,
                revoked_at: null,
                revoked_by: null,
                notes: reason ? `${current.notes || ''} (Diperpanjang: ${reason})`.trim() : current.notes,
                updated_at: new Date().toISOString()
            })
            .eq('id', entitlementId)
            .select()
            .single();

        if (error) throw error;

        await logAdminAction({
            action: 'extend_book_access',
            targetType: 'entitlements',
            targetId: entitlementId,
            details: { entitlementId, addDays, newEndsAt, reason }
        });

        return { success: true, data };
    } catch (err) {
        console.error('Error extending book access:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Mencabut Hak Akses Kitab Tertentu
 */
export const revokeBookAccess = async ({ entitlementId, reason = '' }) => {
    try {
        const { data: adminAuth } = await supabase.auth.getUser();
        const adminId = adminAuth?.user?.id || null;

        const { data, error } = await supabase
            .from('entitlements')
            .update({
                is_revoked: true,
                revoked_at: new Date().toISOString(),
                revoked_by: adminId,
                notes: reason ? `Dicabut: ${reason}` : 'Hak akses dicabut oleh admin',
                updated_at: new Date().toISOString()
            })
            .eq('id', entitlementId)
            .select()
            .single();

        if (error) throw error;

        await logAdminAction({
            action: 'revoke_book_access',
            targetType: 'entitlements',
            targetId: entitlementId,
            details: { entitlementId, reason }
        });

        return { success: true, data };
    } catch (err) {
        console.error('Error revoking book access:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Wrapper kompatibilitas lama
 */
export const grantAccessRpc = grantBookAccess;
export const extendAccessRpc = extendBookAccess;
export const revokeAccessRpc = revokeBookAccess;

/**
 * Mencatat Tindakan Admin ke Tabel Audit Log
 */

export const reactivateBookAccess = async ({ entitlementId, reason = '' }) => {
    try {
        const { data: adminAuth } = await supabase.auth.getUser();
        const adminId = adminAuth?.user?.id || null;

        const { data, error } = await supabase
            .from('entitlements')
            .update({
                is_revoked: false,
                revoked_at: null,
                revoked_by: null,
                notes: reason ? `Diaktifkan kembali: ${reason}` : 'Diaktifkan kembali oleh admin',
                updated_at: new Date().toISOString()
            })
            .eq('id', entitlementId)
            .select()
            .single();

        if (error) throw error;

        await logAdminAction({
            action: 'reactivate_book_access',
            targetType: 'entitlement',
            targetId: entitlementId,
            details: { reason, entitlement: data }
        });

        return { success: true, data };
    } catch (err) {
        console.error('Error in reactivateBookAccess:', err);
        return { success: false, error: err.message };
    }
};

export const recordAdminAudit = async (params) => logAdminAction(params);

export const logAdminAction = async ({ action, targetType = null, targetId = null, details = {} }) => {
    try {
        const { data: authData } = await supabase.auth.getUser();
        const actorId = authData?.user?.id || null;
        const actorEmail = authData?.user?.email || null;

        // 1. Coba panggil RPC resmi log_audit_event (SECURITY DEFINER)
        try {
            const { error: rpcErr } = await supabase.rpc('log_audit_event', {
                p_action: action,
                p_target_type: targetType || 'general',
                p_target_id: targetId ? String(targetId) : null,
                p_details: details
            });
            if (!rpcErr) return;
        } catch (e) {
            // Lanjut ke fallback
        }

        // 2. Fallback insert tabel audit_log langsung
        await supabase.from('audit_log').insert([{
            actor_id: actorId,
            actor_email: actorEmail,
            actor_role: 'admin',
            action,
            target_type: targetType || 'general',
            target_id: targetId ? String(targetId) : null,
            details,
            created_at: new Date().toISOString()
        }]);
    } catch (err) {
        console.warn('Gagal mencatat audit log:', err.message);
    }
};

/**
 * Mengambil daftar pesanan pembayaran
 */
export const fetchOrders = async ({ statusFilter = 'all', search = '' } = {}) => {
    try {
        let query = supabase
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false });

        if (statusFilter && statusFilter !== 'all') {
            query = query.eq('status', statusFilter);
        }

        const { data, error } = await query;
        if (error) throw error;

        let list = data || [];
        if (search && search.trim()) {
            const s = search.toLowerCase();
            list = list.filter(o => 
                (o.order_number || '').toLowerCase().includes(s) ||
                (o.user_email || '').toLowerCase().includes(s) ||
                (o.book_slug || '').toLowerCase().includes(s)
            );
        }

        return list;
    } catch (err) {
        console.error('Error fetching orders:', err);
        return [];
    }
};

/**
 * Konfirmasi pesanan dan otomatis beri hak akses
 */
export const confirmOrderRpc = async ({ orderId, note }) => {
    let order = null;
    try {
        const { data: ord } = await supabase
            .from('orders')
            .select('*')
            .eq('id', orderId)
            .single();
        if (ord) order = ord;
    } catch (e) {
        console.warn('Error fetching order prior to confirmation:', e);
    }

    let rpcSuccess = false;
    try {
        const { data, error } = await supabase.rpc('confirm_order_and_grant_access', {
            p_order_id: orderId,
            p_note: note || 'Konfirmasi pembayaran transfer'
        });

        if (!error && data) {
            rpcSuccess = true;
        }
        if (error) {
            console.warn('RPC confirm_order failed or not present, executing reliable direct confirmation:', error.message);
        }
    } catch (rpcErr) {
        console.warn('RPC confirm_order exception, falling back to direct update:', rpcErr);
    }

    if (!rpcSuccess) {
        // Direct confirmation fallback with full support for 'confirmed' status, VIP packages, and individual entitlements
        const { data: authData } = await supabase.auth.getUser();
        const adminId = authData?.user?.id || null;
        const nowIso = new Date().toISOString();

        const { data: updatedOrder, error: ordErr } = await supabase
            .from('orders')
            .update({ 
                status: 'confirmed', 
                admin_note: note || 'Konfirmasi pembayaran admin', 
                confirmed_by: adminId,
                confirmed_at: nowIso,
                updated_at: nowIso 
            })
            .eq('id', orderId)
            .select()
            .single();

        if (ordErr) throw ordErr;
        if (updatedOrder) order = updatedOrder;

        const isVip = order.order_type === 'vip' || order.book_slug === 'all-books-vip';
        let endsAt = null;

        if (order.duration_days && order.duration_days > 0) {
            const expDate = new Date();
            expDate.setDate(expDate.getDate() + parseInt(order.duration_days, 10));
            endsAt = expDate.toISOString();
        }

        // Jika VIP, update status is_pro di profil pengguna
        if (isVip) {
            try {
                await supabase
                    .from('profiles')
                    .update({
                        is_pro: true,
                        pro_expires_at: endsAt,
                        updated_at: nowIso
                    })
                    .eq('id', order.user_id);
            } catch (profErr) {
                console.warn('Could not update profile is_pro directly:', profErr);
            }
        }

        // Berikan entitlement
        try {
            await grantBookAccess({
                userId: order.user_id,
                bookSlug: order.book_slug,
                accessType: order.order_type === 'rent' ? 'rent' : 'buy',
                durationDays: order.duration_days,
                notes: `Aktivasi dari Order #${order.order_number}`
            });
        } catch (grantErr) {
            console.warn('grantBookAccess warning during order confirmation:', grantErr);
        }
    }

    // SELALU Kirim Notifikasi In-App & Web Push Transaksi Sukses ke Akun Santri
    if (order && order.user_id) {
        try {
            const isVip = order.order_type === 'vip' || order.book_slug === 'all-books-vip';
            const itemTitle = isVip ? 'Akses VIP Seluruh Kitab' : (order.book_title || order.book_slug || 'Akses Kitab');
            const notifTitle = 'Transaksi Berhasil! Pembayaran Dikonfirmasi 🎉';
            const notifMsg = `Alhamdulillah! Pesanan #${order.order_number} (${itemTitle}) telah diverifikasi oleh Admin. Hak akses Anda sudah aktif. Selamat mempelajari kitab!`;
            const notifLink = isVip ? '/profil' : (order.book_slug ? `/baca/${order.book_slug}` : '/profil');

            await createUserNotification({
                userId: order.user_id,
                title: notifTitle,
                message: notifMsg,
                type: 'transaction',
                link: notifLink,
                metadata: { order_id: order.id, order_number: order.order_number, status: 'confirmed' }
            });

            // Kirim Web Push Notification langsung ke perangkat/HP santri
            sendWebPushNotification({
                title: notifTitle,
                message: notifMsg,
                link: notifLink,
                targetType: 'single',
                targetUserIds: [order.user_id]
            }).catch(pushErr => console.warn('Peringatan Web Push saat konfirmasi pesanan:', pushErr));
        } catch (notifErr) {
            console.warn('Gagal membuat notifikasi konfirmasi:', notifErr);
        }
    }

    return { success: true, order_id: orderId };
};

/**
 * Tolak pesanan pembayaran
 */
export const rejectOrderRpc = async ({ orderId, reason }) => {
    const { data, error } = await supabase
        .from('orders')
        .update({ 
            status: 'rejected', 
            admin_note: reason || 'Bukti pembayaran tidak valid',
            updated_at: new Date().toISOString() 
        })
        .eq('id', orderId)
        .select()
        .single();

    if (error) throw error;

    // Kirim Notifikasi In-App & Web Push penolakan ke Akun Santri
    try {
        if (data?.user_id) {
            const notifTitle = 'Pesanan Dibatalkan / Ditolak';
            const notifMsg = `Pesanan #${data.order_number} tidak dapat diproses: ${reason || 'Bukti pembayaran tidak valid'}. Silakan hubungi admin jika butuh bantuan.`;
            const notifLink = '/profil';

            await createUserNotification({
                userId: data.user_id,
                title: notifTitle,
                message: notifMsg,
                type: 'transaction',
                link: notifLink,
                metadata: { order_id: data.id, order_number: data.order_number }
            });

            // Kirim Web Push Notification langsung ke perangkat/HP santri
            sendWebPushNotification({
                title: notifTitle,
                message: notifMsg,
                link: notifLink,
                targetType: 'single',
                targetUserIds: [data.user_id]
            }).catch(pushErr => console.warn('Peringatan Web Push saat tolak pesanan:', pushErr));
        }
    } catch (notifErr) {
        console.warn('Gagal membuat notifikasi penolakan:', notifErr);
    }

    return data;
};

/**
 * Mengambil daftar voucher promo
 */
export const fetchVouchers = async () => {
    try {
        const { data, error } = await supabase
            .from('vouchers')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('Error fetching vouchers:', err);
        return [];
    }
};

/**
 * Membuat voucher baru
 */
export const createVoucher = async (voucherData) => {
    // 1. Coba lewat RPC SECURITY DEFINER (bypass RLS secara aman setelah verifikasi is_admin di database)
    try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('create_voucher_admin_rpc', {
            p_code: voucherData.code,
            p_scope_type: voucherData.scope_type || 'universal',
            p_book_slugs: voucherData.book_slugs || (voucherData.book_slug ? [voucherData.book_slug] : null),
            p_allowed_vip_durations: voucherData.allowed_vip_durations || null,
            p_discount_percent: voucherData.discount_percent || 0,
            p_discount_amount: voucherData.discount_amount || 0,
            p_max_discount_amount: voucherData.max_discount_amount ? Number(voucherData.max_discount_amount) : null,
            p_min_purchase_amount: voucherData.min_purchase_amount ? Number(voucherData.min_purchase_amount) : 0,
            p_max_uses: voucherData.max_uses || 100,
            p_expires_at: voucherData.expires_at || null
        });

        if (!rpcError && rpcData) {
            return rpcData;
        }
        if (rpcError && !rpcError.message?.includes('function') && !rpcError.message?.includes('does not exist')) {
            throw rpcError;
        }
    } catch (rpcErr) {
        if (!rpcErr.message?.includes('function') && !rpcErr.message?.includes('does not exist')) {
            throw rpcErr;
        }
    }

    // 2. Fallback direct table insert
    let payload = { ...voucherData };
    if (!payload.created_by) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.id) {
            payload.created_by = user.id;
        }
    }

    const { data, error } = await supabase
        .from('vouchers')
        .insert([payload])
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Toggle status aktif voucher
 */
export const toggleVoucherStatus = async (id, isActive) => {
    try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('toggle_voucher_admin_rpc', {
            p_id: id,
            p_is_active: isActive
        });
        if (!rpcError && rpcData) {
            return rpcData;
        }
    } catch (e) {
        // Fallback below
    }

    const { data, error } = await supabase
        .from('vouchers')
        .update({ is_active: isActive })
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Menghapus voucher promo
 */
export const deleteVoucher = async (id) => {
    try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('delete_voucher_admin_rpc', {
            p_id: id
        });
        if (!rpcError) {
            return true;
        }
    } catch (e) {
        // Fallback below
    }

    const { error } = await supabase
        .from('vouchers')
        .delete()
        .eq('id', id);

    if (error) throw error;
    return true;
};

/**
 * Mengambil daftar riwayat audit log
 */
export const fetchAuditLogs = async (limit = 50) => {
    try {
        const { data, error } = await supabase
            .from('audit_log')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('Error fetching audit logs:', err);
        return [];
    }
};

/**
 * Mengambil daftar tim admin (Khusus Super Admin)
 */
export const fetchAdminTeam = async () => {
    try {
        const { data, error } = await supabase
            .from('admin_users')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('Error fetching admin team:', err);
        return [];
    }
};

/**
 * Ekspor data pesanan ke format CSV untuk Excel
 */
export const exportOrdersToCsv = (orders = []) => {
    if (!orders || orders.length === 0) {
        alert('Tidak ada data pesanan untuk diekspor.');
        return;
    }

    const headers = ['No Order', 'Tanggal', 'Email Santri', 'Kitab', 'Tipe', 'Durasi (Hari)', 'Nominal (Rp)', 'Status', 'Metode'];
    const rows = orders.map(o => [
        o.order_number,
        new Date(o.created_at).toLocaleDateString('id-ID'),
        o.user_email || o.user_id,
        o.book_slug,
        o.order_type === 'buy' ? 'Beli Permanen' : 'Sewa Waktu',
        o.duration_days || '-',
        Number(o.amount || 0).toLocaleString('id-ID'),
        o.status,
        o.payment_method
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,﻿' + 
        [headers.join(','), ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Pesanan_Sorogan_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

/**
 * Mengambil setelan aplikasi dari Supabase (public.app_settings)
 */
export const fetchAppSettings = async () => {
    try {
        const { data, error } = await supabase
            .from('app_settings')
            .select('*')
            .eq('key', 'general')
            .single();

        if (error || !data) {
            const local = localStorage.getItem('kutub_admin_settings');
            return local ? JSON.parse(local) : null;
        }

        return data.value;
    } catch (err) {
        console.error('Error fetching app settings:', err);
        const local = localStorage.getItem('kutub_admin_settings');
        return local ? JSON.parse(local) : null;
    }
};

/**
 * Menyimpan setelan aplikasi ke Supabase & localStorage
 */
export const saveAppSettings = async (settings) => {
    try {
        localStorage.setItem('kutub_admin_settings', JSON.stringify(settings));
        
        const { data: userAuth } = await supabase.auth.getUser();
        const { data, error } = await supabase
            .from('app_settings')
            .upsert({
                key: 'general',
                value: settings,
                description: 'Setelan Rekening Transfer & Kontak CS',
                updated_by: userAuth?.user?.id || null,
                updated_at: new Date().toISOString()
            })
            .select()
            .single();

        if (error) {
            console.warn('Simpan ke Supabase gagal, tersimpan lokal:', error.message);
        }
        return data || { value: settings };
    } catch (err) {
        console.error('Error saving app settings:', err);
        return { value: settings };
    }
};

/**
 * Menambah anggota admin baru (Khusus Super Admin)
 */
export const addAdminMember = async ({ userId, email, role, displayName }) => {
    const { data: userAuth } = await supabase.auth.getUser();
    const { data, error } = await supabase
        .from('admin_users')
        .insert([{
            user_id: userId,
            email,
            role: role || 'admin_basic',
            display_name: displayName || email.split('@')[0],
            is_active: true,
            created_by: userAuth?.user?.id || null
        }])
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Mengubah peran atau status aktif admin
 */
export const updateAdminMember = async (id, updates = {}) => {
    const payload = {};
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.isActive !== undefined) payload.is_active = updates.isActive;
    if (updates.is_active !== undefined) payload.is_active = updates.is_active;
    if (updates.displayName !== undefined) payload.display_name = updates.displayName;
    if (updates.display_name !== undefined) payload.display_name = updates.display_name;
    payload.updated_at = new Date().toISOString();

    const { data, error } = await supabase
        .from('admin_users')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Menghapus admin dari tim (Cabut hak akses sepenuhnya)
 */
export const deleteAdminMember = async (id) => {
    const { error } = await supabase
        .from('admin_users')
        .delete()
        .eq('id', id);

    if (error) throw error;
    return true;
};

/**
 * Mencabut hak akses admin langsung berdasarkan User ID (Pembersihan Anomali)
 */
export const revokeAdminAccessByUserId = async (userId) => {
    if (!supabase || !userId) return false;
    try {
        await supabase.from('admin_users').delete().eq('user_id', userId);
        return true;
    } catch (err) {
        console.error('Error in revokeAdminAccessByUserId:', err);
        return false;
    }
};

/**
 * Update nomor telepon / WhatsApp santri di tabel profiles
 */
export const updateUserPhone = async (userId, phoneNumber) => {
    if (!supabase || !userId) return { success: false, error: 'User ID tidak valid' };
    try {
        const cleanPhone = formatWhatsAppNumber(phoneNumber);
        
        // 1. Coba update ke kolom phone_number di tabel profiles
        let { error } = await supabase
            .from('profiles')
            .update({ phone_number: cleanPhone })
            .eq('id', userId);

        // 2. Fallback jika kolom bernama 'phone'
        if (error && error.message && (error.message.includes('column "phone_number" does not exist') || error.message.includes('phone_number'))) {
            const fallback = await supabase
                .from('profiles')
                .update({ phone: cleanPhone })
                .eq('id', userId);
            error = fallback.error;
        }

        if (error) {
            console.error('Gagal update nomor HP user:', error);
            return { success: false, error: error.message };
        }

        // 3. Catat ke audit log admin secara non-blocking
        try {
            await logAdminAction({
                action: 'update_user_phone',
                targetType: 'profiles',
                targetId: userId,
                details: { phone: cleanPhone }
            });
        } catch (auditErr) {
            console.warn('Gagal mencatat audit log update_user_phone:', auditErr);
        }

        return { success: true };
    } catch (err) {
        console.error('Error updateUserPhone:', err);
        return { success: false, error: err.message };
    }
};

/**
 * SUPER ADMIN: Update Order / Transaksi Pembukuan
 * Memanggil RPC update_order_admin_rpc atau fallback ke pembaruan tabel langsung
 */
export const updateOrderAdmin = async (orderId, updates) => {
    if (!orderId) return { success: false, error: 'Order ID tidak valid' };
    try {
        const { data, error } = await supabase.rpc('update_order_admin_rpc', {
            p_order_id: orderId,
            p_updates: updates
        });

        if (error) {
            console.warn('RPC update_order_admin_rpc gagal, mencoba direct update:', error.message);
            const updatePayload = {
                ...updates,
                updated_at: new Date().toISOString()
            };
            const { data: directData, error: directError } = await supabase
                .from('orders')
                .update(updatePayload)
                .eq('id', orderId)
                .select()
                .single();

            if (directError) throw directError;

            // Catat audit log jika bisa
            await logAdminAction({
                action: 'update_order',
                targetType: 'order',
                targetId: orderId,
                details: updates
            });

            return { success: true, data: directData };
        }

        return { success: true, data };
    } catch (err) {
        console.error('Error updateOrderAdmin:', err);
        return { success: false, error: err.message || 'Gagal memperbarui pesanan' };
    }
};

/**
 * SUPER ADMIN: Hapus Order / Transaksi Pembukuan
 * Memanggil RPC delete_order_admin_rpc yang menangani relasi foreign key voucher & entitlements
 */
export const deleteOrderAdmin = async (orderId) => {
    if (!orderId) return { success: false, error: 'Order ID tidak valid' };
    try {
        const { data, error } = await supabase.rpc('delete_order_admin_rpc', {
            p_order_id: orderId
        });

        if (error) {
            console.warn('RPC delete_order_admin_rpc gagal, mencoba fallback cascade manual:', error.message);
            // 1. Hapus klaim voucher jika ada
            await supabase.from('voucher_redemptions').delete().eq('order_id', orderId);
            // 2. Putus relasi entitlements agar data santri tidak rusak
            await supabase.from('entitlements').update({ order_id: null }).eq('order_id', orderId);
            // 3. Hapus pesanan
            const { error: delError } = await supabase.from('orders').delete().eq('id', orderId);
            if (delError) throw delError;

            await logAdminAction({
                action: 'delete_order',
                targetType: 'order',
                targetId: orderId,
                details: { orderId }
            });

            return { success: true };
        }

        return { success: true, data };
    } catch (err) {
        console.error('Error deleteOrderAdmin:', err);
        return { success: false, error: err.message || 'Gagal menghapus pesanan' };
    }
};

/**
 * SUPER ADMIN: Catat Transaksi Pembayaran Manual / Offline (Kas/Tunai)
 */
export const createManualOrderAdmin = async ({
    userEmail,
    bookSlug = 'all-books-vip',
    orderType = 'buy',
    amount = 0,
    durationDays = null,
    adminNote = 'Pencatatan manual Super Admin',
    createdAt = null
}) => {
    if (!userEmail) return { success: false, error: 'Email santri/pembeli harus diisi' };
    try {
        const { data, error } = await supabase.rpc('create_manual_order_admin_rpc', {
            p_user_email: userEmail.trim(),
            p_book_slug: bookSlug,
            p_order_type: orderType,
            p_amount: Number(amount) || 0,
            p_duration_days: durationDays ? parseInt(durationDays, 10) : null,
            p_admin_note: adminNote,
            p_created_at: createdAt ? new Date(createdAt).toISOString() : null
        });

        if (error) {
            console.warn('RPC create_manual_order_admin_rpc gagal, mencoba direct insert:', error.message);
            const date = createdAt ? new Date(createdAt) : new Date();
            const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
            const orderNumber = `MAN-${dateStr}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

            const { data: authData } = await supabase.auth.getUser();
            const adminUser = authData?.user;

            // Cari user_id dari profil jika ada
            const { data: prof } = await supabase
                .from('profiles')
                .select('id, full_name')
                .ilike('email', userEmail.trim())
                .limit(1)
                .maybeSingle();

            const { data: newOrder, error: insError } = await supabase
                .from('orders')
                .insert({
                    order_number: orderNumber,
                    user_id: prof?.id || adminUser?.id,
                    user_email: userEmail.trim(),
                    user_name: prof?.full_name || 'Transaksi Manual / Offline',
                    book_slug: bookSlug,
                    order_type: orderType,
                    duration_days: durationDays ? parseInt(durationDays, 10) : null,
                    original_amount: Number(amount) || 0,
                    discount_amount: 0,
                    amount: Number(amount) || 0,
                    status: 'confirmed',
                    payment_method: 'manual_cash',
                    admin_note: adminNote,
                    created_at: date.toISOString(),
                    updated_at: date.toISOString()
                })
                .select()
                .single();

            if (insError) throw insError;

            await logAdminAction({
                action: 'create_manual_order',
                targetType: 'order',
                targetId: newOrder?.id,
                details: { orderNumber, amount, userEmail }
            });

            return { success: true, data: newOrder };
        }

        return { success: true, data };
    } catch (err) {
        console.error('Error createManualOrderAdmin:', err);
        return { success: false, error: err.message || 'Gagal mencatat transaksi manual' };
    }
};

