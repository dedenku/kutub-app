import React, { useState, useEffect, useMemo } from 'react';
import { 
    BookOpen, 
    Layers, 
    DollarSign, 
    Calendar, 
    ExternalLink, 
    CheckCircle2, 
    RefreshCw,
    Edit3,
    Crown,
    Loader2,
    LayoutGrid,
    List,
    Tag,
    Eye,
    EyeOff,
    Lock,
    Globe,
    Sparkles,
    X,
    Check,
    AlertCircle,
    SlidersHorizontal,
    TrendingUp,
    Users,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    ChevronDown
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchBooksFromSupabase, updateBookPricingAndVisibility } from '../../utils/supabaseBookService';
import { fetchEntitlements, fetchAppSettings, saveAppSettings } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import { formatRupiah, getVIPPlan, getVIPPlans, DEFAULT_VIP_PLANS } from '../../utils/pricing';

const VISIBILITY_OPTIONS = [
    {
        id: 'public',
        title: '🟢 Tampilkan ke Semua Santri (Publik)',
        short: 'Publik',
        badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
        desc: 'Kitab muncul di Beranda, Katalog, dan Pencarian untuk seluruh pengunjung & santri.'
    },
    {
        id: 'subscribers_only',
        title: '🔒 Sembunyikan dari User Tanpa Akses',
        short: 'Khusus Pemilik / Penyewa',
        badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
        desc: 'Hanya muncul bagi santri yang telah memiliki hak sewa, beli permanen, atau langganan VIP.'
    },
    {
        id: 'hidden',
        title: '🚫 Sembunyikan dari Semua Santri (Draft / Arsip)',
        short: 'Tersembunyi (Draft)',
        badgeClass: 'bg-rose-500/10 text-rose-600 border border-rose-500/20',
        desc: 'Kitab tidak dapat dilihat oleh santri manapun. Hanya pengurus dan admin yang dapat melihat.'
    }
];

const AdminBooksPage = () => {
    const { isSuperAdmin, canAccessAdmin } = useAdminRole();
    const [books, setBooks] = useState([]);
    const [entitlements, setEntitlements] = useState([]);
    const [loading, setLoading] = useState(true);

    // VIP Plans Multi-Duration State (30, 90, 180, 365 Hari)
    const [vipPlansData, setVipPlansData] = useState(() => getVIPPlans());
    const [isVipModalOpen, setIsVipModalOpen] = useState(false);
    const [activeVipTab, setActiveVipTab] = useState(30);
    const [vipFormPlans, setVipFormPlans] = useState(() => {
        const { allPlans } = getVIPPlans();
        const obj = {};
        allPlans.forEach(p => {
            obj[p.durationDays] = {
                durationDays: p.durationDays,
                enabled: p.enabled !== false,
                price: p.price,
                originalPrice: p.originalPrice || 0,
                label: p.label,
                badge: p.badge || '',
                description: p.description || ''
            };
        });
        return obj;
    });
    const [savingVip, setSavingVip] = useState(false);

    // Filter & Sorting State
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [visibilityFilter, setVisibilityFilter] = useState('all');
    const [sortBy, setSortBy] = useState('title_asc'); // 'title_asc' | 'title_desc' | 'popular' | 'price_high' | 'price_low' | 'rent_high' | 'chapters_desc' | 'fan_asc'

    // Mode Tampilan: Default 'list' (Daftar Rinci), dengan opsi 'grid' (Kartu)
    const [viewMode, setViewMode] = useState(() => {
        return localStorage.getItem('kutub_admin_books_view_mode') || 'list';
    });

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        localStorage.setItem('kutub_admin_books_view_mode', mode);
    };

    // Modal Edit Harga & Visibilitas Kitab
    const [editingBook, setEditingBook] = useState(null);
    const [priceForm, setPriceForm] = useState({
        isFree: false,
        isRentalOnly: false,
        visibility: 'public',
        lifetimePrice: 50000,
        lifetimeOriginalPrice: 0,
        oneMonthPrice: 19000,
        oneMonthOriginalPrice: 0,
        oneWeekPrice: 9000,
        oneWeekOriginalPrice: 0,
        oneDayPrice: 3000,
        oneDayOriginalPrice: 0
    });
    const [saving, setSaving] = useState(false);

    const loadData = async () => {
        setLoading(true);
        try {
            const [booksData, entsData, appSettingsData] = await Promise.all([
                fetchBooksFromSupabase(),
                fetchEntitlements({ statusFilter: 'all' }),
                fetchAppSettings()
            ]);

            let finalBooks = booksData || [];
            if (finalBooks.length === 0) {
                finalBooks = [
                    {
                        slug: 'matan-taqrib',
                        title: "Matan Taqrib (Ghayah wa al-Taqrib)",
                        titleArabic: "متن الغاية والتقريب",
                        author: "Al-Qadhi Abu Syuja' al-Isfahani",
                        fan: "Fikih Syafi'i",
                        isFree: false,
                        isRentalOnly: false,
                        visibility: 'public',
                        isVisible: true,
                        price: 50000,
                        totalChapters: 19
                    }
                ];
            }

            setBooks(finalBooks);
            setEntitlements(entsData || []);

            if (appSettingsData) {
                const plansRes = getVIPPlans(appSettingsData);
                setVipPlansData(plansRes);
                const obj = {};
                plansRes.allPlans.forEach(p => {
                    obj[p.durationDays] = {
                        durationDays: p.durationDays,
                        enabled: p.enabled !== false,
                        price: p.price,
                        originalPrice: p.originalPrice || 0,
                        label: p.label,
                        badge: p.badge || '',
                        description: p.description || ''
                    };
                });
                setVipFormPlans(obj);
            }
        } catch (err) {
            console.error('Failed to load books catalog data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const getBookStats = (bookSlug) => {
        const bookEnts = entitlements.filter(e => e.book_slug === bookSlug || e.book_slug === 'all');
        const activeOwners = bookEnts.filter(e => e.access_type === 'lifetime' || e.access_type === 'buy').length;
        const activeRenters = bookEnts.filter(e => (e.access_type === 'rent' || e.access_type === 'vip') && (e.status === 'active' || e.status === 'expiring_soon')).length;
        return { totalAccess: bookEnts.length, activeOwners, activeRenters };
    };

    // Kategori / Fan Unik
    const uniqueFans = useMemo(() => {
        const fans = new Set();
        books.forEach(b => {
            if (b.fan) fans.add(b.fan);
        });
        return Array.from(fans).sort();
    }, [books]);

    // Sorted & Filtered Books List
    const sortedBooks = useMemo(() => {
        return books
            .filter(book => {
                // 1. Search Query
                if (searchQuery.trim()) {
                    const q = searchQuery.toLowerCase();
                    const matchTitle = (book.title || '').toLowerCase().includes(q);
                    const matchArabic = (book.titleArabic || '').toLowerCase().includes(q);
                    const matchAuthor = (book.author || '').toLowerCase().includes(q);
                    const matchSlug = (book.slug || '').toLowerCase().includes(q);
                    const matchFan = (book.fan || '').toLowerCase().includes(q);
                    if (!matchTitle && !matchArabic && !matchAuthor && !matchSlug && !matchFan) return false;
                }
                // 2. Kategori / Fan
                if (categoryFilter !== 'all' && book.fan !== categoryFilter) return false;
                // 3. Visibilitas
                if (visibilityFilter !== 'all' && book.visibility !== visibilityFilter) return false;
                return true;
            })
            .sort((a, b) => {
                const statsA = getBookStats(a.slug);
                const statsB = getBookStats(b.slug);
                const priceA = a.isFree ? 0 : (a.pricing?.lifetime?.price || a.price || 50000);
                const priceB = b.isFree ? 0 : (b.pricing?.lifetime?.price || b.price || 50000);
                const rentA = a.isFree ? 0 : (a.pricing?.oneMonth?.price || 19000);
                const rentB = b.isFree ? 0 : (b.pricing?.oneMonth?.price || 19000);

                switch (sortBy) {
                    case 'title_asc':
                        return (a.title || '').localeCompare(b.title || '');
                    case 'title_desc':
                        return (b.title || '').localeCompare(a.title || '');
                    case 'popular':
                        return (statsB.activeOwners + statsB.activeRenters) - (statsA.activeOwners + statsA.activeRenters);
                    case 'price_high':
                        return priceB - priceA;
                    case 'price_low':
                        return priceA - priceB;
                    case 'rent_high':
                        return rentB - rentA;
                    case 'chapters_desc':
                        return (b.totalChapters || 0) - (a.totalChapters || 0);
                    case 'fan_asc':
                        return (a.fan || '').localeCompare(b.fan || '');
                    default:
                        return 0;
                }
            });
    }, [books, searchQuery, categoryFilter, visibilityFilter, sortBy, entitlements]);

    const handleOpenEditModal = (book) => {
        const pricing = book.pricing || {};
        setEditingBook(book);
        setPriceForm({
            isFree: Boolean(book.isFree),
            isRentalOnly: Boolean(book.isRentalOnly),
            visibility: book.visibility || (book.isVisible === false ? 'hidden' : 'public'),
            lifetimePrice: pricing.lifetime?.price ?? book.price ?? 50000,
            lifetimeOriginalPrice: pricing.lifetime?.originalPrice ?? 0,
            oneMonthPrice: pricing.oneMonth?.price ?? 19000,
            oneMonthOriginalPrice: pricing.oneMonth?.originalPrice ?? 0,
            oneWeekPrice: pricing.oneWeek?.price ?? 9000,
            oneWeekOriginalPrice: pricing.oneWeek?.originalPrice ?? 0,
            oneDayPrice: pricing.oneDay?.price ?? 3000,
            oneDayOriginalPrice: pricing.oneDay?.originalPrice ?? 0
        });
    };

    const handleSavePriceAndVisibility = async (e) => {
        if (e) e.preventDefault();
        if (!editingBook) return;

        setSaving(true);
        try {
            const pricingData = {
                isRentalOnly: Boolean(priceForm.isRentalOnly),
                lifetime: {
                    price: Number(priceForm.lifetimePrice || 0),
                    originalPrice: Number(priceForm.lifetimeOriginalPrice || 0)
                },
                oneMonth: {
                    price: Number(priceForm.oneMonthPrice || 0),
                    originalPrice: Number(priceForm.oneMonthOriginalPrice || 0)
                },
                oneWeek: {
                    price: Number(priceForm.oneWeekPrice || 0),
                    originalPrice: Number(priceForm.oneWeekOriginalPrice || 0)
                },
                oneDay: {
                    price: Number(priceForm.oneDayPrice || 0),
                    originalPrice: Number(priceForm.oneDayOriginalPrice || 0)
                }
            };

            await updateBookPricingAndVisibility(editingBook.slug, {
                price: Number(priceForm.lifetimePrice || 0),
                pricing: pricingData,
                isFree: Boolean(priceForm.isFree),
                isRentalOnly: Boolean(priceForm.isRentalOnly),
                visibility: priceForm.visibility,
                isVisible: priceForm.visibility !== 'hidden'
            });

            setEditingBook(null);
            loadData();
        } catch (err) {
            alert('Gagal menyimpan perubahan: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleSaveVipSettings = async (e) => {
        if (e) e.preventDefault();
        setSavingVip(true);
        try {
            const currentSettings = await fetchAppSettings() || {};
            const updated = {
                ...currentSettings,
                // Pastikan backward compatibility kolom lama
                vipPrice: Number(vipFormPlans[30]?.price || 49000),
                vipOriginalPrice: Number(vipFormPlans[30]?.originalPrice || 0),
                vipLabel: vipFormPlans[30]?.label || 'Akses Seluruh Kitab (1 Bulan VIP)',
                vip_plans: {
                    plans: vipFormPlans
                }
            };

            await saveAppSettings(updated);
            // Simpan cache lokal
            try {
                localStorage.setItem('kutub_admin_vip_plans', JSON.stringify(vipFormPlans));
            } catch (_) {}

            const plansRes = getVIPPlans({ vip_plans: { plans: vipFormPlans } });
            setVipPlansData(plansRes);
            setIsVipModalOpen(false);
        } catch (err) {
            alert('Gagal menyimpan setelan VIP: ' + err.message);
        } finally {
            setSavingVip(false);
        }
    };

    const getVisibilityDef = (visKey) => {
        return VISIBILITY_OPTIONS.find(v => v.id === visKey) || VISIBILITY_OPTIONS[0];
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <BookOpen className="w-6 h-6 text-primary" />
                        <span>Katalog & Pengaturan Kitab</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Kelola harga sewa, harga beli permanen, dan visibilitas kitab untuk santri langsung dari Admin Portal
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* Tombol Atur Paket VIP */}
                    {isSuperAdmin && (
                        <button
                            onClick={() => setIsVipModalOpen(true)}
                            className="py-2.5 px-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                            title="Atur Tarif Akses Seluruh Kitab (VIP)"
                        >
                            <Crown size={14} />
                            <span>Tarif VIP Perpustakaan</span>
                        </button>
                    )}

                    {/* View Switcher Toggle */}
                    <div className="flex items-center p-1 bg-card border border-border rounded-xl shadow-xs">
                        <button
                            onClick={() => handleViewModeChange('list')}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                viewMode === 'list'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Tampilan Daftar Rinci (Detailed List)"
                        >
                            <List size={14} />
                            <span>Daftar Rinci</span>
                        </button>
                        <button
                            onClick={() => handleViewModeChange('grid')}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Tampilan Kartu (Grid View)"
                        >
                            <LayoutGrid size={14} />
                            <span>Kartu</span>
                        </button>
                    </div>

                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin text-primary' : ''} />
                    </button>

                    <Link
                        to="/studio"
                        className="py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5"
                    >
                        <Edit3 size={15} />
                        <span>Buka Studio Naskah</span>
                    </Link>
                </div>
            </div>

            {/* VIP Plan Status Card Banner */}
            <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black shrink-0 shadow-inner">
                            <Crown size={20} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-foreground">Paket VIP Perpustakaan (Akses Seluruh Kitab)</h3>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                    {vipPlansData.enabledPlans.length} Opsi Aktif
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Santri dapat berlangganan akses penuh ke seluruh bab kitab dengan pilihan durasi fleksibel.
                            </p>
                        </div>
                    </div>

                    {/* Chips Status Tier */}
                    <div className="flex flex-wrap gap-2 pt-1 pl-1 sm:pl-13">
                        {vipPlansData.allPlans.map(plan => (
                            <div 
                                key={plan.durationDays}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border ${
                                    plan.enabled 
                                        ? 'bg-card border-amber-500/30 text-foreground' 
                                        : 'bg-muted/50 border-border text-muted-foreground opacity-60'
                                }`}
                            >
                                <span className={`w-2 h-2 rounded-full ${plan.enabled ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                                <span className="font-bold">{plan.durationDays} Hari:</span>
                                <span>{formatRupiah(plan.price)}</span>
                                {!plan.enabled && (
                                    <span className="text-[10px] text-rose-500 font-bold ml-1">(Nonaktif)</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {isSuperAdmin && (
                    <button
                        onClick={() => setIsVipModalOpen(true)}
                        className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-xs shrink-0 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs self-start lg:self-center"
                    >
                        <SlidersHorizontal size={14} />
                        <span>Atur Tarif & Durasi VIP</span>
                    </button>
                )}
            </div>

            {/* Toolbar Filter, Pencarian, & Pengurutan Kitab */}
            <div className="p-4 rounded-3xl bg-card border border-border shadow-xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[220px]">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari judul kitab, pengarang, fan, slug..."
                            className="w-full pl-8 pr-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs font-medium focus:outline-hidden focus:border-primary"
                        />
                    </div>

                    {/* Controls Bar: Category + Visibility + Sorting + Reset */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Filter Fan / Kategori */}
                        <div className="relative shrink-0">
                            <select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="px-3 py-2 pr-8 rounded-xl bg-background border border-border text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden focus:border-primary"
                            >
                                <option value="all">Semua Fan ({books.length})</option>
                                {uniqueFans.map(f => (
                                    <option key={f} value={f}>{f}</option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        </div>

                        {/* Filter Visibilitas */}
                        <div className="relative shrink-0">
                            <select
                                value={visibilityFilter}
                                onChange={(e) => setVisibilityFilter(e.target.value)}
                                className="px-3 py-2 pr-8 rounded-xl bg-background border border-border text-foreground text-xs font-bold appearance-none cursor-pointer focus:outline-hidden focus:border-primary"
                            >
                                <option value="all">Semua Visibilitas</option>
                                <option value="public">Publik</option>
                                <option value="subscribers_only">Khusus Pelanggan</option>
                                <option value="hidden">Tersembunyi</option>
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
                                    <option value="title_asc">Judul Kitab (A - Z)</option>
                                    <option value="title_desc">Judul Kitab (Z - A)</option>
                                    <option value="popular">Pembaca Terbanyak (Populer)</option>
                                    <option value="price_high">Harga Beli Tertinggi</option>
                                    <option value="price_low">Harga Beli Terendah</option>
                                    <option value="rent_high">Sewa 1 Bulan Tertinggi</option>
                                    <option value="chapters_desc">Bab Naskah Terbanyak</option>
                                    <option value="fan_asc">Kategori / Fan (A - Z)</option>
                                </select>
                                <ChevronDown size={13} className="text-muted-foreground pointer-events-none -ml-3" />
                            </div>
                        </div>

                        {/* Reset Filter Button if active */}
                        {(searchQuery || categoryFilter !== 'all' || visibilityFilter !== 'all' || sortBy !== 'title_asc') && (
                            <button
                                onClick={() => {
                                    setSearchQuery('');
                                    setCategoryFilter('all');
                                    setVisibilityFilter('all');
                                    setSortBy('title_asc');
                                }}
                                className="px-2.5 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted border border-border/80 transition cursor-pointer"
                                title="Reset Filter"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Konten Utama (Loading / Empty / List / Grid) */}
            {loading ? (
                <div className="py-16 text-center space-y-3 bg-card rounded-3xl border border-border">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                    <p className="text-xs text-muted-foreground font-semibold">Memuat katalog kitab & data harga...</p>
                </div>
            ) : sortedBooks.length === 0 ? (
                <div className="py-16 text-center text-muted-foreground bg-card rounded-3xl border border-dashed border-border p-8 space-y-3">
                    <BookOpen className="w-10 h-10 text-muted-foreground mx-auto" />
                    <h3 className="text-sm font-bold text-foreground">
                        {books.length === 0 ? 'Belum Ada Kitab di Database' : 'Tidak Ada Kitab yang Cocok'}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        {books.length === 0 
                            ? 'Buka Studio Redaksi untuk membuat kitab baru.' 
                            : 'Coba sesuaikan kata kunci pencarian atau reset filter di atas.'}
                    </p>
                </div>
            ) : viewMode === 'list' ? (
                /* ========================================================================= */
                /* 1. TAMPILAN DAFTAR RINCI (DEFAULT DETAILED TABLE LIST)                   */
                /* ========================================================================= */
                <div className="bg-card border border-border rounded-3xl shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-bold text-[11px] uppercase tracking-wider">
                                    <th className="py-3.5 px-5">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy(prev => prev === 'title_asc' ? 'title_desc' : 'title_asc')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan judul kitab"
                                        >
                                            <span>Kitab & Pengarang</span>
                                            {sortBy === 'title_asc' ? (
                                                <ArrowUp size={12} className="text-primary" />
                                            ) : sortBy === 'title_desc' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">Visibilitas Aplikasi</th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy(prev => prev === 'price_high' ? 'price_low' : 'price_high')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan harga beli permanen"
                                        >
                                            <span>Tipe & Beli Permanen</span>
                                            {sortBy === 'price_high' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : sortBy === 'price_low' ? (
                                                <ArrowUp size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy('rent_high')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold"
                                            title="Urutkan berdasarkan harga sewa 1 bulan"
                                        >
                                            <span>Sewa 1 Bulan</span>
                                            {sortBy === 'rent_high' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-4 text-center">
                                        <button
                                            type="button"
                                            onClick={() => setSortBy('popular')}
                                            className="inline-flex items-center gap-1.5 hover:text-foreground transition cursor-pointer font-bold justify-center"
                                            title="Urutkan berdasarkan pembaca terbanyak"
                                        >
                                            <span>Pembaca Aktif</span>
                                            {sortBy === 'popular' ? (
                                                <ArrowDown size={12} className="text-primary" />
                                            ) : (
                                                <ArrowUpDown size={12} className="opacity-40" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="py-3.5 px-5 text-right">Tindakan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {sortedBooks.map((book) => {
                                    const stats = getBookStats(book.slug);
                                    const visDef = getVisibilityDef(book.visibility);
                                    const pricing = book.pricing || {};
                                    const monthPrice = pricing.oneMonth?.price || 19000;
                                    const monthOriginalPrice = pricing.oneMonth?.originalPrice || 0;
                                    const lifetimePrice = pricing.lifetime?.price || book.price || 50000;
                                    const lifetimeOriginalPrice = pricing.lifetime?.originalPrice || 0;

                                    return (
                                        <tr key={book.slug} className="hover:bg-muted/40 transition-colors">
                                            {/* Kitab & Fan */}
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0">
                                                        📖
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <h3 className="font-bold text-sm text-foreground truncate">
                                                                {book.title}
                                                            </h3>
                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">
                                                                {book.fan || 'Fikih'}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-muted-foreground font-arabic truncate mt-0.5">
                                                            {book.titleArabic || book.author || book.slug}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Visibilitas */}
                                            <td className="py-4 px-4 whitespace-nowrap">
                                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full inline-block ${visDef.badgeClass}`}>
                                                    {visDef.short}
                                                </span>
                                            </td>

                                            {/* Tipe & Harga Beli */}
                                            <td className="py-4 px-4 whitespace-nowrap">
                                                {book.isFree ? (
                                                    <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full text-[11px]">
                                                        🌐 Gratis Penuh
                                                    </span>
                                                ) : book.isRentalOnly ? (
                                                    <span className="font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full text-[11px]">
                                                        🔒 Hanya Sewa
                                                    </span>
                                                ) : (
                                                    <div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-bold text-foreground">
                                                                {formatRupiah(lifetimePrice)}
                                                            </span>
                                                            {lifetimeOriginalPrice > 0 && (
                                                                <span className="line-through text-muted-foreground text-[10px]">
                                                                    {formatRupiah(lifetimeOriginalPrice)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] text-muted-foreground block">
                                                            Milik Permanen
                                                        </span>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Harga Sewa */}
                                            <td className="py-4 px-4 whitespace-nowrap">
                                                {book.isFree ? (
                                                    <span className="text-muted-foreground">-</span>
                                                ) : (
                                                    <div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-bold text-foreground">
                                                                {formatRupiah(monthPrice)}
                                                            </span>
                                                            {monthOriginalPrice > 0 && (
                                                                <span className="line-through text-muted-foreground text-[10px]">
                                                                    {formatRupiah(monthOriginalPrice)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] text-muted-foreground block">
                                                            / 30 Hari
                                                        </span>
                                                    </div>
                                                )}
                                            </td>

                                            {/* Stats Pembaca */}
                                            <td className="py-4 px-4 whitespace-nowrap text-center">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <span className="px-2 py-0.5 bg-primary/10 text-primary font-bold rounded-lg text-[11px]" title="Pemilik Beli Permanen">
                                                        {stats.activeOwners} Beli
                                                    </span>
                                                    <span className="px-2 py-0.5 bg-muted text-muted-foreground font-bold rounded-lg text-[11px]" title="Penyewa Aktif">
                                                        {stats.activeRenters} Sewa
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Tindakan */}
                                            <td className="py-4 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {isSuperAdmin && (
                                                        <button
                                                            onClick={() => handleOpenEditModal(book)}
                                                            className="py-1.5 px-3 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] rounded-xl transition cursor-pointer flex items-center gap-1"
                                                            title="Ubah Harga & Visibilitas"
                                                        >
                                                            <Tag size={13} />
                                                            <span>Ubah Harga</span>
                                                        </button>
                                                    )}
                                                    <Link
                                                        to={`/studio/${book.slug}`}
                                                        className="py-1.5 px-3 bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] rounded-xl transition flex items-center gap-1"
                                                        title="Kelola Bab di Studio"
                                                    >
                                                        <Edit3 size={13} />
                                                        <span>Studio</span>
                                                    </Link>
                                                    <Link
                                                        to={`/book/${book.slug}`}
                                                        target="_blank"
                                                        className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition"
                                                        title="Buka Halaman Pembaca"
                                                    >
                                                        <ExternalLink size={14} />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* ========================================================================= */
                /* 2. TAMPILAN KARTU (GRID VIEW)                                            */
                /* ========================================================================= */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sortedBooks.map((book) => {
                        const stats = getBookStats(book.slug);
                        const visDef = getVisibilityDef(book.visibility);
                        const pricing = book.pricing || {};
                        const monthPrice = pricing.oneMonth?.price || 19000;
                        const monthOriginalPrice = pricing.oneMonth?.originalPrice || 0;
                        const lifetimePrice = pricing.lifetime?.price || book.price || 50000;
                        const lifetimeOriginalPrice = pricing.lifetime?.originalPrice || 0;

                        return (
                            <div key={book.slug} className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between overflow-hidden">
                                <div className="space-y-3.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase">
                                                    {book.fan || 'Fikih'}
                                                </span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full truncate ${visDef.badgeClass}`}>
                                                    {visDef.short}
                                                </span>
                                            </div>
                                            <h3 className="text-base font-bold text-foreground mt-1 truncate">
                                                {book.title}
                                            </h3>
                                            <p className="text-xs text-muted-foreground font-arabic truncate">
                                                {book.titleArabic || book.author}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Stats Pembaca */}
                                    <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-border text-center">
                                        <div className="p-2 rounded-2xl bg-muted/30">
                                            <div className="text-sm font-black text-foreground">{stats.activeOwners}</div>
                                            <div className="text-[10px] text-muted-foreground font-semibold">Pemilik</div>
                                        </div>
                                        <div className="p-2 rounded-2xl bg-muted/30">
                                            <div className="text-sm font-black text-foreground">{stats.activeRenters}</div>
                                            <div className="text-[10px] text-muted-foreground font-semibold">Penyewa</div>
                                        </div>
                                        <div className="p-2 rounded-2xl bg-muted/30">
                                            <div className="text-sm font-black text-foreground">{book.totalChapters || '-'}</div>
                                            <div className="text-[10px] text-muted-foreground font-semibold">Total Bab</div>
                                        </div>
                                    </div>

                                    {/* Harga Ringkas */}
                                    <div className="p-3 bg-muted/20 border border-border/60 rounded-2xl space-y-1.5 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">Harga Beli:</span>
                                            <div className="text-right font-bold text-foreground">
                                                {book.isFree ? 'Gratis' : book.isRentalOnly ? 'Nonaktif (Sewa Saja)' : (
                                                    <span>
                                                        {formatRupiah(lifetimePrice)}
                                                        {lifetimeOriginalPrice > 0 && (
                                                            <span className="line-through text-muted-foreground text-[10px] ml-1">
                                                                {formatRupiah(lifetimeOriginalPrice)}
                                                            </span>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">Sewa 1 Bulan:</span>
                                            <div className="text-right font-bold text-foreground">
                                                {book.isFree ? 'Gratis' : (
                                                    <span>
                                                        {formatRupiah(monthPrice)}
                                                        {monthOriginalPrice > 0 && (
                                                            <span className="line-through text-muted-foreground text-[10px] ml-1">
                                                                {formatRupiah(monthOriginalPrice)}
                                                            </span>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 pt-2 border-t border-border">
                                    {isSuperAdmin && (
                                        <button
                                            onClick={() => handleOpenEditModal(book)}
                                            className="flex-1 py-2 px-3 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                                        >
                                            <Tag size={14} />
                                            <span>Ubah Harga</span>
                                        </button>
                                    )}
                                    <Link
                                        to={`/studio/${book.slug}`}
                                        className="py-2 px-3 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                                        title="Kelola Bab di Studio"
                                    >
                                        <Edit3 size={14} />
                                        <span>Studio</span>
                                    </Link>
                                    <Link
                                        to={`/book/${book.slug}`}
                                        target="_blank"
                                        className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition"
                                        title="Buka Halaman Pembaca"
                                    >
                                        <ExternalLink size={15} />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ========================================================================= */}
            {/* MODAL UBAH HARGA & VISIBILITAS KITAB (STICKY HEADER/FOOTER & SCROLL BODY) */}
            {/* ========================================================================= */}
            {editingBook && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex justify-center items-start sm:items-center p-3 sm:p-6">
                    <div className="relative w-full max-w-xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-150">
                        {/* Sticky Modal Header */}
                        <div className="p-4 sm:p-5 border-b border-border bg-card shrink-0 flex items-center justify-between">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black shrink-0">
                                    <Tag size={18} />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-base font-bold text-foreground truncate">
                                        Pengaturan Harga & Visibilitas
                                    </h3>
                                    <p className="text-xs text-muted-foreground truncate max-w-xs sm:max-w-md">
                                        {editingBook.title}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setEditingBook(null)}
                                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Scrollable Modal Body */}
                        <div className="overflow-y-auto p-4 sm:p-6 space-y-4 flex-1 text-xs">
                            {/* Opsi Visibilitas Kitab */}
                            <div className="space-y-2">
                                <label className="font-bold text-muted-foreground block">
                                    Status Visibilitas Kitab di Aplikasi
                                </label>
                                <div className="space-y-2">
                                    {VISIBILITY_OPTIONS.map(v => (
                                        <label
                                            key={v.id}
                                            className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition ${
                                                priceForm.visibility === v.id
                                                    ? 'bg-primary/5 border-primary text-foreground'
                                                    : 'bg-card border-border text-muted-foreground hover:border-primary/40'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="visibility_choice"
                                                value={v.id}
                                                checked={priceForm.visibility === v.id}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, visibility: e.target.value }))}
                                                className="mt-0.5"
                                            />
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <div className="font-bold text-xs text-foreground flex items-center justify-between">
                                                    <span>{v.title}</span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                                    {v.desc}
                                                </p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Switch Tipe Akses: Free vs Berbayar & Rental Only */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/30 border border-border cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={priceForm.isFree}
                                        onChange={(e) => setPriceForm(prev => ({ ...prev, isFree: e.target.checked }))}
                                        className="w-4 h-4 rounded text-primary"
                                    />
                                    <div>
                                        <span className="font-bold text-foreground block">🌐 Kitab Gratis Penuh</span>
                                        <span className="text-[10px] text-muted-foreground">Semua bab bebas dibaca</span>
                                    </div>
                                </label>

                                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/30 border border-border cursor-pointer">
                                    <input
                                        type="checkbox"
                                        disabled={priceForm.isFree}
                                        checked={priceForm.isRentalOnly}
                                        onChange={(e) => setPriceForm(prev => ({ ...prev, isRentalOnly: e.target.checked }))}
                                        className="w-4 h-4 rounded text-primary"
                                    />
                                    <div>
                                        <span className="font-bold text-foreground block">🔒 Hanya Bisa Disewa</span>
                                        <span className="text-[10px] text-muted-foreground">Tutup opsi beli permanen</span>
                                    </div>
                                </label>
                            </div>

                            {/* Pengaturan Nilai Harga (Jika Tidak Gratis) */}
                            {!priceForm.isFree && (
                                <div className="space-y-3 pt-2 border-t border-border">
                                    <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5">
                                        <DollarSign size={14} className="text-primary" />
                                        <span>Tarif Pembelian & Paket Sewa</span>
                                    </h4>

                                    {/* Harga Beli Permanen */}
                                    {!priceForm.isRentalOnly && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-muted/15 border border-border/60 rounded-2xl">
                                            <div>
                                                <label className="font-bold text-foreground block mb-1">
                                                    Harga Beli Permanen (Rp)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1000"
                                                    value={priceForm.lifetimePrice}
                                                    onChange={(e) => setPriceForm(prev => ({ ...prev, lifetimePrice: e.target.value }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-foreground"
                                                    placeholder="50000"
                                                />
                                            </div>
                                            <div>
                                                <label className="font-bold text-muted-foreground block mb-1">
                                                    Harga Asli / Coret (Rp)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1000"
                                                    value={priceForm.lifetimeOriginalPrice}
                                                    onChange={(e) => setPriceForm(prev => ({ ...prev, lifetimeOriginalPrice: e.target.value }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-muted-foreground"
                                                    placeholder="0 (opsional)"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Sewa 1 Bulan */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-muted/15 border border-border/60 rounded-2xl">
                                        <div>
                                            <label className="font-bold text-foreground block mb-1">
                                                Sewa 1 Bulan / 30 Hari (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneMonthPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneMonthPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-foreground"
                                                placeholder="19000"
                                            />
                                        </div>
                                        <div>
                                            <label className="font-bold text-muted-foreground block mb-1">
                                                Harga Asli / Coret (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneMonthOriginalPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneMonthOriginalPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-muted-foreground"
                                                placeholder="0 (opsional)"
                                            />
                                        </div>
                                    </div>

                                    {/* Sewa 1 Minggu */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-muted/15 border border-border/60 rounded-2xl">
                                        <div>
                                            <label className="font-bold text-foreground block mb-1">
                                                Sewa 1 Minggu / 7 Hari (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneWeekPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneWeekPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl font-semibold text-foreground"
                                                placeholder="9000"
                                            />
                                        </div>
                                        <div>
                                            <label className="font-bold text-muted-foreground block mb-1">
                                                Harga Asli / Coret (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneWeekOriginalPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneWeekOriginalPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-muted-foreground"
                                                placeholder="0 (opsional)"
                                            />
                                        </div>
                                    </div>

                                    {/* Sewa 1 Hari */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-muted/15 border border-border/60 rounded-2xl">
                                        <div>
                                            <label className="font-bold text-foreground block mb-1">
                                                Sewa 1 Hari / 24 Jam (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneDayPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneDayPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl font-semibold text-foreground"
                                                placeholder="3000"
                                            />
                                        </div>
                                        <div>
                                            <label className="font-bold text-muted-foreground block mb-1">
                                                Harga Asli / Coret (Rp)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1000"
                                                value={priceForm.oneDayOriginalPrice}
                                                onChange={(e) => setPriceForm(prev => ({ ...prev, oneDayOriginalPrice: e.target.value }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-muted-foreground"
                                                placeholder="0 (opsional)"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Sticky Modal Footer */}
                        <div className="p-4 sm:p-5 border-t border-border bg-muted/20 shrink-0 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setEditingBook(null)}
                                className="py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs cursor-pointer transition"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleSavePriceAndVisibility}
                                disabled={saving}
                                className="py-2.5 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer shadow-xs hover:bg-primary/90 transition flex items-center gap-1.5"
                            >
                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* MODAL PENGATURAN PAKET VIP MULTI-DURASI (30, 90, 180, 365 HARI)          */}
            {/* ========================================================================= */}
            {isVipModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex justify-center items-start sm:items-center p-3 sm:p-6">
                    <div className="relative w-full max-w-2xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col animate-in zoom-in-95 duration-150">
                        {/* Sticky Modal Header */}
                        <div className="p-4 sm:p-5 border-b border-border bg-card shrink-0 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black shrink-0 shadow-inner">
                                    <Crown size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">Pengaturan Paket VIP Seluruh Kitab</h3>
                                    <p className="text-xs text-muted-foreground">Atur tarif, harga coret, dan kemunculan untuk setiap tier durasi</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsVipModalOpen(false)} 
                                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Durasi Tab Selector */}
                        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-border/60 bg-muted/20 flex gap-1.5 overflow-x-auto">
                            {[30, 90, 180, 365].map(days => {
                                const currentPlan = vipFormPlans[days] || {};
                                const isSelected = activeVipTab === days;
                                const isEnabled = currentPlan.enabled !== false;
                                return (
                                    <button
                                        key={days}
                                        type="button"
                                        onClick={() => setActiveVipTab(days)}
                                        className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                                            isSelected 
                                                ? 'bg-amber-500 text-amber-950 shadow-xs' 
                                                : 'bg-card text-muted-foreground hover:text-foreground border border-border'
                                        }`}
                                    >
                                        <span className={`w-2 h-2 rounded-full ${isEnabled ? 'bg-emerald-500' : 'bg-rose-400'}`} />
                                        <span>{days === 30 ? '1 Bulan (30h)' : days === 90 ? '3 Bulan (90h)' : days === 180 ? '6 Bulan (180h)' : '1 Tahun (365h)'}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Scrollable Modal Body */}
                        <div className="overflow-y-auto p-4 sm:p-6 space-y-4 flex-1 text-xs">
                            {(() => {
                                const current = vipFormPlans[activeVipTab] || {};
                                const discPercent = current.originalPrice > current.price
                                    ? Math.round((1 - (current.price / current.originalPrice)) * 100)
                                    : 0;

                                return (
                                    <div className="space-y-4">
                                        {/* Toggle Aktif / Nonaktif */}
                                        <div className="flex items-center justify-between p-3.5 bg-muted/30 border border-border rounded-2xl">
                                            <div className="space-y-0.5">
                                                <label className="font-bold text-foreground block">
                                                    Status Kemunculan di Katalog
                                                </label>
                                                <p className="text-muted-foreground text-[11px]">
                                                    {current.enabled 
                                                        ? '🟢 Paket ini aktif dan dapat dipilih oleh santri di halaman katalog.' 
                                                        : '⚪ Paket ini disembunyikan dari halaman katalog santri.'}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setVipFormPlans(prev => ({
                                                    ...prev,
                                                    [activeVipTab]: {
                                                        ...prev[activeVipTab],
                                                        enabled: !prev[activeVipTab]?.enabled
                                                    }
                                                }))}
                                                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                                                    current.enabled
                                                        ? 'bg-emerald-500 text-white'
                                                        : 'bg-muted text-muted-foreground border border-border'
                                                }`}
                                            >
                                                {current.enabled ? '✓ Ditampilkan' : '✕ Disembunyikan'}
                                            </button>
                                        </div>

                                        {/* Input Harga Jual & Harga Coret */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="font-bold text-foreground block mb-1">
                                                    Tarif Resmi (Rp)
                                                </label>
                                                <input
                                                    type="number"
                                                    required
                                                    min="0"
                                                    step="1000"
                                                    value={current.price || ''}
                                                    onChange={(e) => setVipFormPlans(prev => ({
                                                        ...prev,
                                                        [activeVipTab]: {
                                                            ...prev[activeVipTab],
                                                            price: Number(e.target.value)
                                                        }
                                                    }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-foreground"
                                                    placeholder="Contoh: 119000"
                                                />
                                            </div>
                                            <div>
                                                <div className="flex items-center justify-between mb-1">
                                                    <label className="font-bold text-muted-foreground">
                                                        Harga Asli / Coret (Rp)
                                                    </label>
                                                    {discPercent > 0 && (
                                                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                                                            Hemat {discPercent}%
                                                        </span>
                                                    )}
                                                </div>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="1000"
                                                    value={current.originalPrice || ''}
                                                    onChange={(e) => setVipFormPlans(prev => ({
                                                        ...prev,
                                                        [activeVipTab]: {
                                                            ...prev[activeVipTab],
                                                            originalPrice: Number(e.target.value)
                                                        }
                                                    }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-muted-foreground"
                                                    placeholder="0 (opsional)"
                                                />
                                            </div>
                                        </div>

                                        {/* Input Label & Badge */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="font-bold text-muted-foreground block mb-1">
                                                    Judul Label Paket
                                                </label>
                                                <input
                                                    type="text"
                                                    value={current.label || ''}
                                                    onChange={(e) => setVipFormPlans(prev => ({
                                                        ...prev,
                                                        [activeVipTab]: {
                                                            ...prev[activeVipTab],
                                                            label: e.target.value
                                                        }
                                                    }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl font-semibold text-foreground"
                                                    placeholder="Contoh: VIP 3 Bulan (90 Hari)"
                                                />
                                            </div>
                                            <div>
                                                <label className="font-bold text-muted-foreground block mb-1">
                                                    Badge Promosi (Opsional)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={current.badge || ''}
                                                    onChange={(e) => setVipFormPlans(prev => ({
                                                        ...prev,
                                                        [activeVipTab]: {
                                                            ...prev[activeVipTab],
                                                            badge: e.target.value
                                                        }
                                                    }))}
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground"
                                                    placeholder="Contoh: 1 Triwulan / Super Hemat"
                                                />
                                            </div>
                                        </div>

                                        {/* Input Deskripsi Promosi */}
                                        <div>
                                            <label className="font-bold text-muted-foreground block mb-1">
                                                Deskripsi Promosi
                                            </label>
                                            <textarea
                                                rows={2}
                                                value={current.description || ''}
                                                onChange={(e) => setVipFormPlans(prev => ({
                                                    ...prev,
                                                    [activeVipTab]: {
                                                        ...prev[activeVipTab],
                                                        description: e.target.value
                                                    }
                                                }))}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground"
                                                placeholder="Buka seluruh bab Pro di SEMUA kitab..."
                                            />
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Sticky Modal Footer */}
                        <div className="p-4 sm:p-5 border-t border-border bg-muted/20 shrink-0 flex items-center justify-between gap-2.5">
                            <span className="text-[11px] text-muted-foreground">
                                Perubahan pada seluruh durasi akan disimpan sekaligus.
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsVipModalOpen(false)}
                                    className="py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs cursor-pointer transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveVipSettings}
                                    disabled={savingVip}
                                    className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold text-xs cursor-pointer shadow-xs transition flex items-center gap-1.5"
                                >
                                    {savingVip ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                    <span>{savingVip ? 'Menyimpan...' : 'Simpan Semua Paket VIP'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminBooksPage;
