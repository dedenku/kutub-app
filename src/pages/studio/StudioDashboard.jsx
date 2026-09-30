import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronDown, ChevronRight, FileSpreadsheet, Lock, CheckCircle2, 
  BookOpen, Layers, Plus, Search, Filter, HelpCircle, Download,
  FolderOpen, Sparkles, BookMarked, Library, Trash2, Edit3,
  Settings2, FileCode
} from 'lucide-react';
import { copyToClipboard, downloadJSON, readWorkbook, sheetToJson, removeHarakat, exportLessonToXLSX } from '../../utils/studioUtils';
import HelpImportExcel from '../../components/studio/HelpImportExcel';
import ManifestEditorModal from '../../components/studio/ManifestEditorModal';
import { CloudUpload } from 'lucide-react';
import { exportAllBooksBackup } from '../../utils/supabaseBookService';
import ConfirmationModal from '../../components/ui/ConfirmationModal';

const StudioDashboard = ({ lessons = [], lessonsMap = {}, availableBooks = [], onEdit, onCreate, onDelete, onSaveManifest }) => {
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, lessonId: null });
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [manifestModal, setManifestModal] = useState({ isOpen: false, bookSlug: null });
    const [publishModal, setPublishModal] = useState({ isOpen: false, bookSlug: '', bookTitle: '', chapters: [] });
    const [expandedGroups, setExpandedGroups] = useState({});
    const [selectedBookSlug, setSelectedBookSlug] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'free' | 'pro'

    // Compute Book Metadata and Counts
    const booksWithCounts = useMemo(() => {
        const list = availableBooks.map(book => {
            const bookLessons = lessons.filter(l => l.bookSlug === book.slug);
            const proCount = bookLessons.filter(l => l.isPremium).length;
            const freeCount = bookLessons.length - proCount;
            return {
                ...book,
                totalLessons: bookLessons.length,
                proCount,
                freeCount
            };
        });
        return list;
    }, [availableBooks, lessons]);

    // Filter lessons based on selected book, status, & search query
    const filteredLessons = useMemo(() => {
        return lessons.filter(l => {
            const matchesBook = selectedBookSlug === 'all' || l.bookSlug === selectedBookSlug;
            const matchesStatus = statusFilter === 'all' || 
                (statusFilter === 'pro' && l.isPremium) ||
                (statusFilter === 'free' && !l.isPremium);
            const q = searchQuery.toLowerCase().trim();
            const matchesSearch = !q || 
                (l.title && l.title.toLowerCase().includes(q)) ||
                (l.titleArabic && l.titleArabic.includes(q)) ||
                (l.path && l.path.toLowerCase().includes(q));
            return matchesBook && matchesStatus && matchesSearch;
        });
    }, [lessons, selectedBookSlug, statusFilter, searchQuery]);

    // Group lessons by bookSlug for structured layout
    const groupedByBook = useMemo(() => {
        const groups = {};
        filteredLessons.forEach(lesson => {
            const slug = lesson.bookSlug || 'other';
            if (!groups[slug]) {
                const bookInfo = availableBooks.find(b => b.slug === slug) || {
                    title: slug,
                    titleArabic: '',
                    slug: slug
                };
                groups[slug] = {
                    book: bookInfo,
                    lessons: []
                };
            }
            groups[slug].lessons.push(lesson);
        });
        return groups;
    }, [filteredLessons, availableBooks]);

    // Overall & Active Metric counts
    const stats = useMemo(() => {
        const targetList = selectedBookSlug === 'all' ? lessons : lessons.filter(l => l.bookSlug === selectedBookSlug);
        const total = targetList.length;
        const premium = targetList.filter(l => l.isPremium).length;
        const free = total - premium;
        const totalBooks = availableBooks.length;
        return { total, premium, free, totalBooks };
    }, [lessons, selectedBookSlug, availableBooks]);

    const toggleGroup = (groupId, e) => {
        if (e) e.stopPropagation();
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const allGroupIds = [...new Set(filteredLessons.map(l => l.groupId).filter(Boolean))];
    const isAllExpanded = allGroupIds.length > 0 && allGroupIds.every(id => expandedGroups[id]);

    const toggleExpandAll = () => {
        if (isAllExpanded) {
            setExpandedGroups({});
        } else {
            const newExpanded = {};
            allGroupIds.forEach(id => newExpanded[id] = true);
            setExpandedGroups(newExpanded);
        }
    };

    const showToast = (msg, type = 'info') => {
        setToast({ show: true, message: msg, type });
    };

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => {
                setToast(prev => ({ ...prev, show: false }));
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    const confirmDelete = () => {
        if (deleteModal.lessonId) {
            onDelete(deleteModal.lessonId);
            showToast("Pelajaran dihapus sementara dari studio.", "warning");
            setDeleteModal({ isOpen: false, lessonId: null });
        }
    };

    const handleDeleteClick = (lessonId) => {
        setDeleteModal({ isOpen: true, lessonId });
    };

    const handleImportExcel = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const workbook = await readWorkbook(file);

            // 1. Parse Info Sheet
            let lessonMetadata = {
                title: "Imported Lesson",
                titleArabic: "درس مستورد",
                fullTranslation: "",
                reference: "",
                isPremium: false,
                bookSlug: selectedBookSlug !== 'all' ? selectedBookSlug : (availableBooks[0]?.slug || 'matan-taqrib')
            };

            const infoSheet = workbook.Sheets['Info'];
            if (infoSheet) {
                const infoData = sheetToJson(infoSheet);
                infoData.forEach(row => {
                    const key = (row[0] || '').toLowerCase().trim();
                    const value = row[1] || '';
                    if (key.includes('judul latin')) lessonMetadata.title = value;
                    if (key.includes('judul arab')) lessonMetadata.titleArabic = value;
                    if (key.includes('terjemahan lengkap')) lessonMetadata.fullTranslation = value;
                    if (key.includes('referensi') || key.includes('sumber') || key.includes('reference')) lessonMetadata.reference = value;
                    if (key.includes('premium') || key.includes('pro') || key.includes('berbayar')) {
                        const valStr = value.toString().toLowerCase();
                        lessonMetadata.isPremium = valStr === 'true' || valStr === 'ya' || valStr === '1';
                    }
                    if (key.includes('kitab') || key.includes('slug')) {
                        lessonMetadata.bookSlug = value.toString().trim();
                    }
                });
            }

            // 2. Parse Materi Sheet
            const textData = [];
            let currentParagraph = [];
            const materiSheet = workbook.Sheets['Materi'] || workbook.Sheets[workbook.SheetNames[0]];

            if (materiSheet) {
                const rows = sheetToJson(materiSheet);
                let emptyRowCount = 0;
                let inSyairMode = false;

                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i];
                    const rawArabic = (row && row.length > 0) ? (row[0] || "").toString().trim() : "";

                    // Cek Tag Khusus Syair / Puisi Arab
                    if (rawArabic === '[SYAIR]') {
                        inSyairMode = true;
                        continue;
                    }
                    if (rawArabic === '[/SYAIR]') {
                        inSyairMode = false;
                        continue;
                    }
                    if (rawArabic === '||') {
                        currentParagraph.push({
                            isShatrDivider: true,
                            isSyair: true
                        });
                        continue;
                    }
                    if (rawArabic === '|*|') {
                        currentParagraph.push({
                            isShatrDivider: true,
                            isDecoratedShatr: true,
                            isSyair: true
                        });
                        continue;
                    }
                    if (rawArabic === '||||') {
                        currentParagraph.push({
                            isBaitDivider: true,
                            isSyair: true
                        });
                        continue;
                    }

                    if (!row || row.length === 0 || !rawArabic) {
                        emptyRowCount++;
                        continue;
                    }

                    if (emptyRowCount === 1) {
                        if (currentParagraph.length > 0) {
                            currentParagraph.push({ isNewLine: true });
                        }
                    } else if (emptyRowCount >= 2) {
                        if (currentParagraph.length > 0) {
                            textData.push(currentParagraph);
                            currentParagraph = [];
                        }
                    }
                    emptyRowCount = 0;

                    let arabic = rawArabic;
                    let isTitle = false;
                    let isDecoratedTitle = false;

                    if (arabic.startsWith('===') && arabic.endsWith('===')) {
                        isTitle = true;
                        isDecoratedTitle = true;
                        arabic = arabic.substring(3, arabic.length - 3).trim();
                    } else if (arabic.startsWith('---') && arabic.endsWith('---')) {
                        isTitle = true;
                        arabic = arabic.substring(3, arabic.length - 3).trim();
                    }

                    const translation = row[1] || "";
                    const simbolLogatRaw = row[2] || "";
                    const pegonRaw = row[3] || "";
                    const irab = row[4] || "";
                    const tasykilRaw = row[5] || "";
                    const kamusRaw = row[6] || "";
                    const pegonSuRaw = row[7] || "";
                    const pegonJvRaw = row[8] || "";

                    const simbol_logat = [];
                    if (simbolLogatRaw) {
                        const parts = simbolLogatRaw.split(';');
                        parts.forEach(part => {
                            const [symbol, position] = part.split(':').map(s => s.trim());
                            if (symbol && position) {
                                simbol_logat.push({ symbol, position });
                            }
                        });
                    }

                    let pegon = undefined;
                    let pegon_id = undefined;
                    if (pegonRaw) {
                        const text = pegonRaw.toString().trim();
                        if (text) {
                            pegon = text;
                            pegon_id = text;
                        }
                    }

                    let pegon_su = undefined;
                    if (pegonSuRaw) {
                        const text = pegonSuRaw.toString().trim();
                        if (text) {
                            pegon_su = text;
                        }
                    }

                    let pegon_jv = undefined;
                    if (pegonJvRaw) {
                        const text = pegonJvRaw.toString().trim();
                        if (text) {
                            pegon_jv = text;
                        }
                    }

                    const tasykil_options = tasykilRaw ? tasykilRaw.split(',').map(s => s.trim()).filter(s => s) : [];

                    currentParagraph.push({
                        berharakat: arabic,
                        gundul: removeHarakat(arabic),
                        terjemahan: translation,
                        irab: irab,
                        kamus: kamusRaw,
                        simbol_logat: simbol_logat,
                        pegon: pegon,
                        pegon_id: pegon_id,
                        pegon_su: pegon_su,
                        pegon_jv: pegon_jv,
                        tasykil_options: tasykil_options,
                        isTitle: isTitle,
                        isDecoratedTitle: isDecoratedTitle,
                        isSyair: inSyairMode
                    });
                }
                if (currentParagraph.length > 0) textData.push(currentParagraph);
            }

            // 3. Parse Kuis Sheet
            const quizData = [];
            const kuisSheet = workbook.Sheets['Kuis'];
            if (kuisSheet) {
                const qRows = sheetToJson(kuisSheet);
                for (let i = 1; i < qRows.length; i++) {
                    const row = qRows[i];
                    if (!row || row.length === 0 || !row[0]) continue;

                    const question = row[0] || "";
                    const context = row[1] || "";
                    const opt1 = row[2] || "";
                    const opt2 = row[3] || "";
                    const opt3 = row[4] || "";
                    const opt4 = row[5] || "";
                    const correctRaw = row[6] !== undefined ? row[6] : 0;
                    const explanation = row[7] || "";

                    let correctAnswer = 0;
                    if (typeof correctRaw === 'string') {
                        const upper = correctRaw.trim().toUpperCase();
                        if (upper === 'A') correctAnswer = 0;
                        else if (upper === 'B') correctAnswer = 1;
                        else if (upper === 'C') correctAnswer = 2;
                        else if (upper === 'D') correctAnswer = 3;
                        else {
                            const parsed = parseInt(correctRaw, 10);
                            if (!isNaN(parsed)) correctAnswer = parsed;
                        }
                    } else if (typeof correctRaw === 'number') {
                        correctAnswer = correctRaw;
                    }

                    quizData.push({
                        question,
                        context,
                        options: [opt1, opt2, opt3, opt4].filter(o => o !== ""),
                        correctAnswer,
                        explanation
                    });
                }
            }

            const completeLessonData = {
                ...lessonMetadata,
                textData,
                quizData
            };

            onCreate(completeLessonData);
            showToast("Materi Excel berhasil diimpor ke Editor!", "success");

        } catch (err) {
            console.error("Error reading excel file:", err);
            alert("Gagal membaca file Excel. Pastikan format sesuai panduan.");
        }

        e.target.value = '';
    };

    const handleDownloadXLSX = (lesson) => {
        const rawLesson = lessonsMap[lesson.id] || lesson;
        const jsonName = (lesson.title || 'materi').toLowerCase().replace(/[^a-z0-9]/g, '-') + '.xlsx';
        const success = exportLessonToXLSX(rawLesson, jsonName);
        if (success) {
            showToast(`File Excel ${jsonName} berhasil diunduh!`, 'success');
        } else {
            alert("Gagal mengekspor file Excel.");
        }
    };

    return (
        <div className="space-y-6">
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, lessonId: null })}
                onConfirm={confirmDelete}
                title="Hapus Bab dari Studio"
                message="Pelajaran ini akan dihapus dari daftar studio sementara. File JSON di direktori tidak akan terhapus."
                confirmText="Hapus Bab"
                confirmVariant="danger"
            />

            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold animate-in fade-in slide-in-from-bottom-5 text-white ${
                    toast.type === 'success' ? 'bg-emerald-600' : toast.type === 'warning' ? 'bg-amber-600' : 'bg-blue-600'
                }`}>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{toast.message}</span>
                </div>
            )}

            {/* ========================================================================= */}
            {/* 1. STATISTIK KONTEN STUDIO                                                */}
            {/* ========================================================================= */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Library className="w-5 h-5" />
                    </div>
                    <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Kitab</span>
                        <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100">{stats.totalBooks} Kitab</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Bab / Fasal</span>
                        <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100">{stats.total} Bab</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Lock className="w-5 h-5" />
                    </div>
                    <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Bab Pro (Berbayar)</span>
                        <span className="text-xl md:text-2xl font-black text-amber-600 dark:text-amber-400">{stats.premium} Bab</span>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Bab Gratis</span>
                        <span className="text-xl md:text-2xl font-black text-teal-600 dark:text-teal-400">{stats.free} Bab</span>
                    </div>
                </div>
            </div>

            {/* ========================================================================= */}
            {/* 2. TAB NAVIGATOR PILIHAN KITAB                                            */}
            {/* ========================================================================= */}
            <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-2 px-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Library className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Pilih Kitab untuk Dikelola:</span>
                    </span>
                    <div className="flex items-center gap-3">
                        {selectedBookSlug !== 'all' && (
                            <button
                                onClick={() => setSelectedBookSlug('all')}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                            >
                                Tampilkan Semua Kitab
                            </button>
                        )}
                        <button
                            onClick={() => {
                                const targetSlug = selectedBookSlug !== 'all' ? selectedBookSlug : (availableBooks[0]?.slug || 'matan-taqrib');
                                setManifestModal({ isOpen: true, bookSlug: targetSlug });
                            }}
                            className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-bold flex items-center gap-1"
                        >
                            <Settings2 className="w-3.5 h-3.5" />
                            <span>Kelola Manifest Kitab</span>
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {/* Tab Semua Kitab */}
                    <button
                        onClick={() => setSelectedBookSlug('all')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                            selectedBookSlug === 'all'
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300'
                        }`}
                    >
                        <span>Semua Kitab</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                            selectedBookSlug === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                        }`}>
                            {lessons.length}
                        </span>
                    </button>

                    {/* Tab Tiap Kitab */}
                    {booksWithCounts.map(book => {
                        const isActive = selectedBookSlug === book.slug;

                        return (
                            <button
                                key={book.slug}
                                onClick={() => setSelectedBookSlug(book.slug)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                                    isActive
                                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300'
                                }`}
                            >
                                <span className="truncate max-w-[180px]">{book.title}</span>
                                {book.titleArabic && (
                                    <span className="font-arabic text-sm opacity-80 hidden md:inline">
                                        ({book.titleArabic})
                                    </span>
                                )}
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                                }`}>
                                    {book.totalLessons}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ========================================================================= */}
            {/* 3. TOOLBAR PENCARIAN & AKSI UTAMA                                         */}
            {/* ========================================================================= */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                {/* Search Bar */}
                <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari judul bab, teks Arab, atau nama file..."
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                </div>

                {/* Filter & Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                    {/* Filter Status Pro / Gratis */}
                    <div className="flex items-center bg-slate-100 dark:bg-slate-700 p-1 rounded-xl text-xs font-semibold">
                        <button
                            onClick={() => setStatusFilter('all')}
                            className={`px-2.5 py-1 rounded-lg transition ${
                                statusFilter === 'all' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm font-bold' : 'text-slate-500 dark:text-slate-300'
                            }`}
                        >
                            Semua Status
                        </button>
                        <button
                            onClick={() => setStatusFilter('pro')}
                            className={`px-2.5 py-1 rounded-lg transition ${
                                statusFilter === 'pro' ? 'bg-white dark:bg-slate-600 text-amber-600 dark:text-amber-400 shadow-sm font-bold' : 'text-slate-500 dark:text-slate-300'
                            }`}
                        >
                            Pro
                        </button>
                        <button
                            onClick={() => setStatusFilter('free')}
                            className={`px-2.5 py-1 rounded-lg transition ${
                                statusFilter === 'free' ? 'bg-white dark:bg-slate-600 text-emerald-600 dark:text-emerald-400 shadow-sm font-bold' : 'text-slate-500 dark:text-slate-300'
                            }`}
                        >
                            Gratis
                        </button>
                    </div>

                    {/* Expand All Subchapters */}
                    {allGroupIds.length > 0 && (
                        <button
                            onClick={toggleExpandAll}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition"
                            title={isAllExpanded ? "Ciutkan Semua Sub-bab" : "Buka Semua Sub-bab"}
                        >
                            {isAllExpanded ? "Ciutkan Sub-bab" : "Buka Sub-bab"}
                        </button>
                    )}

                    
                    

                    {/* Edit Manifest Kitab */}
                    <button
                        onClick={() => {
                            const defaultBook = selectedBookSlug !== 'all' ? selectedBookSlug : (availableBooks[0]?.slug || 'matan-taqrib');
                            setManifestModal({ isOpen: true, bookSlug: defaultBook });
                        }}
                        className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm transition active:scale-95"
                        title="Buka Editor Manifest Kitab & Konfigurasi Coming Soon"
                    >
                        <Settings2 className="w-3.5 h-3.5" />
                        <span>Edit Manifest</span>
                    </button>

                    
                    {/* Backup Seluruh Kitab (JSON) */}
                    <button
                        onClick={async () => {
                            try {
                                setToast({ show: true, message: 'Menyiapkan berkas cadangan offline...', type: 'info' });
                                const res = await exportAllBooksBackup();
                                setToast({ show: true, message: `Berhasil mengunduh cadangan ${res.booksCount} kitab & ${res.chaptersCount} bab!`, type: 'success' });
                            } catch (err) {
                                setToast({ show: true, message: `Gagal backup: ${err.message}`, type: 'error' });
                            }
                            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                        }}
                        className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-800 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer"
                        title="Unduh seluruh data kitab dan bab dari Supabase ke berkas JSON offline"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Backup JSON</span>
                    </button>

                    {/* Import Excel */}
                    <div className="relative">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            onChange={handleImportExcel}
                            title="Import Materi dari Berkas Excel (.xlsx)"
                        />
                        <button className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm transition">
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Import Excel</span>
                        </button>
                    </div>

                    {/* Help Guide */}
                    <button
                        onClick={() => setIsHelpOpen(true)}
                        className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
                        title="Panduan Format Excel"
                    >
                        <HelpCircle className="w-4 h-4" />
                    </button>

                    {/* Tambah Bab Baru */}
                    <button
                        onClick={() => {
                            const defaultBook = selectedBookSlug !== 'all' ? selectedBookSlug : (availableBooks[0]?.slug || 'matan-taqrib');
                            onCreate({
                                title: "",
                                titleArabic: "",
                                bookSlug: defaultBook,
                                level: "Ibtida'i",
                                isPremium: false,
                                textData: [[]],
                                quizData: [],
                                fullTranslation: "",
                                reference: ""
                            });
                        }}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-md transition active:scale-95"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Bab Baru</span>
                    </button>
                </div>
            </div>

            {/* ========================================================================= */}
            {/* 4. DAFTAR BAB TERSTRUKTUR PER KITAB                                       */}
            {/* ========================================================================= */}
            <div className="space-y-6">
                {Object.keys(groupedByBook).length === 0 ? (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center text-slate-400 space-y-3">
                        <BookOpen className="w-10 h-10 mx-auto opacity-40 text-slate-400" />
                        <h4 className="font-bold text-base text-slate-700 dark:text-slate-200">Tidak ada bab yang ditemukan</h4>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            Coba ubah kata kunci pencarian atau ganti filter status di atas.
                        </p>
                    </div>
                ) : (
                    Object.entries(groupedByBook).map(([slug, { book, lessons: bookLessons }]) => {
                        let mainCounter = 0;
                        let currentGroup = null;
                        let subCounter = 0;

                        return (
                            <div 
                                key={slug}
                                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
                            >
                                {/* Header Seksi Kitab */}
                                <div className="bg-slate-50/80 dark:bg-slate-900/60 px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                                            📖
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                                                    {book.title || slug}
                                                </h3>
                                                <span className="text-[11px] font-mono bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                                                    {slug}
                                                </span>
                                            </div>
                                            {book.titleArabic && (
                                                <p className="font-arabic text-sm text-slate-500 dark:text-slate-400" dir="rtl">
                                                    {book.titleArabic}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Action Header Kitab */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setManifestModal({ isOpen: true, bookSlug: slug })}
                                            className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 transition"
                                            title="Edit Manifest & Pengaturan Kitab Ini"
                                        >
                                            <Settings2 className="w-3.5 h-3.5" />
                                            <span>Manifest</span>
                                        </button>
                                        <span className="text-xs font-semibold text-slate-400 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                                            {bookLessons.length} Bab Terdaftar
                                        </span>
                                        <button
                                            onClick={() => {
                                                onCreate({
                                                    title: "",
                                                    titleArabic: "",
                                                    bookSlug: slug,
                                                    level: "Ibtida'i",
                                                    isPremium: false,
                                                    textData: [[]],
                                                    quizData: [],
                                                    fullTranslation: "",
                                                    reference: ""
                                                });
                                            }}
                                            className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 rounded-lg transition"
                                            title={`Tambah Bab ke ${book.title}`}
                                        >
                                            <Plus className="w-3 h-3" />
                                            <span>Tambah Bab</span>
                                        </button>
                                    </div>
                                </div>

                                {/* List Bab di dalam Kitab */}
                                <div className="divide-y divide-slate-100 dark:divide-slate-700/60 p-2">
                                    {bookLessons.map((lesson) => {
                                        const isSubChapter = lesson.isSubChapter;
                                        const isParent = lesson.isParent;
                                        const groupId = lesson.groupId;
                                        const isExpanded = expandedGroups[groupId] || false;

                                        // Calculate Display Number
                                        let displayNumber = '';
                                        if (groupId) {
                                            if (currentGroup !== groupId) {
                                                currentGroup = groupId;
                                                mainCounter++;
                                                subCounter = 0;
                                                displayNumber = `${mainCounter}`;
                                            } else {
                                                subCounter++;
                                                displayNumber = `${mainCounter}.${subCounter}`;
                                            }
                                        } else {
                                            currentGroup = null;
                                            mainCounter++;
                                            displayNumber = `${mainCounter}`;
                                        }

                                        if (isSubChapter && !isExpanded) return null;

                                        return (
                                            <StructuredLessonItem
                                                key={lesson.id}
                                                lesson={lesson}
                                                displayNumber={displayNumber}
                                                isSubChapter={isSubChapter}
                                                isParent={isParent}
                                                isExpanded={isExpanded}
                                                onToggleGroup={(e) => toggleGroup(groupId, e)}
                                                onEdit={onEdit}
                                                onDownloadXLSX={handleDownloadXLSX}
                                                handleDeleteClick={handleDeleteClick}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <HelpImportExcel isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />

            
            {/* Modal Publikasi ke Supabase */}
            <PublishToSupabaseModal
                isOpen={publishModal.isOpen}
                onClose={() => setPublishModal({ isOpen: false, bookSlug: 'all' })}
                availableBooks={availableBooks}
                initialBookSlug={selectedBookSlug !== 'all' ? selectedBookSlug : 'all'}
                onPublished={(slug) => {
                    setToast({
                        show: true,
                        message: 'Seluruh naskah bab berhasil dipublikasikan ke Supabase!',
                        type: 'success'
                    });
                }}
            />

            <ManifestEditorModal
                isOpen={manifestModal.isOpen}
                initialBookSlug={manifestModal.bookSlug}
                availableBooks={availableBooks}
                onClose={() => setManifestModal({ isOpen: false, bookSlug: null })}
                onSaveManifest={onSaveManifest}
            />
        </div>
    );
};

const StructuredLessonItem = ({ 
    lesson, displayNumber, isSubChapter, isParent, isExpanded, 
    onToggleGroup, onEdit, onDownloadXLSX, handleDeleteClick 
}) => {
    let subChapterStyles = '';
    if (isSubChapter) {
        subChapterStyles = 'ml-6 pl-4 border-l-2 border-emerald-500/40 bg-slate-50/50 dark:bg-slate-800/40 rounded-r-xl';
    }

    return (
        <div
            className={`group flex items-center justify-between p-3 sm:p-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer rounded-xl relative ${subChapterStyles}`}
            onClick={() => onEdit(lesson.id)}
        >
            <div className="flex items-center space-x-3.5 flex-1 min-w-0">
                {/* Nomor Urut */}
                <div className="flex shrink-0 items-center justify-center min-w-8 h-8 px-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-black text-xs border border-emerald-500/20">
                    {displayNumber}
                </div>

                <div className="flex-1 min-w-0 pr-4">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {lesson.title || 'Bab Tanpa Judul'}
                        </h4>

                        {/* Status Badges */}
                        {lesson.isPremium ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                <Lock className="w-2.5 h-2.5" />
                                Pro
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Gratis
                            </span>
                        )}

                        {lesson.isMdx && (
                            <span className="text-[10px] bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 px-1.5 py-0.5 rounded font-mono font-bold">
                                MDX
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        {lesson.titleArabic && (
                            <span className="font-arabic text-sm text-slate-600 dark:text-slate-300 font-bold truncate max-w-[250px]" dir="rtl">
                                {lesson.titleArabic}
                            </span>
                        )}
                        <span className="font-mono text-[11px] text-slate-400 truncate max-w-[320px] hidden sm:inline">
                            {lesson.path}
                        </span>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                {isParent && (
                    <button
                        onClick={onToggleGroup}
                        className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-lg transition"
                        title={isExpanded ? "Ciutkan sub-bab" : "Buka sub-bab"}
                    >
                        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-emerald-600' : ''}`} />
                    </button>
                )}

                <button
                    onClick={() => onDownloadXLSX(lesson)}
                    className="p-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-transparent hover:border-emerald-300 rounded-xl transition flex items-center gap-1 text-xs font-semibold"
                    title="Unduh Berkas Excel (.xlsx) 3-Sheet"
                >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span className="hidden md:inline">XLSX</span>
                </button>

                <button
                    onClick={() => onEdit(lesson.id)}
                    className="p-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-transparent hover:border-blue-300 rounded-xl transition flex items-center gap-1 text-xs font-semibold"
                    title="Buka Editor Bab"
                >
                    <Edit3 className="w-4 h-4" />
                    <span className="hidden md:inline">Edit</span>
                </button>

                <button
                    onClick={() => handleDeleteClick(lesson.id)}
                    className="p-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 hover:text-rose-600 rounded-xl transition"
                    title="Hapus Bab"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

export default StudioDashboard;
