import React, { useState, useEffect } from 'react';
import { 
    KeyRound, 
    Search, 
    CheckCircle2, 
    Clock, 
    XCircle, 
    ShieldAlert, 
    Plus, 
    RefreshCw, 
    UserCheck,
    Loader2,
    BookOpen,
    Sparkles,
    Calendar,
    Crown,
    Filter
} from 'lucide-react';
import { fetchEntitlements, extendBookAccess, revokeBookAccess } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import GrantAccessModal from '../../components/admin/GrantAccessModal';

const AdminAccessPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [entitlements, setEntitlements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'expiring_soon', 'expired', 'revoked'
    const [accessTypeFilter, setAccessTypeFilter] = useState('all'); // 'all', 'buy', 'rent'
    const [search, setSearch] = useState('');

    // Modal Beri Akses
    const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);

    // Modal Perpanjang Masa Sewa
    const [isExtendModalOpen, setIsExtendModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [extendDays, setExtendDays] = useState(30);

    // Modal Cabut Hak Akses
    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
    const [revokeReason, setRevokeReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await fetchEntitlements({ 
                statusFilter: statusFilter !== 'all' ? statusFilter : undefined,
                accessType: accessTypeFilter !== 'all' ? accessTypeFilter : undefined,
                search 
            });
            setEntitlements(data || []);
        } catch (err) {
            console.error('Failed to load entitlements:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [statusFilter, accessTypeFilter]);

    // Handle Search on Enter or debounce
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        loadData();
    };

    const handleOpenExtend = (item) => {
        setSelectedItem(item);
        setExtendDays(30);
        setIsExtendModalOpen(true);
    };

    const handleConfirmExtend = async () => {
        if (!selectedItem) return;
        setActionLoading(true);
        try {
            await extendBookAccess({
                entitlementId: selectedItem.id,
                addDays: extendDays,
                reason: `Perpanjangan sewa ${extendDays} hari oleh admin`
            });
            setIsExtendModalOpen(false);
            loadData();
        } catch (err) {
            alert('Gagal memperpanjang akses: ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleOpenRevoke = (item) => {
        setSelectedItem(item);
        setRevokeReason('');
        setIsRevokeModalOpen(true);
    };

    const handleConfirmRevoke = async () => {
        if (!selectedItem) return;
        setActionLoading(true);
        try {
            await revokeBookAccess({
                entitlementId: selectedItem.id,
                reason: revokeReason || 'Dicabut oleh admin'
            });
            setIsRevokeModalOpen(false);
            loadData();
        } catch (err) {
            alert('Gagal mencabut hak akses: ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    // Statistik Ringkas
    const totalCount = entitlements.length;
    const permanentCount = entitlements.filter(e => e.access_type === 'buy' || !e.ends_at).length;
    const activeRentalCount = entitlements.filter(e => e.access_type === 'rent' && e.status === 'active').length;
    const expiredCount = entitlements.filter(e => e.status === 'expired' || e.status === 'revoked').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <KeyRound className="w-6 h-6 text-primary" />
                        <span>Hak Akses Kitab Santri</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Daftar kepemilikan kitab permanen (beli) dan sewa berbatas waktu per-santri
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-muted transition flex items-center gap-2 text-foreground"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                    </button>
                    <button
                        onClick={() => setIsGrantModalOpen(true)}
                        className="px-4 py-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Beri Akses / Hibah</span>
                    </button>
                </div>
            </div>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm">
                    <div className="text-xs font-medium text-muted-foreground">Total Hak Akses</div>
                    <div className="text-2xl font-black text-foreground mt-1">{totalCount}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Tercatat di sistem</div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 shadow-sm">
                    <div className="text-xs font-bold text-primary flex items-center gap-1">
                        <span>💎</span>
                        <span>Beli Permanen</span>
                    </div>
                    <div className="text-2xl font-black text-primary mt-1">{permanentCount}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Akses seumur hidup</div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/20 shadow-sm">
                    <div className="text-xs font-bold text-blue-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Sewa Aktif</span>
                    </div>
                    <div className="text-2xl font-black text-blue-600 mt-1">{activeRentalCount}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Masa sewa berjalan</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm">
                    <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Habis / Dicabut</span>
                    </div>
                    <div className="text-2xl font-black text-muted-foreground mt-1">{expiredCount}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Perlu perpanjangan</div>
                </div>
            </div>

            {/* Filter Skema & Search Bar */}
            <div className="space-y-3">
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <form onSubmit={handleSearchSubmit} className="relative flex-1">
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Cari santri, email, judul kitab, atau catatan..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </form>

                    {/* Filter Jenis Skema (Beli vs Sewa) */}
                    <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl border border-border/80">
                        {[
                            { id: 'all', label: 'Semua Skema' },
                            { id: 'buy', label: '💎 Beli Permanen' },
                            { id: 'rent', label: '⏱️ Sewa Waktu' },
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setAccessTypeFilter(t.id)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                                    accessTypeFilter === t.id
                                        ? 'bg-card text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Filter Status Waktu */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                        { id: 'all', label: 'Semua Status' },
                        { id: 'active', label: '🟢 Aktif' },
                        { id: 'expiring_soon', label: '🟡 Segera Berakhir (<3 Hari)' },
                        { id: 'expired', label: '🔴 Kedaluwarsa' },
                        { id: 'revoked', label: '⛔ Dicabut' },
                    ].map(f => (
                        <button
                            key={f.id}
                            onClick={() => setStatusFilter(f.id)}
                            className={`px-3 py-1 text-xs font-medium rounded-lg transition whitespace-nowrap ${
                                statusFilter === f.id
                                    ? 'bg-primary/10 text-primary border border-primary/30 font-bold'
                                    : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tabel Hak Akses Kitab */}
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">Memuat daftar hak akses...</span>
                    </div>
                ) : entitlements.length === 0 ? (
                    <div className="p-12 text-center text-xs text-muted-foreground">
                        Tidak ada hak akses yang sesuai dengan filter.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground font-bold uppercase text-[10px] tracking-wider">
                                    <th className="p-4">Santri / Pengguna</th>
                                    <th className="p-4">Judul Kitab</th>
                                    <th className="p-4">Skema Akses</th>
                                    <th className="p-4">Status & Masa Berlaku</th>
                                    <th className="p-4">Catatan / Keterangan</th>
                                    <th className="p-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/40">
                                {entitlements.map((item) => {
                                    const isBuy = item.access_type === 'buy' || !item.ends_at;

                                    return (
                                        <tr key={item.id} className="hover:bg-muted/20 transition">
                                            {/* Santri */}
                                            <td className="p-4">
                                                <div className="font-bold text-foreground text-xs">
                                                    {item.user_name || item.user_email || 'Santri'}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground">{item.user_email}</div>
                                            </td>

                                            {/* Kitab */}
                                            <td className="p-4">
                                                <div className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                                                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                                                    <span>{item.book_title || item.book_slug}</span>
                                                </div>
                                            </td>

                                            {/* Skema */}
                                            <td className="p-4">
                                                {isBuy ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold border border-primary/20 text-[11px]">
                                                        <span>💎</span>
                                                        <span>Beli Permanen</span>
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 font-medium border border-blue-500/20 text-[11px]">
                                                        <Clock className="w-3 h-3" />
                                                        <span>Sewa Waktu</span>
                                                    </span>
                                                )}
                                            </td>

                                            {/* Status & Masa Berlaku */}
                                            <td className="p-4">
                                                {isBuy ? (
                                                    <div className="flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                        <span>Aktif Selamanya</span>
                                                    </div>
                                                ) : item.status === 'active' ? (
                                                    <div>
                                                        <div className="flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            <span>Aktif ({item.remaining_days} hari lagi)</span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground mt-0.5">
                                                            s/d {item.ends_at ? new Date(item.ends_at).toLocaleDateString('id-ID') : '-'}
                                                        </div>
                                                    </div>
                                                ) : item.status === 'expiring_soon' ? (
                                                    <div>
                                                        <div className="flex items-center gap-1 text-amber-600 font-bold text-[11px]">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            <span>Segera Habis ({item.remaining_days} hari)</span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground mt-0.5">
                                                            s/d {item.ends_at ? new Date(item.ends_at).toLocaleDateString('id-ID') : '-'}
                                                        </div>
                                                    </div>
                                                ) : item.status === 'expired' ? (
                                                    <div className="text-destructive font-medium text-[11px] flex items-center gap-1">
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        <span>Kedaluwarsa</span>
                                                    </div>
                                                ) : (
                                                    <div className="text-muted-foreground text-[11px] flex items-center gap-1">
                                                        <ShieldAlert className="w-3.5 h-3.5" />
                                                        <span>Dicabut</span>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Catatan */}
                                            <td className="p-4 text-muted-foreground text-[11px]">
                                                {item.notes || '-'}
                                            </td>

                                            {/* Aksi */}
                                            <td className="p-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {!isBuy && (
                                                        <button
                                                            onClick={() => handleOpenExtend(item)}
                                                            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-border bg-card hover:bg-muted text-foreground transition"
                                                            title="Perpanjang masa sewa"
                                                        >
                                                            + Perpanjang
                                                        </button>
                                                    )}

                                                    {!item.is_revoked && (
                                                        <button
                                                            onClick={() => handleOpenRevoke(item)}
                                                            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-destructive/20 bg-destructive/5 hover:bg-destructive/10 text-destructive transition"
                                                            title="Cabut hak akses kitab ini"
                                                        >
                                                            Cabut
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Perpanjang Masa Sewa */}
            {isExtendModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
                        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Clock className="w-5 h-5 text-primary" />
                            <span>Perpanjang Masa Sewa Kitab</span>
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Perpanjang akses <b>{selectedItem.book_title || selectedItem.book_slug}</b> untuk <b>{selectedItem.user_name || selectedItem.user_email}</b>.
                        </p>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-foreground">Tambah Durasi</label>
                            <div className="grid grid-cols-3 gap-2">
                                {[
                                    { days: 7, label: '+7 Hari' },
                                    { days: 30, label: '+30 Hari (1 Bulan)' },
                                    { days: 90, label: '+90 Hari (3 Bulan)' },
                                ].map(p => (
                                    <button
                                        key={p.days}
                                        type="button"
                                        onClick={() => setExtendDays(p.days)}
                                        className={`p-2 text-center rounded-lg border text-xs font-semibold transition ${
                                            extendDays === p.days
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                onClick={() => setIsExtendModalOpen(false)}
                                disabled={actionLoading}
                                className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted transition text-muted-foreground"
                            >
                                Batal
                            </button>
                            <button
                                onClick={handleConfirmExtend}
                                disabled={actionLoading}
                                className="px-4 py-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition flex items-center gap-2"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                <span>Simpan Perpanjangan</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Cabut Hak Akses */}
            {isRevokeModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-4">
                        <h3 className="text-base font-bold text-destructive flex items-center gap-2">
                            <ShieldAlert className="w-5 h-5" />
                            <span>Konfirmasi Pencabutan Akses</span>
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Apakah Anda yakin ingin mencabut akses <b>{selectedItem.book_title || selectedItem.book_slug}</b> dari <b>{selectedItem.user_name || selectedItem.user_email}</b>?
                        </p>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">Alasan Pencabutan (Opsional)</label>
                            <input
                                type="text"
                                placeholder="Contoh: Permintaan pembatalan, pelanggaran hak cipta..."
                                value={revokeReason}
                                onChange={(e) => setRevokeReason(e.target.value)}
                                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-destructive/20"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                onClick={() => setIsRevokeModalOpen(false)}
                                disabled={actionLoading}
                                className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted transition text-muted-foreground"
                            >
                                Batal
                            </button>
                            <button
                                onClick={handleConfirmRevoke}
                                disabled={actionLoading}
                                className="px-4 py-2 text-xs font-bold rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-sm transition flex items-center gap-2"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                <span>Ya, Cabut Akses</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Beri Hak Akses / Hibah */}
            <GrantAccessModal
                isOpen={isGrantModalOpen}
                onClose={() => setIsGrantModalOpen(false)}
                onSuccess={loadData}
            />
        </div>
    );
};

export default AdminAccessPage;
