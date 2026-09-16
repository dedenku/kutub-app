import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown, FileSpreadsheet } from 'lucide-react';
import { copyToClipboard, downloadJSON, readExcel, readWorkbook, sheetToJson, removeHarakat, exportLessonToXLSX } from '../../utils/studioUtils';
import HelpImportExcel from '../../components/studio/HelpImportExcel';
import ConfirmationModal from '../../components/ui/ConfirmationModal';

const StudioDashboard = ({ lessons = [], lessonsMap = {}, onEdit, onCreate, onDelete }) => {
    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, lessonId: null });
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [expandedGroups, setExpandedGroups] = useState({});

    const toggleGroup = (groupId, e) => {
        if (e) e.stopPropagation();
        setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const allGroupIds = [...new Set(lessons.map(l => l.groupId).filter(Boolean))];
    const isAllExpanded = allGroupIds.length > 0 && allGroupIds.every(id => expandedGroups[id]);

    const displayNumbers = useMemo(() => {
        let mainNumber = 0;
        let currentGroup = null;
        let subNumber = 0;

        return lessons.map((lesson) => {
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
    }, [lessons]);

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
                reference: ""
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

                    // Empty row check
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
                    const simbolLogatRaw = row[2] || ""; // Col C (simbol_logat)
                    const pegonRaw = row[3] || "";      // Col D (pegon_id)
                    const irab = row[4] || "";          // Col E (irab)
                    const tasykilRaw = row[5] || "";    // Col F (tasykil_options)
                    const kamusRaw = row[6] || "";      // Col G (kamus)
                    const pegonSuRaw = row[7] || "";    // Col H (pegon_su)
                    const pegonJvRaw = row[8] || "";    // Col I (pegon_jv)

                    // Parse Simbol Logat: "utawi:top-right;iku:top-left"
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

                    // Parse Pegon Indonesia (Col D)
                    let pegon = undefined;
                    let pegon_id = undefined;
                    if (pegonRaw) {
                        const text = pegonRaw.toString().trim();
                        if (text) {
                            pegon = text;
                            pegon_id = text;
                        }
                    }

                    // Parse Pegon Sunda (Col H)
                    let pegon_su = undefined;
                    if (pegonSuRaw) {
                        const text = pegonSuRaw.toString().trim();
                        if (text) {
                            pegon_su = text;
                        }
                    }

                    // Parse Pegon Jawa (Col I)
                    let pegon_jv = undefined;
                    if (pegonJvRaw) {
                        const text = pegonJvRaw.toString().trim();
                        if (text) {
                            pegon_jv = text;
                        }
                    }

                    // Parse Tasykil Options: "opt1,opt2"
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

        // Ambil nama file asli dari lessonItem.path atau lessonItem.id
        // Contoh: lessonItem.path = "data/2-kitab-thaharah/2-1-pasal-samak.json" -> "2-1-pasal-samak.xlsx"
        let baseName = '';
        const sourcePath = lessonItem.path || lessonItem.id || '';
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
        const success = exportLessonToXLSX(fullLesson, fileName);
        if (success) {
            showToast(`Berhasil mengunduh ${fileName}`, "success");
        } else {
            showToast("Gagal mengunduh file Excel.", "error");
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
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
                <div className={`fixed bottom-4 right-4 z-50 px-4 py-2 rounded-lg text-white text-sm shadow-lg animate-fade-in ${toast.type === 'error' ? 'bg-red-500' :
                    toast.type === 'success' ? 'bg-green-500' :
                        toast.type === 'warning' ? 'bg-amber-500' : 'bg-teal-500'
                    }`}>
                    {toast.message}
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div className="flex items-center gap-3">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Daftar Bab Kitab</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Kelola dan susun bab pelajaran di sini.</p>
                    </div>
                    {allGroupIds.length > 0 && (
                        <button
                            onClick={toggleExpandAll}
                            className={`px-3 py-1.5 text-sm rounded-lg transition-colors border flex items-center gap-1 ${isAllExpanded ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-750'}`}
                        >
                            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isAllExpanded ? 'rotate-180' : ''}`} />
                            <span className="hidden sm:inline">{isAllExpanded ? 'Ciutkan Semua' : 'Rentangkan Semua'}</span>
                        </button>
                    )}
                </div>
                <div className="flex space-x-4 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    <div className="relative">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleImportExcel}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button
                            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold shadow transition"
                        >
                            <span>📤 Import Excel</span>
                        </button>
                    </div>

                    <button
                        onClick={() => setIsHelpOpen(true)}
                        className="p-2 bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 transition dark:bg-gray-700 dark:text-gray-300"
                        title="Panduan Format Excel"
                    >
                        ❓
                    </button>

                    <button
                        onClick={() => onCreate()}
                        className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold shadow transition"
                    >
                        <span>+ Tambah Baru</span>
                    </button>
                </div>
            </div>

            {/* Render Flattened Collapsible List */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-2 md:p-6 mb-8">
                <div className="flex flex-col space-y-1">
                    {lessons.map((lesson, index) => {
                        const isSubChapter = lesson.isSubChapter;
                        const isParent = lesson.isParent;
                        const groupId = lesson.groupId;
                        const isExpanded = expandedGroups[groupId] || false;

                        // Jika ini sub-bab tapi parent-nya tidak expanded, jangan render
                        if (isSubChapter && !isExpanded) return null;

                        return (
                            <LessonListItem
                                key={lesson.id}
                                lesson={lesson}
                                displayNumber={displayNumbers[index]}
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

            {lessons.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                    Belum ada pelajaran. Silakan tambahkan pelajaran baru.
                </div>
            )}

            <HelpImportExcel isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        </div>
    );
};

const LessonListItem = ({ lesson, displayNumber, isSubChapter, isParent, isExpanded, onToggleGroup, onEdit, onDownloadXLSX, handleDeleteClick }) => {
    let subChapterStyles = '';
    if (isSubChapter) {
        subChapterStyles = 'ml-8 pl-4 border-l-2 border-gray-200 dark:border-gray-700 w-[calc(100%-2rem)]';
    }

    return (
        <div
            className={`group flex items-center justify-between p-3 sm:p-4 bg-white dark:bg-gray-800 border-b last:border-0 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors cursor-pointer relative ${subChapterStyles}`}
            onClick={() => onEdit(lesson.id)}
        >
            <div className="flex items-center space-x-4 flex-1 min-w-0">
                <div className="flex shrink-0 items-center justify-center min-w-8 h-8 px-2 rounded-full bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 font-bold text-xs sm:text-sm">
                    {displayNumber}
                </div>
                <div className="flex-1 min-w-0 pr-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                        <h4 className="text-base font-semibold text-gray-800 dark:text-gray-100 truncate flex items-center gap-2">
                            <span>{lesson.title}</span>
                            {lesson.isMdx && (
                                <span className="text-[10px] bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 px-1.5 py-0.5 rounded font-mono font-bold">
                                    MDX
                                </span>
                            )}
                        </h4>
                        <h3 className="text-sm font-arabic text-gray-600 dark:text-gray-300 truncate" dir="rtl">{lesson.titleArabic}</h3>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                        <p className="text-xs text-gray-400 font-mono truncate hidden sm:block">
                            {lesson.path ? lesson.path.split('/').pop() : 'No file'}
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
                {isParent && (
                    <button
                        onClick={onToggleGroup}
                        className={`p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-transform duration-200 z-10 ${isExpanded ? 'rotate-180' : ''}`}
                    >
                        <ChevronDown size={20} />
                    </button>
                )}
                <span className="text-sm font-medium text-teal-600 dark:text-teal-500 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block mr-1">
                    Edit &rarr;
                </span>
                {!lesson.isMdx && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onDownloadXLSX) onDownloadXLSX(lesson);
                        }}
                        className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors z-10"
                        title="Unduh format Excel (.xlsx)"
                    >
                        <FileSpreadsheet size={16} />
                    </button>
                )}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(lesson.id);
                    }}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors z-10"
                    title="Hapus Pelajaran"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                </button>
            </div>
        </div>
    );
};

export default StudioDashboard;
