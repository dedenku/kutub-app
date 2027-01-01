import React, { useState, useContext, useEffect, useLayoutEffect, useRef, useMemo, Suspense } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { AppContext } from '../contexts/AppContext';
import { appConfig } from '../config/app-config';
import { formatArabicNumerals } from '../lib/utils';
import { setGlobalFlashcardPopupKey } from '../utils/flashcardPopupBus';
import { computeChapterNumbers, getChapterSlug, matchChapter } from '../utils/chapterHierarchy';
import { useBookData } from '../hooks/useBookData';
import { useLibrary } from '../hooks/useLibrary';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '../components/ui/sheet';
import { Button } from '../components/ui/button';
import {
    Menu, Settings, BookOpen, PlayCircle, Globe, Type, ChevronRight,
    ChevronLeft, RotateCcw, Home, ChevronDown, ChevronUp, Library, ArrowLeft, ArrowUpDown, Clock,
    Search, X
} from 'lucide-react';
import { AnimatedListSwitchButton, AnimatedChevronSwitchButton } from '../components/ui/ListFormatIcons';

import LessonContent from '../components/learning/LessonContent';
const TasykilMode = React.lazy(() => import('../components/learning/TasykilMode'));
import FullTranslation from '../components/learning/FullTranslation';
import LearningToolbar from '../components/learning/LearningToolbar';
import DisplaySettings from '../components/ui/DisplaySettings';
import LessonSkeleton from '../components/skeletons/LessonSkeleton';
const Tutorial = React.lazy(() => import('../components/ui/Tutorial'));
const Quiz = React.lazy(() => import('../components/learning/Quiz'));
const GerbangIrabGame = React.lazy(() => import('../components/arcade/GerbangIrabGame'));
import { buildGerbangPoolFromLesson, buildGerbangPoolFromBook } from '../utils/gerbangIrabAdapter';
import { buildTasykilArcadePoolFromLesson, buildTasykilArcadePoolFromBook } from '../utils/tasykilArcadeAdapter';
import ThemeToggle from '../components/ui/ThemeToggle';
import AdBanner from '../components/ui/AdBanner';
const RumuzLogatTable = React.lazy(() => import('../components/rumuz/RumuzLogatTable'));
import LockedChapterCard from '../components/learning/LockedChapterCard';
import { useAuth } from '../contexts/AuthContext';
import { Lock, LockOpen, ShieldCheck, Zap } from 'lucide-react';
import RentalCountdownWidget from '../components/learning/RentalCountdownWidget';
import { canUserSeeBookInList, canUserAccessBookContent } from '../utils/bookVisibility';
import BookAccessRestricted from '../components/book/BookAccessRestricted';

// Komponen Daftar Isi per Kitab
const TableOfContents = ({ chapters, currentBook, onChapterSelect, activeChapterTitle, languageMode, setLanguageMode, books, onSelectBook, hasAccess, rentalStatus }) => {
    const { settings, updateSettings } = useContext(AppContext);
    const { isAdmin, isPro, hasBookAccess: checkBookAccess } = useAuth();
    const [expandedGroups, setExpandedGroups] = useState({});
    const [isBookSelectorOpen, setIsBookSelectorOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const activeItemRef = useRef(null);

    // Filter daftar kitab agar hanya menampilkan kitab yang diizinkan untuk pengguna saat ini
    const visibleBooks = useMemo(() => {
        return (books || []).filter(b => canUserSeeBookInList(b, { isAdmin, isPro, hasBookAccess: checkBookAccess }));
    }, [books, isAdmin, isPro, checkBookAccess]);

    // Expand active group when active chapter changes
    useEffect(() => {
        const activeCh = chapters.find(ch => ch.title === activeChapterTitle);
        if (activeCh && activeCh.groupId) {
            setExpandedGroups(prev => ({ ...prev, [activeCh.groupId]: true }));
        }
    }, [activeChapterTitle, chapters]);

    // Auto-scroll to active chapter smoothly
    useEffect(() => {
        if (activeItemRef.current) {
            const timer = setTimeout(() => {
                activeItemRef.current?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest'
                });
            }, 120);
            return () => clearTimeout(timer);
        }
    }, [activeChapterTitle, expandedGroups]);

    const toggleGroup = (groupId, e) => {
        e.stopPropagation();
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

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
        if (!isSearching) return chapters;

        const matchingGroupIds = new Set();
        chapters.forEach(ch => {
            const matchLatin = ch.title?.toLowerCase().includes(normalizedQuery);
            const matchArabic = ch.titleArabic?.toLowerCase().includes(normalizedQuery);
            if (matchLatin || matchArabic) {
                if (ch.groupId) matchingGroupIds.add(ch.groupId);
            }
        });

        return chapters.filter(ch => {
            const matchLatin = ch.title?.toLowerCase().includes(normalizedQuery);
            const matchArabic = ch.titleArabic?.toLowerCase().includes(normalizedQuery);
            const groupMatched = ch.groupId && matchingGroupIds.has(ch.groupId);
            return matchLatin || matchArabic || groupMatched;
        });
    }, [chapters, normalizedQuery, isSearching]);

    // Parent group IDs for expand/collapse all
    const parentGroupIds = useMemo(() => {
        const ids = [];
        chapters.forEach(ch => {
            if (ch.isParent && ch.groupId && !ids.includes(ch.groupId)) {
                ids.push(ch.groupId);
            }
        });
        return ids;
    }, [chapters]);

    const areAllExpanded = parentGroupIds.length > 0 && parentGroupIds.every(id => expandedGroups[id]);

    return (
        <div className="w-full h-full flex flex-col">
            <div className="flex flex-col gap-2 mb-2 px-2 pb-3 border-b border-border">
                {/* Tombol Kembali ke Perpustakaan */}
                <Link to="/" className="w-full">
                    <Button variant="outline" size="sm" className="w-full gap-2 text-foreground border-border hover:bg-accent hover:text-accent-foreground rounded-xl relative overflow-hidden group">
                        <Library className="w-4 h-4 text-primary" />
                        <span className="font-bold text-xs">Perpustakaan Kitab</span>
                    </Button>
                </Link>

                {/* Quick Book Selector Dropdown */}
                {visibleBooks && visibleBooks.length > 1 && (
                    <div className="relative">
                        <button
                            onClick={() => setIsBookSelectorOpen(!isBookSelectorOpen)}
                            className="w-full px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-xl flex items-center justify-between text-xs font-bold transition-all"
                        >
                            <span className="truncate">{currentBook?.title || 'Pilih Kitab'}</span>
                            <ArrowUpDown className="w-3.5 h-3.5 flex-shrink-0 ml-1 opacity-70" />
                        </button>

                        {isBookSelectorOpen && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border shadow-xl rounded-xl z-50 p-1.5 space-y-1 animate-in fade-in zoom-in-95">
                                {visibleBooks.map(b => (
                                    <button
                                        key={b.slug}
                                        onClick={() => {
                                            onSelectBook(b.slug);
                                            setIsBookSelectorOpen(false);
                                        }}
                                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${(currentBook?.slug === b.slug)
                                            ? 'bg-primary text-primary-foreground'
                                            : 'hover:bg-muted text-foreground'
                                            }`}
                                    >
                                        <span className="truncate">{b.title}</span>
                                        <span className="font-arabic text-sm opacity-90">{formatArabicNumerals(b.titleArabic, settings?.arabicNumeralPreference || 'arabic')}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Judul & Toggle Bahasa Daftar Isi */}
                <div className="flex items-center justify-between mt-0.5">
                    <Link to={`/book/${currentBook?.slug}/daftar-isi`} className="flex items-center gap-2 group cursor-pointer" title="Buka Halaman Daftar Isi Lengkap">
                        <BookOpen className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        <h2 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">Daftar Isi</h2>
                    </Link>

                    {/* Toggle Bahasa & Format Daftar */}
                    <div className="flex items-center gap-1.5">
                        {/* Toggle Bahasa */}
                        <div className="flex items-center bg-muted rounded-lg p-0.5">
                            <button
                                onClick={() => setLanguageMode('latin')}
                                title="Tampilkan Latin"
                                className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold transition-all ${languageMode === 'latin' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                A
                            </button>
                            <button
                                onClick={() => setLanguageMode('arabic')}
                                title="Tampilkan Arab"
                                className={`w-7 h-7 rounded-md flex items-center justify-center text-sm font-arabic transition-all ${languageMode === 'arabic' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                ع
                            </button>
                        </div>

                        {/* Toggle Format Daftar Tunggal (Animasi Transisi Halus) */}
                        <AnimatedListSwitchButton
                            size="sm"
                            isOrdered={settings?.showChapterNumbers !== false}
                            onToggle={() => updateSettings({ showChapterNumbers: settings?.showChapterNumbers === false ? true : false })}
                        />

                        {/* Toggle Buka / Tutup Semua Sub-bab Tunggal (Animasi Transisi Halus) */}
                        {parentGroupIds.length > 0 && !isSearching && (
                            <AnimatedChevronSwitchButton
                                size="sm"
                                isExpanded={areAllExpanded}
                                onToggle={() => {
                                    if (areAllExpanded) {
                                        setExpandedGroups({});
                                    } else {
                                        const next = {};
                                        parentGroupIds.forEach(id => { next[id] = true; });
                                        setExpandedGroups(next);
                                    }
                                }}
                            />
                        )}
                    </div>
                </div>

                {/* Input Pencarian Cepat Bab */}
                <div className="relative mt-1">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder={languageMode === 'arabic' ? 'بحث عن باب...' : 'Cari bab...'}
                        className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-muted/60 border border-border/80 focus:bg-background focus:border-primary focus:outline-none transition-all placeholder:text-muted-foreground/70"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full"
                            title="Hapus pencarian"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                </div>
            </div>

            <ScrollArea className="flex-1 w-full rounded-md mt-1">
                <div className="flex flex-col gap-1 pr-3 pb-8">
                    {filteredChapters.length === 0 ? (
                        <div className="py-8 text-center text-xs text-muted-foreground space-y-1.5 px-3">
                            <p>Bab tidak ditemukan</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="text-[11px] text-primary hover:underline font-semibold block mx-auto"
                            >
                                Reset pencarian
                            </button>
                        </div>
                    ) : (
                        filteredChapters.map((chapter, index) => {
                            const isActive = activeChapterTitle === chapter.title;

                            const showChapterNumbers = settings?.showChapterNumbers !== false;

                            const rawNum = chapter.displayNumber;
                            const cleanLatin = chapter.title ? chapter.title.replace(/^\d+(\.\d+)*\.?\s+/, '') : '';
                            const latinDisplayTitle = (showChapterNumbers && rawNum) ? `${rawNum}. ${cleanLatin || chapter.title}` : (cleanLatin || chapter.title);

                            const arabicNum = rawNum ? formatArabicNumerals(rawNum, settings?.arabicNumeralPreference || 'arabic') : '';
                            const rawArabic = chapter.titleArabic || chapter.title;
                            const cleanArabic = rawArabic.replace(/^[\d٠-٩]+(\.[\d٠-٩]+)*\.?\s+/, '');
                            const formattedArabic = formatArabicNumerals(cleanArabic || rawArabic, settings?.arabicNumeralPreference || 'arabic');
                            const arabicDisplayTitle = (showChapterNumbers && arabicNum) ? `${arabicNum}. ${formattedArabic}` : formattedArabic;

                            const displayTitle = languageMode === 'arabic' ? arabicDisplayTitle : latinDisplayTitle;

                            const isSubChapter = chapter.isSubChapter;
                            const isParent = chapter.isParent;
                            const groupId = chapter.groupId;
                            const isExpanded = isSearching || expandedGroups[groupId] || false;

                            if (isSubChapter && !isExpanded) return null;

                            let subChapterStyles = '';
                            if (isSubChapter) {
                                subChapterStyles = languageMode === 'arabic'
                                    ? 'mr-2 pr-3 text-xs opacity-95 border-r-2 border-primary/30'
                                    : 'ml-2 pl-3 text-xs opacity-95 border-l-2 border-primary/30';
                            } else {
                                subChapterStyles = languageMode === 'arabic'
                                    ? 'font-bold text-sm mt-0.5'
                                    : 'font-semibold text-xs mt-0.5';
                            }

                            return (
                                <div
                                    key={chapter.id || chapter.title || index}
                                    ref={isActive ? activeItemRef : null}
                                    dir={languageMode === 'arabic' ? 'rtl' : 'ltr'}
                                    className={`w-full flex items-center rounded-xl transition-all duration-150 ${isActive
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'hover:bg-accent/80 text-foreground/85'
                                        } ${subChapterStyles}`}
                                >
                                    <button
                                        onClick={() => onChapterSelect(chapter)}
                                        className="flex-1 min-w-0 text-left px-2.5 py-2 flex items-center justify-between gap-2"
                                        dir={languageMode === 'arabic' ? 'rtl' : 'ltr'}
                                    >
                                        <span className={`line-clamp-2 leading-snug flex-1 ${languageMode === 'arabic' ? 'font-arabic text-right' : 'text-xs'}`}>
                                            {displayTitle}
                                        </span>
                                        <span className="flex-shrink-0 flex items-center ml-1">
                                            {chapter.isPremium ? (
                                                hasAccess ? (
                                                    <LockOpen className={`w-3.5 h-3.5 ${isActive ? 'text-primary-foreground' : 'text-emerald-500'} opacity-90`} title="Akses Terbuka" />
                                                ) : (
                                                    <Lock className={`w-3.5 h-3.5 ${isActive ? 'text-primary-foreground' : 'text-amber-500'} opacity-85`} title="Terkunci" />
                                                )
                                            ) : (
                                                <LockOpen className={`w-3.5 h-3.5 ${isActive ? 'text-primary-foreground/80' : 'text-blue-500/70'} opacity-70`} title="Gratis" />
                                            )}
                                        </span>
                                    </button>

                                    {isParent && (
                                        <button
                                            onClick={(e) => toggleGroup(groupId, e)}
                                            className={`p-2 mx-1 rounded-lg transition-colors flex items-center justify-center flex-shrink-0 ${isActive
                                                    ? 'text-primary-foreground/90 hover:text-primary-foreground hover:bg-black/15'
                                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                }`}
                                            title={isExpanded ? 'Tutup Bab' : 'Buka Bab'}
                                            aria-label={isExpanded ? 'Tutup Bab' : 'Buka Bab'}
                                        >
                                            <ChevronDown size={14} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </ScrollArea>

            {/* Sticky Bottom: Rental Timer Widget */}
            {rentalStatus?.hasAccess && !currentBook?.isFree && (
                <div className="pt-2 px-1 border-t border-border mt-auto shrink-0">
                    <RentalCountdownWidget rentalStatus={rentalStatus} currentBook={currentBook} />
                </div>
            )}
        </div>
    );
};

const BookPage = ({ setSliderState }) => {
    const { bookSlug } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isTutorial = searchParams.get('startTutorial') === 'true';
    const tutorialChapter = searchParams.get('tutorialChapter') || appConfig.tutorial?.chapterFile || '1-mukadimah.json';

    const { user, isAdmin, isPro, hasBookAccess, getRentalStatus, refreshUserData } = useAuth();

    const { allChapters: rawChapters, currentBook, bookSlug: activeBookSlug, isLoading: isBookLoading, refreshBookData } = useBookData(bookSlug);
    const allChapters = React.useMemo(() => {
        return computeChapterNumbers(rawChapters);
    }, [rawChapters]);
    const { books } = useLibrary();
    const { settings, updateSettings, resetSettings, saveLastRead, getLastRead } = useContext(AppContext);
    const rentalStatus = getRentalStatus(activeBookSlug);
    const hasAccess = hasBookAccess(activeBookSlug, currentBook?.isFree);

    // Proteksi Hak Akses & Visibilitas Kitab
    const accessCheck = useMemo(() => {
        if (isBookLoading) return { allowed: true, reason: null };
        return canUserAccessBookContent(currentBook, { isAdmin, isPro, hasBookAccess });
    }, [currentBook, isAdmin, isPro, hasBookAccess, isBookLoading]);

    const [showFullTranslation, setShowFullTranslation] = useLocalStorage('kutub_showFullTranslation', false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isToolbarOpen, setIsToolbarOpen] = useState(false);
    const [isAdvancedSettingsOpen, setIsAdvancedSettingsOpen] = useState(false);
    const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

    const [activeChapter, setActiveChapter] = useState(null);
    const [isRestoringScroll, setIsRestoringScroll] = useState(false);

    // Pembaruan Judul Tab & Meta Title Dinamis
    useEffect(() => {
        if (activeChapter?.title && currentBook?.title) {
            document.title = `${activeChapter.title} — ${currentBook.title} | ${appConfig.appName}`;
        } else if (currentBook?.title) {
            document.title = `${currentBook.title} — Baca & Belajar | ${appConfig.appName}`;
        }
    }, [activeChapter?.title, currentBook?.title]);
    const [isQuizMode, setQuizMode] = useState(false);
    const [arcadeLaunchConfig, setArcadeLaunchConfig] = useState(null); // null | { scope, enabledLevels }
    const [titleLanguageMode, setTitleLanguageMode] = useLocalStorage('kutub_titleLanguageMode', 'latin');

    const arcadePool = useMemo(() => {
        if (!arcadeLaunchConfig || !allChapters || allChapters.length === 0) return [];
        const targetChapter = activeChapter || allChapters[0];
        const targetChapterSlug = targetChapter?.slug || targetChapter?.id || targetChapter?.title;
        const canAccess = (ch) => {
            if (!ch || ch.isRumuzLogat) return false;
            if (isAdmin || isPro || hasBookAccess(activeBookSlug)) return true;
            return Boolean(ch.isFree);
        };

        if (arcadeLaunchConfig.mode === 'tasykil') {
            if (arcadeLaunchConfig.scope === 'book' || arcadeLaunchConfig.scope === 'from_chapter') {
                return buildTasykilArcadePoolFromBook(allChapters, {
                    bookSlug: activeBookSlug,
                    bookFeatures: currentBook?.features,
                    startChapterSlug: arcadeLaunchConfig.scope === 'from_chapter' ? targetChapterSlug : null,
                    canAccessChapter: canAccess,
                });
            }
            return buildTasykilArcadePoolFromLesson(targetChapter, {
                bookSlug: activeBookSlug,
                chapterSlug: targetChapterSlug,
                chapterTitle: targetChapter?.title || '',
                bookFeatures: currentBook?.features,
            });
        }

        if (arcadeLaunchConfig.scope === 'book') {
            return buildGerbangPoolFromBook(allChapters, {
                bookSlug: activeBookSlug,
                bookFeatures: currentBook?.features,
                canAccessChapter: canAccess,
            });
        }
        return buildGerbangPoolFromLesson(targetChapter, {
            bookSlug: activeBookSlug,
            chapterSlug: targetChapterSlug,
            bookFeatures: currentBook?.features,
        });
    }, [arcadeLaunchConfig, allChapters, activeChapter, activeBookSlug, currentBook?.features, isAdmin, isPro, hasBookAccess]);

    const [globalFocusId, setGlobalFocusId] = useState(null);

    // Tutup pop-up ikon flashcard saat pindah kitab atau klik di luar area kata
    useEffect(() => {
        setGlobalFlashcardPopupKey(null);
    }, [bookSlug]);

    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('.word-container')) {
                setGlobalFlashcardPopupKey(null);
            }
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, []);

    // Desktop collapsible & resizable left sidebar
    const DEFAULT_LEFT_SIDEBAR_WIDTH = 290;
    const [leftSidebarWidth, setLeftSidebarWidth] = useLocalStorage('kutub_left_sidebar_width', DEFAULT_LEFT_SIDEBAR_WIDTH);
    const [isDraggingLeft, setIsDraggingLeft] = useState(false);
    const [isLeftSidebarCollapsed, setIsLeftSidebarCollapsed] = useLocalStorage('kutub_leftSidebarCollapsed', false);
    const [isRightSidebarCollapsed, setIsRightSidebarCollapsed] = useLocalStorage('kutub_rightSidebarCollapsed', false);

    const handleResetAllSettings = () => {
        resetSettings();
        setLeftSidebarWidth(DEFAULT_LEFT_SIDEBAR_WIDTH);
    };

    const startResizingLeft = (mouseDownEvent) => {
        mouseDownEvent.preventDefault();
        setIsDraggingLeft(true);
        const startX = mouseDownEvent.clientX;
        const startWidth = typeof leftSidebarWidth === 'number' ? leftSidebarWidth : DEFAULT_LEFT_SIDEBAR_WIDTH;

        const onMouseMove = (mouseMoveEvent) => {
            const newWidth = Math.min(520, Math.max(220, startWidth + (mouseMoveEvent.clientX - startX)));
            setLeftSidebarWidth(newWidth);
        };

        const onMouseUp = () => {
            setIsDraggingLeft(false);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            document.body.style.cursor = 'default';
            document.body.style.userSelect = 'auto';
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    };

    const observerRef = useRef(null);
    const isInitialScrollingRef = useRef(false);
    const scrollTimeoutRef = useRef(null);

    const findChapterElement = (chapter) => {
        if (!chapter) return null;
        const slug = getChapterSlug(chapter);
        const legacyId = chapter.title ? chapter.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase() : '';

        return (
            document.getElementById(slug) ||
            (legacyId ? document.getElementById(legacyId) : null) ||
            (legacyId ? document.querySelector(`[data-legacy-id="${legacyId}"]`) : null) ||
            (chapter.title ? document.querySelector(`article[data-chapter-title="${CSS.escape(chapter.title)}"]`) : null)
        );
    };

    const scrollToChapter = (chapter, { smooth = false, maxAttempts = 30 } = {}) => {
        if (!chapter) return;
        isInitialScrollingRef.current = true;
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

        let attempts = 0;
        const tryScroll = () => {
            const element = findChapterElement(chapter);
            if (element) {
                element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
                scrollTimeoutRef.current = setTimeout(() => {
                    isInitialScrollingRef.current = false;
                }, smooth ? 800 : 350);
            } else if (attempts < maxAttempts) {
                attempts++;
                setTimeout(tryScroll, 50);
            } else {
                isInitialScrollingRef.current = false;
            }
        };

        tryScroll();
    };

    const handleChapterSelect = (chapter) => {
        if (!chapter) return;
        setActiveChapter(chapter);
        const slug = getChapterSlug(chapter);
        saveLastRead(activeBookSlug, chapter.title, slug);
        window.history.replaceState(null, '', `?bab=${slug}`);
        scrollToChapter(chapter, { smooth: true });
        setIsSidebarOpen(false);
    };

    const handleSelectBook = (newBookSlug) => {
        navigate(`/book/${newBookSlug}`);
    };

    // Mount Effect: Cek URL search params lalu local storage
    useEffect(() => {
        if (!allChapters || allChapters.length === 0) return;

        const babQuery = searchParams.get('bab');

        if (isTutorial) {
            setIsRightSidebarCollapsed(false);
            setIsLeftSidebarCollapsed(false);
        }

        if (isTutorial && allChapters.length > 0) {
            const targetFilename = tutorialChapter || '1-mukadimah.json';
            const foundTut = allChapters.find(ch => ch._filename === targetFilename || ch._path?.includes(targetFilename));
            if (foundTut) {
                setActiveChapter(foundTut);
                scrollToChapter(foundTut, { smooth: false });
                return;
            }
        }

        if (babQuery) {
            const found = allChapters.find(ch => matchChapter(ch, babQuery));
            if (found) {
                setActiveChapter(found);
                scrollToChapter(found, { smooth: false });
                return;
            }
        } else if (window.location.hash) {
            const chapterId = window.location.hash.substring(1);
            const found = allChapters.find(ch => matchChapter(ch, chapterId));
            if (found) {
                setActiveChapter(found);
                const slug = getChapterSlug(found);
                window.history.replaceState(null, '', `?bab=${slug}`);
                scrollToChapter(found, { smooth: false });
                return;
            }
        } else if (getLastRead) {
            // Otomatis buka bab terakhir yang dipelajari dari localStorage jika tidak ada hash/query
            const lastRead = getLastRead(activeBookSlug);
            if (lastRead && (lastRead.chapterTitle || lastRead.chapterId)) {
                const found = allChapters.find(ch =>
                    matchChapter(ch, lastRead.chapterId) ||
                    matchChapter(ch, lastRead.chapterTitle)
                );
                if (found) {
                    setActiveChapter(found);
                    const slug = getChapterSlug(found);
                    window.history.replaceState(null, '', `?bab=${slug}`);
                    scrollToChapter(found, { smooth: false });
                    return;
                }
            }
        }

        // Jangan reset ke bab pertama jika sudah ada bab yang aktif (misal: baru keluar dari TasykilMode)
        if (activeChapter) return;

        if (allChapters.length > 0) {
            setActiveChapter(allChapters[0]);
        }
        window.scrollTo(0, 0);
    }, [allChapters, activeBookSlug, searchParams]);

    // Intersection Observer untuk mendeteksi bab mana yang sedang dibaca
    useEffect(() => {
        if (!allChapters || allChapters.length === 0 || isQuizMode || settings.isTasykilMode) return;

        const handleIntersect = (entries) => {
            if (isInitialScrollingRef.current) return;

            entries.forEach((entry) => {
                if (entry.isIntersecting && !isInitialScrollingRef.current) {
                    const found = allChapters.find(ch => matchChapter(ch, entry.target.id));
                    if (found) {
                        setActiveChapter(found);
                        const slug = getChapterSlug(found);
                        saveLastRead(activeBookSlug, found.title, slug);
                        window.history.replaceState(null, '', `?bab=${slug}`);
                    }
                }
            });
        };

        observerRef.current = new IntersectionObserver(handleIntersect, {
            root: null,
            rootMargin: '-20% 0px -60% 0px',
            threshold: 0,
        });

        const timeoutId = setTimeout(() => {
            const articles = document.querySelectorAll('article[id]');
            articles.forEach(el => {
                if (observerRef.current) observerRef.current.observe(el);
            });
        }, 400);

        return () => {
            clearTimeout(timeoutId);
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
        };
    }, [allChapters, isQuizMode, settings.isTasykilMode, activeBookSlug]);


    // Jika buku berstatus Coming Soon, tampilkan halaman info santun
    if (currentBook?.isComingSoon) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 text-center shadow-xl space-y-6 animate-fade-in">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center text-3xl shadow-sm">
                        ⏳
                    </div>
                    <div className="space-y-2">
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                            Segera Hadir
                        </span>
                        {currentBook.titleArabic && (
                            <h2 className="text-2xl font-bold text-foreground font-arabic pt-1" dir="rtl">{formatArabicNumerals(currentBook.titleArabic, settings?.arabicNumeralPreference || 'arabic')}</h2>
                        )}
                        <h3 className="text-xl font-bold text-primary">{currentBook.title || activeBookSlug}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed pt-2">
                            {currentBook.description || 'Kitab ini sedang dalam proses penelaahan naskah, logat pesantren, dan digitalisasi.'}
                        </p>
                        {currentBook.releaseInfo && (
                            <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                📌 Status: {currentBook.releaseInfo}
                            </div>
                        )}
                    </div>
                    <Link
                        to="/"
                        className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-md"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Perpustakaan</span>
                    </Link>
                </div>
            </div>
        );
    }

    if (!allChapters || allChapters.length === 0) {
        return <LessonSkeleton />;
    }

    if (arcadeLaunchConfig && allChapters && allChapters.length > 0) {
        const targetChapter = activeChapter || allChapters[0];
        const isTasykilArcade = arcadeLaunchConfig.mode === 'tasykil';
        const scopeLabel = arcadeLaunchConfig.scope === 'book'
            ? 'Seluruh Kitab'
            : arcadeLaunchConfig.scope === 'from_chapter'
                ? `${targetChapter?.title || 'Bab Ini'} → Akhir`
                : (targetChapter?.title || 'Bab Ini');
        return (
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-muted-foreground animate-pulse font-medium">Memuat Gerbang {isTasykilArcade ? 'Tasykil' : "I'rab"} 3D...</div>}>
                <GerbangIrabGame
                    pool={arcadePool}
                    gameMode={isTasykilArcade ? 'tasykil' : 'irab'}
                    title={`${isTasykilArcade ? 'Gerbang Tasykil' : "Gerbang I'rab"} — ${scopeLabel}`}
                    subtitle={isTasykilArcade
                        ? 'Pilih harakat yang tepat secara berurutan mengikuti teks bacaan.'
                        : (arcadeLaunchConfig.scope === 'book'
                            ? 'Soal gabungan dari seluruh bab yang dapat diakses pada kitab ini.'
                            : "Soal diambil langsung dari kata berdata i'rab pada bab ini.")}
                    initialEnabledLevels={arcadeLaunchConfig.enabledLevels}
                    onExit={() => setArcadeLaunchConfig(null)}
                />
            </Suspense>
        );
    }

    if (isQuizMode && activeChapter) {
        const chapterToReturn = activeChapter;
        return (
            <div className="fixed inset-0 z-[100] bg-background overflow-y-auto w-full h-full">
                <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-muted-foreground animate-pulse font-medium">Memuat Kuis...</div>}>
                    <Quiz
                        lessonData={chapterToReturn}
                        bookSlug={activeBookSlug}
                        chapterSlug={chapterToReturn.slug || chapterToReturn.id || chapterToReturn.title}
                        bookFeatures={currentBook?.features}
                        onFinishQuiz={() => {
                            setIsRestoringScroll(true);
                            setQuizMode(false);
                            requestAnimationFrame(() => requestAnimationFrame(() => {
                                scrollToChapter(chapterToReturn, { smooth: false });
                                setTimeout(() => setIsRestoringScroll(false), 120);
                            }));
                        }}
                        lessonId={chapterToReturn.id || chapterToReturn.title}
                    />
                </Suspense>
            </div>
        );
    }

    if (settings.isTasykilMode && (activeChapter || (allChapters && allChapters[0]))) {
        const chapterToUse = activeChapter || allChapters[0];
        return (
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-muted-foreground animate-pulse font-medium">Memuat Mode Tasykil...</div>}>
                <TasykilMode
                    lessonData={chapterToUse}
                    bookData={currentBook}
                    setSliderState={setSliderState}
                    onExit={() => {
                        setIsRestoringScroll(true);
                        updateSettings({ isTasykilMode: false });
                        // Scroll ke bab aktif setelah DOM BookPage selesai render, lalu tampilkan
                        requestAnimationFrame(() => requestAnimationFrame(() => {
                            scrollToChapter(chapterToUse, { smooth: false });
                            setTimeout(() => setIsRestoringScroll(false), 120);
                        }));
                    }}
                />
            </Suspense>
        );
    }

    if (isBookLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-3">
                <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-muted-foreground font-medium">Memuat kitab...</p>
            </div>
        );
    }

    // Jika kitab disembunyikan (hidden) atau khusus pelanggan tanpa akses, tolak akses dan tampilkan layar proteksi
    if (!accessCheck.allowed) {
        return (
            <BookAccessRestricted
                book={currentBook}
                reason={accessCheck.reason}
                onOrderSuccess={() => {
                    if (refreshUserData) refreshUserData();
                    if (refreshBookData) refreshBookData();
                }}
            />
        );
    }

    const stickyHeaderText = activeChapter
        ? (titleLanguageMode === 'arabic' ? (activeChapter.titleArabic ? formatArabicNumerals(activeChapter.titleArabic, settings?.arabicNumeralPreference || 'arabic') : activeChapter.title) : activeChapter.title)
        : (currentBook?.title || '');

    return (
        <div className="flex flex-col md:flex-row min-h-screen w-full max-w-full overflow-x-clip !pt-0" style={isRestoringScroll ? { visibility: 'hidden' } : undefined}>

            {/* KIRI: Daftar Isi Sidebar (Desktop - Resizable & Collapsible) */}
            <div
                style={{ width: isLeftSidebarCollapsed ? 0 : `${leftSidebarWidth || 290}px` }}
                className={`hidden md:flex flex-col shrink-0 sticky self-start h-[calc(100vh-2rem)] supports-[height:100dvh]:h-[calc(100dvh-2rem)] top-4 relative overflow-visible z-20 ${isDraggingLeft ? '' : 'transition-[width] duration-300 ease-in-out'
                    } ${isLeftSidebarCollapsed ? 'border-transparent' : 'px-4 border-r border-border'}`}
            >
                {/* Collapse / Expand Toggle Button (Highly Visible) */}
                <button
                    onClick={() => setIsLeftSidebarCollapsed(!isLeftSidebarCollapsed)}
                    className={`absolute top-1/2 -translate-y-1/2 z-50 transition-all duration-200 flex items-center justify-center shadow-md group ${isLeftSidebarCollapsed
                        ? 'left-0 translate-x-0 bg-primary text-primary-foreground hover:bg-primary/90 rounded-r-xl rounded-l-none py-3 px-1.5 border border-l-0 border-primary/30 hover:px-2 shadow-lg ring-2 ring-primary/20'
                        : 'right-0 translate-x-1/2 bg-background text-muted-foreground hover:text-foreground hover:bg-muted border border-border rounded-full p-2 hover:scale-110'
                        }`}
                    title={isLeftSidebarCollapsed ? "Buka Daftar Isi" : "Sembunyikan Daftar Isi"}
                    aria-label={isLeftSidebarCollapsed ? "Buka Daftar Isi" : "Sembunyikan Daftar Isi"}
                >
                    {isLeftSidebarCollapsed ? (
                        <div className="flex flex-col items-center gap-1">
                            <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                            <span className="[writing-mode:vertical-lr] rotate-180 text-[10px] font-bold tracking-wider uppercase">Daftar Isi</span>
                        </div>
                    ) : (
                        <ChevronLeft size={16} />
                    )}
                </button>

                {/* Resizer Handle Bar (Hover / Drag with Enhanced Hit Area) */}
                {!isLeftSidebarCollapsed && (
                    <div
                        onMouseDown={startResizingLeft}
                        onDoubleClick={() => setLeftSidebarWidth(DEFAULT_LEFT_SIDEBAR_WIDTH)}
                        style={{ cursor: 'col-resize', right: '-8px' }}
                        className="absolute top-0 w-4 h-full z-40 group flex items-center justify-center select-none"
                        title="Tarik untuk mengubah lebar (Klik 2x untuk reset ukuran)"
                    >
                        <div
                            style={{ cursor: 'col-resize' }}
                            className={`w-[2px] h-full transition-all duration-150 group-hover:w-[3px] ${isDraggingLeft
                                ? 'bg-primary w-[3px] shadow-sm'
                                : 'bg-transparent group-hover:bg-primary/60'
                                }`}
                        />
                    </div>
                )}

                <div className={`w-full h-full overflow-hidden transition-opacity duration-200 ${isLeftSidebarCollapsed ? 'opacity-0 invisible pointer-events-none hidden' : 'opacity-100 visible'}`}>
                    <TableOfContents
                        chapters={allChapters}
                        currentBook={currentBook}
                        books={books}
                        onSelectBook={handleSelectBook}
                        onChapterSelect={handleChapterSelect}
                        activeChapterTitle={activeChapter?.title}
                        languageMode={titleLanguageMode}
                        setLanguageMode={setTitleLanguageMode}
                        hasAccess={hasAccess}
                        rentalStatus={rentalStatus}
                    />
                </div>
            </div>

            {/* TENGAH: Area Baca Utama */}
            <main className="flex-1 transition-all duration-300 ease-in-out px-2 sm:px-4 md:px-8 max-w-5xl mx-auto min-w-0 pb-32 w-full">

                {/* Sticky Header untuk Navigasi Cepat & Judul */}
                <div className="sticky z-30 transition-all duration-300 ease-in-out bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border shadow-sm w-[calc(100%+1rem)] -ml-2 sm:w-full sm:ml-0 py-2.5 sm:py-3 md:py-3.5 px-3 sm:px-4 md:px-6 mb-3 sm:mb-4 md:mb-6 flex items-center justify-between rounded-none top-0">

                    {/* Sisi Kiri: Breadcrumb / Mobile TOC */}
                    <div className="flex items-center gap-2">
                        <div className="md:hidden">
                            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
                                <SheetTrigger asChild>
                                    <Button id="tour-mobile-toc-btn" variant="ghost" size="icon" className="text-foreground hover:bg-accent h-10 w-10 flex items-center justify-center rounded-xl">
                                        <Menu className="h-5 w-5" />
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="left" className="w-[300px] sm:w-[380px] flex flex-col pt-12">
                                    <SheetTitle className="sr-only">Daftar Isi</SheetTitle>
                                    <TableOfContents
                                        chapters={allChapters}
                                        currentBook={currentBook}
                                        books={books}
                                        onSelectBook={handleSelectBook}
                                        onChapterSelect={handleChapterSelect}
                                        activeChapterTitle={activeChapter?.title}
                                        languageMode={titleLanguageMode}
                                        setLanguageMode={setTitleLanguageMode}
                                        hasAccess={hasAccess}
                                        rentalStatus={rentalStatus}
                                    />
                                </SheetContent>
                            </Sheet>
                        </div>

                        {/* Breadcrumbs Desktop */}
                        {/* <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1 font-semibold">
                                <Library className="w-3.5 h-3.5" />
                                <span>Perpustakaan</span>
                            </Link>
                            <ChevronRight className="w-3 h-3 opacity-50" />
                            <span className="font-bold text-foreground max-w-[140px]s truncate">{currentBook?.title}</span>
                        </div> */}
                    </div>

                    {/* Judul Bab Tengah */}
                    <h1
                        className={`text-sm sm:text-base md:text-xl font-bold text-primary text-center flex-1 line-clamp-1 px-2 ${titleLanguageMode === 'arabic' ? 'font-arabic tracking-wide text-base sm:text-lg md:text-2xl' : 'tracking-tight'}`}
                        dir={titleLanguageMode === 'arabic' ? "rtl" : "ltr"}
                    >
                        {stickyHeaderText}
                    </h1>

                    {/* Sisi Kanan: Mobile Settings */}
                    <div className="md:hidden flex-none">
                        <Sheet open={isToolbarOpen} onOpenChange={setIsToolbarOpen}>
                            <SheetTrigger asChild>
                                <Button id="tour-mobile-toolbar-btn" variant="ghost" size="icon" className="text-foreground hover:bg-accent h-9 w-9">
                                    <Settings className="h-5 w-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="right" className="w-[300px] sm:w-[380px] pt-12 overflow-y-auto">
                                <SheetTitle className="sr-only">Pengaturan Baca</SheetTitle>

                                <div className="flex items-center justify-between mb-6 border-b pb-2 border-border">
                                    <h2 className="text-lg font-bold text-foreground">Pengaturan Baca</h2>
                                    <ThemeToggle />
                                </div>

                                <div className="flex flex-col h-full pb-8">
                                    <LearningToolbar
                                        settings={settings}
                                        updateSettings={updateSettings}
                                        onReset={handleResetAllSettings}
                                        lessonData={activeChapter || allChapters[0]}
                                        allChapters={allChapters}
                                        bookData={currentBook}
                                        showFullTranslation={showFullTranslation}
                                        setShowFullTranslation={setShowFullTranslation}
                                        onStartTasykil={() => {
                                            setIsToolbarOpen(false);
                                            updateSettings({ isTasykilMode: true });
                                        }}
                                        onStartQuiz={() => {
                                            setIsToolbarOpen(false);
                                            setQuizMode(true);
                                        }}
                                        onStartArcade={(cfg) => {
                                            setIsToolbarOpen(false);
                                            setArcadeLaunchConfig(cfg);
                                        }}
                                    />
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>

                <AdBanner />

                {/* Rental Countdown Banner */}
                {/* {rentalStatus?.hasAccess && !currentBook?.isFree && !rentalStatus?.isLifetime && ( 
                     <div className="flex items-center justify-between px-4 py-2.5 mb-2 bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 rounded-xl text-xs font-semibold animate-in fade-in">
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>Status Akses: <strong className="font-bold text-amber-900 dark:text-amber-100">{rentalStatus.badgeText}</strong></span>
                        </div>
                        <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded-full font-bold">
                            Kutub Pro
                        </span>
                    </div>
                )} */}

                {/* Single Seamless Paper Container */}
                <div className="bg-card text-card-foreground border border-border shadow-sm rounded-xl sm:rounded-2xl p-3 sm:p-6 md:p-10 min-h-[50vh] space-y-2 mt-2 sm:mt-4">
                    {allChapters.map((chapter, index) => {
                        const chapterSlug = getChapterSlug(chapter);
                        const legacyId = chapter.title ? chapter.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase() : '';

                        if (chapter.isRumuzLogat) {
                            return (
                                <article key={chapter.id || index} id={chapterSlug} data-legacy-id={legacyId} data-chapter-title={chapter.title} className="scroll-mt-32 relative pt-8">
                                    <div className="text-center mb-8 border-b border-border/50 pb-6">
                                        <h2 className="font-arabic text-3xl md:text-4xl text-primary font-bold mb-2">
                                            {formatArabicNumerals(chapter.titleArabic || 'رُمُوزُ الْمَعَانِي', settings?.arabicNumeralPreference || 'arabic')}
                                        </h2>
                                        <h3 className="text-xl md:text-2xl font-bold text-foreground">
                                            {chapter.title}
                                        </h3>
                                        <div className="w-20 h-1 bg-primary mx-auto mt-4 rounded-full opacity-70"></div>
                                    </div>

                                    <div className="mt-4">
                                        <Suspense fallback={<div className="py-6 text-center text-xs text-muted-foreground animate-pulse">Memuat Rumus Logat...</div>}>
                                            <RumuzLogatTable />
                                        </Suspense>
                                    </div>

                                    {index < allChapters.length - 1 && (
                                        <div className="py-8">
                                            <Separator className="mx-auto rounded-full w-1/3 bg-border h-[1px]" />
                                        </div>
                                    )}
                                </article>
                            );
                        }

                        // Evaluasi hak akses bab (granular per-bab)
                        const isGuestExceeding = !user && Boolean(chapter.requiresLogin);
                        const isPremiumLocked = Boolean(chapter.isPremium) && !hasAccess;
                        const isLockedChapter = isPremiumLocked || isGuestExceeding;
                        const requireLoginOnly = isGuestExceeding && !isPremiumLocked;

                        if (isLockedChapter) {
                            return (
                                <article key={chapter.id || index} id={chapterSlug} data-legacy-id={legacyId} data-chapter-title={chapter.title} className="scroll-mt-32 relative pt-6">
                                    <div className="text-center mb-6">
                                        <h2 className="font-arabic text-2xl md:text-3xl text-primary font-bold mb-1">
                                            {chapter.titleArabic ? formatArabicNumerals(chapter.titleArabic, settings?.arabicNumeralPreference || 'arabic') : chapter.title}
                                        </h2>
                                        <h3 className="text-lg md:text-xl font-bold text-foreground">
                                            {chapter.title}
                                        </h3>
                                    </div>
                                    <LockedChapterCard
                                        book={currentBook}
                                        bookSlug={activeBookSlug}
                                        bookTitle={currentBook?.title}
                                        chapterTitle={chapter.title}
                                        isRentalOnly={currentBook?.isRentalOnly}
                                        requireLoginOnly={requireLoginOnly}
                                    />
                                    {index < allChapters.length - 1 && (
                                        <div className="py-8">
                                            <Separator className="mx-auto rounded-full w-1/3 bg-border h-[1px]" />
                                        </div>
                                    )}
                                </article>
                            );
                        }

                        return (
                            <article key={chapter.id || index} id={chapterSlug} data-legacy-id={legacyId} data-chapter-title={chapter.title} className="scroll-mt-32 relative pt-6">
                                <div className="mt-2">
                                    <LessonContent
                                        lessonData={chapter}
                                        bookData={currentBook}
                                        setSliderState={setSliderState}
                                        globalFocusId={globalFocusId}
                                        setGlobalFocusId={setGlobalFocusId}
                                        showFullTranslation={showFullTranslation}
                                        isTutorialTarget={isTutorial && (chapter._filename === tutorialChapter || chapter._path?.includes(tutorialChapter))}
                                    />
                                </div>

                                {index < allChapters.length - 1 && (
                                    <div className="py-8">
                                        <Separator className="mx-auto rounded-full w-1/3 bg-border h-[1px]" />
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            </main>

            {/* KANAN: Bilah Toolbar Pengaturan Baca (Desktop) */}
            <div className={`hidden md:flex flex-col shrink-0 sticky self-start h-[calc(100vh-2rem)] supports-[height:100dvh]:h-[calc(100dvh-2rem)] top-4 relative overflow-visible z-20 transition-all duration-300 ease-in-out ${isRightSidebarCollapsed
                ? 'w-0 border-transparent px-0'
                : 'w-80 px-4 border-l border-border'
                }`}>
                {/* Collapse / Expand Toggle Button (Highly Visible) */}
                <button
                    onClick={() => setIsRightSidebarCollapsed(!isRightSidebarCollapsed)}
                    className={`absolute top-1/2 -translate-y-1/2 z-50 transition-all duration-200 flex items-center justify-center shadow-md group ${isRightSidebarCollapsed
                        ? 'right-0 translate-x-0 bg-primary text-primary-foreground hover:bg-primary/90 rounded-l-xl rounded-r-none py-3 px-1.5 border border-r-0 border-primary/30 hover:px-2 shadow-lg ring-2 ring-primary/20'
                        : 'left-0 -translate-x-1/2 bg-background text-muted-foreground hover:text-foreground hover:bg-muted border border-border rounded-full p-2 hover:scale-110'
                        }`}
                    title={isRightSidebarCollapsed ? "Buka Pengaturan Baca" : "Sembunyikan Pengaturan Baca"}
                    aria-label={isRightSidebarCollapsed ? "Buka Pengaturan Baca" : "Sembunyikan Pengaturan Baca"}
                >
                    {isRightSidebarCollapsed ? (
                        <div className="flex flex-col items-center gap-1">
                            <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
                            <span className="[writing-mode:vertical-lr] text-[10px] font-bold tracking-wider uppercase">Pengaturan</span>
                        </div>
                    ) : (
                        <ChevronRight size={16} />
                    )}
                </button>

                <div className={`w-full h-full transition-opacity duration-200 ${isRightSidebarCollapsed
                    ? 'opacity-0 invisible overflow-hidden pointer-events-none hidden'
                    : 'opacity-100 visible'
                    } ${isAdvancedOpen ? 'overflow-y-auto sleek-scrollbar pr-1' : 'overflow-y-auto no-scrollbar'
                    }`}>
                    <div className="flex items-center justify-between mb-4 border-b pb-2 border-border">
                        <h2 className="text-base font-bold text-foreground">Pengaturan Baca</h2>
                        <ThemeToggle />
                    </div>

                    <div className="pb-4">
                        <LearningToolbar
                            settings={settings}
                            updateSettings={updateSettings}
                            onReset={handleResetAllSettings}
                            lessonData={activeChapter || allChapters[0]}
                            allChapters={allChapters}
                            bookData={currentBook}
                            showFullTranslation={showFullTranslation}
                            setShowFullTranslation={setShowFullTranslation}
                            onStartTasykil={() => updateSettings({ isTasykilMode: true })}
                            onStartQuiz={() => setQuizMode(true)}
                            onStartArcade={(cfg) => setArcadeLaunchConfig(cfg)}
                            isAdvancedOpen={isAdvancedOpen}
                            setIsAdvancedOpen={setIsAdvancedOpen}
                        />
                    </div>
                </div>
            </div>

            {isTutorial && (
                <Suspense fallback={null}>
                    <Tutorial
                        onEnsureSidebarsOpen={() => {
                            setIsRightSidebarCollapsed(false);
                            setIsLeftSidebarCollapsed(false);
                        }}
                    />
                </Suspense>
            )}
        </div>
    );
};

export default BookPage;
