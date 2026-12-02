import React, { useState, useEffect, useMemo } from 'react';
import { 
    Plus, 
    Search, 
    User, 
    BookOpen, 
    Check, 
    X, 
    Loader2, 
    ShieldAlert, 
    Clock, 
    Sparkles,
    Crown,
    CheckCircle2,
    Calendar,
    Award,
    ClipboardList,
    Users,
    AlertCircle,
    CheckSquare,
    Square
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { fetchBooksFromSupabase } from '../../utils/supabaseBookService';
import { grantBatchBookAccess, grantBatchVipAccess } from '../../utils/adminService';

const EMPTY_ARRAY = [];

const GrantAccessModal = ({ 
    isOpen, 
    onClose, 
    initialUsers = EMPTY_ARRAY, // array of user objects
    initialUser = null, // single user fallback
    preselectedUserId = null, // optional user id fallback
    initialBookSlug = 'matan-taqrib',
    initialMode = 'book', // 'book' | 'vip'
    onSuccess 
}) => {
    // Mode Hak Akses: 'book' (Per-Kitab) atau 'vip' (VIP Perpustakaan Global)
    const [grantMode, setGrantMode] = useState(initialMode);

    // Metode Pemilihan Santri: 'list' (Cari & Centang) atau 'paste' (Tempel / Ketik Email)
    const [santriInputTab, setSantriInputTab] = useState('list');

    // Data Master Profiles & Books
    const [profiles, setProfiles] = useState([]);
    const [loadingProfiles, setLoadingProfiles] = useState(false);
    const [availableBooks, setAvailableBooks] = useState([
        { slug: 'matan-taqrib', title: 'Matan Taqrib (Ghayah wa al-Taqrib)' }
    ]);

    // Santri yang Terpilih (Array of User Objects)
    const [selectedUsers, setSelectedUsers] = useState([]);

    // State untuk Tab 'list'
    const [searchSantri, setSearchSantri] = useState('');

    // State untuk Tab 'paste'
    const [pasteEmailText, setPasteEmailText] = useState('');

        // State Pemilihan Kitab (Search & Categories for High Scalability)
    const [bookSearchQuery, setBookSearchQuery] = useState('');
    const [bookCategoryFilter, setBookCategoryFilter] = useState('all');
    const [selectedBookSlugs, setSelectedBookSlugs] = useState([initialBookSlug]);
    const [bookAccessType, setBookAccessType] = useState('buy'); // 'buy' | 'rent'
    const [bookPresetDuration, setBookPresetDuration] = useState('30'); // '1', '7', '30', 'custom'
    const [customBookDays, setCustomBookDays] = useState(60);

    // State Mode VIP Global
    const [vipPreset, setVipPreset] = useState('permanent'); // 'permanent', '30', '90', '365', 'custom'
    const [customVipDays, setCustomVipDays] = useState(180);
    const [recordAsOrder, setRecordAsOrder] = useState(false);
    const [orderAmountPerAccess, setOrderAmountPerAccess] = useState(25000);
    const [paymentMethod, setPaymentMethod] = useState('manual');

    // Form umum
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    // Load data awal hanya saat modal dibuka (hindari reset state akibat re-render)
    useEffect(() => {
        if (!isOpen) return;

        setGrantMode(initialMode || 'book');
        setErrorMessage('');
        setReason('');
        setPasteEmailText('');
        setBookSearchQuery('');
        setBookCategoryFilter('all');

        // Inisialisasi santri terpilih
        if (initialUsers && initialUsers.length > 0) {
            setSelectedUsers(initialUsers);
        } else if (initialUser) {
            setSelectedUsers([initialUser]);
        } else {
            setSelectedUsers([]);
        }

        // Inisialisasi kitab terpilih
        setSelectedBookSlugs(initialBookSlug ? [initialBookSlug] : []);

        let cancelled = false;
        const loadInitialData = async () => {
            setLoadingProfiles(true);
            try {
                const [profRes, booksRes] = await Promise.allSettled([
                    supabase
                        .from('profiles')
                        .select('id, email, full_name, is_pro, pro_expires_at')
                        .order('created_at', { ascending: false })
                        .limit(1000),
                    fetchBooksFromSupabase(),
                ]);

                if (cancelled) return;

                if (profRes.status === 'fulfilled' && profRes.value?.data) {
                    const profs = profRes.value.data;
                    setProfiles(profs);
                    if (!initialUsers?.length && !initialUser && preselectedUserId) {
                        const matched = profs.find(p => p.id === preselectedUserId);
                        if (matched) setSelectedUsers([matched]);
                    }
                }

                if (booksRes.status === 'fulfilled' && Array.isArray(booksRes.value) && booksRes.value.length > 0) {
                    setAvailableBooks(booksRes.value);
                }
            } catch (err) {
                console.error('Failed to load modal data:', err);
            } finally {
                if (!cancelled) setLoadingProfiles(false);
            }
        };

        loadInitialData();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    // Parsing & Real-Time Matcher untuk Textarea Paste Email
    const pasteAnalysis = useMemo(() => {
        if (!pasteEmailText.trim()) {
            return { parsedEmails: [], matched: [], unmatched: [] };
        }

        // Pisahkan berdasarkan koma, baris baru, titik koma, atau spasi/tab
        const rawTokens = pasteEmailText
            .split(/[,;\n\r\t\s]+/)
            .map(t => t.trim().toLowerCase())
            .filter(t => t.length > 0 && t.includes('@'));

        // Hilangkan duplikat token
        const uniqueEmails = Array.from(new Set(rawTokens));

        const matched = [];
        const unmatched = [];

        // Buat map email -> profile untuk pencarian cepat
        const profileMap = new Map();
        profiles.forEach(p => {
            if (p.email) profileMap.set(p.email.toLowerCase().trim(), p);
        });

        uniqueEmails.forEach(email => {
            if (profileMap.has(email)) {
                matched.push(profileMap.get(email));
            } else {
                unmatched.push(email);
            }
        });

        return {
            parsedEmails: uniqueEmails,
            matched,
            unmatched
        };
    }, [pasteEmailText, profiles]);

    // Filter daftar santri untuk tab 'list'
    const filteredProfiles = profiles.filter(p => {
        const s = searchSantri.toLowerCase();
        return (p.email || '').toLowerCase().includes(s) || (p.full_name || '').toLowerCase().includes(s);
    });

    // Helper toggle pemilihan santri
    const toggleUserSelection = (user) => {
        setSelectedUsers(prev => {
            const exists = prev.some(u => u.id === user.id);
            if (exists) {
                return prev.filter(u => u.id !== user.id);
            } else {
                return [...prev, user];
            }
        });
    };

    const handleSelectAllFiltered = () => {
        setSelectedUsers(prev => {
            const existingIds = new Set(prev.map(u => u.id));
            const newUsers = filteredProfiles.filter(p => !existingIds.has(p.id));
            return [...prev, ...newUsers];
        });
    };

    const handleDeselectAll = () => {
        setSelectedUsers([]);
    };

    const handleApplyMatchedPaste = () => {
        if (pasteAnalysis.matched.length === 0) return;
        setSelectedUsers(prev => {
            const existingIds = new Set(prev.map(u => u.id));
            const newUsers = pasteAnalysis.matched.filter(p => !existingIds.has(p.id));
            return [...prev, ...newUsers];
        });
    };

    // Helper toggle pemilihan kitab
    const toggleBookSelection = (slug) => {
        setSelectedBookSlugs(prev => {
            if (prev.includes(slug)) {
                return prev.filter(s => s !== slug);
            }
            return [...prev, slug];
        });
    };

    // Ekstraksi Kategori Keilmuan & Filter Kitab
    const bookCategories = useMemo(() => {
        const cats = new Set();
        availableBooks.forEach(b => {
            if (b.fan) cats.add(b.fan);
        });
        return Array.from(cats);
    }, [availableBooks]);

    const displayedBooks = useMemo(() => {
        return availableBooks.filter(b => {
            if (bookCategoryFilter !== 'all' && (b.fan || 'Turats') !== bookCategoryFilter) {
                return false;
            }
            if (bookSearchQuery.trim()) {
                const q = bookSearchQuery.trim().toLowerCase();
                const matchTitle = (b.title || '').toLowerCase().includes(q);
                const matchArabic = (b.titleArabic || b.title_arabic || '').toLowerCase().includes(q);
                const matchSlug = (b.slug || '').toLowerCase().includes(q);
                const matchAuthor = (b.author || '').toLowerCase().includes(q);
                const matchFan = (b.fan || '').toLowerCase().includes(q);
                if (!matchTitle && !matchArabic && !matchSlug && !matchAuthor && !matchFan) return false;
            }
            return true;
        });
    }, [availableBooks, bookCategoryFilter, bookSearchQuery]);

    if (!isOpen) return null;

    const handleSelectAllVisibleBooks = () => {
        const visibleSlugs = displayedBooks.map(b => b.slug);
        const newSlugs = new Set([...selectedBookSlugs, ...visibleSlugs]);
        setSelectedBookSlugs(Array.from(newSlugs));
    };

    const handleDeselectAllVisibleBooks = () => {
        const visibleSlugs = new Set(displayedBooks.map(b => b.slug));
        setSelectedBookSlugs(prev => prev.filter(s => !visibleSlugs.has(s)));
    };

    // Eksekusi Submit Batch Grant
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        if (selectedUsers.length === 0) {
            setErrorMessage('Pilih minimal satu santri penerima.');
            return;
        }

        const userIds = selectedUsers.map(u => u.id);

        setSubmitting(true);
        try {
            if (grantMode === 'book') {
                // Skema 1: Hibah Batch Per-Kitab
                if (selectedBookSlugs.length === 0) {
                    throw new Error('Pilih minimal satu judul kitab.');
                }

                let finalDays = null;
                if (bookAccessType === 'rent') {
                    if (bookPresetDuration === 'custom') {
                        finalDays = parseInt(customBookDays, 10) || 30;
                    } else {
                        finalDays = parseInt(bookPresetDuration, 10);
                    }
                }

                await grantBatchBookAccess({
                    userIds,
                    bookSlugs: selectedBookSlugs,
                    accessType: bookAccessType,
                    durationDays: finalDays,
                    notes: reason.trim(),
                recordOrder: recordAsOrder,
                orderAmount: orderAmountPerAccess,
                paymentMethod: paymentMethod || (bookAccessType === 'buy' ? 'Hibah Beli Permanen (Batch)' : `Hibah Sewa ${finalDays} Hari (Batch)`)
                });
            } else {
                // Skema 2: Hibah Batch VIP Global (Semua Kitab)
                const isPermanent = vipPreset === 'permanent';
                let finalDays = null;

                if (!isPermanent) {
                    if (vipPreset === 'custom') {
                        finalDays = parseInt(customVipDays, 10) || 30;
                    } else {
                        finalDays = parseInt(vipPreset, 10);
                    }
                }

                await grantBatchVipAccess({
                    userIds,
                    durationDays: finalDays,
                    isPermanent,
                    notes: reason.trim() || (isPermanent ? 'Hibah VIP Permanen Selamanya (Batch)' : `Hibah VIP ${finalDays} Hari (Batch)`)
                });
            }

            if (onSuccess) onSuccess();
            onClose();
        } catch (err) {
            setErrorMessage(err.message || 'Terjadi kesalahan saat memproses hak akses batch.');
        } finally {
            setSubmitting(false);
        }
    };

    // Hitung Total Hak Akses
    const totalAccessCount = grantMode === 'book'
        ? selectedUsers.length * selectedBookSlugs.length
        : selectedUsers.length;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="relative w-full max-w-3xl bg-card border border-border/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
                
                {/* Header Modal */}
                <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border/60 bg-muted/20">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                                <span>Beri Hak Akses / Hibah Massal (Batch)</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-black uppercase">
                                    Multi-Target
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Berikan satu/beberapa kitab atau paket VIP ke satu atau banyak santri sekaligus
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Konten Form */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                    
                    {errorMessage && (
                        <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    {/* 1. SELEKSI SANTRI PENERIMA (DENGAN DUA METODE: LIST & PASTE EMAIL) */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <Users className="w-3.5 h-3.5 text-primary" />
                                <span>1. Santri Penerima ({selectedUsers.length} Terpilih)</span>
                            </label>

                            {/* Tab Switcher Metode Input Santri */}
                            <div className="flex items-center gap-1 bg-muted/50 p-0.5 rounded-lg border border-border/60 text-[11px]">
                                <button
                                    type="button"
                                    onClick={() => setSantriInputTab('list')}
                                    className={`px-2.5 py-1 rounded-md font-semibold transition flex items-center gap-1.5 ${
                                        santriInputTab === 'list'
                                            ? 'bg-card text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <Search className="w-3 h-3" />
                                    <span>Cari & Centang</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSantriInputTab('paste')}
                                    className={`px-2.5 py-1 rounded-md font-semibold transition flex items-center gap-1.5 ${
                                        santriInputTab === 'paste'
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    <ClipboardList className="w-3 h-3" />
                                    <span>Tempel / Ketik Email</span>
                                </button>
                            </div>
                        </div>

                        {/* Tampilan Tag Santri Terpilih */}
                        {selectedUsers.length > 0 && (
                            <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-bold text-primary flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Daftar Santri yang Akan Menerima Akses:</span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleDeselectAll}
                                        className="text-[10px] text-destructive hover:underline font-semibold"
                                    >
                                        Hapus Semua ({selectedUsers.length})
                                    </button>
                                </div>

                                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                                    {selectedUsers.map(u => (
                                        <span 
                                            key={u.id}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-primary/20 text-foreground text-[11px] shadow-2xs font-medium"
                                        >
                                            <span className="font-bold text-primary">
                                                {u.full_name || u.email.split('@')[0]}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">({u.email})</span>
                                            <button
                                                type="button"
                                                onClick={() => toggleUserSelection(u)}
                                                className="ml-1 text-muted-foreground hover:text-destructive transition"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* METODE A: CARI & CENTANG */}
                        {santriInputTab === 'list' && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input 
                                            type="text"
                                            placeholder="Cari nama atau email santri..."
                                            value={searchSantri}
                                            onChange={(e) => setSearchSantri(e.target.value)}
                                            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleSelectAllFiltered}
                                        className="px-3 py-1.5 text-[11px] font-semibold rounded-xl border border-border bg-card hover:bg-muted text-foreground transition whitespace-nowrap"
                                    >
                                        + Pilih Semua Terfilter
                                    </button>
                                </div>

                                <div className="max-h-40 overflow-y-auto rounded-xl border border-border divide-y divide-border/40 bg-card">
                                    {loadingProfiles ? (
                                        <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                            <span>Memuat data santri...</span>
                                        </div>
                                    ) : filteredProfiles.length === 0 ? (
                                        <div className="p-4 text-center text-xs text-muted-foreground">
                                            Santri tidak ditemukan
                                        </div>
                                    ) : (
                                        filteredProfiles.map((p) => {
                                            const isSelected = selectedUsers.some(u => u.id === p.id);
                                            return (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    onClick={() => toggleUserSelection(p)}
                                                    className={`w-full text-left p-2.5 transition flex items-center justify-between ${
                                                        isSelected ? 'bg-primary/10' : 'hover:bg-muted/40'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5">
                                                        <div className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                                                            isSelected ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/40'
                                                        }`}>
                                                            {isSelected && <Check className="w-3 h-3" />}
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                                                <span>{p.full_name || 'Tanpa Nama'}</span>
                                                                {p.is_pro && (
                                                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 font-bold">
                                                                        👑 VIP
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[10px] text-muted-foreground">{p.email}</div>
                                                        </div>
                                                    </div>
                                                    <span className="text-[11px] font-medium text-muted-foreground">
                                                        {isSelected ? 'Terpilih' : '+ Tambah'}
                                                    </span>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        )}

                        {/* METODE B: TEMPEL / KETIK EMAIL (SMART TEXTAREA) */}
                        {santriInputTab === 'paste' && (
                            <div className="space-y-2 p-3.5 rounded-xl border border-border bg-muted/10">
                                <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                                    <span>Tempel daftar email santri (pisahkan dengan <b>koma</b>, <b>Enter/baris baru</b>, atau <b>spasi</b>):</span>
                                </div>
                                <textarea
                                    rows={4}
                                    value={pasteEmailText}
                                    onChange={(e) => setPasteEmailText(e.target.value)}
                                    placeholder="Contoh:&#10;ahmad@gmail.com, santri2@gmail.com&#10;zayd@pesantren.id&#10;fatimah@gmail.com"
                                    className="w-full p-2.5 text-xs font-mono rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed"
                                />

                                {/* Hasil Analisis Real-Time */}
                                {pasteEmailText.trim() && (
                                    <div className="space-y-2 pt-1">
                                        <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/20 text-[11px]">
                                                    🟢 {pasteAnalysis.matched.length} Email Valid Terdaftar
                                                </span>
                                                {pasteAnalysis.unmatched.length > 0 && (
                                                    <span className="px-2 py-0.5 rounded-md bg-destructive/10 text-destructive font-bold border border-destructive/20 text-[11px]">
                                                        🔴 {pasteAnalysis.unmatched.length} Belum Terdaftar
                                                    </span>
                                                )}
                                            </div>

                                            {pasteAnalysis.matched.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleApplyMatchedPaste}
                                                    className="px-3 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
                                                >
                                                    + Masukkan {pasteAnalysis.matched.length} Santri Ini
                                                </button>
                                            )}
                                        </div>

                                        {/* Warning Unmatched Email */}
                                        {pasteAnalysis.unmatched.length > 0 && (
                                            <div className="p-2.5 rounded-lg bg-destructive/5 border border-destructive/20 text-[11px] text-destructive space-y-1">
                                                <div className="font-bold flex items-center gap-1">
                                                    <AlertCircle className="w-3.5 h-3.5" />
                                                    <span>Email berikut tidak ditemukan di database (akan dilewati):</span>
                                                </div>
                                                <div className="font-mono text-[10px] text-muted-foreground break-all">
                                                    {pasteAnalysis.unmatched.join(', ')}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* 2. PILIHAN KATEGORI AKSES (PER-KITAB VS VIP GLOBAL) */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            2. Kategori Skema Akses
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setGrantMode('book')}
                                className={`p-3.5 rounded-xl border text-left transition flex items-start gap-3 ${
                                    grantMode === 'book'
                                        ? 'border-primary bg-primary/10 text-foreground ring-2 ring-primary/20'
                                        : 'border-border bg-card hover:bg-muted/30 text-muted-foreground'
                                }`}
                            >
                                <div className={`p-2 rounded-lg ${grantMode === 'book' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                    <BookOpen className="w-4 h-4" />
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Akses Kitab Spesifik</div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">
                                        Pilih satu atau beberapa judul kitab untuk santri terpilih.
                                    </div>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setGrantMode('vip')}
                                className={`p-3.5 rounded-xl border text-left transition flex items-start gap-3 ${
                                    grantMode === 'vip'
                                        ? 'border-amber-500 bg-amber-500/10 text-foreground ring-2 ring-amber-500/20'
                                        : 'border-border bg-card hover:bg-muted/30 text-muted-foreground'
                                }`}
                            >
                                <div className={`p-2 rounded-lg ${grantMode === 'vip' ? 'bg-amber-500 text-white' : 'bg-muted'}`}>
                                    <Crown className="w-4 h-4" />
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <span>VIP Perpustakaan</span>
                                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-500 font-black">PRO</span>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">
                                        Buka seluruh bab Pro di SEMUA kitab perpustakaan.
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* 3A. PENGATURAN MODE PER-KITAB (MULTI-SELECT KITAB) */}
                    {grantMode === 'book' && (
                        <div className="space-y-4 p-4 rounded-xl border border-border/80 bg-muted/10">
                            {/* Pilihan Multi-Kitab */}
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-semibold text-foreground">
                                        Pilih Judul Kitab ({selectedBookSlugs.length} Dipilih)
                                    </label>
                                    <div className="flex items-center gap-2.5">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllVisibleBooks}
                                            className="text-[11px] text-primary hover:underline font-bold cursor-pointer"
                                        >
                                            + Pilih Semua ({displayedBooks.length})
                                        </button>
                                        {selectedBookSlugs.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleDeselectAllVisibleBooks}
                                                className="text-[11px] text-muted-foreground hover:text-rose-500 hover:underline font-semibold cursor-pointer"
                                            >
                                                Kosongkan
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Pencarian & Filter Kategori Kitab */}
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="text"
                                        value={bookSearchQuery}
                                        onChange={(e) => setBookSearchQuery(e.target.value)}
                                        placeholder="Cari judul kitab, pengarang, atau slug..."
                                        className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                                    />
                                    {bookCategories.length > 0 && (
                                        <select
                                            value={bookCategoryFilter}
                                            onChange={(e) => setBookCategoryFilter(e.target.value)}
                                            className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 sm:w-40"
                                        >
                                            <option value="all">Semua Fan</option>
                                            {bookCategories.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1">
                                    {displayedBooks.length === 0 ? (
                                        <div className="col-span-full py-6 text-center text-xs text-muted-foreground">
                                            Tidak ada kitab yang cocok dengan pencarian.
                                        </div>
                                    ) : displayedBooks.map(b => {
                                        const isChecked = selectedBookSlugs.includes(b.slug);
                                        return (
                                            <button
                                                key={b.slug}
                                                type="button"
                                                onClick={() => toggleBookSelection(b.slug)}
                                                className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                                                    isChecked 
                                                        ? 'border-primary bg-primary/10 text-foreground' 
                                                        : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                                                }`}
                                            >
                                                <div className={`w-4 h-4 rounded flex items-center justify-center border transition shrink-0 ${
                                                    isChecked ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/40'
                                                }`}>
                                                    {isChecked && <Check className="w-3 h-3" />}
                                                </div>
                                                <div className="flex-1 truncate">
                                                    <div className="text-xs font-bold truncate text-foreground">{b.title}</div>
                                                    <div className="text-[10px] text-muted-foreground font-mono">{b.slug}</div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Jenis Hak Akses (Beli Permanen vs Sewa) */}
                            <div className="space-y-1.5 pt-2 border-t border-border/40">
                                <label className="text-xs font-semibold text-foreground">Jenis Hak Akses Kitab</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setBookAccessType('buy')}
                                        className={`py-2 px-3 rounded-lg border text-xs font-medium transition ${
                                            bookAccessType === 'buy'
                                                ? 'border-primary bg-primary text-primary-foreground font-bold shadow-sm'
                                                : 'border-border bg-card text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        💎 Beli Permanen (Selamanya)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBookAccessType('rent')}
                                        className={`py-2 px-3 rounded-lg border text-xs font-medium transition ${
                                            bookAccessType === 'rent'
                                                ? 'border-primary bg-primary text-primary-foreground font-bold shadow-sm'
                                                : 'border-border bg-card text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        ⏱️ Sewa Berbatas Waktu
                                    </button>
                                </div>
                            </div>

                            {/* Durasi Sewa jika memilih Rent */}
                            {bookAccessType === 'rent' && (
                                <div className="space-y-2 pt-2 border-t border-border/40">
                                    <label className="text-xs font-semibold text-foreground">Pilihan Durasi Sewa</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {[
                                            { id: '1', label: '1 Hari (24 Jam)' },
                                            { id: '7', label: '1 Minggu (7 Hari)' },
                                            { id: '30', label: '1 Bulan (30 Hari)' },
                                            { id: 'custom', label: 'Kustom Hari' },
                                        ].map((opt) => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setBookPresetDuration(opt.id)}
                                                className={`p-2 text-center rounded-lg border text-xs transition ${
                                                    bookPresetDuration === opt.id
                                                        ? 'border-primary bg-primary/10 text-primary font-bold'
                                                        : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>

                                    {bookPresetDuration === 'custom' && (
                                        <div className="flex items-center gap-2 pt-1">
                                            <input
                                                type="number"
                                                min="1"
                                                max="730"
                                                value={customBookDays}
                                                onChange={(e) => setCustomBookDays(e.target.value)}
                                                className="w-24 px-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                                            />
                                            <span className="text-xs text-muted-foreground">Hari Kalender</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* 3B. PENGATURAN MODE VIP GLOBAL */}
                    {grantMode === 'vip' && (
                        <div className="space-y-4 p-4 rounded-xl border border-amber-500/40 bg-amber-500/5">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                    <span>Pilihan Masa Aktif VIP Perpustakaan</span>
                                    <span className="text-[10px] text-amber-600 font-medium">Bebas Akses Semua Kitab</span>
                                </label>
                                
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {[
                                        { id: 'permanent', label: '👑 VIP Permanen (Selamanya)' },
                                        { id: '30', label: '🌟 VIP 1 Bulan (30 Hari)' },
                                        { id: '90', label: '🌟 VIP 3 Bulan (90 Hari)' },
                                        { id: '365', label: '🌟 VIP 1 Tahun (365 Hari)' },
                                        { id: 'custom', label: '⏱️ Kustom Hari' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setVipPreset(opt.id)}
                                            className={`p-2.5 text-center rounded-lg border text-xs transition ${
                                                vipPreset === opt.id
                                                    ? 'border-amber-500 bg-amber-500 text-white font-bold shadow-sm'
                                                    : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>

                                {vipPreset === 'custom' && (
                                    <div className="flex items-center gap-2 pt-2">
                                        <input
                                            type="number"
                                            min="1"
                                            max="3650"
                                            value={customVipDays}
                                            onChange={(e) => setCustomVipDays(e.target.value)}
                                            className="w-24 px-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                                        />
                                        <span className="text-xs text-muted-foreground">Hari Kalender</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 4. CATATAN / ALASAN HIBAH */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                            <span>Catatan / Alasan Hibah & Promosi (Opsional)</span>
                            <span className="text-[10px] text-muted-foreground">Tercatat di Audit Log</span>
                        </label>
                        <input
                            type="text"
                            placeholder="Contoh: Paket Kurikulum Kelas Nahwu, Hadiah Lomba Sorogan, Aktivasi Batch Transfer..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    {/* 4.5. OPSI CATAT SEBAGAI TRANSAKSI DI LAPORAN KEUANGAN */}
                    <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={recordAsOrder}
                                onChange={(e) => setRecordAsOrder(e.target.checked)}
                                className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 accent-primary"
                            />
                            <div className="text-xs">
                                <span className="font-bold text-foreground">Catat sebagai Transaksi Penjualan ke Laporan Keuangan</span>
                                <p className="text-[11px] text-muted-foreground">
                                    Otomatis membuat baris pesanan resmi (Status: Lunas) dan menambah omzet di Tab Laporan Keuangan.
                                </p>
                            </div>
                        </label>

                        {recordAsOrder && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-foreground">Nominal per Akses (Rp)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1000"
                                        value={orderAmountPerAccess}
                                        onChange={(e) => setOrderAmountPerAccess(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-border bg-background font-mono font-bold text-foreground"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-foreground">Metode Pembayaran</label>
                                    <select
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground"
                                    >
                                        <option value="transfer_bank">Transfer Bank (BCA/BRI/BSI)</option>
                                        <option value="qris">QRIS Standar</option>
                                        <option value="manual">Manual / Tunai Langsung</option>
                                    </select>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 5. PREVIEW RINGKASAN BATCH */}
                    <div className="p-3.5 rounded-xl border border-border/80 bg-muted/30 flex items-center justify-between text-xs">
                        <div className="space-y-0.5">
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-primary" />
                                <span>Ringkasan Eksekusi Batch:</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {grantMode === 'book' ? (
                                    <span>
                                        <b>{selectedUsers.length} Santri</b> × <b>{selectedBookSlugs.length} Kitab</b> = Akan membuat <b>{totalAccessCount} Hak Akses</b> ({bookAccessType === 'buy' ? 'Beli Permanen' : 'Sewa'}).
                                    </span>
                                ) : (
                                    <span>
                                        Akan mengaktifkan <b>VIP Perpustakaan</b> ({vipPreset === 'permanent' ? 'Permanen' : `${vipPreset} Hari`}) untuk <b>{selectedUsers.length} Santri</b>.
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                </form>

                {/* Footer Modal */}
                <div className="flex items-center justify-end gap-3 p-4 border-t border-border/60 bg-muted/20">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted transition text-muted-foreground"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting || selectedUsers.length === 0 || (grantMode === 'book' && selectedBookSlugs.length === 0)}
                        className={`px-5 py-2 text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-sm ${
                            grantMode === 'vip'
                                ? 'bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-50'
                                : 'bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50'
                        }`}
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Memproses Batch ({totalAccessCount} Akses)...</span>
                            </>
                        ) : (
                            <>
                                <Check className="w-4 h-4" />
                                <span>
                                    {grantMode === 'vip' 
                                        ? `Aktifkan VIP ke ${selectedUsers.length} Santri`
                                        : `Proses Hibah (${totalAccessCount} Hak Akses)`}
                                </span>
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default GrantAccessModal;
