import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, FileSpreadsheet, Lock, CheckCircle2, BookOpen, Layers } from 'lucide-react';
import { copyToClipboard, downloadJSON, readWorkbook, sheetToJson, removeHarakat, exportLessonToXLSX } from '../../utils/studioUtils';
import HelpImportExcel from '../../components/studio/HelpImportExcel';
import ConfirmationModal from '../../components/ui/ConfirmationModal';

const StudioDashboard = ({ lessons = [], lessonsMap = {}, availableBooks = [], onEdit, onCreate, onDelete }) => {
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, lessonId: null });
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [expandedGroups, setExpandedGroups] = useState({});
    const [selectedBookSlug, setSelectedBookSlug] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Filter lessons based on selected book & search query
    const filteredLessons = useMemo(() => {
        return lessons.filter(l => {
            const matchesBook = selectedBookSlug === 'all' || l.bookSlug === selectedBookSlug;
            const matchesSearch = !searchQuery.trim() || 
                (l.title && l.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (l.titleArabic && l.titleArabic.includes(searchQuery));
            return matchesBook && matchesSearch;
        });
    }, [lessons, selectedBookSlug, searchQuery]);

    // Metric counts
    const stats = useMemo(() => {
        const targetList = selectedBookSlug === 'all' ? lessons : lessons.filter(l => l.bookSlug === selectedBookSlug);
        const total = targetList.length;
        const premium = targetList.filter(l => l.isPremium).length;
        const free = total - premium;
        return { total, premium, free };
    }, [lessons, selectedBookSlug]);

    const toggleGroup = (groupId, e) => {
        if (e) e.stopPropagation();
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const allGroupIds = [...new Set(filteredLessons.map(l => l.groupId).filter(Boolean))];
    const isAllExpanded = allGroupIds.length > 0 && allGroupIds.every(id => expandedGroups[id]);

    const displayNumbers = useMemo(() => {
        let mainNumber = 0;
        let currentGroup = null;
        let subNumber = 0;

        return filteredLessons.map((lesson) => {
            const groupId = lesson.groupId;

            if (groupId) {
                if (currentGroup !== groupId) {
                    currentGroup = groupId;
                    mainNumber++;
                    subNumber = 0;
                    return `${mainNumber}`;
                } else {
                    subNumber++;
                    return `${mainNumber}.${subNumber}`;
                }
            } else {
                currentGroup = null;
                mainNumber++;
                return `${mainNumber}`;
            }
        });
    }, [filteredLessons]);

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
            showToast("Pelajaran dihapus sementara.", "warning");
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
                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i];
                    const arabicText = (row && row.length > 0) ? (row[0] || "") : "";

                    if (!row || row.length === 0 || !String(arabicText).trim()) {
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

                    let arabic = arabicText;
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
                        isDecoratedTitle: isDecoratedTitle
                    });
                }
                if (currentParagraph.length > 0) textData.push(currentParagraph);
            }

            // 3. Parse Kuis Sheet
            const quizData = [];
            const kuisSheet = workbook.Sheets['Kuis'];
            if (kuisSheet) {
                const rows = sheetToJson(kuisSheet);
                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i];
                    if (!row || !row[0]) continue;

                    const question = row[0];
                    const context = row[1] || "";
                    const options = [row[2], row[3], row[4], row[5]].filter(o => o !== undefined && o !== "");
                    const correctAnswer = parseInt(row[6] || "0");
                    const explanation = row[7] || "";

                    quizData.push({
                        question,
                        context,
                        options,
                        correctAnswer,
                        explanation
                    });
                }
            }

            const newLesson = {
                title: lessonMetadata.title,
                titleArabic: lessonMetadata.titleArabic,
                fullTranslation: lessonMetadata.fullTranslation,
                reference: lessonMetadata.reference,
                isPremium: lessonMetadata.isPremium,
                bookSlug: lessonMetadata.bookSlug,
                textData: textData,
                quizData: quizData
            };

            onCreate(newLesson);
            showToast("Berhasil mengimpor pelajaran dari Excel!", "success");
        } catch (error) {
            console.error("Failed to import excel:", error);
            showToast("Gagal mengimpor file Excel: " + error.message, "error");
        }
    };

    const handleDownloadXLSX = (lessonItem) => {
        const fullLesson = lessonsMap[lessonItem.id];
        if (!fullLesson) {
            showToast("Data bab lengkap tidak ditemukan.", "error");
            return;
        }

        let baseName = '';
        const sourcePath = lessonItem.path || lessonItem.id;
        if (sourcePath) {
            const lastPart = sourcePath.split('/').pop();
            if (lastPart) {
                baseName = lastPart.replace(/\.json$/i, '').replace(/\.xlsx$/i, '');
            }
        }

        if (!baseName) {
            baseName = (lessonItem.title || 'pelajaran').toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-');
        }

        const fileName = `${baseName}.xlsx`;
        const success = exportLessonToXLSX({
            ...fullLesson,
            isPremium: lessonItem.isPremium,
            bookSlug: lessonItem.bookSlug
        }, fileName);

        if (success) {
            showToast(`Berhasil mengunduh ${fileName}`, "success");
        } else {
            showToast("Gagal mengunduh file Excel.", "error");
        }
    };

    return (
        <div className="max-w-7xl mx-auto">
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, lessonId: null })}
                onConfirm={confirmDelete}
                title="Hapus Pelajaran"
                message="Apakah Anda yakin ingin menghapus pelajaran ini? Tindakan ini tidak dapat dibatalkan."
                confirmText="Hapus"
                confirmVariant="danger"
            />

            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl text-white text-sm shadow-xl font-medium animate-fade-in ${
                    toast.type === 'error' ? 'bg-red-600' :
                    toast.type === 'success' ? 'bg-emerald-600' :
                    toast.type === 'warning' ? 'bg-amber-600' : 'bg-teal-600'
                }`}>
                    {toast.message}
                </div>
            )}

            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-6">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Kitab</p>
                    <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{availableBooks.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Bab</p>
                    <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{stats.total}</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Bab Gratis</p>
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    </div>
                    <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">{stats.free}</p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-200 dark:border-amber-800/60 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Bab Premium (Pro)</p>
                        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <p className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">{stats.premium}</p>
                </div>
            </div>

            {/* Book Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
                <button
                    onClick={() => setSelectedBookSlug('all')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                        selectedBookSlug === 'all'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                >
                    Semua Kitab ({lessons.length})
                </button>
                {availableBooks.map(book => {
                    const count = lessons.filter(l => l.bookSlug === book.slug).length;
                    return (
                        <button
                            key={book.slug}
                            onClick={() => setSelectedBookSlug(book.slug)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                                selectedBookSlug === book.slug
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            <span>{book.title}</span>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                selectedBookSlug === book.slug 
                                    ? 'bg-emerald-800 text-emerald-100' 
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                            }`}>
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Action Bar & Search */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <input
                        type="text"
                        placeholder="Cari judul bab..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />

                    {allGroupIds.length > 0 && (
                        <button
                            onClick={toggleExpandAll}
                            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors border flex items-center gap-1.5 ${
                                isAllExpanded 
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800' 
                                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                        >
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isAllExpanded ? 'rotate-180' : ''}`} />
                            <span>{isAllExpanded ? 'Ciutkan Semua' : 'Rentangkan Semua'}</span>
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <div className="relative">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleImportExcel}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button
                            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg font-semibold text-xs shadow-sm transition"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Import Excel</span>
                        </button>
                    </div>

                    <button
                        onClick={() => setIsHelpOpen(true)}
                        className="w-8 h-8 flex items-center justify-center bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold transition dark:bg-slate-700 dark:text-slate-200"
                        title="Panduan Format Excel"
                    >
                        ?
                    </button>

                    <button
                        onClick={() => onCreate()}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold text-xs shadow-sm transition"
                    >
                        <span>+ Tambah Bab Baru</span>
                    </button>
                </div>
            </div>

            {/* List Render */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-2 md:p-4 mb-8">
                <div className="flex flex-col space-y-1">
                    {filteredLessons.map((lesson, index) => {
                        const isSubChapter = lesson.isSubChapter;
                        const isParent = lesson.isParent;
                        const groupId = lesson.groupId;
                        const isExpanded = expandedGroups[groupId] || false;

                        if (isSubChapter && !isExpanded) return null;

                        return (
                            <LessonListItem
                                key={lesson.id}
                                lesson={lesson}
                                displayNumber={displayNumbers[index]}
                                isSubChapter={isSubChapter}
                                isParent={isParent}
                                isExpanded={isExpanded}
                                showBookTag={selectedBookSlug === 'all'}
                                onToggleGroup={(e) => toggleGroup(groupId, e)}
                                onEdit={onEdit}
                                onDownloadXLSX={handleDownloadXLSX}
                                handleDeleteClick={handleDeleteClick}
                            />
                        );
                    })}
                </div>

                {filteredLessons.length === 0 && (
                    <div className="text-center py-12 text-slate-400 text-sm">
                        Tidak ada bab yang sesuai dengan filter atau pencarian.
                    </div>
                )}
            </div>

            <HelpImportExcel isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        </div>
    );
};

const LessonListItem = ({ lesson, displayNumber, isSubChapter, isParent, isExpanded, showBookTag, onToggleGroup, onEdit, onDownloadXLSX, handleDeleteClick }) => {
    let subChapterStyles = '';
    if (isSubChapter) {
        subChapterStyles = 'ml-6 pl-4 border-l-2 border-slate-200 dark:border-slate-700 w-[calc(100%-1.5rem)]';
    }

    return (
        <div
            className={`group flex items-center justify-between p-3 sm:p-3.5 bg-white dark:bg-slate-800 border-b last:border-0 border-slate-100 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer rounded-lg relative ${subChapterStyles}`}
            onClick={() => onEdit(lesson.id)}
        >
            <div className="flex items-center space-x-3.5 flex-1 min-w-0">
                <div className="flex shrink-0 items-center justify-center min-w-7 h-7 px-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                    {displayNumber}
                </div>

                <div className="flex-1 min-w-0 pr-4">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <h4 className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {lesson.title}
                        </h4>

                        {/* Status Badges */}
                        {lesson.isPremium ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                <Lock className="w-2.5 h-2.5" />
                                Pro
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Gratis
                            </span>
                        )}

                        {showBookTag && lesson.bookTitle && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {lesson.bookTitle}
                            </span>
                        )}

                        {lesson.isMdx && (
                            <span className="text-[10px] bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 px-1.5 py-0.5 rounded font-mono font-bold">
                                MDX
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-400">
                        {lesson.titleArabic && (
                            <span className="font-arabic text-sm text-slate-600 dark:text-slate-300 truncate max-w-[200px]" dir="rtl">
                                {lesson.titleArabic}
                            </span>
                        )}
                        <span className="font-mono text-[11px] text-slate-400 truncate max-w-[250px] hidden sm:inline">
                            {lesson.path}
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                {isParent && (
                    <button
                        onClick={onToggleGroup}
                        className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 rounded-md transition"
                        title={isExpanded ? "Ciutkan sub-bab" : "Buka sub-bab"}
                    >
                        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-emerald-600' : ''}`} />
                    </button>
                )}

                <button
                    onClick={() => onDownloadXLSX(lesson)}
                    className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 rounded-md transition"
                    title="Unduh Excel (XLSX)"
                >
                    <FileSpreadsheet className="w-4 h-4" />
                </button>

                <button
                    onClick={() => handleDeleteClick(lesson.id)}
                    className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500 rounded-md transition"
                    title="Hapus Bab"
                >
                    ✕
                </button>
            </div>
        </div>
    );
};

export default StudioDashboard;
