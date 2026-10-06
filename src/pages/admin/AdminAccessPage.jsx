import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    KeyRound,
    Search,
    Plus,
    RefreshCw,
    Loader2,
    BookOpen,
    AlertTriangle,
    Clock,
    CheckCircle2,
    XCircle,
    ShieldAlert,
    RotateCcw,
    ExternalLink,
    Filter,
    Layers,
    User,
    ChevronDown,
    MoreVertical,
    ArrowUpDown,
    ArrowUp,
    ArrowDown
} from 'lucide-react';
import { fetchEntitlements, extendBookAccess, revokeBookAccess, reactivateBookAccess } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import { getAccessMeta, formatBookTitleLatin, formatDateTimeIndo } from '../../utils/accessMeta';
import { StatusBadge, VIPBadge } from '../../components/admin/StatusBadge';
import ExtendAccessModal from '../../components/admin/ExtendAccessModal';
import RevokeAccessModal from '../../components/admin/RevokeAccessModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import GrantAccessModal from '../../components/admin/GrantAccessModal';

const AdminAccessPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [rawEntitlements, setRawEntitlements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Filters & Sorting
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'expiring_soon' | 'expired' | 'revoked'
    const [typeFilter, setTypeFilter] = useState('all');     // 'all' | 'buy' | 'rent' | 'gift' | 'lifetime'
    const [bookFilter, setBookFilter] = useState('all');     // 'all' | '<book_slug>'
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'ends_soon' | 'ends_latest' | 'user_asc' | 'book_asc' | 'status'

    // Modals
    const [isGrantOpen, setIsGrantOpen] = useState(false);
    const [selectedForExtend, setSelectedForExtend] = useState(null);
    const [selectedForRevoke, setSelectedForRevoke] = useState(null);
    const [selectedForReactivate, setSelectedForReactivate] = useState(null);

    // Debounce search input (300ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim().toLowerCase());
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const loadData = async () => {
        setLoading(true);
        try {
            // Selalu ambil seluruh data dari DB agar statistik & tab berhitungan akurat
            const data = await fetchEntitlements({ statusFilter: 'all' });
            setRawEntitlements(data || []);
        } catch (err) {
            console.error('Error fetching entitlements:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Enrich raw entitlements with parsed metadata
    const enrichedList = useMemo(() => {
        return rawEntitlements.map(item => {
            const meta = getAccessMeta(item);
            return {
                ...item,
                _meta: meta
            };
        });
    }, [rawEntitlements]);

    // Daftar Kitab Unik untuk Dropdown Filter
    const uniqueBooks = useMemo(() => {
        const bookMap = new Map();
        enrichedList.forEach(item => {
            const slug = item.book_slug;
            if (!slug) return;
            const current = bookMap.get(slug) || {
                slug,
                titleLatin: item._meta?.bookTitleLatin || formatBookTitleLatin(slug),
                count: 0
            };
            current.count += 1;
            bookMap.set(slug, current);
        });
        return Array.from(bookMap.values()).sort((a, b) => a.titleLatin.localeCompare(b.titleLatin));
    }, [enrichedList]);

    // Hitung statistik independen (Murni dari seluruh data di DB)
    const stats = useMemo(() => {
        let totalActive = 0;
        let totalExpiring = 0;
        let totalExpired = 0;
        let totalRevoked = 0;

        enrichedList.forEach(e => {
            if (e._meta.statusKey === 'revoked') totalRevoked++;
            else if (e._meta.statusKey === 'expired') totalExpired++;
            else if (e._meta.statusKey === 'expiring_soon') {
                totalExpiring++;
                totalActive++; // Tetap bagian dari aktif
            } else if (e._meta.statusKey === 'active') {
                totalActive++;
            }
        });

        return {
            total: enrichedList.length,
            active: totalActive,
            expiring: totalExpiring,
            expired: totalExpired,
            revoked: totalRevoked
        };
    }, [enrichedList]);

    // Filter List sesuai Status, Tipe Akses, Judul Kitab, dan Pencarian
    const filteredList = useMemo(() => {
        return enrichedList.filter(item => {
            // 1. Filter Status
            if (statusFilter === 'active' && item._meta.statusKey !== 'active' && item._meta.statusKey !== 'expiring_soon') return false;
            if (statusFilter === 'expiring_soon' && item._meta.statusKey !== 'expiring_soon') return false;
            if (statusFilter === 'expired' && item._meta.statusKey !== 'expired') return false;
            if (statusFilter === 'revoked' && item._meta.statusKey !== 'revoked') return false;

            // 2. Filter Tipe Akses
            if (typeFilter !== 'all' && item._meta.typeKey !== typeFilter) return false;

            // 3. Filter Judul Kitab Spesifik
            if (bookFilter !== 'all' && item.book_slug !== bookFilter) return false;

            // 4. Filter Pencarian
            if (debouncedSearch) {
                const s = debouncedSearch;
                const matchName = (item.user_name || '').toLowerCase().includes(s);
                const matchEmail = (item.user_email || '').toLowerCase().includes(s);
                const matchSlug = (item.book_slug || '').toLowerCase().includes(s);
                const matchTitle = (item._meta?.bookTitleLatin || '').toLowerCase().includes(s);
                const matchNotes = (item.notes || '').toLowerCase().includes(s);
                if (!matchName && !matchEmail && !matchSlug && !matchTitle && !matchNotes) return false;
            }

            return true;
        });
    }, [enrichedList, statusFilter, typeFilter, bookFilter, debouncedSearch]);

    // Sorted List
    const sortedList = useMemo(() => {
        const list = [...filteredList];
        return list.sort((a, b) => {
            switch (sortBy) {
                case 'newest': {
                    const timeA = new Date(a.starts_at || a.created_at || 0).getTime();
                    const timeB = new Date(b.starts_at || b.created_at || 0).getTime();
                    return timeB - timeA;
                }
                case 'oldest': {
                    const timeA = new Date(a.starts_at || a.created_at || 0).getTime();
                    const timeB = new Date(b.starts_at || b.created_at || 0).getTime();
                    return timeA - timeB;
                }
                case 'ends_soon': {
                    const nowTime = Date.now();
                    const timeA = a.ends_at ? new Date(a.ends_at).getTime() : Number.MAX_SAFE_INTEGER;
                    const timeB = b.ends_at ? new Date(b.ends_at).getTime() : Number.MAX_SAFE_INTEGER;
                    if (timeA > nowTime && timeB > nowTime) return timeA - timeB;
                    if (timeA > nowTime) return -1;
                    if (timeB > nowTime) return 1;
                    return timeB - timeA;
                }
                case 'ends_latest': {
                    const timeA = a.ends_at ? new Date(a.ends_at).getTime() : 0;
                    const timeB = b.ends_at ? new Date(b.ends_at).getTime() : 0;
                    return timeB - timeA;
                }
                case 'user_asc': {
                    const nameA = (a.user_name || a.user_email || '').toLowerCase();
                    const nameB = (b.user_name || b.user_email || '').toLowerCase();
                    return nameA.localeCompare(nameB);
                }
                case 'user_desc': {
                    const nameA = (a.user_name || a.user_email || '').toLowerCase();
                    const nameB = (b.user_name || b.user_email || '').toLowerCase();
                    return nameB.localeCompare(nameA);
                }
                case 'book_asc': {
                    const titleA = (a._meta?.bookTitleLatin || a.book_slug || '').toLowerCase();
                    const titleB = (b._meta?.bookTitleLatin || b.book_slug || '').toLowerCase();
                    return titleA.localeCompare(titleB);
                }
                case 'book_desc': {
                    const titleA = (a._meta?.bookTitleLatin || a.book_slug || '').toLowerCase();
                    const titleB = (b._meta?.bookTitleLatin || b.book_slug || '').toLowerCase();
                    return titleB.localeCompare(titleA);
                }
                case 'status': {
                    const orderMap = { active: 1, expiring_soon: 2, expired: 3, revoked: 4 };
                    const rankA = orderMap[a._meta?.statusKey] || 5;
                    const rankB = orderMap[b._meta?.statusKey] || 5;
                    return rankA - rankB;
                }
                default:
                    return 0;
            }
        });
    }, [filteredList, sortBy]);

    // Action Handlers
    const handleExtend = async ({ days, reason, entitlementId }) => {
        setActionLoading(true);
        try {
            const res = await extendBookAccess({ entitlementId, addDays: days, reason });
            if (res.success) {
                setSelectedForExtend(null);
                await loadData();
            } else {
                alert('Gagal memperpanjang akses: ' + res.error);
            }
        } finally {
            setActionLoading(false);
        }
    };

    const handleRevoke = async ({ reason, entitlementId }) => {
        setActionLoading(true);
        try {
            const res = await revokeBookAccess({ entitlementId, reason });
            if (res.success) {
                setSelectedForRevoke(null);
                await loadData();
            } else {
                alert('Gagal mencabut akses: ' + res.error);
            }
        } finally {
            setActionLoading(false);
        }
    };

    const handleReactivate = async () => {
        if (!selectedForReactivate) return;
        setActionLoading(true);
        try {
            const res = await reactivateBookAccess({
                entitlementId: selectedForReactivate.id,
                reason: 'Diaktifkan kembali oleh admin'
            });
            if (res.success) {
                setSelectedForReactivate(null);
                await loadData();
            } else {
                alert('Gagal mengaktifkan kembali: ' + res.error);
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
                        <KeyRound className="w-6 h-6 text-primary" />
                        <span>Buku Besar Hak Akses Kitab</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Pusat pemantauan seluruh hak akses kitab santri, antrean sewa segera habis, perpanjangan, dan pencabutan akses.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin text-primary' : ''} />
                    </button>

                    <button
                        onClick={() => setIsGrantOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-lg shadow-primary/20 transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus size={16} />
                        <span>Beri Akses Baru</span>
                    </button>
                </div>
            </div>

            {/* Kartu Statistik Interaktif (Actionable Filters) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <button
                    onClick={() => setStatusFilter('all')}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'all'
                        ? 'bg-primary/10 border-primary shadow-xs'
                        : 'bg-card border-border hover:border-primary/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                            <Layers size={13} /> Total Akses
                        </span>
                        <span className="text-lg font-black text-foreground">{stats.total}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Seluruh catatan di sistem</p>
                </button>

                <button
                    onClick={() => setStatusFilter('active')}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'active'
                        ? 'bg-emerald-500/15 border-emerald-500 shadow-xs'
                        : 'bg-card border-border hover:border-emerald-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 size={13} /> Aktif
                        </span>
                        <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">{stats.active}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Dapat dibaca santri</p>
                </button>

                <button
                    onClick={() => setStatusFilter('expiring_soon')}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'expiring_soon'
                        ? 'bg-amber-500/15 border-amber-500 shadow-xs'
                        : 'bg-card border-border hover:border-amber-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <AlertTriangle size={13} /> &le; 7 Hari
                        </span>
                        <span className="text-lg font-black text-amber-700 dark:text-amber-300">{stats.expiring}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Perlu perpanjangan</p>
                </button>

                <button
                    onClick={() => setStatusFilter('expired')}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'expired'
                        ? 'bg-rose-500/15 border-rose-500 shadow-xs'
                        : 'bg-card border-border hover:border-rose-500/50'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <Clock size={13} /> Kedaluwarsa
                        </span>
                        <span className="text-lg font-black text-rose-700 dark:text-rose-300">{stats.expired}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Sewa telah berakhir</p>
                </button>

                <button
                    onClick={() => setStatusFilter('revoked')}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'revoked'
                        ? 'bg-muted border-foreground/30 shadow-xs'
                        : 'bg-card border-border hover:border-foreground/30'
                        }`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                            <ShieldAlert size={13} /> Dicabut
                        </span>
                        <span className="text-lg font-black text-muted-foreground">{stats.revoked}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Dinonaktifkan admin</p>
                </button>
            </div>

            {/* Filter Toolbar: Tab Status Berhitungan + Dropdown Tipe + Debounced Search */}
            <div className="p-4 rounded-3xl bg-card border border-border shadow-xs space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Status Tabs with Counts */}
                    {/* <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                        {[
                            { id: 'all', label: 'Semua', count: stats.total },
                            { id: 'active', label: 'Aktif', count: stats.active },
                            { id: 'expiring_soon', label: 'Segera Habis', count: stats.expiring },
                            { id: 'expired', label: 'Kedaluwarsa', count: stats.expired },
                            { id: 'revoked', label: 'Dicabut', count: stats.revoked }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setStatusFilter(t.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${statusFilter === t.id
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                <span>{t.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${statusFilter === t.id ? 'bg-white/20 text-white' : 'bg-background/80 text-muted-foreground'
                                    }`}>
                                    {t.count}
                                </span>
                            </button>
                        ))}
                    </div> */}

                    {/* Secondary Filters: Book Selector, Type Dropdown & Search */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Book Filter Dropdown */}
                        <div className="relative shrink-0">
                            <select
                                value={bookFilter}
                                onChange={(e) => setBookFilter(e.target.value)}
                                className="px-3 py-2 pr-8 rounded-xl bg-background border border-border text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden focus:border-primary max-w-[180px] sm:max-w-[220px] truncate"
                            >
                                <option value="all">📖 Semua Kitab ({rawEntitlements.length})</option>
                                {uniqueBooks.map(b => (
                                    <option key={b.slug} value={b.slug}>
                                        {b.titleLatin} ({b.count})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        </div>

                        {/* Type Dropdown */}
                        <div className="relative shrink-0">
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="px-3 py-2 pr-8 rounded-xl bg-background border border-border text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden focus:border-primary"
                            >
                                <option value="all">Semua Tipe Akses</option>
                                <option value="buy">Beli Penuh</option>
                                <option value="rent">Sewa Berwaktu</option>
                                <option value="gift">Hibah / Hadiah</option>
                                <option value="trial">Uji Coba</option>
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        </div>

                        {/* Sort Dropdown */}
                        <div className="relative shrink-0">
                            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold text-foreground">
                                <ArrowUpDown size={13} className="text-primary shrink-0" />
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="bg-transparent text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden pr-4"
                                >
                                    <option value="newest">Terbaru Diberikan</option>
                                    <option value="oldest">Terlama Diberikan</option>
                                    <option value="ends_soon">Berakhir Terdekat (Segera Habis)</option>
                                    <option value="ends_latest">Masa Berakhir Terlama</option>
                                    <option value="user_asc">Nama Santri (A - Z)</option>
                                    <option value="user_desc">Nama Santri (Z - A)</option>
                                    <option value="book_asc">Judul Kitab (A - Z)</option>
                                    <option value="book_desc">Judul Kitab (Z - A)</option>
                                    <option value="status">Status Hak Akses</option>
                                </select>
                                <ChevronDown size={13} className="text-muted-foreground pointer-events-none -ml-3" />
                            </div>
                        </div>

                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[180px] sm:w-60">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari santri, email, kitab..."
                                className="w-full pl-8 pr-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs font-medium focus:outline-hidden focus:border-primary"
                            />
                        </div>

                        {/* Reset Filter Button if active */}
                        {(statusFilter !== 'all' || typeFilter !== 'all' || bookFilter !== 'all' || searchInput || sortBy !== 'newest') && (
                            <button
                                onClick={() => {
                                    setStatusFilter('all');
                                    setTypeFilter('all');
                                    setBookFilter('all');
                                    setSearchInput('');
                                    setSortBy('newest');
                                }}
                                className="px-2.5 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border/80 transition cursor-pointer"
                                title="Reset Semua Filter"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Content Table / Cards */}
            {loading ? (
                <div className="py-16 text-center space-y-3">
                    <Loader2 size={28} className="animate-spin text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground font-semibold">Memuat data hak akses...</p>
                </div>
            ) : sortedList.length === 0 ? (
                <div className="py-16 px-4 bg-card border border-dashed border-border rounded-3xl text-center space-y-2">
                    <KeyRound size={32} className="text-muted-foreground/50 mx-auto" />
                    <h4 className="text-sm font-bold text-foreground">Tidak Ada Hak Akses yang Cocok</h4>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Coba sesuaikan kata kunci pencarian atau ganti filter status di atas.
                    </p>
                </div>
            ) : (
                <>
                    {/* Desktop Table View (5 Consolidated Columns) */}
                    <div className="hidden md:block bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-border/80 bg-muted/40 text-muted-foreground font-bold text-[11px] uppercase tracking-wider">
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy(prev => prev === 'user_asc' ? 'user_desc' : 'user_asc')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan nama santri"
                                        >
                                            <span>Santri / Akun</span>
                                            {sortBy === 'user_asc' ? (
                                                <ArrowUp size={12} className="text-primary" />
                                            ) : sortBy === 'user_desc' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy(prev => prev === 'book_asc' ? 'book_desc' : 'book_asc')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan judul kitab"
                                        >
                                            <span>Kitab</span>
                                            {sortBy === 'book_asc' ? (
                                                <ArrowUp size={12} className="text-primary" />
                                            ) : sortBy === 'book_desc' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy(prev => prev === 'ends_soon' ? 'ends_latest' : 'ends_soon')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan masa aktif berakhir"
                                        >
                                            <span>Skema & Masa Aktif</span>
                                            {sortBy === 'ends_soon' ? (
                                                <ArrowUp size={12} className="text-primary" />
                                            ) : sortBy === 'ends_latest' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">Keterangan / Alasan</th>
                                    <th className="py-3.5 px-4 text-right">Tindakan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedList.map((item) => {
                                    const meta = item._meta;
                                    const isRevoked = meta.statusKey === 'revoked';
                                    const isExpiringOrExpired = meta.statusKey === 'expiring_soon' || meta.statusKey === 'expired';

                                    return (
                                        <tr key={item.id} className="hover:bg-muted/30 transition">
                                            {/* 1. Profil Santri with Link */}
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                                                        {(item.user_name || item.user_email || 'S').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Link
                                                                to={`/admin/users?focus=${item.user_id}`}
                                                                className="font-bold text-foreground hover:text-primary transition flex items-center gap-1 group"
                                                                title="Buka profil santri di Manajemen Santri"
                                                            >
                                                                <span>{item.user_name || item.user_email}</span>
                                                                <ExternalLink size={11} className="opacity-0 group-hover:opacity-100 transition text-primary" />
                                                            </Link>
                                                            {item.is_pro && (
                                                                <VIPBadge isPro={item.is_pro} proExpiresAt={item.pro_expires_at} />
                                                            )}
                                                        </div>
                                                        <span className="text-[11px] text-muted-foreground block font-mono">
                                                            {item.user_email}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* 2. Kitab */}
                                            <td className="py-3.5 px-4">
                                                <div className="space-y-0.5">
                                                    <div className="font-bold text-foreground flex items-center gap-1.5">
                                                        <BookOpen size={13} className="text-primary shrink-0" />
                                                        <span>{meta.bookTitleLatin}</span>
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground font-mono block">
                                                        {item.book_slug}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* 3. Skema & Status Masa Aktif (Consolidated) */}
                                            <td className="py-3.5 px-4">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <StatusBadge item={item} variant="type" />
                                                        <StatusBadge item={item} variant="status" />
                                                    </div>
                                                    <span className="text-[11px] text-muted-foreground block">
                                                        {meta.hasEnd ? `Berakhir: ${meta.formattedEndsAt}` : 'Akses Permanen'}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* 4. Keterangan / Alasan */}
                                            <td className="py-3.5 px-4 max-w-[200px]">
                                                {isRevoked ? (
                                                    <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 text-[11px]">
                                                        <span className="font-bold block flex items-center gap-1">
                                                            <ShieldAlert size={11} /> Alasan Pencabutan:
                                                        </span>
                                                        <span className="line-clamp-2">{item.notes || 'Dicabut oleh admin'}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-[11px] text-muted-foreground line-clamp-2">
                                                        {item.notes || '-'}
                                                    </span>
                                                )}
                                            </td>

                                            {/* 5. Aksi Kontekstual */}
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {/* Jika Dicabut -> Tombol Aktifkan Kembali */}
                                                    {isRevoked ? (
                                                        <button
                                                            onClick={() => setSelectedForReactivate(item)}
                                                            className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] border border-emerald-500/30 transition flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <RotateCcw size={12} />
                                                            <span>Aktifkan Kembali</span>
                                                        </button>
                                                    ) : (
                                                        <>
                                                            {/* Tombol Perpanjang (Jika Sewa/Berwaktu) */}
                                                            {meta.hasEnd && (
                                                                <button
                                                                    onClick={() => setSelectedForExtend(item)}
                                                                    className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition flex items-center gap-1 cursor-pointer ${isExpiringOrExpired
                                                                        ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                                                                        : 'bg-muted hover:bg-muted/80 text-foreground border border-border'
                                                                        }`}
                                                                >
                                                                    <Clock size={12} />
                                                                    <span>Perpanjang</span>
                                                                </button>
                                                            )}

                                                            {/* Tombol Cabut Akses */}
                                                            <button
                                                                onClick={() => setSelectedForRevoke(item)}
                                                                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-[11px] border border-rose-500/20 transition flex items-center gap-1 cursor-pointer"
                                                                title="Cabut Hak Akses Kitab"
                                                            >
                                                                <ShieldAlert size={12} />
                                                                <span>Cabut</span>
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card View (Optimized for Phones) */}
                    <div className="grid grid-cols-1 gap-3 md:hidden">
                        {sortedList.map((item) => {
                            const meta = item._meta;
                            const isRevoked = meta.statusKey === 'revoked';
                            const isExpiringOrExpired = meta.statusKey === 'expiring_soon' || meta.statusKey === 'expired';

                            return (
                                <div key={item.id} className="p-4 rounded-3xl bg-card border border-border shadow-xs space-y-3">
                                    {/* Header: Santri & Book */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <Link
                                                    to={`/admin/users?focus=${item.user_id}`}
                                                    className="font-bold text-foreground text-sm flex items-center gap-1"
                                                >
                                                    <span>{item.user_name || item.user_email}</span>
                                                    <ExternalLink size={12} className="text-primary" />
                                                </Link>
                                                {item.is_pro && (
                                                    <VIPBadge isPro={item.is_pro} proExpiresAt={item.pro_expires_at} />
                                                )}
                                            </div>
                                            <span className="text-xs text-muted-foreground font-mono block">
                                                {item.user_email}
                                            </span>
                                        </div>

                                        <StatusBadge item={item} variant="status" />
                                    </div>

                                    {/* Book info & Badges */}
                                    <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 space-y-1.5 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-foreground flex items-center gap-1.5">
                                                <BookOpen size={13} className="text-primary" />
                                                <span>{meta.bookTitleLatin}</span>
                                            </span>
                                            <StatusBadge item={item} variant="type" />
                                        </div>
                                        <span className="text-[11px] text-muted-foreground block">
                                            {meta.hasEnd ? `Waktu Berakhir: ${meta.formattedEndsAt}` : 'Akses Kitab Permanen'}
                                        </span>
                                    </div>

                                    {/* Reason if revoked */}
                                    {isRevoked && (
                                        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 text-xs">
                                            <strong className="block text-[11px]">Alasan Pencabutan:</strong>
                                            <span>{item.notes || 'Dicabut oleh admin'}</span>
                                        </div>
                                    )}

                                    {/* Action Buttons Full Width */}
                                    <div className="flex items-center gap-2 pt-1">
                                        {isRevoked ? (
                                            <button
                                                onClick={() => setSelectedForReactivate(item)}
                                                className="w-full py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-500/30 transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            >
                                                <RotateCcw size={14} />
                                                <span>Aktifkan Kembali Akses</span>
                                            </button>
                                        ) : (
                                            <>
                                                {meta.hasEnd && (
                                                    <button
                                                        onClick={() => setSelectedForExtend(item)}
                                                        className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${isExpiringOrExpired
                                                            ? 'bg-amber-600 text-white shadow-xs'
                                                            : 'bg-muted text-foreground border border-border'
                                                            }`}
                                                    >
                                                        <Clock size={14} />
                                                        <span>Perpanjang</span>
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => setSelectedForRevoke(item)}
                                                    className="flex-1 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-500/20 transition flex items-center justify-center gap-1.5 cursor-pointer"
                                                >
                                                    <ShieldAlert size={14} />
                                                    <span>Cabut Akses</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {/* Modals & Action Dialogs */}
            <ExtendAccessModal
                isOpen={Boolean(selectedForExtend)}
                onClose={() => setSelectedForExtend(null)}
                onExtend={handleExtend}
                entitlement={selectedForExtend}
                loading={actionLoading}
            />

            <RevokeAccessModal
                isOpen={Boolean(selectedForRevoke)}
                onClose={() => setSelectedForRevoke(null)}
                onRevoke={handleRevoke}
                entitlement={selectedForRevoke}
                loading={actionLoading}
            />

            <ConfirmDialog
                isOpen={Boolean(selectedForReactivate)}
                onClose={() => setSelectedForReactivate(null)}
                onConfirm={handleReactivate}
                title="Aktifkan Kembali Hak Akses?"
                message={`Apakah Anda yakin ingin mengaktifkan kembali hak akses kitab ${formatBookTitleLatin(selectedForReactivate?.book_slug)} untuk santri ${selectedForReactivate?.user_name || selectedForReactivate?.user_email}?`}
                confirmText="Ya, Aktifkan Kembali"
                variant="success"
                loading={actionLoading}
            />

            <GrantAccessModal
                isOpen={isGrantOpen}
                onClose={() => setIsGrantOpen(false)}
                onSuccess={() => {
                    setIsGrantOpen(false);
                    loadData();
                }}
            />
        </div>
    );
};

export default AdminAccessPage;
