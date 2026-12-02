import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Users,
    Search,
    RefreshCw,
    Plus,
    Loader2,
    Crown,
    BookOpen,
    Clock,
    CheckCircle2,
    XCircle,
    CheckSquare,
    Square,
    ChevronDown,
    ExternalLink,
    Filter,
    Layers,
    UserCheck,
    SlidersHorizontal,
    Sparkles,
    Megaphone,
    ArrowUpDown,
    ArrowUp,
    ArrowDown
} from 'lucide-react';
import { fetchUsersWithAccess, grantBatchVipAccess } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import { VIPBadge } from '../../components/admin/StatusBadge';
import { formatDateTimeIndo, formatBookTitleLatin } from '../../utils/accessMeta';
import UserDrawer from '../../components/admin/UserDrawer';
import GrantAccessModal from '../../components/admin/GrantAccessModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import UserAvatarWithCrown from '../../components/profile/UserAvatarWithCrown';

const AdminUsersPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const [rawUsers, setRawUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Filters & Sorting
    const [segmentFilter, setSegmentFilter] = useState('all'); // 'all' | 'vip' | 'book_owners' | 'renters' | 'regular'
    const [vipTypeFilter, setVipTypeFilter] = useState('all'); // 'all' | 'permanent' | 'active' | 'expired'
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'books_desc' | 'rentals_desc' | 'vip_exp'

    // Multi-Select Checkboxes
    const [selectedUserIds, setSelectedUserIds] = useState([]);

    // Modals & Drawer
    const [drawerUser, setDrawerUser] = useState(null);
    const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
    const [isBatchVipModalOpen, setIsBatchVipModalOpen] = useState(false);
    const [batchVipDays, setBatchVipDays] = useState(30);
    const [batchVipPermanent, setBatchVipPermanent] = useState(false);

    const selectedUsersForGrant = useMemo(() => {
        if (!selectedUserIds || selectedUserIds.length === 0) return [];
        const idSet = new Set(selectedUserIds);
        return rawUsers.filter(u => idSet.has(u.id));
    }, [rawUsers, selectedUserIds]);

    const handleSendBroadcastToSelected = () => {
        if (!selectedUserIds || selectedUserIds.length === 0) return;
        const selectedUsers = rawUsers
            .filter(u => selectedUserIds.includes(u.id))
            .map(u => ({
                id: u.id,
                name: u.full_name || u.display_name || u.email?.split('@')[0] || 'Santri',
                email: u.email
            }));

        try {
            sessionStorage.setItem('broadcast_target_payload', JSON.stringify({
                target: 'selected',
                users: selectedUsers
            }));
        } catch (e) {
            console.warn('Failed to save target broadcast payload to sessionStorage:', e);
        }

        navigate('/admin/notifications?channel=broadcast&target=selected');
    };

    // Debounce search input (300ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim().toLowerCase());
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const data = await fetchUsersWithAccess();
            setRawUsers(data || []);
        } catch (err) {
            console.error('Error fetching users:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, []);

    // Check URL focus param to auto-open drawer
    useEffect(() => {
        const focusId = searchParams.get('focus') || searchParams.get('userId');
        if (focusId && rawUsers.length > 0) {
            const target = rawUsers.find(u => u.id === focusId);
            if (target) {
                setDrawerUser(target);
            }
        }
    }, [searchParams, rawUsers]);

    // Independent Stat Counts
    const stats = useMemo(() => {
        let vipCount = 0;
        let ownerCount = 0;
        let renterCount = 0;
        let regularCount = 0;

        rawUsers.forEach(u => {
            if (u.is_pro) vipCount++;
            if ((u.ownedBooks || []).length > 0) ownerCount++;
            if ((u.rentedBooks || []).length > 0) renterCount++;
            if (!u.is_pro && (u.ownedBooks || []).length === 0 && (u.rentedBooks || []).length === 0) {
                regularCount++;
            }
        });

        return {
            total: rawUsers.length,
            vip: vipCount,
            owners: ownerCount,
            renters: renterCount,
            regular: regularCount
        };
    }, [rawUsers]);

    // Filtered Users List
    const filteredUsers = useMemo(() => {
        return rawUsers.filter(user => {
            // 1. Segment Filter
            if (segmentFilter === 'vip' && !user.is_pro) return false;
            if (segmentFilter === 'book_owners' && (user.ownedBooks || []).length === 0) return false;
            if (segmentFilter === 'renters' && (user.rentedBooks || []).length === 0) return false;
            if (segmentFilter === 'regular' && (user.is_pro || (user.ownedBooks || []).length > 0 || (user.rentedBooks || []).length > 0)) return false;

            // 2. VIP Sub-Type Filter
            if (vipTypeFilter !== 'all') {
                if (vipTypeFilter === 'permanent' && (!user.is_pro || user.pro_expires_at)) return false;
                if (vipTypeFilter === 'active' && (!user.is_pro || !user.pro_expires_at || new Date(user.pro_expires_at) <= new Date())) return false;
                if (vipTypeFilter === 'expired' && (!user.pro_expires_at || new Date(user.pro_expires_at) > new Date())) return false;
            }

            // 3. Search Filter
            if (debouncedSearch) {
                const s = debouncedSearch;
                const matchName = (user.full_name || user.display_name || '').toLowerCase().includes(s);
                const matchEmail = (user.email || '').toLowerCase().includes(s);
                const matchId = (user.id || '').toLowerCase().includes(s);
                if (!matchName && !matchEmail && !matchId) return false;
            }

            return true;
        });
    }, [rawUsers, segmentFilter, vipTypeFilter, debouncedSearch]);

    // Sorted Users List
    const sortedUsers = useMemo(() => {
        const list = [...filteredUsers];
        return list.sort((a, b) => {
            switch (sortBy) {
                case 'newest': {
                    const timeA = new Date(a.created_at || 0).getTime();
                    const timeB = new Date(b.created_at || 0).getTime();
                    return timeB - timeA;
                }
                case 'oldest': {
                    const timeA = new Date(a.created_at || 0).getTime();
                    const timeB = new Date(b.created_at || 0).getTime();
                    return timeA - timeB;
                }
                case 'name_asc': {
                    const nameA = (a.full_name || a.display_name || a.email || '').toLowerCase();
                    const nameB = (b.full_name || b.display_name || b.email || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                }
                case 'name_desc': {
                    const nameA = (a.full_name || a.display_name || a.email || '').toLowerCase();
                    const nameB = (b.full_name || b.display_name || b.email || '').toLowerCase();
                    return nameB.localeCompare(nameA);
                }
                case 'books_desc': {
                    const countA = (a.ownedBooks || []).length;
                    const countB = (b.ownedBooks || []).length;
                    return countB - countA;
                }
                case 'rentals_desc': {
                    const countA = (a.rentedBooks || []).length;
                    const countB = (b.rentedBooks || []).length;
                    return countB - countA;
                }
                case 'vip_exp': {
                    const nowTime = Date.now();
                    const expA = a.pro_expires_at ? new Date(a.pro_expires_at).getTime() : (a.is_pro ? Number.MAX_SAFE_INTEGER : -1);
                    const expB = b.pro_expires_at ? new Date(b.pro_expires_at).getTime() : (b.is_pro ? Number.MAX_SAFE_INTEGER : -1);
                    if (expA > nowTime && expB > nowTime) return expA - expB;
                    if (expA > nowTime) return -1;
                    if (expB > nowTime) return 1;
                    return expB - expA;
                }
                default:
                    return 0;
            }
        });
    }, [filteredUsers, sortBy]);

    // Multi-Select Handlers
    const isAllVisibleSelected = sortedUsers.length > 0 && sortedUsers.every(u => selectedUserIds.includes(u.id));

    const handleToggleSelectAll = () => {
        if (isAllVisibleSelected) {
            // Uncheck all visible
            const visibleIds = sortedUsers.map(u => u.id);
            setSelectedUserIds(prev => prev.filter(id => !visibleIds.includes(id)));
        } else {
            // Check all visible
            const newIds = new Set([...selectedUserIds, ...sortedUsers.map(u => u.id)]);
            setSelectedUserIds(Array.from(newIds));
        }
    };

    const handleToggleSelectOne = (userId) => {
        setSelectedUserIds(prev =>
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    // Calculate how many selected users are hidden by current filter
    const hiddenSelectedCount = useMemo(() => {
        const visibleIdSet = new Set(sortedUsers.map(u => u.id));
        return selectedUserIds.filter(id => !visibleIdSet.has(id)).length;
    }, [selectedUserIds, sortedUsers]);

    // Batch VIP Submission
    const handleExecuteBatchVip = async () => {
        if (selectedUserIds.length === 0) return;
        setActionLoading(true);
        try {
            const res = await grantBatchVipAccess({
                userIds: selectedUserIds,
                durationDays: batchVipDays,
                isPermanent: batchVipPermanent,
                notes: batchVipPermanent ? 'Aktivasi VIP Massal Permanen' : `Aktivasi VIP Massal ${batchVipDays} Hari`
            });
            if (res.success) {
                setIsBatchVipModalOpen(false);
                setSelectedUserIds([]);
                await loadUsers();
                alert(`Berhasil memperbarui status VIP untuk ${selectedUserIds.length} santri!`);
            } else {
                alert('Gagal memproses VIP massal: ' + res.error);
            }
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <Users className="w-6 h-6 text-primary" />
                        <span>Manajemen Santri & Pengguna</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Pusat pengelolaan profil santri, hak akses perpustakaan VIP, kepemilikan kitab, dan tindakan massal.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadUsers}
                        disabled={loading}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin text-primary' : ''} />
                    </button>

                    <button
                        onClick={() => setIsGrantModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-lg shadow-primary/20 transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus size={16} />
                        <span>Beri Akses / Hibah</span>
                    </button>
                </div>
            </div>

            {/* Kartu Statistik Interaktif */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <button
                    onClick={() => { setSegmentFilter('all'); setVipTypeFilter('all'); }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${segmentFilter === 'all'
                            ? 'bg-primary/10 border-primary shadow-xs'
                            : 'bg-card border-border hover:border-primary/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                            <Users size={13} /> Total Santri
                        </span>
                        <span className="text-lg font-black text-foreground">{stats.total}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Akun terdaftar di sistem</p>
                </button>

                <button
                    onClick={() => { setSegmentFilter('vip'); setVipTypeFilter('all'); }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${segmentFilter === 'vip'
                            ? 'bg-indigo-500/15 border-indigo-500 shadow-xs'
                            : 'bg-card border-border hover:border-indigo-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                            <Crown size={13} /> VIP Aktif
                        </span>
                        <span className="text-lg font-black text-indigo-700 dark:text-indigo-300">{stats.vip}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Langganan perpustakaan</p>
                </button>

                <button
                    onClick={() => { setSegmentFilter('book_owners'); setVipTypeFilter('all'); }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${segmentFilter === 'book_owners'
                            ? 'bg-emerald-500/15 border-emerald-500 shadow-xs'
                            : 'bg-card border-border hover:border-emerald-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <BookOpen size={13} /> Pemilik Kitab
                        </span>
                        <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">{stats.owners}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Beli permanen mandiri</p>
                </button>

                <button
                    onClick={() => { setSegmentFilter('renters'); setVipTypeFilter('all'); }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${segmentFilter === 'renters'
                            ? 'bg-amber-500/15 border-amber-500 shadow-xs'
                            : 'bg-card border-border hover:border-amber-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Clock size={13} /> Penyewa Aktif
                        </span>
                        <span className="text-lg font-black text-amber-700 dark:text-amber-300">{stats.renters}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Memiliki sewa berjalan</p>
                </button>

                <button
                    onClick={() => { setSegmentFilter('regular'); setVipTypeFilter('all'); }}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${segmentFilter === 'regular'
                            ? 'bg-muted border-foreground/30 shadow-xs'
                            : 'bg-card border-border hover:border-foreground/30'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                            <UserCheck size={13} /> Akun Reguler
                        </span>
                        <span className="text-lg font-black text-muted-foreground">{stats.regular}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Belum memiliki akses</p>
                </button>
            </div>

            {/* Toolbar Filters: Segmen + Sub Dropdown + Debounce Search */}
            <div className="p-4 rounded-3xl bg-card border border-border shadow-xs space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Segment Filter Tabs */}
                    {/* <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                        {[
                            { id: 'all', label: 'Semua Santri', count: stats.total },
                            { id: 'vip', label: 'VIP Perpustakaan', count: stats.vip },
                            { id: 'book_owners', label: 'Pemilik Kitab', count: stats.owners },
                            { id: 'renters', label: 'Penyewa', count: stats.renters },
                            { id: 'regular', label: 'Reguler', count: stats.regular }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setSegmentFilter(t.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                    segmentFilter === t.id
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                                    segmentFilter === t.id ? 'bg-white/20 text-white' : 'bg-background/80 text-muted-foreground'
                                }`}>
                                    {t.count}
                                </span>
                            </button>
                        ))}
                    </div> */}

                    {/* Secondary Filters & Sorting */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Sort Dropdown */}
                        <div className="relative shrink-0">
                            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold text-foreground">
                                <ArrowUpDown size={13} className="text-primary shrink-0" />
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="bg-transparent text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden pr-4"
                                >
                                    <option value="newest">Terbaru Mendaftar</option>
                                    <option value="oldest">Terlama Mendaftar</option>
                                    <option value="name_asc">Nama Santri (A - Z)</option>
                                    <option value="name_desc">Nama Santri (Z - A)</option>
                                    <option value="books_desc">Kitab Dimiliki Terbanyak</option>
                                    <option value="rentals_desc">Sewa Aktif Terbanyak</option>
                                    <option value="vip_exp">Masa VIP Segera Berakhir</option>
                                </select>
                                <ChevronDown size={13} className="text-muted-foreground pointer-events-none -ml-3" />
                            </div>
                        </div>

                        {/* VIP Sub-type Dropdown */}
                        <div className="relative shrink-0">
                            <select
                                value={vipTypeFilter}
                                onChange={(e) => setVipTypeFilter(e.target.value)}
                                className="px-3 py-2 pr-8 rounded-xl bg-background border border-border text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden focus:border-primary"
                            >
                                <option value="all">Semua Jenis VIP</option>
                                <option value="permanent">VIP Permanen</option>
                                <option value="active">VIP Berwaktu Aktif</option>
                                <option value="expired">VIP Kedaluwarsa</option>
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        </div>

                        {/* Search Input */}
                        <div className="relative flex-1 sm:w-60 min-w-[200px]">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari nama, email, user ID..."
                                className="w-full pl-8 pr-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs font-medium focus:outline-hidden focus:border-primary"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Multi-Select Action Banner */}
            {selectedUserIds.length > 0 && (
                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-150">
                    <div className="flex items-center gap-2">
                        <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <div>
                            <span className="text-xs font-bold text-foreground">
                                {selectedUserIds.length} Santri Terpilih
                            </span>
                            {hiddenSelectedCount > 0 && (
                                <span className="text-[11px] text-amber-600 dark:text-amber-400 block">
                                    ⚠️ {hiddenSelectedCount} santri terpilih berada di luar filter aktif saat ini.
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={handleSendBroadcastToSelected}
                            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                        >
                            <Megaphone size={13} />
                            <span>Kirim Notifikasi Massal</span>
                        </button>

                        <button
                            onClick={() => setIsBatchVipModalOpen(true)}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                        >
                            <Crown size={13} />
                            <span>Beri VIP Massal</span>
                        </button>

                        <button
                            onClick={() => setIsGrantModalOpen(true)}
                            className="px-3 py-1.5 rounded-xl bg-card hover:bg-muted text-foreground border border-border font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                        >
                            <BookOpen size={13} />
                            <span>Beri Kitab Massal</span>
                        </button>

                        <button
                            onClick={() => setSelectedUserIds([])}
                            className="px-2.5 py-1.5 rounded-xl text-muted-foreground hover:text-foreground text-xs font-semibold cursor-pointer"
                        >
                            Batal
                        </button>
                    </div>
                </div>
            )}

            {/* Table / Cards List */}
            {loading ? (
                <div className="py-16 text-center space-y-3">
                    <Loader2 size={28} className="animate-spin text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground font-semibold">Memuat data santri...</p>
                </div>
            ) : sortedUsers.length === 0 ? (
                <div className="py-16 px-4 bg-card border border-dashed border-border rounded-3xl text-center space-y-2">
                    <Users size={32} className="text-muted-foreground/50 mx-auto" />
                    <h4 className="text-sm font-bold text-foreground">Tidak Ada Santri yang Cocok</h4>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Coba sesuaikan kata kunci pencarian atau ubah filter di atas.
                    </p>
                </div>
            ) : (
                <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="border-b border-border/80 bg-muted/40 text-muted-foreground font-bold text-[11px] uppercase tracking-wider">
                                <th className="py-3.5 px-4 w-10 text-center">
                                    <button
                                        type="button"
                                        onClick={handleToggleSelectAll}
                                        className="text-muted-foreground hover:text-foreground transition cursor-pointer"
                                    >
                                        {isAllVisibleSelected ? <CheckSquare size={16} className="text-primary" /> : <Square size={16} />}
                                    </button>
                                </th>
                                <th className="py-3.5 px-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'name_asc' ? 'name_desc' : 'name_asc')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan nama"
                                    >
                                        <span>Santri / Profil</span>
                                        {sortBy === 'name_asc' ? (
                                            <ArrowUp size={12} className="text-primary" />
                                        ) : sortBy === 'name_desc' ? (
                                            <ArrowDown size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="py-3.5 px-4">
                                    <button
                                        type="button"
                                        onClick={() => setSortBy(prev => prev === 'books_desc' ? 'rentals_desc' : 'books_desc')}
                                        className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                        title="Urutkan berdasarkan kepemilikan kitab / sewa"
                                    >
                                        <span>Status VIP & Akses Kitab</span>
                                        {sortBy === 'books_desc' || sortBy === 'rentals_desc' ? (
                                            <ArrowDown size={12} className="text-primary" />
                                        ) : (
                                            <ArrowUpDown size={12} className="opacity-40" />
                                        )}
                                    </button>
                                </th>
                                <th className="py-3.5 px-4 text-right">Tindakan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                            {sortedUsers.map((user) => {
                                const isSelected = selectedUserIds.includes(user.id);
                                const displayName = user.full_name || user.display_name || user.email || 'Santri';
                                const ownedCount = (user.ownedBooks || []).length;
                                const rentedCount = (user.rentedBooks || []).length;

                                return (
                                    <tr
                                        key={user.id}
                                        className={`hover:bg-muted/30 transition ${isSelected ? 'bg-primary/5' : ''}`}
                                    >
                                        {/* Checkbox */}
                                        <td className="py-3.5 px-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleSelectOne(user.id)}
                                                className="text-muted-foreground hover:text-foreground transition cursor-pointer"
                                            >
                                                {isSelected ? <CheckSquare size={16} className="text-primary" /> : <Square size={16} />}
                                            </button>
                                        </td>

                                        {/* 1. Profil Santri */}
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center gap-3">
                                                <UserAvatarWithCrown
                                                    avatarUrl={user.avatar_url}
                                                    displayName={displayName}
                                                    isPro={user.is_pro}
                                                    proExpiresAt={user.pro_expires_at}
                                                    size="md"
                                                />
                                                <div className="space-y-0.5">
                                                    <strong className="text-foreground font-bold block">
                                                        {displayName}
                                                    </strong>
                                                    <span className="text-[11px] text-muted-foreground font-mono block">
                                                        {user.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* 2. Status Ringkas & Kitab */}
                                        <td className="py-3.5 px-4">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2">
                                                    <VIPBadge isPro={user.is_pro} proExpiresAt={user.pro_expires_at} />
                                                    <span className="text-[11px] text-muted-foreground font-medium">
                                                        {ownedCount > 0 || rentedCount > 0 ? (
                                                            <span>{ownedCount} Kitab Milik · {rentedCount} Sewa Aktif</span>
                                                        ) : (
                                                            <span>Belum memiliki hak akses kitab</span>
                                                        )}
                                                    </span>
                                                </div>

                                                {/* Preview up to 2 books chips */}
                                                {((user.ownedBooks || []).length > 0 || (user.rentedBooks || []).length > 0) && (
                                                    <div className="flex items-center gap-1 flex-wrap">
                                                        {[...(user.ownedBooks || []), ...(user.rentedBooks || [])].slice(0, 2).map((b, idx) => {
                                                            const isRent = b.access_type === 'rent';
                                                            return (
                                                                <span
                                                                    key={idx}
                                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${isRent
                                                                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20'
                                                                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                                        }`}
                                                                >
                                                                    <BookOpen size={10} />
                                                                    <span>{formatBookTitleLatin(b.book_slug)}</span>
                                                                    {isRent && <span className="text-[9px] opacity-80">(Sewa)</span>}
                                                                </span>
                                                            );
                                                        })}
                                                        {([...(user.ownedBooks || []), ...(user.rentedBooks || [])].length > 2) && (
                                                            <span className="text-[10px] text-muted-foreground font-bold">
                                                                +{([...(user.ownedBooks || []), ...(user.rentedBooks || [])].length - 2)} lainnya
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </td>

                                        {/* 3. Aksi: Satu Tombol Utama "Kelola" */}
                                        <td className="py-3.5 px-4 text-right">
                                            <button
                                                onClick={() => setDrawerUser(user)}
                                                className="px-4 py-2 rounded-xl bg-card hover:bg-muted text-foreground border border-border font-bold text-xs shadow-2xs transition inline-flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <SlidersHorizontal size={13} className="text-primary" />
                                                <span>Kelola Santri</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Drawer Panel Santri */}
            <UserDrawer
                isOpen={Boolean(drawerUser)}
                onClose={() => {
                    setDrawerUser(null);
                    // Clear focus param from URL without page reload
                    searchParams.delete('focus');
                    searchParams.delete('userId');
                    setSearchParams(searchParams);
                }}
                user={drawerUser}
                onUserUpdated={async () => {
                    await loadUsers();
                    // Keep drawer user fresh
                    if (drawerUser) {
                        const updated = (await fetchUsersWithAccess()).find(u => u.id === drawerUser.id);
                        if (updated) setDrawerUser(updated);
                    }
                }}
            />

            {/* Modal Beri Akses */}
            <GrantAccessModal
                isOpen={isGrantModalOpen}
                onClose={() => setIsGrantModalOpen(false)}
                initialUsers={selectedUsersForGrant}
                onSuccess={() => {
                    setIsGrantModalOpen(false);
                    setSelectedUserIds([]);
                    loadUsers();
                }}
            />

            {/* Modal VIP Massal */}
            {isBatchVipModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-4">
                        <div className="flex items-center gap-3 border-b border-border/80 pb-3">
                            <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600">
                                <Crown size={22} />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-foreground">Beri VIP Massal</h3>
                                <p className="text-xs text-muted-foreground">{selectedUserIds.length} santri terpilih</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setBatchVipPermanent(false)}
                                    className={`p-3 rounded-2xl border text-left cursor-pointer transition ${!batchVipPermanent ? 'bg-indigo-500/10 border-indigo-500/40 text-foreground font-bold' : 'bg-muted/30 border-border text-muted-foreground'
                                        }`}
                                >
                                    <strong className="block text-xs">VIP Berwaktu</strong>
                                    <span className="text-[10px] text-muted-foreground">Durasi hari tertentu</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setBatchVipPermanent(true)}
                                    className={`p-3 rounded-2xl border text-left cursor-pointer transition ${batchVipPermanent ? 'bg-indigo-500/10 border-indigo-500/40 text-foreground font-bold' : 'bg-muted/30 border-border text-muted-foreground'
                                        }`}
                                >
                                    <strong className="block text-xs">VIP Permanen</strong>
                                    <span className="text-[10px] text-muted-foreground">Aktif selamanya</span>
                                </button>
                            </div>

                            {!batchVipPermanent && (
                                <div className="space-y-1.5">
                                    <label className="font-bold text-foreground block">Pilih Durasi Hari</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {[30, 90, 180, 365].map(d => (
                                            <button
                                                key={d}
                                                type="button"
                                                onClick={() => setBatchVipDays(d)}
                                                className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${batchVipDays === d ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-background hover:bg-muted border-border text-foreground'
                                                    }`}
                                            >
                                                {d === 365 ? '1 Tahun' : `+${d}h`}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/80">
                            <button
                                type="button"
                                onClick={() => setIsBatchVipModalOpen(false)}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleExecuteBatchVip}
                                disabled={actionLoading}
                                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                            >
                                {actionLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                <span>Konfirmasi VIP Massal</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminUsersPage;
