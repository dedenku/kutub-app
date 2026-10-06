import React, { useState, useEffect, useMemo } from 'react';
import { 
    History, 
    RefreshCw, 
    Search, 
    User, 
    BookOpen, 
    Crown, 
    CreditCard, 
    Phone, 
    FileText, 
    Layers, 
    Loader2, 
    Filter,
    Shield,
    CheckCircle2,
    XCircle,
    Clock,
    AlertCircle
} from 'lucide-react';
import { fetchAuditLogs } from '../../utils/adminService';
import { supabase } from '../../lib/supabaseClient';

const getActionBadgeClass = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('GRANT') || act.includes('CONFIRM') || act.includes('CREATE') || act.includes('INSERT') || act.includes('REACTIVATE')) {
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    }
    if (act.includes('EXTEND') || act.includes('UPDATE') || act.includes('EDIT')) {
        return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20';
    }
    if (act.includes('REVOKE') || act.includes('REJECT') || act.includes('DELETE')) {
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20';
    }
    return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20';
};

const formatAuditDetails = (action, details = {}) => {
    if (!details || typeof details !== 'object') return String(details || '-');

    const userName = details.user_name || details.userName || '';
    const userEmail = details.user_email || details.userEmail || '';
    const userDisplay = userName && userEmail && userName !== userEmail
        ? `${userName} (${userEmail})`
        : (userEmail || userName || 'Santri');

    // 1. Pesanan / Transaksi
    if (action === 'confirm_order') {
        const orderNum = details.order_number || details.order_id || 'Pesanan';
        const nominal = details.amount !== undefined ? ` • Rp ${Number(details.amount).toLocaleString('id-ID')}` : '';
        const item = details.book_slug ? ` [${details.book_slug}]` : '';
        return `Konfirmasi pesanan ${orderNum}${nominal}${item} untuk ${userDisplay}`;
    }

    if (action === 'reject_order') {
        const orderNum = details.order_number || details.order_id || 'Pesanan';
        const reason = details.reason ? ` • Alasan: "${details.reason}"` : '';
        return `Tolak pesanan ${orderNum} milik ${userDisplay}${reason}`;
    }

    if (action === 'update_order') {
        const orderNum = details.order_number || details.order_id || 'Pesanan';
        const nominalPart = details.new_amount !== undefined 
            ? ` • Nominal: Rp ${Number(details.new_amount).toLocaleString('id-ID')}` 
            : (details.amount !== undefined ? ` • Rp ${Number(details.amount).toLocaleString('id-ID')}` : '');
        const statusPart = details.status || details.new_status ? ` • Status: ${details.status || details.new_status}` : '';
        return `Edit transaksi ${orderNum} milik ${userDisplay}${nominalPart}${statusPart}`;
    }

    if (action === 'delete_order') {
        const orderNum = details.order_number || details.order_id || 'Pesanan';
        const nominal = details.amount !== undefined ? ` (Rp ${Number(details.amount).toLocaleString('id-ID')})` : '';
        return `Hapus data transaksi ${orderNum}${nominal} milik ${userDisplay}`;
    }

    if (action === 'create_manual_order') {
        const orderNum = details.order_number || 'Pesanan Manual';
        const nominal = details.amount !== undefined ? ` (Rp ${Number(details.amount).toLocaleString('id-ID')})` : '';
        const item = details.book_slug ? ` untuk kitab ${details.book_slug}` : '';
        return `Catat transaksi manual ${orderNum}${nominal}${item} untuk ${userDisplay}`;
    }

    // 2. Akses Kitab
    if (action === 'grant_batch_book_access') {
        const count = details.totalUsers || 1;
        const type = details.accessType === 'buy' ? 'Beli Permanen' : `Sewa ${details.durationDays || ''} hari`;
        const books = Array.isArray(details.bookSlugs) ? details.bookSlugs.join(', ') : (details.book_slug || 'Kitab');
        if (count > 1) {
            return `Beri akses kitab [${books}] (${type}) kepada ${count} santri: ${details.user_name || details.user_email || ''}`;
        }
        return `Beri akses kitab [${books}] (${type}) untuk ${userDisplay}`;
    }

    if (action === 'extend_book_access') {
        const book = details.book_slug ? `kitab ${details.book_slug}` : 'kitab';
        const days = details.addDays ? `+${details.addDays} hari` : 'masa aktif';
        const reason = details.reason ? ` • Alasan: "${details.reason}"` : '';
        return `Perpanjang masa sewa ${book} (${days}) untuk ${userDisplay}${reason}`;
    }

    if (action === 'revoke_book_access') {
        const book = details.book_slug ? `kitab ${details.book_slug}` : 'kitab';
        const reason = details.reason ? ` • Alasan: "${details.reason}"` : '';
        return `Cabut hak akses ${book} milik ${userDisplay}${reason}`;
    }

    if (action === 'reactivate_book_access') {
        const book = details.book_slug ? `kitab ${details.book_slug}` : 'kitab';
        const reason = details.reason ? ` • Alasan: "${details.reason}"` : '';
        return `Aktifkan kembali hak akses ${book} untuk ${userDisplay}${reason}`;
    }

    // 3. Akses VIP
    if (action === 'grant_batch_vip_access') {
        const count = details.totalUsers || 1;
        const type = details.isPermanent ? 'VIP Permanen' : `VIP ${details.durationDays || ''} hari`;
        if (count > 1) {
            return `Beri status ${type} kepada ${count} santri: ${details.user_name || details.user_email || ''}`;
        }
        return `Beri status ${type} untuk ${userDisplay}`;
    }

    if (action === 'revoke_vip_access') {
        const reason = details.reason ? ` • Alasan: "${details.reason}"` : '';
        return `Cabut status VIP santri milik ${userDisplay}${reason}`;
    }

    // 4. Profil Santri
    if (action === 'update_user_phone') {
        return `Ubah nomor WhatsApp menjadi "${details.phone || '-'}" untuk ${userDisplay}`;
    }

    // 5. Voucher Promo
    if (details.code) {
        return `Voucher promo: ${details.code} (Diskon ${details.discount_percent || 0}%)`;
    }

    // Default fallback
    if (details.order_number) {
        return `Pesanan ${details.order_number} • Rp ${Number(details.amount || 0).toLocaleString('id-ID')} (${userDisplay})`;
    }
    if (details.book_slug) {
        return `Kitab ${details.book_slug} untuk ${userDisplay}`;
    }

    return JSON.stringify(details);
};

const AdminAuditLogPage = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const loadLogs = async () => {
        setLoading(true);
        try {
            const data = await fetchAuditLogs(150);
            const rawLogs = data || [];

            // 1. Identifikasi id yang butuh data tambahan (backfill enrichment historis)
            const userIdsToFetch = new Set();
            const entitlementIdsToFetch = new Set();
            const orderIdsToFetch = new Set();
            const orderNumbersToFetch = new Set();

            rawLogs.forEach(log => {
                const d = log.details || {};
                const uid = d.user_id || (log.target_type === 'profiles' ? log.target_id : null);
                if (uid && (!d.user_email || !d.user_name)) {
                    userIdsToFetch.add(uid);
                }

                // Cek apakah aksi terkait entitlement dan belum ada nama santri
                const eid = d.entitlementId || (log.target_type === 'entitlements' || log.target_type === 'entitlement' ? log.target_id : null);
                if (eid && (!d.user_email || !d.user_name)) {
                    entitlementIdsToFetch.add(eid);
                }

                // Cek apakah aksi terkait pesanan dan belum ada nama santri
                const oid = d.order_id || d.orderId || (log.target_type === 'order' ? log.target_id : null);
                if (oid && (!d.user_email || !d.user_name)) {
                    orderIdsToFetch.add(oid);
                }
                if (d.order_number && (!d.user_email || !d.user_name)) {
                    orderNumbersToFetch.add(d.order_number);
                }
            });

            // 2. Fetch data entitlements & orders jika diperlukan
            const entMap = new Map();
            if (entitlementIdsToFetch.size > 0) {
                try {
                    const { data: ents } = await supabase
                        .from('entitlements')
                        .select('id, user_id, book_slug')
                        .in('id', Array.from(entitlementIdsToFetch));
                    (ents || []).forEach(e => {
                        entMap.set(e.id, e);
                        if (e.user_id) userIdsToFetch.add(e.user_id);
                    });
                } catch (e) {
                    console.warn('Gagal backfill entitlement logs:', e);
                }
            }

            const ordMap = new Map();
            if (orderIdsToFetch.size > 0 || orderNumbersToFetch.size > 0) {
                try {
                    let ordQuery = supabase.from('orders').select('id, order_number, user_id, user_email, user_name, book_slug, amount');
                    if (orderIdsToFetch.size > 0) {
                        ordQuery = ordQuery.in('id', Array.from(orderIdsToFetch));
                    }
                    const { data: ords } = await ordQuery;
                    (ords || []).forEach(o => {
                        ordMap.set(o.id, o);
                        if (o.order_number) ordMap.set(o.order_number, o);
                        if (o.user_id) userIdsToFetch.add(o.user_id);
                    });
                } catch (e) {
                    console.warn('Gagal backfill orders logs:', e);
                }
            }

            // 3. Fetch profil santri untuk seluruh user_id yang terkumpul
            const profileMap = new Map();
            if (userIdsToFetch.size > 0) {
                try {
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, email, full_name')
                        .in('id', Array.from(userIdsToFetch));

                    (profiles || []).forEach(p => {
                        profileMap.set(p.id, { email: p.email, name: p.full_name });
                    });
                } catch (e) {
                    console.warn('Gagal backfill profiles logs:', e);
                }
            }

            // 4. Perkaya setiap log agar selalu memuat user_name & user_email yang valid
            const enriched = rawLogs.map(log => {
                const details = log.details ? { ...log.details } : {};
                
                // Cek dari entitlement jika ada
                const eid = details.entitlementId || (log.target_type === 'entitlements' || log.target_type === 'entitlement' ? log.target_id : null);
                if (eid && entMap.has(eid)) {
                    const ent = entMap.get(eid);
                    if (!details.book_slug) details.book_slug = ent.book_slug;
                    if (!details.user_id) details.user_id = ent.user_id;
                }

                // Cek dari order jika ada
                const oid = details.order_id || details.orderId || (log.target_type === 'order' ? log.target_id : null);
                const oNum = details.order_number;
                const ord = (oid && ordMap.get(oid)) || (oNum && ordMap.get(oNum));
                if (ord) {
                    if (!details.order_number) details.order_number = ord.order_number;
                    if (!details.user_email && ord.user_email) details.user_email = ord.user_email;
                    if (!details.user_name && ord.user_name) details.user_name = ord.user_name;
                    if (!details.user_id && ord.user_id) details.user_id = ord.user_id;
                    if (!details.book_slug && ord.book_slug) details.book_slug = ord.book_slug;
                    if (details.amount === undefined && ord.amount !== undefined) details.amount = ord.amount;
                }

                // Cek dari profiles jika user_email / user_name masih belum ada
                const uid = details.user_id || (log.target_type === 'profiles' ? log.target_id : null);
                if (uid && profileMap.has(uid)) {
                    const prof = profileMap.get(uid);
                    if (!details.user_email) details.user_email = prof.email || '-';
                    if (!details.user_name) details.user_name = prof.name || prof.email || '-';
                }

                // Ambil string user yang rapi untuk ditampilkan di kolom tabel
                const targetUserName = details.user_name || details.userName || null;
                const targetUserEmail = details.user_email || details.userEmail || null;
                const totalUsers = details.totalUsers || (Array.isArray(details.users) ? details.users.length : null);

                return {
                    ...log,
                    details,
                    target_user_name: targetUserName,
                    target_user_email: targetUserEmail,
                    target_users_count: totalUsers
                };
            });

            setLogs(enriched);
        } catch (err) {
            console.error('Failed to load audit logs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs();
    }, []);

    // Filter data berdasarkan query pencarian dan kategori
    const filteredLogs = useMemo(() => {
        let result = logs;

        if (categoryFilter !== 'all') {
            result = result.filter(log => {
                const act = (log.action || '').toLowerCase();
                if (categoryFilter === 'access') {
                    return act.includes('book_access');
                }
                if (categoryFilter === 'vip') {
                    return act.includes('vip');
                }
                if (categoryFilter === 'order') {
                    return act.includes('order');
                }
                if (categoryFilter === 'user') {
                    return act.includes('phone') || log.target_type === 'profiles';
                }
                return true;
            });
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            result = result.filter(log => {
                const actorEmail = (log.actor_email || '').toLowerCase();
                const action = (log.action || '').toLowerCase();
                const userName = (log.target_user_name || '').toLowerCase();
                const userEmail = (log.target_user_email || '').toLowerCase();
                const detailsStr = JSON.stringify(log.details || {}).toLowerCase();

                return (
                    actorEmail.includes(q) ||
                    action.includes(q) ||
                    userName.includes(q) ||
                    userEmail.includes(q) ||
                    detailsStr.includes(q)
                );
            });
        }

        return result;
    }, [logs, searchQuery, categoryFilter]);

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <History className="w-6 h-6 text-indigo-500" />
                        <span>Log Aktivitas & Audit Trail</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Catatan audit transparan seluruh tindakan sensitif admin lengkap dengan identitas nama & email santri terkait
                    </p>
                </div>

                <button
                    onClick={loadLogs}
                    disabled={loading}
                    className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer self-start sm:self-auto flex items-center gap-2 text-xs font-bold"
                >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    <span>Segarkan Data</span>
                </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card border border-border p-3.5 rounded-3xl shadow-xs">
                {/* Search Box */}
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama santri, email, nomor order, tindakan, atau admin..."
                        className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-2xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
                    <button
                        onClick={() => setCategoryFilter('all')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs ${
                            categoryFilter === 'all'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                        }`}
                    >
                        Semua ({logs.length})
                    </button>
                    <button
                        onClick={() => setCategoryFilter('access')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs flex items-center gap-1 ${
                            categoryFilter === 'access'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                        }`}
                    >
                        <BookOpen size={12} />
                        <span>Akses Kitab</span>
                    </button>
                    <button
                        onClick={() => setCategoryFilter('vip')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs flex items-center gap-1 ${
                            categoryFilter === 'vip'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                        }`}
                    >
                        <Crown size={12} />
                        <span>VIP</span>
                    </button>
                    <button
                        onClick={() => setCategoryFilter('order')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs flex items-center gap-1 ${
                            categoryFilter === 'order'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                        }`}
                    >
                        <CreditCard size={12} />
                        <span>Pesanan</span>
                    </button>
                    <button
                        onClick={() => setCategoryFilter('user')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs flex items-center gap-1 ${
                            categoryFilter === 'user'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground'
                        }`}
                    >
                        <User size={12} />
                        <span>Santri</span>
                    </button>
                </div>
            </div>

            {/* Audit Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4 whitespace-nowrap">Waktu</th>
                                <th className="p-4 whitespace-nowrap">Pelaku (Admin)</th>
                                <th className="p-4 whitespace-nowrap">Tindakan</th>
                                <th className="p-4 whitespace-nowrap min-w-[220px]">Santri / User Terkait</th>
                                <th className="p-4 min-w-[320px]">Rincian Aktivitas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center text-muted-foreground">
                                        <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2 text-primary" />
                                        <span className="font-semibold text-xs">Memuat riwayat log & identitas santri...</span>
                                    </td>
                                </tr>
                            ) : filteredLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center text-muted-foreground">
                                        <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40 text-muted-foreground" />
                                        <p className="font-bold text-foreground">Tidak ada catatan log aktivitas yang cocok.</p>
                                        <p className="text-[11px] text-muted-foreground mt-0.5">
                                            {searchQuery ? 'Coba ubah kata kunci pencarian Anda.' : 'Belum ada riwayat aktivitas yang tercatat di sistem.'}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredLogs.map((log) => {
                                    const hasUser = Boolean(log.target_user_email || log.target_user_name);
                                    const isBatch = log.target_users_count && log.target_users_count > 1;

                                    return (
                                        <tr key={log.id} className="hover:bg-muted/30 transition">
                                            {/* Waktu */}
                                            <td className="p-4 text-muted-foreground font-mono text-[11px] whitespace-nowrap align-top">
                                                <div className="font-semibold text-foreground">
                                                    {new Date(log.created_at).toLocaleDateString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {new Date(log.created_at).toLocaleTimeString('id-ID', {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                        second: '2-digit'
                                                    })} WIB
                                                </div>
                                            </td>

                                            {/* Pelaku Admin */}
                                            <td className="p-4 align-top whitespace-nowrap">
                                                <div className="font-bold text-foreground">{log.actor_email || 'System'}</div>
                                                <span className="text-[10px] font-bold text-primary px-1.5 py-0.5 rounded-md bg-primary/10 inline-block mt-0.5">
                                                    {log.actor_role || 'admin'}
                                                </span>
                                            </td>

                                            {/* Tindakan */}
                                            <td className="p-4 align-top whitespace-nowrap">
                                                <span className={`font-bold px-2.5 py-1 rounded-full text-[10px] inline-block ${getActionBadgeClass(log.action)}`}>
                                                    {log.action}
                                                </span>
                                            </td>

                                            {/* Santri / User Terkait */}
                                            <td className="p-4 align-top">
                                                {isBatch ? (
                                                    <div className="space-y-1">
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold text-[10px]">
                                                            👥 {log.target_users_count} Santri Terpilih
                                                        </span>
                                                        <p className="text-[11px] text-muted-foreground leading-tight line-clamp-2" title={log.target_user_name || log.target_user_email}>
                                                            {log.target_user_name || log.target_user_email}
                                                        </p>
                                                    </div>
                                                ) : hasUser ? (
                                                    <div className="flex items-start gap-2">
                                                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                                                            {(log.target_user_name || log.target_user_email || 'U').charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-foreground text-xs truncate">
                                                                {log.target_user_name || log.target_user_email}
                                                            </div>
                                                            {log.target_user_email && (
                                                                <div className="text-[11px] text-muted-foreground font-mono truncate">
                                                                    {log.target_user_email}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted text-muted-foreground font-medium text-[10px]">
                                                        ⚙️ Sistem / Umum
                                                    </span>
                                                )}
                                            </td>

                                            {/* Rincian Aktivitas */}
                                            <td className="p-4 align-top">
                                                <div className="text-xs font-semibold text-foreground leading-relaxed">
                                                    {formatAuditDetails(log.action, log.details)}
                                                </div>

                                                <details className="mt-1.5 group">
                                                    <summary className="text-[10px] text-muted-foreground cursor-pointer hover:text-foreground font-semibold inline-flex items-center gap-1 transition">
                                                        <span>Lihat Metadata JSON</span>
                                                    </summary>
                                                    <pre className="text-[10px] text-muted-foreground font-mono bg-muted/40 p-2.5 rounded-2xl max-w-lg overflow-x-auto mt-1.5 border border-border/60">
                                                        {JSON.stringify(log.details, null, 2)}
                                                    </pre>
                                                </details>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer Count */}
                {!loading && filteredLogs.length > 0 && (
                    <div className="p-3.5 bg-muted/20 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Menampilkan <strong>{filteredLogs.length}</strong> riwayat log aktivitas</span>
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="text-primary hover:underline font-semibold cursor-pointer"
                            >
                                Reset filter pencarian
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminAuditLogPage;
