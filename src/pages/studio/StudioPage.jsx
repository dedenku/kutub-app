import React, { useState, useEffect, useMemo } from 'react';
import StudioDashboard from './StudioDashboard';
import StudioEditor from './StudioEditor';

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
                        className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition"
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
    const [lessonsMap, setLessonsMap] = useState({});
    const [editingLessonId, setEditingLessonId] = useState(null);
    const [currentLessonData, setCurrentLessonData] = useState(null);
    const [localMasterIndex, setLocalMasterIndex] = useState([]);
    const [availableBooks, setAvailableBooks] = useState([]);
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });

    // Load all manifests & lesson data on mount
    useEffect(() => {
        const loadLessons = async () => {
            try {
                // 1. Load Manifests
                const manifestModules = import.meta.glob('../../data/books/*/manifest.json', { eager: true });
                const booksList = Object.keys(manifestModules).map(mPath => {
                    const manifest = manifestModules[mPath].default || manifestModules[mPath];
                    const parts = mPath.split('/');
                    const folder = parts[parts.length - 2];
                    const slug = manifest.slug || manifest.id || folder;
                    return {
                        ...manifest,
                        slug,
                        folder,
                        title: manifest.title || folder,
                        titleArabic: manifest.titleArabic || '',
                        fan: manifest.fan || 'Kitab Kuning',
                        price: manifest.price || 0,
                        isFree: manifest.isFree !== false,
                        isComingSoon: Boolean(manifest.isComingSoon),
                        releaseInfo: manifest.releaseInfo || ''
                    };
                });
                setAvailableBooks(booksList);

                // 2. Load Chapters & MDX
                const ignoreFiles = ['master-index.json', 'ngalogat-symbol-colors.json', 'sponsors-contributors.json', 'rumus-logat.json', 'manifest.json'];
                const modules = import.meta.glob('../../data/**/*.{json,mdx}');
                const keys = Object.keys(modules).filter(path => {
                    const filename = path.split('/').pop();
                    return !ignoreFiles.includes(filename);
                });

                const promises = keys.map(async (path) => {
                    try {
                        const mod = await modules[path]();
                        const filename = path.split('/').pop();
                        const ext = filename.split('.').pop();

                        let data = mod.default || mod;
                        if (ext === 'mdx') {
                            data = {
                                title: mod.frontmatter?.title || filename.replace('.mdx', '').replace(/^\d+-?/, '').replace(/-/g, ' '),
                                titleArabic: mod.frontmatter?.titleArabic || '',
                                level: mod.frontmatter?.level || 'Ibtida\'i',
                                isMdx: true,
                                isPremium: false,
                                textData: []
                            };
                        }
                        return { path, data };
                    } catch (error) {
                        console.error(`Gagal memuat file: ${path}`, error);
                        return null;
                    }
                });

                const results = await Promise.all(promises);

                const loadedLessons = {};
                results.forEach(result => {
                    if (result) {
                        loadedLessons[result.path] = result.data;
                    }
                });

                setLessonsMap(loadedLessons);

                // Build index dynamically with Multi-Kitab & Premium detection
                const generatedIndex = Object.keys(loadedLessons).map(path => {
                    const data = loadedLessons[path];
                    const filename = path.split('/').pop();
                    const relativePath = path.replace('/src/', '');

                    const dirSplit = relativePath.split('/');
                    dirSplit.pop(); // remove filename
                    const dirPath = dirSplit.join('/') || 'data';

                    // Detect Book Slug
                    // Pattern: data/books/[bookSlug]/...
                    let bookSlug = 'matan-taqrib';
                    const bookMatch = path.match(/\/books\/([^\/]+)\//);
                    if (bookMatch) {
                        bookSlug = bookMatch[1];
                    }

                    const bookObj = booksList.find(b => b.slug === bookSlug || b.folder === bookSlug);
                    const bookTitle = bookObj ? bookObj.title : bookSlug.replace(/-/g, ' ').toUpperCase();

                    // Group name based on folder name or book name
                    let groupName = bookTitle;
                    if (dirSplit.length > 2) {
                        const lastFolder = dirSplit[dirSplit.length - 1];
                        groupName = lastFolder.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    }

                    return {
                        id: path,
                        title: data.title || filename,
                        titleArabic: data.titleArabic || "",
                        
                        path: relativePath,
                        bookSlug,
                        bookTitle,
                        isPremium: Boolean(data.isPremium),
                        preview: data.preview || (data.textData?.[0]?.[0]?.terjemahan || "").substring(0, 100) + "...",
                        lastModified: data.lastModified || new Date().toISOString(),
                        dirPath,
                        groupName,
                        isMdx: Boolean(data.isMdx)
                    };
                });

                // Natural sort by file path
                generatedIndex.sort((a, b) => {
                    return a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' });
                });

                // Detect hierarchy inside sub-folders
                let currentDir = null;
                generatedIndex.forEach((chapter) => {
                    const dirPath = chapter.path.substring(0, chapter.path.lastIndexOf('/'));
                    const isSubFolder = dirPath.split('/').length > 2;

                    if (isSubFolder) {
                        if (currentDir !== dirPath) {
                            currentDir = dirPath;
                            chapter.isSubChapter = false;
                            chapter.isParent = true;
                            chapter.groupId = dirPath;
                        } else {
                            chapter.isSubChapter = true;
                            chapter.isParent = false;
                            chapter.groupId = dirPath;
                        }
                    } else {
                        chapter.isSubChapter = false;
                        chapter.isParent = false;
                        chapter.groupId = null;
                        currentDir = dirPath;
                    }
                });

                setLocalMasterIndex(generatedIndex);

            } catch (err) {
                console.error("Critical error loading studio data:", err);
            }
        };

        loadLessons();
    }, []);

    const handleEditLesson = (lessonId) => {
        const lessonIndex = localMasterIndex.find(l => l.id === lessonId);
        if (!lessonIndex) {
            alert("Pelajaran tidak ditemukan di indeks.");
            return;
        }

        const fullPath = lessonId;
        const lessonData = lessonsMap[fullPath];

        if (lessonData) {
            const dataCopy = JSON.parse(JSON.stringify(lessonData));
            dataCopy.path = lessonIndex.path || fullPath;
            dataCopy.bookSlug = lessonIndex.bookSlug || 'matan-taqrib';
            dataCopy.isPremium = lessonIndex.isPremium || Boolean(dataCopy.isPremium);
            setCurrentLessonData(dataCopy);
            setEditingLessonId(lessonId);
            setView('editor');
        } else {
            console.error("Loaded map keys:", Object.keys(lessonsMap));
            alert(`Gagal memuat data pelajaran studio. Path: ${fullPath}`);
        }
    };

    const handleCreateLesson = (newLessonData) => {
        if (newLessonData) {
            setCurrentLessonData(newLessonData);
            setEditingLessonId(null);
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

    const handleDeleteLesson = (lessonId) => {
        setLocalMasterIndex(prev => prev.filter(l => l.id !== lessonId));
    };

    const handleUpdateOrder = (newOrder) => {
        setLocalMasterIndex(newOrder);
    };

    
    const handleSaveManifest = (bookSlug, updatedManifest) => {
        setToast({
            show: true,
            message: `Manifest untuk "${updatedManifest.title || bookSlug}" berhasil diperbarui!`,
            type: 'success'
        });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
    };

    const handleSaveLesson = (lessonId, updatedData) => {
        const bookSlug = updatedData.bookSlug || 'matan-taqrib';
        const fileNumber = updatedData.fileNumber || '1';
        const slugTitle = (updatedData.title || 'bab').toLowerCase().replace(/[^a-z0-9]/g, '-');
        
        const metadata = {
            id: lessonId || `lesson-${Date.now()}`,
            title: updatedData.title,
            titleArabic: updatedData.titleArabic,
            bookSlug: bookSlug,
            
            isPremium: Boolean(updatedData.isPremium),
            path: updatedData.path || `data/books/${bookSlug}/${fileNumber}-${slugTitle}.json`,
            preview: updatedData.preview || (updatedData.textData?.[0]?.[0]?.terjemahan || "").substring(0, 100) + "...",
            lastModified: new Date().toISOString()
        };

        if (lessonId && lessonId.startsWith('/src/')) {
            setLocalMasterIndex(prev => prev.map(l => l.id === lessonId ? { ...l, ...metadata } : l));
        } else {
            setLocalMasterIndex(prev => [...prev, metadata]);
            setEditingLessonId(metadata.id);
        }

        const fullPath = metadata.path.startsWith('/src/') ? metadata.path : `/src/${metadata.path}`;
        setLessonsMap(prev => ({
            ...prev,
            [fullPath]: updatedData
        }));

        setCurrentLessonData(updatedData);

        setToast({
            show: true,
            message: "Perubahan tersimpan sementara di Studio! Klik 'Download JSON' untuk menyimpan file ke folder proyek.",
            type: 'success'
        });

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
                                    Content Management System & Editor Kitab Digital
                                </p>
                            </div>
                        </div>

                        <a 
                            href="/"
                            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            ← Kembali ke Perpustakaan
                        </a>
                    </header>

                    {toast.show && (
                        <div className={`mb-6 p-4 rounded-xl text-sm font-medium shadow-md border animate-fade-in ${
                            toast.type === 'success' 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' 
                                : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                        }`}>
                            {toast.message}
                        </div>
                    )}

                    {view === 'dashboard' ? (
                        <StudioDashboard
                            lessons={localMasterIndex}
                            lessonsMap={lessonsMap}
                            availableBooks={availableBooks}
                            onEdit={handleEditLesson}
                            onCreate={handleCreateLesson}
                            onDelete={handleDeleteLesson}
                            onUpdateOrder={handleUpdateOrder}
                            onSaveManifest={handleSaveManifest}
                        />
                    ) : (
                        <StudioEditor
                            initialData={currentLessonData}
                            lessonId={editingLessonId}
                            availableBooks={availableBooks}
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
