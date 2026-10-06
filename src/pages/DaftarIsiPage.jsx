import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from '../contexts/AppContext';
import { formatArabicNumerals } from '../lib/utils';
import { computeChapterNumbers, getChapterSlug, matchChapter } from '../utils/chapterHierarchy';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useBookData } from '../hooks/useBookData';
import { useLibrary } from '../hooks/useLibrary';
import { useAuth } from '../contexts/AuthContext';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
    BookOpen, ChevronDown, ChevronRight, ChevronLeft, Library, ArrowLeft, Layers,
    Lock, LockOpen, Search, X, Clock
} from 'lucide-react';
import { AnimatedListSwitchButton, AnimatedChevronSwitchButton } from '../components/ui/ListFormatIcons';
import { canUserSeeBookInList, canUserAccessBookContent } from '../utils/bookVisibility';
import BookAccessRestricted from '../components/book/BookAccessRestricted';

const DaftarIsiPage = () => {
    const { bookSlug: paramSlug } = useParams();
    const navigate = useNavigate();
    const { books } = useLibrary();
    const { hasBookAccess, isAdmin, isPro, refreshUserData } = useAuth();
    const { settings, updateSettings, getLastRead } = useContext(AppContext);
    const [languageMode, setLanguageMode] = useLocalStorage('kutub_titleLanguageMode', 'latin');

    const visibleBooks = useMemo(() => {
        return (books || []).filter(b => canUserSeeBookInList(b, { isAdmin, isPro, hasBookAccess }));
    }, [books, isAdmin, isPro, hasBookAccess]);

    const activeSlug = paramSlug || visibleBooks[0]?.slug || 'matan-taqrib';
    const { allChapters: rawChapters, currentBook, isLoading: isBookLoading, refreshBookData } = useBookData(activeSlug);
    const allChapters = React.useMemo(() => {
        return computeChapterNumbers(rawChapters);
    }, [rawChapters]);
    const [collapsedGroups, setCollapsedGroups] = useState({});
    const [searchQuery, setSearchQuery] = useState('');

    const hasAccess = hasBookAccess(activeSlug, currentBook?.isFree);
    const lastRead = getLastRead ? getLastRead(activeSlug) : null;

    // Proteksi Hak Akses & Visibilitas Daftar Isi Kitab
    const accessCheck = useMemo(() => {
        if (isBookLoading) return { allowed: true, reason: null };
        return canUserAccessBookContent(currentBook, { isAdmin, isPro, hasBookAccess });
    }, [currentBook, isAdmin, isPro, hasBookAccess, isBookLoading]);

    // Auto-scroll ke bab terakhir dibaca saat halaman daftar isi pertama kali dibuka
    const hasInitialScrolledRef = React.useRef(false);
    React.useEffect(() => {
        if (hasInitialScrolledRef.current || !allChapters.length || !lastRead) return;
        const targetId = lastRead.chapterId || getChapterSlug({ title: lastRead.chapterTitle });
        const timer = setTimeout(() => {
            const el = document.getElementById(`toc-item-${targetId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                hasInitialScrolledRef.current = true;
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [allChapters, lastRead]);

    const toggleGroup = (groupId, e) => {
        e.stopPropagation();
        setCollapsedGroups(prev => ({
            ...prev,
            [groupId]: !prev[groupId]
        }));
    };

    // Auto-detect script when typing in search box
    const handleSearchChange = (val) => {
        setSearchQuery(val);
        const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(val);
        const hasLatin = /[a-zA-Z]/.test(val);
        if (hasArabic && !hasLatin) {
            setLanguageMode('arabic');
        } else if (hasLatin && !hasArabic) {
            setLanguageMode('latin');
        }
    };

    // Filter chapters based on search query
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const isSearching = normalizedQuery.length > 0;

    const filteredChapters = useMemo(() => {
        if (!isSearching) return allChapters;

        const matchingGroupIds = new Set();
        allChapters.forEach(ch => {
            const matchLatin = ch.title?.toLowerCase().includes(normalizedQuery);
            const matchArabic = ch.titleArabic?.toLowerCase().includes(normalizedQuery);
            if (matchLatin || matchArabic) {
                if (ch.groupId) matchingGroupIds.add(ch.groupId);
            }
        });

        return allChapters.filter(ch => {
            const matchLatin = ch.title?.toLowerCase().includes(normalizedQuery);
            const matchArabic = ch.titleArabic?.toLowerCase().includes(normalizedQuery);
            const groupMatched = ch.groupId && matchingGroupIds.has(ch.groupId);
            return matchLatin || matchArabic || groupMatched;
        });
    }, [allChapters, normalizedQuery, isSearching]);

    // Parent group IDs for expand/collapse all
    const parentGroupIds = useMemo(() => {
        const ids = [];
        allChapters.forEach(ch => {
            if (ch.isParent && ch.groupId && !ids.includes(ch.groupId)) {
                ids.push(ch.groupId);
            }
        });
        return ids;
    }, [allChapters]);

    const areAllCollapsed = parentGroupIds.length > 0 && parentGroupIds.every(id => collapsedGroups[id]);
    const areAllExpanded = parentGroupIds.length > 0 && parentGroupIds.every(id => !collapsedGroups[id]);

    const expandAllGroups = () => {
        setCollapsedGroups({});
    };

    const collapseAllGroups = () => {
        const newCollapsed = {};
        parentGroupIds.forEach(id => {
            newCollapsed[id] = true;
        });
        setCollapsedGroups(newCollapsed);
    };

    if (isBookLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-3">
                <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-muted-foreground font-medium">Memuat daftar isi...</p>
            </div>
        );
    }

    // Jika kitab disembunyikan atau khusus pelanggan tanpa akses, tampilkan layar proteksi
    if (!accessCheck.allowed) {
        return (
            <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3 py-2 rounded-xl border border-border shadow-sm">
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Perpustakaan</span>
                    </Link>
                </div>
                <BookAccessRestricted
                    book={currentBook}
                    reason={accessCheck.reason}
                    onOrderSuccess={() => {
                        if (refreshUserData) refreshUserData();
                        if (refreshBookData) refreshBookData();
                    }}
                />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Top Navigation */}
            <div className="flex items-center justify-between">
                <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3 py-2 rounded-xl border border-border shadow-sm">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Perpustakaan</span>
                </Link>
                <button
                    onClick={() => {
                        if (lastRead?.chapterTitle || lastRead?.chapterId) {
                            const targetBab = lastRead.chapterId || getChapterSlug({ title: lastRead.chapterTitle });
                            navigate(`/book/${activeSlug}?bab=${targetBab}`);
                        } else {
                            navigate(`/book/${activeSlug}`);
                        }
                    }}
                    className="inline-flex items-center gap-2 text-xs font-bold bg-primary text-primary-foreground px-4 py-2 rounded-xl shadow-sm hover:bg-primary/90 transition-all"
                >
                    <BookOpen className="w-4 h-4" />
                    <span>Mulai Baca Kitab</span>
                </button>
            </div>

            {/* Book Selector Tabs */}
            {books.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                    {books.map((b) => (
                        <button
                            key={b.slug}
                            onClick={() => {
                                setActiveSlug(b.slug);
                                setSearchQuery('');
                                navigate(`/book/${b.slug}/daftar-isi`, { replace: true });
                            }}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 ${activeSlug === b.slug
                                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                    : 'bg-card text-foreground/80 border-border hover:bg-muted'
                                }`}
                        >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{b.title}</span>
                            <span className="font-arabic text-sm opacity-90">({formatArabicNumerals(b.titleArabic, settings?.arabicNumeralPreference || 'arabic')})</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Header */}
            <div className="text-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-2 bg-primary/10 text-primary border border-primary/20">
                    <span>{currentBook?.fan || 'Fikih'}</span>
                    {hasAccess ? (
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            • <LockOpen className="w-3 h-3" /> Akses Terbuka
                        </span>
                    ) : (
                        <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            • <Lock className="w-3 h-3" /> Kitab Premium
                        </span>
                    )}
                </div>

                {languageMode === 'arabic' ? (
                    <>
                        <h1 className="text-3xl md:text-4xl font-bold text-primary font-arabic mb-2" dir="rtl">
                            {formatArabicNumerals(currentBook?.titleArabic || 'الفهرس', settings?.arabicNumeralPreference || 'arabic')}
                        </h1>
                        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                            فهرس {currentBook?.title}
                        </h2>
                    </>
                ) : (
                    <>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1">
                            Daftar Isi {currentBook?.title}
                        </h1>
                        <h2 className="text-2xl md:text-3xl font-bold text-primary font-arabic" dir="rtl">
                            {formatArabicNumerals(currentBook?.titleArabic || 'الفهرس', settings?.arabicNumeralPreference || 'arabic')}
                        </h2>
                    </>
                )}

                <p className="text-xs text-muted-foreground mt-2">Oleh: {currentBook?.author}</p>
                <div className="w-20 h-1 bg-primary mx-auto mt-4 rounded-full"></div>
            </div>

            {/* Banner Terakhir Dibaca */}
            {lastRead && lastRead.chapterTitle && (
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Terakhir Dibaca</p>
                            <p className="text-sm font-bold text-foreground truncate">{lastRead.chapterTitle}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => {
                            const targetBab = lastRead.chapterId || getChapterSlug({ title: lastRead.chapterTitle });
                            navigate(`/book/${activeSlug}?bab=${targetBab}`);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-primary text-primary-foreground rounded-xl shadow-xs hover:bg-primary/90 transition-all flex-shrink-0 self-start sm:self-auto"
                    >
                        <span>Lanjutkan Membaca</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Table of Contents Container */}
            <div className="bg-card rounded-2xl shadow-sm border border-border p-4 sm:p-6 md:p-8">
                {/* Search & Action Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-border">
                    {/* Search Input */}
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder={languageMode === 'arabic' ? 'بحث عن باب في الكتاب...' : 'Cari bab kitab (Latin atau Arab)...'}
                            className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl bg-muted/50 border border-border focus:bg-background focus:border-primary focus:outline-none transition-all placeholder:text-muted-foreground/70"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full"
                                title="Hapus pencarian"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Toolbar Actions: Language Mode Toggle & Numbering Switch & Expand/Collapse */}
                    <div className="flex items-center flex-wrap justify-between sm:justify-end gap-2.5 flex-shrink-0">
                        {/* Toggle Bahasa Daftar Isi */}
                        <div className="flex items-center bg-muted rounded-xl p-0.5 border border-border">
                            <button
                                onClick={() => setLanguageMode('latin')}
                                title="Tampilkan Bahasa Indonesia (Latin)"
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${languageMode === 'latin'
                                        ? 'bg-background shadow-xs text-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                A
                            </button>
                            <button
                                onClick={() => setLanguageMode('arabic')}
                                title="Tampilkan Versi Arab"
                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-arabic transition-all ${languageMode === 'arabic'
                                        ? 'bg-background shadow-xs text-foreground font-bold'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                ع
                            </button>
                        </div>

                        {/* Toggle Format Penomoran Tunggal (Animasi Transisi Halus) */}
                        <AnimatedListSwitchButton
                            isOrdered={settings?.showChapterNumbers !== false}
                            onToggle={() => updateSettings({ showChapterNumbers: settings?.showChapterNumbers === false ? true : false })}
                        />

                        {/* Toggle Buka / Tutup Semua Sub-bab Tunggal (Animasi Transisi Halus) */}
                        {parentGroupIds.length > 0 && !isSearching && (
                            <AnimatedChevronSwitchButton
                                isExpanded={areAllExpanded}
                                onToggle={() => {
                                    if (areAllExpanded) {
                                        collapseAllGroups();
                                    } else {
                                        expandAllGroups();
                                    }
                                }}
                            />
                        )}

                        {/* <span className="text-xs text-muted-foreground font-medium px-1">
                            {filteredChapters.length} Bab
                        </span> */}
                    </div>
                </div>

                {/* Chapter List */}
                <div className="space-y-2.5">
                    {filteredChapters.length === 0 ? (
                        <div className="py-12 text-center text-muted-foreground space-y-2">
                            <Search className="w-8 h-8 mx-auto opacity-40" />
                            <p className="text-sm font-medium">Tidak ada bab yang sesuai dengan kata kunci "{searchQuery}"</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="text-xs font-bold text-primary hover:underline mt-1 inline-block"
                            >
                                Bersihkan Pencarian
                            </button>
                        </div>
                    ) : (
                        filteredChapters.map((chapter, index) => {
                            const isSubChapter = chapter.isSubChapter;
                            const isParent = chapter.isParent;
                            const groupId = chapter.groupId;
                            const isCollapsed = !isSearching && collapsedGroups[groupId];
                            const chapterId = getChapterSlug(chapter);
                            const isLastReadChapter = Boolean(lastRead && matchChapter(chapter, lastRead.chapterId || lastRead.chapterTitle));

                            if (isSubChapter && isCollapsed) {
                                return null;
                            }

                            const isChapterPremium = Boolean(chapter.isPremium);

                            const showChapterNumbers = settings?.showChapterNumbers !== false;

                            const rawNum = chapter.displayNumber || String(index + 1);
                            const cleanLatin = chapter.title ? chapter.title.replace(/^\d+(\.\d+)*\.?\s+/, '') : '';
                            const latinDisplayTitle = showChapterNumbers
                                ? `${rawNum}. ${cleanLatin || chapter.title}`
                                : (cleanLatin || chapter.title);

                            const arabicNum = formatArabicNumerals(rawNum, settings?.arabicNumeralPreference || 'arabic');
                            const rawArabic = chapter.titleArabic || chapter.title;
                            const cleanArabic = rawArabic.replace(/^[\d٠-٩]+(\.[\d٠-٩]+)*\.?\s+/, '');
                            const formattedArabic = formatArabicNumerals(cleanArabic || rawArabic, settings?.arabicNumeralPreference || 'arabic');
                            const arabicDisplayTitle = showChapterNumbers
                                ? `${arabicNum}. ${formattedArabic}`
                                : formattedArabic;

                            const displayTitle = languageMode === 'arabic' ? arabicDisplayTitle : latinDisplayTitle;

                            return (
                                <div
                                    key={chapter.id || chapter.title || index}
                                    id={`toc-item-${chapterId}`}
                                    className={`w-full flex items-center rounded-xl transition-all ${isLastReadChapter
                                            ? 'bg-primary/10 border-primary/40 shadow-xs ring-1 ring-primary/20'
                                            : isSubChapter
                                                ? (languageMode === 'arabic'
                                                    ? 'pr-4 sm:pr-8 border-r-2 border-primary/25 mr-2 sm:mr-4 bg-muted/15 border-transparent'
                                                    : 'pl-4 sm:pl-8 border-l-2 border-primary/25 ml-2 sm:ml-4 bg-muted/15 border-transparent')
                                                : 'bg-muted/30 border-transparent'
                                        } hover:bg-muted/60 border hover:border-border`}
                                    dir={languageMode === 'arabic' ? 'rtl' : 'ltr'}
                                >
                                    <button
                                        onClick={() => navigate(`/book/${activeSlug}?bab=${chapterId}`)}
                                        className="flex-1 min-w-0 p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left group"
                                        dir={languageMode === 'arabic' ? 'rtl' : 'ltr'}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                            <span
                                                className={`line-clamp-2 leading-relaxed ${languageMode === 'arabic'
                                                        ? `font-arabic text-primary group-hover:text-primary/80 ${isSubChapter ? 'text-base sm:text-lg' : 'text-lg sm:text-xl font-bold'}`
                                                        : `text-foreground/90 group-hover:text-foreground ${isSubChapter ? 'text-xs sm:text-sm font-medium' : 'text-sm sm:text-base font-semibold'}`
                                                    }`}
                                            >
                                                {displayTitle}
                                            </span>
                                        </div>

                                        {/* Access Status & Link Icons */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {isChapterPremium ? (
                                                hasAccess ? (
                                                    <div
                                                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                        title="Akses Terbuka"
                                                    >
                                                        <LockOpen className="w-3.5 h-3.5" />
                                                        <span className="hidden sm:inline">Terbuka</span>
                                                    </div>
                                                ) : (
                                                    <div
                                                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-xs"
                                                        title="Bab Premium - Perlu akses kitab"
                                                    >
                                                        <Lock className="w-3.5 h-3.5" />
                                                        <span className="hidden sm:inline">Terkunci</span>
                                                    </div>
                                                )
                                            ) : (
                                                <div
                                                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                                    title="Bab Gratis"
                                                >
                                                    <LockOpen className="w-3.5 h-3.5" />
                                                    <span className="hidden sm:inline">Gratis</span>
                                                </div>
                                            )}

                                            {!isParent && (
                                                languageMode === 'arabic' ? (
                                                    <ChevronLeft className="w-4 h-4 text-muted-foreground opacity-40 group-hover:opacity-100 group-hover:-translate-x-0.5 transition-all hidden sm:block" />
                                                ) : (
                                                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all hidden sm:block" />
                                                )
                                            )}
                                        </div>
                                    </button>

                                    {/* Chevron Expand/Collapse for Bab Induk on Trailing side */}
                                    {isParent && (
                                        <button
                                            onClick={(e) => toggleGroup(groupId, e)}
                                            className="p-2 sm:p-2.5 mx-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all flex items-center justify-center flex-shrink-0"
                                            title={isCollapsed ? 'Buka Sub-bab' : 'Tutup Sub-bab'}
                                            aria-label={isCollapsed ? 'Buka Sub-bab' : 'Tutup Sub-bab'}
                                        >
                                            <ChevronDown size={18} className={`transition-transform duration-200 ${isCollapsed ? (languageMode === 'arabic' ? 'rotate-90' : '-rotate-90') : ''}`} />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default DaftarIsiPage;
