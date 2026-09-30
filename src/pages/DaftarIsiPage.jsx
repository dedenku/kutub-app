import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from '../contexts/AppContext';
import { formatArabicNumerals } from '../lib/utils';
import { computeChapterNumbers } from '../utils/chapterHierarchy';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useBookData } from '../hooks/useBookData';
import { useLibrary } from '../hooks/useLibrary';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, ChevronDown, ChevronRight, Library, ArrowLeft, Layers, Lock, LockOpen } from 'lucide-react';

const DaftarIsiPage = () => {
    const { bookSlug: paramSlug } = useParams();
    const navigate = useNavigate();
    const { books } = useLibrary();
    const { hasBookAccess } = useAuth();
    const { settings } = useContext(AppContext);

    const [activeSlug, setActiveSlug] = useState(paramSlug || books[0]?.slug || 'matan-taqrib');
    const { allChapters: rawChapters, currentBook } = useBookData(activeSlug);
    const allChapters = React.useMemo(() => {
        return computeChapterNumbers(rawChapters);
    }, [rawChapters]);
    const [collapsedGroups, setCollapsedGroups] = useState({});

    const hasAccess = hasBookAccess(activeSlug, currentBook?.isFree);

    const toggleGroup = (groupId, e) => {
        e.stopPropagation();
        setCollapsedGroups(prev => ({
            ...prev,
            [groupId]: !prev[groupId]
        }));
    };

    return (
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Top Navigation */}
            <div className="flex items-center justify-between">
                <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3 py-2 rounded-xl border border-border shadow-sm">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Perpustakaan</span>
                </Link>
                <button
                    onClick={() => navigate(`/book/${activeSlug}`)}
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
                                navigate(`/book/${b.slug}/daftar-isi`, { replace: true });
                            }}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 ${
                                activeSlug === b.slug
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
                <h1 className="text-3xl md:text-4xl font-bold text-primary font-arabic mb-2">
                    {formatArabicNumerals(currentBook?.titleArabic || 'الفهرس', settings?.arabicNumeralPreference || 'arabic')}
                </h1>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    Daftar Isi {currentBook?.title}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">Oleh: {currentBook?.author}</p>
                <div className="w-20 h-1 bg-primary mx-auto mt-4 rounded-full"></div>
            </div>

            {/* Table of Contents List */}
            <div className="bg-card rounded-2xl shadow-sm border border-border p-5 md:p-8">
                <div className="space-y-3">
                    {allChapters.map((chapter, index) => {
                        const isSubChapter = chapter.isSubChapter;
                        const isParent = chapter.isParent;
                        const groupId = chapter.groupId;
                        const isCollapsed = collapsedGroups[groupId];
                        const chapterId = chapter.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

                        if (isSubChapter && isCollapsed) {
                            return null;
                        }

                        const isChapterPremium = Boolean(chapter.isPremium);

                        return (
                            <div key={index} className="flex gap-2 items-center">
                                {isParent && (
                                    <button
                                        onClick={(e) => toggleGroup(groupId, e)}
                                        className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {isCollapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}
                                    </button>
                                )}
                                {!isParent && isSubChapter && (
                                    <div className="w-8"></div>
                                )}
                                {!isParent && !isSubChapter && (
                                    <div className="w-8"></div>
                                )}
                                <button
                                    onClick={() => navigate(`/book/${activeSlug}#${chapterId}`)}
                                    className={`flex-1 text-left flex items-center justify-between p-3.5 rounded-xl transition-all hover:bg-muted/60 border border-transparent hover:border-border group
                                        ${isSubChapter ? 'border-l-4 border-l-primary/30 hover:border-l-primary' : 'bg-muted/20'}`}
                                >
                                    <div className="flex flex-col gap-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                                isSubChapter 
                                                    ? 'bg-muted text-muted-foreground' 
                                                    : isParent 
                                                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'
                                                    : 'bg-primary/10 text-primary border border-primary/20'
                                            }`}>
                                                {formatArabicNumerals(chapter.displayNumber || String(index + 1), settings?.arabicNumeralPreference || 'arabic')}
                                            </span>
                                            <span className={`font-arabic text-lg md:text-xl text-primary group-hover:text-primary/80 transition-colors ${isSubChapter ? 'text-base md:text-lg' : ''}`}>
                                                {chapter.titleArabic ? formatArabicNumerals(chapter.titleArabic, settings?.arabicNumeralPreference || 'arabic') : chapter.title}
                                            </span>
                                        </div>
                                        <span className={`text-foreground/80 font-medium ${isSubChapter ? 'text-xs' : 'text-sm'}`}>
                                            {chapter.title}
                                        </span>
                                    </div>

                                    {/* Access Status & Lock/Unlock Icons */}
                                    <div className="flex items-center gap-2.5 flex-shrink-0 ml-3">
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
                                                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-sm"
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

                                        <BookOpen className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hidden md:block" />
                                    </div>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default DaftarIsiPage;
