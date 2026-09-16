import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useBookData } from '../hooks/useBookData';
import { useLibrary } from '../hooks/useLibrary';
import { BookOpen, ChevronDown, ChevronRight, Library, ArrowLeft, Layers } from 'lucide-react';

const DaftarIsiPage = () => {
    const { bookSlug: paramSlug } = useParams();
    const navigate = useNavigate();
    const { books } = useLibrary();

    const [activeSlug, setActiveSlug] = useState(paramSlug || books[0]?.slug || 'matan-taqrib');
    const { allChapters, currentBook } = useBookData(activeSlug);
    const [collapsedGroups, setCollapsedGroups] = useState({});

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
                <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3 py-2 rounded-xl border border-border">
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
                            <span className="font-arabic text-sm opacity-90">({b.titleArabic})</span>
                        </button>
                    ))}
                </div>
            )}

            {/* Header */}
            <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-primary mb-1">{currentBook?.fan || 'Fikih'}</p>
                <h1 className="text-3xl md:text-4xl font-bold text-primary font-arabic mb-2">
                    {currentBook?.titleArabic || 'الفهرس'}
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
                                        <span className={`font-arabic text-lg md:text-xl text-primary group-hover:text-primary/80 transition-colors ${isSubChapter ? 'text-base md:text-lg' : ''}`}>
                                            {chapter.titleArabic || chapter.title}
                                        </span>
                                        <span className={`text-foreground/80 font-medium ${isSubChapter ? 'text-xs' : 'text-sm'}`}>
                                            {chapter.title}
                                        </span>
                                    </div>
                                    <BookOpen className={`w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0`} />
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
