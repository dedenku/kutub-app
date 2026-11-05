import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import StudioDashboard from './StudioDashboard';
import StudioEditor from './StudioEditor';
import ArticleEditor from './ArticleEditor';
import { 
    fetchBooksFromSupabase, 
    fetchChaptersFromSupabase,
    saveChapterToSupabase,
    saveBookToSupabase,
    deleteChapterFromSupabase
} from '../../utils/supabaseBookService';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, errorInfo) {
        console.error("Studio error:", error, errorInfo);
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-900 text-slate-100 p-8 flex items-center justify-center">
                    <div className="max-w-md bg-slate-800 p-6 rounded-2xl border border-slate-700 text-center space-y-4">
                        <h2 className="text-lg font-bold text-red-400">Terjadi Kesalahan di Studio</h2>
                        <p className="text-xs text-slate-400">{this.state.error?.message || 'Error tidak diketahui'}</p>
                        <button
                            onClick={() => window.location.href = '/studio'}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                            Muat Ulang Studio
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

const StudioPage = () => {
    const { bookSlug: routeBookSlug, chapterSlug: routeChapterSlug } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const isNewRoute = location.pathname.endsWith('/new');
    const activeBookSlug = routeBookSlug || null;

    const [availableBooks, setAvailableBooks] = useState([]);
    const [localMasterIndex, setLocalMasterIndex] = useState([]);
    const [lessonsMap, setLessonsMap] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [customCreatedData, setCustomCreatedData] = useState(null);

    const [toast, setToast] = useState({
        show: false,
        message: "",
        type: "success"
    });

        // Memuat seluruh metadata kitab dan bab langsung dari Supabase
    const loadStudioData = useCallback(async (silent = false) => {
        try {
            if (!silent) setIsLoading(true);
            const [books, allChapters] = await Promise.all([
                fetchBooksFromSupabase(),
                fetchChaptersFromSupabase() // Mengambil seluruh bab dari seluruh kitab
            ]);

            if (books && books.length > 0) {
                setAvailableBooks(books);
            }

            if (allChapters && allChapters.length > 0) {
                const loadedLessons = {};
                allChapters.forEach(chapterObj => {
                    const bSlug = (chapterObj.bookSlug || 'matan-taqrib').trim();
                    const cSlug = (chapterObj.chapterSlug || chapterObj.id).trim();
                    const fullId = `${bSlug}/${cSlug}`;
                    loadedLessons[fullId] = chapterObj;
                    loadedLessons[cSlug] = chapterObj;
                    if (chapterObj.id) loadedLessons[chapterObj.id] = chapterObj;
                });

                setLessonsMap(loadedLessons);
                setLocalMasterIndex(allChapters);
            } else {
                setLessonsMap({});
                setLocalMasterIndex([]);
            }
        } catch (err) {
            console.error("Gagal memuat data studio dari Supabase:", err);
        } finally {
            if (!silent) setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStudioData();
    }, [loadStudioData]);

    // Navigasi & Aksi Editor
    const handleEditLesson = (lessonId) => {
        let bSlug = routeBookSlug;
        let cSlug = lessonId;

        if (typeof lessonId === 'string' && lessonId.includes('/')) {
            const parts = lessonId.split('/');
            bSlug = parts[0];
            cSlug = parts.slice(1).join('/');
        } else {
            const found = localMasterIndex.find(l => l.id === lessonId || l.chapterSlug === lessonId);
            if (found) {
                bSlug = found.bookSlug || bSlug;
                cSlug = found.chapterSlug || found.id;
            }
        }

        bSlug = bSlug || availableBooks[0]?.slug || 'matan-taqrib';
        navigate(`/studio/${bSlug}/${cSlug}`);
    };

    const handleCreateLesson = (newLessonData) => {
        const targetBook = newLessonData?.bookSlug || activeBookSlug || availableBooks[0]?.slug || 'matan-taqrib';
        if (newLessonData) {
            setCustomCreatedData(newLessonData);
        } else {
            setCustomCreatedData(null);
        }
        navigate(`/studio/${targetBook}/new`);
    };

    const handleDeleteLesson = async (lessonId) => {
        const lesson = localMasterIndex.find(l => l.id === lessonId);
        if (lesson) {
            const chapterSlug = lesson.chapterSlug || lessonId.split('/').pop();
            await deleteChapterFromSupabase(lesson.bookSlug, chapterSlug);
            setLocalMasterIndex(prev => prev.filter(l => l.id !== lessonId));
            setToast({
                show: true,
                message: `Bab "${lesson.title}" berhasil dihapus dari Supabase!`,
                type: 'success'
            });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        }
    };

    const handleUpdateOrder = (newOrder) => {
        setLocalMasterIndex(newOrder);
    };

    const handleSaveManifest = async (bookSlug, updatedManifest) => {
        try {
            await saveBookToSupabase(updatedManifest);
            setToast({
                show: true,
                message: `Metadata kitab "${updatedManifest.title || bookSlug}" berhasil diperbarui di Supabase!`,
                type: 'success'
            });
            loadStudioData();
        } catch (err) {
            setToast({
                show: true,
                message: `Gagal menyimpan metadata: ${err.message}`,
                type: 'error'
            });
        }
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    };

    const handleSaveLesson = async (lessonId, updatedData) => {
        try {
            await saveChapterToSupabase(updatedData);

            // Update cache lokal langsung agar sinkron tanpa flash reload
            setLessonsMap(prev => {
                const next = { ...prev };
                if (updatedData.id) next[updatedData.id] = updatedData;
                if (updatedData.bookSlug && updatedData.chapterSlug) {
                    next[`${updatedData.bookSlug}/${updatedData.chapterSlug}`] = updatedData;
                }
                return next;
            });

            setToast({
                show: true,
                message: `Perubahan bab "${updatedData.title}" berhasil disimpan langsung ke Supabase!`,
                type: 'success'
            });

            loadStudioData(true);

            // Jika sebelumnya di /new, arahkan ke rute bab yang baru disimpan
            const newChapterSlug = updatedData.chapterSlug || updatedData.id?.split('/').pop();
            if (isNewRoute && newChapterSlug) {
                navigate(`/studio/${updatedData.bookSlug}/${newChapterSlug}`, { replace: true });
            }
        } catch (err) {
            setToast({
                show: true,
                message: `Gagal menyimpan bab ke Supabase: ${err.message}`,
                type: 'error'
            });
        }
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    };

    // Resolusi Data Editor jika sedang di rute Editor (dimemoize agar reference stabil dan tidak mereset kata aktif)
    const editorTargetChapter = useMemo(() => {
        if (!routeChapterSlug) return null;
        const fullId = `${routeBookSlug}/${routeChapterSlug}`;
        return lessonsMap[fullId] || 
            lessonsMap[routeChapterSlug] || 
            localMasterIndex.find(l => 
                (l.bookSlug === routeBookSlug && l.chapterSlug === routeChapterSlug) ||
                l.id === fullId || 
                l.id === routeChapterSlug
            ) || null;
    }, [routeBookSlug, routeChapterSlug, lessonsMap, localMasterIndex]);

    const { editorInitialData, editorLessonId } = useMemo(() => {
        if (isNewRoute) {
            return {
                editorInitialData: customCreatedData || {
                    title: "",
                    titleArabic: "",
                    bookSlug: routeBookSlug || availableBooks[0]?.slug || "matan-taqrib",
                    isPremium: false,
                    textData: [[]],
                    quizData: [],
                    fullTranslation: "",
                    reference: ""
                },
                editorLessonId: null
            };
        }
        if (editorTargetChapter) {
            return {
                editorInitialData: editorTargetChapter,
                editorLessonId: editorTargetChapter.id || `${routeBookSlug}/${routeChapterSlug}`
            };
        }
        return { editorInitialData: null, editorLessonId: null };
    }, [isNewRoute, customCreatedData, routeBookSlug, routeChapterSlug, availableBooks, editorTargetChapter]);

    const isEditorView = isNewRoute || Boolean(routeChapterSlug);

    return (
        <ErrorBoundary>
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
                <div className="container mx-auto p-4 md:p-8 max-w-7xl">
                    <header className="mb-6 flex flex-wrap justify-between items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
                                📚
                            </div>
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-700 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
                                    Sorogan Studio
                                </h1>
                                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
                                    Cloud Content Management System & Editor Kitab Digital
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {isEditorView && (
                                <button
                                    onClick={() => navigate(routeBookSlug ? `/studio/${routeBookSlug}` : '/studio')}
                                    className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border transition cursor-pointer"
                                >
                                    ← Dashboard Studio
                                </button>
                            )}
                            <a 
                                href="/"
                                className="text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                🏠 Kembali ke Perpustakaan
                            </a>
                        </div>
                    </header>

                    {toast.show && (
                        <div className={`fixed top-5 right-5 z-[100000] p-4 rounded-2xl text-xs md:text-sm font-semibold shadow-2xl border backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-3 duration-300 flex items-center gap-3 max-w-md ${
                            toast.type === 'success' 
                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-500/20' 
                                : 'bg-red-600 text-white border-red-500 shadow-red-500/20'
                        }`}>
                            <span className="text-base shrink-0">{toast.type === 'success' ? '✓' : '⚠️'}</span>
                            <div className="flex-1">{toast.message}</div>
                            <button
                                type="button"
                                onClick={() => setToast(prev => ({ ...prev, show: false }))}
                                className="p-1 rounded-lg hover:bg-white/20 transition cursor-pointer text-white/80 hover:text-white"
                                title="Tutup Notifikasi"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {isEditorView ? (
                        isLoading ? (
                            <div className="p-12 text-center space-y-3">
                                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                                <p className="text-sm font-semibold text-muted-foreground">Memuat Editor Studio...</p>
                            </div>
                        ) : editorInitialData ? (
                            (editorInitialData.isArticle || editorInitialData.chapterType === 'article' || editorInitialData.chapterType === 'mdx') ? (
                                <ArticleEditor
                                    initialData={editorInitialData}
                                    lessonId={editorLessonId}
                                    availableBooks={availableBooks}
                                    allLessons={localMasterIndex}
                                    onBack={() => navigate(routeBookSlug ? `/studio/${routeBookSlug}` : '/studio')}
                                    onSave={handleSaveLesson}
                                />
                            ) : (
                                <StudioEditor
                                    initialData={editorInitialData}
                                    lessonId={editorLessonId}
                                    availableBooks={availableBooks}
                                    allLessons={localMasterIndex}
                                    onBack={() => navigate(routeBookSlug ? `/studio/${routeBookSlug}` : '/studio')}
                                    onSave={handleSaveLesson}
                                    onNavigateChapter={(target, navState) => {
                                        const bSlug = target?.bookSlug || routeBookSlug || 'matan-taqrib';
                                        const cSlug = target?.chapterSlug || target?.id?.split('/').pop() || target?.id;
                                        if (bSlug && cSlug) {
                                            navigate(`/studio/${bSlug}/${cSlug}`, { state: navState });
                                        }
                                    }}
                                    onRefreshAllLessons={() => loadStudioData(true)}
                                />
                            )
                        ) : (
                            <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-4 shadow-xs">
                                <h3 className="text-base font-bold text-foreground">Bab Tidak Ditemukan</h3>
                                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                                    Bab dengan slug <code>{routeChapterSlug}</code> pada kitab <code>{routeBookSlug}</code> tidak ditemukan di database cloud.
                                </p>
                                <button
                                    onClick={() => navigate(routeBookSlug ? `/studio/${routeBookSlug}` : '/studio')}
                                    className="px-5 py-2.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/90 transition cursor-pointer"
                                >
                                    Kembali ke Dashboard Kitab
                                </button>
                            </div>
                        )
                    ) : (
                        <StudioDashboard
                            lessons={localMasterIndex}
                            lessonsMap={lessonsMap}
                            availableBooks={availableBooks}
                            isLoading={isLoading}
                            activeBookSlug={activeBookSlug}
                            onSelectBook={(slug) => navigate(slug ? `/studio/${slug}` : '/studio')}
                            onEdit={handleEditLesson}
                            onCreate={handleCreateLesson}
                            onDelete={handleDeleteLesson}
                            onUpdateOrder={handleUpdateOrder}
                            onSaveManifest={handleSaveManifest}
                            onRefresh={loadStudioData}
                        />
                    )}
                </div>
            </div>
        </ErrorBoundary>
    );
};

export default StudioPage;
