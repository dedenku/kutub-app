import React, { useState, useEffect, useCallback } from 'react';
import StudioDashboard from './StudioDashboard';
import StudioEditor from './StudioEditor';
import { 
    fetchBooksFromSupabase, 
    fetchChaptersFromSupabase, 
    saveBookToSupabase, 
    saveChapterToSupabase, 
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
        console.error("Studio Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-8 text-center text-red-600 bg-red-50 rounded-lg border border-red-200">
                    <h2 className="text-xl font-bold mb-2">Terjadi Kesalahan di Studio</h2>
                    <pre className="bg-white p-4 rounded text-left overflow-auto text-sm border border-red-100">
                        {this.state.error && this.state.error.toString()}
                    </pre>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition cursor-pointer"
                    >
                        Muat Ulang Halaman
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

const StudioPage = () => {
    const [view, setView] = useState('dashboard'); // 'dashboard' | 'editor'
    const [activeBookSlug, setActiveBookSlug] = useState(null); // null = Koleksi Kitab, slug = Daftar Bab
    const [lessonsMap, setLessonsMap] = useState({});
    const [editingLessonId, setEditingLessonId] = useState(null);
    const [currentLessonData, setCurrentLessonData] = useState(null);
    const [localMasterIndex, setLocalMasterIndex] = useState([]);
    const [availableBooks, setAvailableBooks] = useState([]);
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [isLoading, setIsLoading] = useState(true);

    const loadStudioData = useCallback(async () => {
        setIsLoading(true);
        try {
            // 1. Ambil daftar seluruh kitab dari Supabase
            const books = await fetchBooksFromSupabase();
            if (books) {
                setAvailableBooks(books);

                // 2. Ambil seluruh bab dari seluruh kitab
                let allChapters = [];
                const loadedLessons = {};

                for (const book of books) {
                    const chapters = await fetchChaptersFromSupabase(book.slug);
                    chapters.forEach((chap, idx) => {
                        const chapterSlug = chap.chapterSlug || chap.id;
                        const fullId = `${book.slug}/${chapterSlug}`;
                        const chapterObj = {
                            ...chap,
                            id: fullId,
                            chapterSlug: chapterSlug,
                            title: chap.title,
                            titleArabic: chap.titleArabic || '',
                            path: fullId,
                            bookSlug: book.slug,
                            bookTitle: book.title,
                            isPremium: !chap.isFree,
                            preview: (chap.textData?.[0]?.[0]?.terjemahan || chap.fullTranslation || "").substring(0, 100) + "...",
                            lastModified: new Date().toISOString(),
                            isSubChapter: chap.isSubChapter,
                            isParent: chap.isParent,
                            groupId: chap.groupId,
                            chapterIndex: chap.chapterIndex ?? idx,
                            isMdx: chap.chapterType === 'mdx'
                        };
                        allChapters.push(chapterObj);
                        // Kunci kamus mutlak unik per kitab: bookSlug/chapterSlug
                        loadedLessons[fullId] = chapterObj;
                    });
                }

                setLessonsMap(loadedLessons);
                setLocalMasterIndex(allChapters);
            }
        } catch (err) {
            console.error("Gagal memuat data studio dari Supabase:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStudioData();
    }, [loadStudioData]);

    const handleEditLesson = (lessonId) => {
        let lessonData = lessonsMap[lessonId];
        if (!lessonData) {
            const found = localMasterIndex.find(l => 
                l.id === lessonId || 
                l.path === lessonId || 
                (typeof l.id === 'string' && l.id.endsWith(`/${lessonId}`))
            );
            if (found) {
                lessonData = lessonsMap[found.id] || found;
            }
        }
        if (lessonData) {
            const dataCopy = JSON.parse(JSON.stringify(lessonData));
            setCurrentLessonData(dataCopy);
            setEditingLessonId(lessonId);
            if (dataCopy.bookSlug) {
                setActiveBookSlug(dataCopy.bookSlug);
            }
            setView('editor');
        } else {
            console.error("Daftar lessonsMap yang tersedia:", Object.keys(lessonsMap));
            alert(`Gagal memuat data pelajaran studio. ID: ${lessonId}`);
        }
    };

    const handleCreateLesson = (newLessonData) => {
        if (newLessonData) {
            setCurrentLessonData(newLessonData);
            setEditingLessonId(null);
            if (newLessonData.bookSlug) {
                setActiveBookSlug(newLessonData.bookSlug);
            }
            setView('editor');
            return;
        }

        setCurrentLessonData({
            title: "",
            titleArabic: "",
            bookSlug: availableBooks[0]?.slug || "matan-taqrib",
            isPremium: false,
            textData: [[]],
            quizData: [],
            fullTranslation: "",
            reference: ""
        });
        setEditingLessonId(null);
        setView('editor');
    };

    const handleDeleteLesson = async (lessonId) => {
        const lesson = localMasterIndex.find(l => l.id === lessonId);
        if (lesson) {
            const chapterSlug = lessonId.split('/').pop();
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
            setToast({
                show: true,
                message: `Perubahan bab "${updatedData.title}" berhasil disimpan langsung ke Supabase!`,
                type: 'success'
            });
            loadStudioData();
        } catch (err) {
            setToast({
                show: true,
                message: `Gagal menyimpan bab ke Supabase: ${err.message}`,
                type: 'error'
            });
        }
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    };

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

                        <a 
                            href="/"
                            className="text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            ← Kembali ke Perpustakaan
                        </a>
                    </header>

                    {toast.show && (
                        <div className={`mb-6 p-4 rounded-xl text-sm font-medium shadow-md border animate-fade-in ${
                            toast.type === 'success' 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' 
                                : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
                        }`}>
                            {toast.message}
                        </div>
                    )}

                    {view === 'dashboard' ? (
                        <StudioDashboard
                            lessons={localMasterIndex}
                            lessonsMap={lessonsMap}
                            availableBooks={availableBooks}
                            isLoading={isLoading}
                            activeBookSlug={activeBookSlug}
                            onSelectBook={setActiveBookSlug}
                            onEdit={handleEditLesson}
                            onCreate={handleCreateLesson}
                            onDelete={handleDeleteLesson}
                            onUpdateOrder={handleUpdateOrder}
                            onSaveManifest={handleSaveManifest}
                            onRefresh={loadStudioData}
                        />
                    ) : (
                        <StudioEditor
                            initialData={currentLessonData}
                            lessonId={editingLessonId}
                            availableBooks={availableBooks}
                            allLessons={localMasterIndex}
                            onBack={() => setView('dashboard')}
                            onSave={handleSaveLesson}
                        />
                    )}
                </div>
            </div>
        </ErrorBoundary>
    );
};

export default StudioPage;
