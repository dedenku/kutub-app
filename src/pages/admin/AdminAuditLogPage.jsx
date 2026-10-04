import React, { useState, useEffect } from 'react';
import { History, RefreshCw, ShieldCheck, Loader2 } from 'lucide-react';
import { fetchAuditLogs } from '../../utils/adminService';
import { supabase } from '../../lib/supabaseClient';

const getActionBadgeClass = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('GRANT') || act.includes('CONFIRM') || act.includes('CREATE') || act.includes('INSERT')) {
        return 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20';
    }
    if (act.includes('EXTEND') || act.includes('UPDATE') || act.includes('EDIT')) {
        return 'bg-sky-500/10 text-sky-600 border border-sky-500/20';
    }
    if (act.includes('REVOKE') || act.includes('REJECT') || act.includes('DELETE')) {
        return 'bg-rose-500/10 text-rose-600 border border-rose-500/20';
    }
    return 'bg-purple-500/10 text-purple-600 border border-purple-500/20';
};

const formatAuditDetails = (action, details) => {
    if (!details || typeof details !== 'object') return String(details || '-');
    
    // Human-friendly description based on common actions
    if (details.order_number) {
        if (action === 'update_order') {
            const nominalPart = details.new_amount !== undefined 
                ? `Nominal: Rp ${Number(details.new_amount).toLocaleString('id-ID')}` 
                : '';
            const statusPart = details.new_status ? `Status: ${details.new_status}` : '';
            return `Edit Transaksi ${details.order_number} ${nominalPart ? '• ' + nominalPart : ''} ${statusPart ? '• ' + statusPart : ''}`;
        }
        if (action === 'delete_order') {
            return `Hapus Transaksi ${details.order_number} (Rp ${Number(details.amount || 0).toLocaleString('id-ID')}) milik ${details.user_email || 'Santri'}`;
        }
        if (action === 'create_manual_order') {
            return `Catat Transaksi Manual ${details.order_number} (Rp ${Number(details.amount || 0).toLocaleString('id-ID')}) untuk ${details.user_email || 'Santri'}`;
        }
        return `Pesanan ${details.order_number} • Rp ${Number(details.amount || 0).toLocaleString('id-ID')}`;
    }

    if (details.book_slug && (details.user_email || details.user_id)) {
        const target = details.user_email || details.user_id;
        const type = details.access_type === 'buy' ? 'Beli Permanen' : `Sewa ${details.duration_days || ''} hari`;
        return `Kitab ${details.book_slug} untuk ${target} (${type})`;
    }
    if (details.order_id) {
        return `Pesanan ID: ${details.order_id} ${details.note ? '• ' + details.note : ''}`;
    }
    if (details.code) {
        return `Kode Voucher: ${details.code} (Diskon ${details.discount_percent}%)`;
    }
    return JSON.stringify(details);
};

const AdminAuditLogPage = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadLogs = async () => {
        setLoading(true);
        try {
            const data = await fetchAuditLogs(100);
            
            // Cari user_id yang belum memiliki user_email di details
            const userIdsToFetch = new Set();
            (data || []).forEach(log => {
                const details = log.details || {};
                const uid = details.user_id || (log.target_type === 'profiles' ? log.target_id : null);
                if (uid && !details.user_email) {
                    userIdsToFetch.add(uid);
                }
            });

            const profileMap = new Map();
            if (userIdsToFetch.size > 0) {
                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('id, email, full_name')
                    .in('id', Array.from(userIdsToFetch));

                (profiles || []).forEach(p => {
                    profileMap.set(p.id, { email: p.email, name: p.full_name });
                });
            }

            // Perkaya details agar user_email & user_name tampil di Raw JSON
            const enriched = (data || []).map(log => {
                const details = log.details ? { ...log.details } : {};
                const uid = details.user_id || (log.target_type === 'profiles' ? log.target_id : null);

                if (uid && profileMap.has(uid) && !details.user_email) {
                    const prof = profileMap.get(uid);
                    return {
                        ...log,
                        details: {
                            user_email: prof.email || '-',
                            user_name: prof.name || '-',
                            ...details
                        }
                    };
                }
                return log;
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
                        Catatan audit seluruh tindakan sensitif (pemberian akses, perpanjangan, konfirmasi pesanan) oleh admin
                    </p>
                </div>

                <button
                    onClick={loadLogs}
                    disabled={loading}
                    className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer self-start sm:self-auto"
                >
                    <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Audit Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4">Waktu</th>
                                <th className="p-4">Pelaku (Admin)</th>
                                <th className="p-4">Tindakan</th>
                                <th className="p-4">Rincian Aktivitas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                                        <span>Memuat riwayat log...</span>
                                    </td>
                                </tr>
                            ) : logs.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="p-8 text-center text-muted-foreground">
                                        Belum ada riwayat aktivitas yang tercatat.
                                    </td>
                                </tr>
                            ) : (
                                logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-muted/30 transition">
                                        <td className="p-4 text-muted-foreground font-mono text-[11px] whitespace-nowrap">
                                            {new Date(log.created_at).toLocaleString('id-ID')}
                                        </td>
                                        <td className="p-4">
                                            <div className="font-bold text-foreground">{log.actor_email || 'System'}</div>
                                            <span className="text-[10px] font-bold text-primary px-1.5 py-0.5 rounded bg-primary/10">
                                                {log.actor_role || 'admin'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <span className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] inline-block ${getActionBadgeClass(log.action)}`}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-xs font-semibold text-foreground">
                                                {formatAuditDetails(log.action, log.details)}
                                            </div>
                                            <details className="mt-1">
                                                <summary className="text-[10px] text-muted-foreground cursor-pointer hover:underline">
                                                    Lihat Raw JSON
                                                </summary>
                                                <pre className="text-[10px] text-muted-foreground font-mono bg-muted/40 p-2 rounded-xl max-w-md overflow-x-auto mt-1">
                                                    {JSON.stringify(log.details, null, 2)}
                                                </pre>
                                            </details>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdminAuditLogPage;
