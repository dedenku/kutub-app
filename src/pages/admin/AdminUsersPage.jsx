import React, { useState, useEffect } from 'react';
import { 
    Users, 
    Search, 
    Shield, 
    BookOpen, 
    Clock, 
    CheckCircle2, 
    KeyRound, 
    RefreshCw, 
    Plus, 
    Loader2, 
    Crown, 
    Sparkles, 
    Calendar, 
    XCircle, 
    CheckSquare, 
    Square, 
    Check, 
    X,
    Layers,
    Award
} from 'lucide-react';
import { fetchUsersWithAccess, grantVipAccess, revokeVipAccess } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import GrantAccessModal from '../../components/admin/GrantAccessModal';

const AdminUsersPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [vipFilter, setVipFilter] = useState('all'); // 'all', 'vip_all', 'vip_permanent', 'vip_active', 'book_owners', 'regular'

    // Multi-Select Checkbox State
    const [selectedUserIds, setSelectedUserIds] = useState([]);

    // Modal Beri Akses / Hibah
    const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
    const [grantTargetUsers, setGrantTargetUsers] = useState([]);
    const [grantInitialMode, setGrantInitialMode] = useState('book');

    const [actionLoadingId, setActionLoadingId] = useState(null);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await fetchUsersWithAccess();
            setUsers(data || []);
            // Bersihkan seleksi jika user tidak ada lagi
            setSelectedUserIds(prev => prev.filter(id => data.some(u => u.id === id)));
        } catch (err) {
            console.error('Failed to load users:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Perhitungan Statistik
    const totalUsers = users.length;
    const totalVipPermanent = users.filter(u => u.vipStatus === 'permanent').length;
    const totalVipActive = users.filter(u => u.vipStatus === 'active').length;
    const totalBookOwners = users.filter(u => u.totalOwnedBooks > 0).length;

    // Filter Santri
    const filteredUsers = users.filter(u => {
        const s = search.toLowerCase();
        const matchSearch = (
            (u.email || '').toLowerCase().includes(s) ||
            (u.full_name || '').toLowerCase().includes(s) ||
            (u.id || '').toLowerCase().includes(s)
        );
        if (!matchSearch) return false;

        if (vipFilter === 'vip_all') return u.vipStatus === 'permanent' || u.vipStatus === 'active';
        if (vipFilter === 'vip_permanent') return u.vipStatus === 'permanent';
        if (vipFilter === 'vip_active') return u.vipStatus === 'active';
        if (vipFilter === 'book_owners') return u.totalOwnedBooks > 0;
        if (vipFilter === 'regular') return u.vipStatus === 'none' && u.totalOwnedBooks === 0 && u.totalRentedBooks === 0;

        return true;
    });

    // Multi-Select Handlers
    const isAllFilteredSelected = filteredUsers.length > 0 && filteredUsers.every(u => selectedUserIds.includes(u.id));

    const handleToggleSelectAll = () => {
        if (isAllFilteredSelected) {
            // Deselect all filtered
            const filteredIds = new Set(filteredUsers.map(u => u.id));
            setSelectedUserIds(prev => prev.filter(id => !filteredIds.has(id)));
        } else {
            // Select all filtered
            const newIds = new Set([...selectedUserIds, ...filteredUsers.map(u => u.id)]);
            setSelectedUserIds(Array.from(newIds));
        }
    };

    const handleToggleSelectUser = (userId) => {
        setSelectedUserIds(prev => {
            if (prev.includes(userId)) {
                return prev.filter(id => id !== userId);
            } else {
                return [...prev, userId];
            }
        });
    };

    const handleOpenGrantForSelected = (mode = 'book') => {
        const targetList = users.filter(u => selectedUserIds.includes(u.id));
        setGrantTargetUsers(targetList);
        setGrantInitialMode(mode);
        setIsGrantModalOpen(true);
    };

    const handleOpenGrantSingleUser = (userObj, mode = 'book') => {
        setGrantTargetUsers([userObj]);
        setGrantInitialMode(mode);
        setIsGrantModalOpen(true);
    };

    const handleQuickVipToggle = async (userObj, isPermanent = false, days = 30) => {
        if (!window.confirm(`Konfirmasi: Berikan status VIP ${isPermanent ? 'Permanen (Selamanya)' : `${days} Hari`} ke ${userObj.full_name || userObj.email}?`)) {
            return;
        }

        setActionLoadingId(userObj.id);
        try {
            await grantVipAccess({
                userId: userObj.id,
                durationDays: days,
                isPermanent,
                notes: isPermanent ? 'Aktivasi VIP Permanen dari Tab Pengguna' : `Aktivasi VIP ${days} Hari dari Tab Pengguna`
            });
            await loadData();
        } catch (err) {
            alert('Gagal mengaktifkan VIP: ' + err.message);
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleRevokeVip = async (userObj) => {
        if (!window.confirm(`Cabut status VIP dari ${userObj.full_name || userObj.email}?`)) {
            return;
        }

        setActionLoadingId(userObj.id);
        try {
            await revokeVipAccess({
                userId: userObj.id,
                reason: 'Pencabutan status VIP oleh admin'
            });
            await loadData();
        } catch (err) {
            alert('Gagal mencabut VIP: ' + err.message);
        } finally {
            setActionLoadingId(null);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200 pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <Users className="w-6 h-6 text-primary" />
                        <span>Santri & Pengguna Terdaftar</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Kelola akun santri, status VIP perpustakaan, kepemilikan kitab, dan pemberian hak akses batch massal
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
                        onClick={() => {
                            setGrantTargetUsers([]);
                            setGrantInitialMode('book');
                            setIsGrantModalOpen(true);
                        }}
                        className="px-4 py-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Beri Hak Akses / Hibah</span>
                    </button>
                </div>
            </div>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm">
                    <div className="text-xs font-medium text-muted-foreground">Total Santri</div>
                    <div className="text-2xl font-black text-foreground mt-1">{totalUsers}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Akun terdaftar</div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 to-amber-500/5 border border-amber-500/20 shadow-sm">
                    <div className="text-xs font-bold text-amber-600 flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5" />
                        <span>VIP Permanen</span>
                    </div>
                    <div className="text-2xl font-black text-amber-600 mt-1">{totalVipPermanent}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Akses seumur hidup</div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/20 shadow-sm">
                    <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>VIP Aktif (Waktu)</span>
                    </div>
                    <div className="text-2xl font-black text-emerald-600 mt-1">{totalVipActive}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Langganan perpustakaan</div>
                </div>

                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm">
                    <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-primary" />
                        <span>Pemilik Kitab Mandiri</span>
                    </div>
                    <div className="text-2xl font-black text-primary mt-1">{totalBookOwners}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">Beli kitab permanen</div>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Cari berdasarkan nama santri, email, atau user ID..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    {[
                        { id: 'all', label: 'Semua Santri' },
                        { id: 'vip_all', label: '👑 Semua VIP' },
                        { id: 'vip_permanent', label: '👑 VIP Permanen' },
                        { id: 'vip_active', label: '🌟 VIP Aktif' },
                        { id: 'book_owners', label: '💎 Pemilik Kitab' },
                        { id: 'regular', label: 'Reguler' },
                    ].map(f => (
                        <button
                            key={f.id}
                            onClick={() => setVipFilter(f.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                                vipFilter === f.id
                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                    : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tabel Santri & Pengguna */}
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">Memuat data santri & hak akses...</span>
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="p-12 text-center text-xs text-muted-foreground">
                        Tidak ada santri yang sesuai dengan filter pencarian.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground font-bold uppercase text-[10px] tracking-wider">
                                    <th className="p-4 w-10">
                                        <button
                                            type="button"
                                            onClick={handleToggleSelectAll}
                                            className="text-foreground hover:text-primary transition"
                                            title={isAllFilteredSelected ? "Batal pilih semua" : "Pilih semua santri terfilter"}
                                        >
                                            {isAllFilteredSelected ? (
                                                <CheckSquare className="w-4 h-4 text-primary" />
                                            ) : (
                                                <Square className="w-4 h-4 text-muted-foreground" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="p-4">Santri / Pengguna</th>
                                    <th className="p-4">Status VIP Perpustakaan</th>
                                    <th className="p-4">Kitab Milik Sendiri (Permanen)</th>
                                    <th className="p-4">Sewa Kitab Aktif</th>
                                    <th className="p-4 text-right">Aksi Cepat</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/40">
                                {filteredUsers.map((user) => {
                                    const isSelected = selectedUserIds.includes(user.id);
                                    const ownedEnts = (user.activeEntitlements || []).filter(e => e.access_type === 'buy' || !e.ends_at);
                                    const rentedEnts = (user.activeEntitlements || []).filter(e => e.access_type === 'rent' && e.ends_at);
                                    const isLoadingAction = actionLoadingId === user.id;

                                    return (
                                        <tr key={user.id} className={`transition ${isSelected ? 'bg-primary/5' : 'hover:bg-muted/20'}`}>
                                            {/* Checkbox Baris */}
                                            <td className="p-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleSelectUser(user.id)}
                                                    className="text-foreground hover:text-primary transition"
                                                >
                                                    {isSelected ? (
                                                        <CheckSquare className="w-4 h-4 text-primary" />
                                                    ) : (
                                                        <Square className="w-4 h-4 text-muted-foreground/60" />
                                                    )}
                                                </button>
                                            </td>

                                            {/* Profil Santri */}
                                            <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border border-primary/20">
                                                        {(user.full_name || user.email || 'S')[0].toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-foreground text-sm flex items-center gap-1.5">
                                                            <span>{user.full_name || 'Tanpa Nama'}</span>
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground">{user.email}</div>
                                                        <div className="text-[10px] text-muted-foreground/70 font-mono mt-0.5">
                                                            ID: {user.id.slice(0, 8)}... • Daftar: {new Date(user.created_at).toLocaleDateString('id-ID')}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Status VIP Perpustakaan */}
                                            <td className="p-4">
                                                {user.vipStatus === 'permanent' ? (
                                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-600 font-bold border border-amber-500/30 shadow-xs">
                                                        <Crown className="w-3.5 h-3.5 text-amber-500" />
                                                        <span>VIP Permanen</span>
                                                    </div>
                                                ) : user.vipStatus === 'active' ? (
                                                    <div>
                                                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 font-bold border border-emerald-500/25">
                                                            <Sparkles className="w-3.5 h-3.5" />
                                                            <span>VIP Aktif ({user.vipRemainingDays} Hari)</span>
                                                        </div>
                                                        <div className="text-[10px] text-muted-foreground mt-1">
                                                            s/d {new Date(user.pro_expires_at).toLocaleDateString('id-ID')}
                                                        </div>
                                                    </div>
                                                ) : user.vipStatus === 'expired' ? (
                                                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[11px] font-medium border border-amber-500/20">
                                                        <Clock className="w-3 h-3" />
                                                        <span>VIP Kedaluwarsa</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground text-[11px]">
                                                        Non-VIP (Reguler)
                                                    </span>
                                                )}
                                            </td>

                                            {/* Kitab Milik Sendiri */}
                                            <td className="p-4">
                                                {ownedEnts.length > 0 ? (
                                                    <div className="space-y-1">
                                                        <div className="flex flex-wrap gap-1">
                                                            {ownedEnts.map(e => (
                                                                <span 
                                                                    key={e.id}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-semibold border border-primary/20"
                                                                >
                                                                    <span>💎</span>
                                                                    <span>{e.book_slug}</span>
                                                                </span>
                                                            ))}
                                                        </div>
                                                        {user.vipStatus === 'permanent' || user.vipStatus === 'active' ? (
                                                            <div className="text-[10px] text-muted-foreground italic">
                                                                *Tercatat permanen (mandiri)
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground text-[11px]">-</span>
                                                )}
                                            </td>

                                            {/* Sewa Kitab Aktif */}
                                            <td className="p-4">
                                                {rentedEnts.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {rentedEnts.map(e => (
                                                            <span 
                                                                key={e.id}
                                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 text-[11px] font-medium border border-blue-500/20"
                                                                title={`Sewa s/d ${e.ends_at ? new Date(e.ends_at).toLocaleDateString('id-ID') : ''}`}
                                                            >
                                                                <Clock className="w-3 h-3" />
                                                                <span>{e.book_slug}</span>
                                                                <span>({e.remaining_days || '?'}h)</span>
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground text-[11px]">-</span>
                                                )}
                                            </td>

                                            {/* Aksi Cepat Baris */}
                                            <td className="p-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => handleOpenGrantSingleUser(user, 'book')}
                                                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-border bg-card hover:bg-muted text-foreground transition flex items-center gap-1"
                                                        title="Beri hibah akses kitab spesifik"
                                                    >
                                                        <BookOpen className="w-3 h-3 text-primary" />
                                                        <span>Beri Kitab</span>
                                                    </button>

                                                    {user.vipStatus === 'permanent' || user.vipStatus === 'active' ? (
                                                        <button
                                                            onClick={() => handleRevokeVip(user)}
                                                            disabled={isLoadingAction}
                                                            className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-destructive/30 bg-destructive/5 hover:bg-destructive/10 text-destructive transition flex items-center gap-1"
                                                            title="Cabut status VIP"
                                                        >
                                                            <XCircle className="w-3 h-3" />
                                                            <span>Cabut VIP</span>
                                                        </button>
                                                    ) : (
                                                        <div className="inline-flex items-center rounded-lg border border-amber-500/30 bg-amber-500/10 overflow-hidden">
                                                            <button
                                                                onClick={() => handleQuickVipToggle(user, false, 30)}
                                                                disabled={isLoadingAction}
                                                                className="px-2 py-1.5 text-[11px] font-bold text-amber-600 hover:bg-amber-500/20 transition flex items-center gap-1"
                                                                title="Aktifkan VIP 1 Bulan (30 Hari)"
                                                            >
                                                                <Crown className="w-3 h-3" />
                                                                <span>+VIP 1 Bln</span>
                                                            </button>
                                                            <span className="w-px h-4 bg-amber-500/30"></span>
                                                            <button
                                                                onClick={() => handleQuickVipToggle(user, true)}
                                                                disabled={isLoadingAction}
                                                                className="px-2 py-1.5 text-[11px] font-black text-amber-600 hover:bg-amber-500/20 transition"
                                                                title="Aktifkan VIP Permanen (Selamanya)"
                                                            >
                                                                👑 Selamanya
                                                            </button>
                                                        </div>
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

            {/* FLOATING BULK ACTION BAR (MUNCUL SAAT ADA SANTRI YANG DICENTANG) */}
            {selectedUserIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-xl px-4 animate-in slide-in-from-bottom-5 duration-200">
                    <div className="p-3 bg-card/95 backdrop-blur-md border border-primary/40 rounded-2xl shadow-2xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 pl-2">
                            <div className="w-7 h-7 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
                                {selectedUserIds.length}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-foreground">
                                    Santri Terpilih
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                    Siap untuk proses aksi massal
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleOpenGrantForSelected('book')}
                                className="px-3 py-1.5 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm transition flex items-center gap-1.5"
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Beri Kitab Massal</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleOpenGrantForSelected('vip')}
                                className="px-3 py-1.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition flex items-center gap-1.5"
                            >
                                <Crown className="w-3.5 h-3.5" />
                                <span>👑 VIP Massal</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedUserIds([])}
                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition"
                                title="Batal Pilih"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Beri Hak Akses / Hibah */}
            <GrantAccessModal
                isOpen={isGrantModalOpen}
                onClose={() => setIsGrantModalOpen(false)}
                initialUsers={grantTargetUsers}
                initialMode={grantInitialMode}
                onSuccess={() => {
                    setSelectedUserIds([]);
                    loadData();
                }}
            />
        </div>
    );
};

export default AdminUsersPage;
