import React, { useState, useEffect, useContext, useMemo } from 'react';
import { removeHarakat, copyToClipboard, downloadJSON, exportLessonToXLSX } from '../../utils/studioUtils';
import { convertDigitsToArabic } from '../../lib/utils';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import { 
  Lock, CheckCircle2, BookOpen, Save, Copy, Download, FileSpreadsheet, 
  ArrowLeft, Eye, X, BookMarked, Sparkles, HelpCircle, ChevronDown, ChevronUp,
  FileText, Layers, Check, LayoutGrid, Columns, Zap, Plus, Trash2, SlidersHorizontal
} from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import LessonContent from '../../components/learning/LessonContent';
import FullTranslation from '../../components/learning/FullTranslation';
import BottomSlider from '../../components/ui/BottomSlider';
import Quiz from '../../components/learning/Quiz';
import TasykilMode from '../../components/learning/TasykilMode';
import { getChapterCompleteness, getReadinessChecklist } from '../../utils/studioMetrics';
import { getParentCandidates } from '../../utils/chapterHierarchy';
import WordInspector from '../../components/studio/WordInspector';
import FlowingTextEditor from '../../components/studio/FlowingTextEditor';

const PRESET_LOGAT = [
  { label: 'م (Mubtada)', val: 'top-right:م' },
  { label: 'خ (Khabar)', val: 'bottom:خ' },
  { label: "ف (Fa'il)", val: 'top-left:ف' },
  { label: "ن (Naibul Fa'il)", val: 'top-left:ن' },
  { label: "مـ (Maf'ul)", val: 'bottom:مـ' },
  { label: 'حـ (Hal)', val: 'bottom:حـ' },
  { label: 'مضاف إليه', val: 'bottom:مضاف إليه' }
];

const StudioEditor = ({ initialData, lessonId, availableBooks = [], allLessons = [], onBack, onSave }) => {
    const { settings, updateSettings } = useContext(AppContext);

    const extractFileNumberFromPath = (path) => {
        if (!path) return '';
        const filename = path.split('/').pop().replace(/\.(json|xlsx|mdx)$/i, '');
        const match = filename.match(/^((?:\d+-)*\d+)/);
        return match ? match[1] : '';
    };

    const normalizeLessonData = (raw) => {
        const data = raw ? { ...raw } : {
            title: "",
            titleArabic: "",
            bookSlug: availableBooks[0]?.slug || "matan-taqrib",
            isPremium: false,
            textData: [],
            quizData: [],
            fullTranslation: "",
            reference: "",
            path: ""
        };

        if (!data.bookSlug) {
            data.bookSlug = availableBooks[0]?.slug || "matan-taqrib";
        }

        data.isPremium = Boolean(data.isPremium);
        data.requiresLogin = Boolean(data.requiresLogin || data.content_data?.requiresLogin);
        data.accessLevel = data.isPremium ? 'pro' : (data.requiresLogin ? 'login' : 'public');

        if (!Array.isArray(data.textData) && Array.isArray(data.content?.text)) {
            data.textData = data.content.text;
        } else if (!Array.isArray(data.textData)) {
            data.textData = [];
        }

        if (Array.isArray(data.textData)) {
            data.textData = data.textData.map(paragraph => {
                if (!Array.isArray(paragraph)) return paragraph;
                return paragraph.map(word => {
                    if (!word) return word;
                    const { nga_logat, ...cleanWord } = word;
                    if (!cleanWord.simbol_logat && Array.isArray(nga_logat)) {
                        cleanWord.simbol_logat = nga_logat;
                    }
                    return {
                        berharakat: cleanWord.berharakat || cleanWord.arab || cleanWord.arabic || '',
                        gundul: cleanWord.gundul || removeHarakat(cleanWord.berharakat || ''),
                        terjemahan: cleanWord.terjemahan || '',
                        simbol_logat: cleanWord.simbol_logat || cleanWord.simbolLogat || '',
                        pegon_id: cleanWord.pegon_id || cleanWord.pegon || '',
                        pegon_su: cleanWord.pegon_su || '',
                        pegon_jv: cleanWord.pegon_jv || '',
                        irab: cleanWord.irab || '',
                        kamus: cleanWord.kamus || '',
                        tasykil: cleanWord.tasykil || '',
                        tasykil_options: cleanWord.tasykil_options || '',
                        isTitle: Boolean(cleanWord.isTitle),
                        isDecoratedTitle: Boolean(cleanWord.isDecoratedTitle),
                        isNewLine: Boolean(cleanWord.isNewLine),
                        isShatrDivider: Boolean(cleanWord.isShatrDivider),
                        isBaitDivider: Boolean(cleanWord.isBaitDivider)
                    };
                });
            });
        }

        return data;
    };

    const [lessonData, setLessonData] = useState(() => normalizeLessonData(initialData));
    const [fullTextRaw, setFullTextRaw] = useState('');
    const [activeTab, setActiveTab] = useState('text'); // 'text' | 'metadata' | 'quiz'
    const [editorViewMode, setEditorViewMode] = useState('inspector'); // 'inspector' | 'table'
    const [isSplitPreview, setIsSplitPreview] = useState(false);
    const [selectedWordLoc, setSelectedWordLoc] = useState({ pIndex: 0, wIndex: 0 });

    const [isChecklistOpen, setIsChecklistOpen] = useState(false);
    const [isMoreActionsOpen, setIsMoreActionsOpen] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [showAdvancedMeta, setShowAdvancedMeta] = useState(false);

    const [pegonDisplayTab, setPegonDisplayTab] = useState('id'); // 'id' | 'su' | 'jv'
    const [expandedWords, setExpandedWords] = useState({});
    const [toastMessage, setToastMessage] = useState('');
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewSubTab, setPreviewSubTab] = useState('text'); // 'text' | 'translation' | 'quiz' | 'tasykil'
    const [previewSliderState, setPreviewSliderState] = useState({
        isOpen: false,
        title: '',
        content: null,
        kamus: null,
        terjemahan: null,
        wordData: null,
        bookTitle: '',
        bookSlug: '',
        chapterTitle: '',
        chapterArabic: '',
        chapterId: ''
    });

    const currentBook = useMemo(() => {
        return availableBooks.find(b => b.slug === lessonData.bookSlug) || availableBooks[0] || null;
    }, [availableBooks, lessonData.bookSlug]);

    // Compute readiness and completeness metrics
    const completeness = useMemo(() => getChapterCompleteness(lessonData), [lessonData]);
    const readiness = useMemo(() => getReadinessChecklist(lessonData), [lessonData]);

    // Kandidat Bab Induk untuk dropdown hierarki
    const parentCandidates = useMemo(() => {
        return getParentCandidates(allLessons, lessonId, lessonData.bookSlug);
    }, [allLessons, lessonId, lessonData.bookSlug]);

    const handleSetHierarchy = (type) => {
        setLessonData(prev => {
            if (type === 'standalone') {
                return {
                    ...prev,
                    isParent: false,
                    isSubChapter: false,
                    groupId: null
                };
            } else if (type === 'parent') {
                const gId = prev.groupId || prev.chapterSlug || (prev.id ? String(prev.id).split('/').pop() : 'group-' + Date.now());
                return {
                    ...prev,
                    isParent: true,
                    isSubChapter: false,
                    groupId: gId
                };
            } else if (type === 'subchapter') {
                const defaultParent = parentCandidates && parentCandidates.length > 0 ? parentCandidates[0] : null;
                const parentGroupId = defaultParent ? (defaultParent.groupId || defaultParent.chapterSlug || defaultParent.id) : (prev.groupId || 'group-' + Date.now());
                return {
                    ...prev,
                    isParent: false,
                    isSubChapter: true,
                    groupId: parentGroupId
                };
            }
            return prev;
        });
        setHasUnsavedChanges(true);
    };

    // Flat words list for index calculation & navigation
    const flatWordsList = useMemo(() => {
        const list = [];
        (lessonData.textData || []).forEach((p, pIdx) => {
            if (Array.isArray(p)) {
                p.forEach((w, wIdx) => {
                    list.push({ pIndex: pIdx, wIndex: wIdx, word: w });
                });
            }
        });
        return list;
    }, [lessonData.textData]);

    const currentSelectedWord = useMemo(() => {
        return lessonData.textData?.[selectedWordLoc.pIndex]?.[selectedWordLoc.wIndex] || null;
    }, [lessonData.textData, selectedWordLoc]);

    const currentWordFlatIndex = useMemo(() => {
        return flatWordsList.findIndex(item => 
            item.pIndex === selectedWordLoc.pIndex && item.wIndex === selectedWordLoc.wIndex
        );
    }, [flatWordsList, selectedWordLoc]);

    // Keyboard shortcut Ctrl+S / Cmd+S
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                handleSave();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lessonData]);

    // Beforeunload warning
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges]);

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 3000);
    };

    const handleChange = (field, value) => {
        setLessonData(prev => ({ ...prev, [field]: value }));
        setHasUnsavedChanges(true);
    };

    const handleWordChange = (pIndex, wIndex, field, value) => {
        setLessonData(prev => {
            const nextText = JSON.parse(JSON.stringify(prev.textData || []));
            if (!nextText[pIndex]) nextText[pIndex] = [];
            if (!nextText[pIndex][wIndex]) return prev;

            nextText[pIndex][wIndex][field] = value;
            return { ...prev, textData: nextText };
        });
        setHasUnsavedChanges(true);
    };

    const handleBatchUpdateSameWords = (gundulText, targetField, value) => {
        if (!gundulText || !value) return;
        let count = 0;
        setLessonData(prev => {
            const nextText = JSON.parse(JSON.stringify(prev.textData || []));
            nextText.forEach(p => {
                p.forEach(w => {
                    if (w.gundul === gundulText) {
                        w[targetField] = value;
                        count++;
                    }
                });
            });
            return { ...prev, textData: nextText };
        });
        setHasUnsavedChanges(true);
        showToast(`Berhasil menerapkan ke ${count} kata serupa "${gundulText}"!`);
    };

    // Navigation between words
    const handleNavigateWord = (direction) => {
        const newIdx = currentWordFlatIndex + direction;
        if (newIdx >= 0 && newIdx < flatWordsList.length) {
            const target = flatWordsList[newIdx];
            setSelectedWordLoc({ pIndex: target.pIndex, wIndex: target.wIndex });
        }
    };

    const handleJumpNextEmpty = () => {
        const nextEmpty = flatWordsList.find((item, idx) => 
            idx > currentWordFlatIndex && (!item.word.terjemahan || !item.word.terjemahan.trim())
        ) || flatWordsList.find(item => !item.word.terjemahan || !item.word.terjemahan.trim());

        if (nextEmpty) {
            setSelectedWordLoc({ pIndex: nextEmpty.pIndex, wIndex: nextEmpty.wIndex });
            showToast(`Lompat ke kata kosong: ${nextEmpty.word.berharakat || nextEmpty.word.gundul}`);
        } else {
            showToast('Semua kata sudah memiliki terjemahan! 🎉');
        }
    };

    const handleInsertWord = (pIndex, wIndex) => {
        setLessonData(prev => {
            const nextText = JSON.parse(JSON.stringify(prev.textData || []));
            if (!nextText[pIndex]) nextText[pIndex] = [];
            const newWord = {
                berharakat: "",
                gundul: "",
                terjemahan: "",
                simbol_logat: "",
                pegon_id: "",
                pegon_su: "",
                pegon_jv: "",
                irab: "",
                kamus: "",
                tasykil: "",
                tasykil_options: ""
            };
            nextText[pIndex].splice(wIndex, 0, newWord);
            return { ...prev, textData: nextText };
        });
        setSelectedWordLoc({ pIndex, wIndex });
        setHasUnsavedChanges(true);
    };

    const handleDeleteWord = (pIndex, wIndex) => {
        setLessonData(prev => {
            const nextText = JSON.parse(JSON.stringify(prev.textData || []));
            if (nextText[pIndex]) {
                nextText[pIndex].splice(wIndex, 1);
            }
            return { ...prev, textData: nextText };
        });
        setHasUnsavedChanges(true);
    };

    const handleAddParagraph = () => {
        setLessonData(prev => ({
            ...prev,
            textData: [...(prev.textData || []), [{ berharakat: "", gundul: "", terjemahan: "" }]]
        }));
        setHasUnsavedChanges(true);
    };

    const handleDeleteParagraph = (pIndex) => {
        setLessonData(prev => ({
            ...prev,
            textData: prev.textData.filter((_, idx) => idx !== pIndex)
        }));
        setHasUnsavedChanges(true);
    };

    const handleProcessRawText = () => {
        if (!fullTextRaw.trim()) return;

        const paragraphs = fullTextRaw.split(/\n\s*\n/);
        const newTextData = paragraphs.map(p => {
            const rawWords = p.trim().split(/\s+/);
            return rawWords.filter(Boolean).map(w => ({
                berharakat: w,
                gundul: removeHarakat(w),
                terjemahan: "",
                simbol_logat: "",
                pegon_id: "",
                pegon_su: "",
                pegon_jv: "",
                irab: "",
                kamus: "",
                tasykil: "",
                tasykil_options: ""
            }));
        });

        setLessonData(prev => ({
            ...prev,
            textData: [...(prev.textData || []), ...newTextData]
        }));
        setFullTextRaw('');
        setHasUnsavedChanges(true);
        showToast('Teks Arab berhasil diparsing menjadi kata & paragraf!');
    };

    const handleSave = () => {
        if (!lessonData.title?.trim()) {
            alert("Harap isi Judul Latin bab!");
            setActiveTab('metadata');
            return;
        }

        const isPrem = lessonData.accessLevel === 'pro' || Boolean(lessonData.isPremium);
        const reqLog = isPrem || lessonData.accessLevel === 'login' || Boolean(lessonData.requiresLogin);

        const payload = {
            ...lessonData,
            chapterSlug: lessonId ? lessonId.split('/').pop() : undefined,
            bookSlug: lessonData.bookSlug || 'matan-taqrib',
            title: lessonData.title,
            titleArabic: lessonData.titleArabic,
            isPremium: isPrem,
            requiresLogin: reqLog,
            accessLevel: isPrem ? 'pro' : (reqLog ? 'login' : 'public'),
            isParent: Boolean(lessonData.isParent),
            isSubChapter: Boolean(lessonData.isSubChapter),
            groupId: lessonData.groupId || null,
            fullTranslation: lessonData.fullTranslation || '',
            reference: lessonData.reference || '',
            textData: lessonData.textData || [],
            quizData: lessonData.quizData || []
        };

        setHasUnsavedChanges(false);
        onSave(lessonId, payload);
    };

    // Quiz helpers
    const handleAddQuiz = () => {
        const newQuestion = {
            id: `q-${Date.now()}`,
            question: "",
            options: ["", "", "", ""],
            correctAnswer: 0,
            explanation: ""
        };
        setLessonData(prev => ({
            ...prev,
            quizData: [...(prev.quizData || []), newQuestion]
        }));
        setHasUnsavedChanges(true);
    };

    const handleUpdateQuiz = (qIdx, field, value) => {
        setLessonData(prev => {
            const nextQuiz = JSON.parse(JSON.stringify(prev.quizData || []));
            nextQuiz[qIdx][field] = value;
            return { ...prev, quizData: nextQuiz };
        });
        setHasUnsavedChanges(true);
    };

    const handleDeleteQuiz = (qIdx) => {
        setLessonData(prev => ({
            ...prev,
            quizData: prev.quizData.filter((_, idx) => idx !== qIdx)
        }));
        setHasUnsavedChanges(true);
    };

    return (
        <div className="space-y-6">
            {/* Toast Notification */}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 text-xs font-bold shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* ========================================================================= */}
            {/* STICKY TOPBAR DENGAN CHECKLIST KESIAPAN & PINTASAN CTRL+S                 */}
            {/* ========================================================================= */}
            <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border py-3 px-4 -mx-4 md:-mx-8 mb-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        onClick={onBack}
                        className="p-2 bg-muted hover:bg-muted/80 text-foreground rounded-xl transition shrink-0 cursor-pointer"
                        title="Kembali ke Daftar Bab / Pasal"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h2 className="text-sm sm:text-base font-bold text-foreground truncate max-w-xs sm:max-w-md">
                                {lessonData.title || (lessonId ? 'Edit Bab' : 'Tambah Bab Baru')}
                            </h2>
                            {hasUnsavedChanges ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                    • Ada Perubahan
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    ✓ Tersimpan
                                </span>
                            )}
                        </div>
                        {lessonData.titleArabic && (
                            <p className="font-arabic text-xs text-primary/80 truncate">{lessonData.titleArabic}</p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* Checklist Kesiapan */}
                    <div className="relative">
                        <button
                            onClick={() => setIsChecklistOpen(!isChecklistOpen)}
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                readiness.every(r => r.ok || r.optional)
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                    : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                            }`}
                            title="Buka Checklist Kesiapan Terbit Bab"
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Kesiapan</span>
                            <span className="text-[10px] bg-background/80 px-1.5 py-0.5 rounded-md font-bold">
                                {readiness.filter(r => r.ok).length}/{readiness.length}
                            </span>
                        </button>

                        {isChecklistOpen && (
                            <div className="absolute right-0 mt-2 w-72 rounded-3xl bg-card border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
                                <div className="flex items-center justify-between pb-2 border-b border-border">
                                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <CheckCircle2 className="w-4 h-4 text-primary" />
                                        <span>Checklist Terbit</span>
                                    </h4>
                                    <button onClick={() => setIsChecklistOpen(false)} className="text-muted-foreground hover:text-foreground text-xs cursor-pointer">
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                                <div className="space-y-2">
                                    {readiness.map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs">
                                            <span className={item.ok ? 'text-foreground font-medium' : 'text-muted-foreground'}>
                                                {item.label}
                                            </span>
                                            {item.ok ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-600 font-bold shrink-0" />
                                            ) : (
                                                <span className="text-[10px] text-amber-600 font-bold shrink-0">Belum</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Split View Toggle (Desktop Only) */}
                    <button
                        onClick={() => setIsSplitPreview(!isSplitPreview)}
                        className={`hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            isSplitPreview
                                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                        }`}
                        title="Buka Pratinjau Berdampingan (Side-by-Side)"
                    >
                        <Columns className="w-3.5 h-3.5" />
                        <span>Split View</span>
                    </button>

                    {/* Modal Preview Button */}
                    <button
                        onClick={() => setIsPreviewOpen(true)}
                        className="flex items-center gap-1.5 bg-muted hover:bg-muted/80 text-foreground border border-border px-3.5 py-2 rounded-xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                        title="Lihat Pratinjau Tampilan Pembaca Penuh"
                    >
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span className="hidden sm:inline">Preview</span>
                    </button>

                    {/* Tombol Simpan Utama (Ctrl + S) */}
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                        title="Simpan Perubahan ke Supabase (Ctrl + S)"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan</span>
                        <kbd className="hidden md:inline-block text-[9px] bg-emerald-800/60 px-1.5 py-0.5 rounded-md font-mono">
                            Ctrl+S
                        </kbd>
                    </button>
                </div>
            </header>

            {/* ========================================================================= */}
            {/* TABS UTAMA EDITOR: TEKS & LOGAT | INFORMASI BAB | SOAL KUIS               */}
            {/* ========================================================================= */}
            <div className="flex border-b border-border mb-6 gap-2">
                {[
                    { id: 'text', label: '📖 Naskah & Makna Gandul', badge: `${completeness.totalWords} Kata` },
                    { id: 'metadata', label: '⚙️ Informasi & Akses', badge: lessonData.isPremium ? 'PRO' : (lessonData.requiresLogin ? 'LOGIN' : 'GRATIS') },
                    { id: 'quiz', label: '🎯 Soal & Kuis', badge: `${lessonData.quizData?.length || 0} Soal` }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                            activeTab === tab.id
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span>{tab.label}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                            activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                            {tab.badge}
                        </span>
                    </button>
                ))}
            </div>

            {/* ========================================================================= */}
            {/* KONTEN BERDAMPINGAN (SIDE-BY-SIDE ATAU SINGLE VIEW)                        */}
            {/* ========================================================================= */}
            <div className={isSplitPreview ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : ""}>
                {/* Panel Editor Kiri */}
                <div className="space-y-6">
                    {/* ---------------- TAB 1: NASKAH & MAKNA GANDUL ---------------- */}
                    {activeTab === 'text' && (
                        <div className="space-y-5">
                            {/* Toolbar Mode: Inspector vs Tabel */}
                            <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border">
                                <div className="flex items-center gap-1.5">
                                    <button
                                        onClick={() => setEditorViewMode('inspector')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                            editorViewMode === 'inspector'
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <BookOpen className="w-3.5 h-3.5" />
                                        <span>Mode Teks + Inspector</span>
                                    </button>

                                    <button
                                        onClick={() => setEditorViewMode('table')}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                            editorViewMode === 'table'
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <LayoutGrid className="w-3.5 h-3.5" />
                                        <span>Mode Tabel Cepat</span>
                                    </button>
                                </div>

                                <span className="text-[11px] text-muted-foreground font-medium">
                                    Total: <strong>{completeness.totalWords} kata</strong> • Terjemahan: <strong className="text-emerald-600">{completeness.translationPercent}%</strong>
                                </span>
                            </div>

                            {/* Input Teks Mentah (Jika Baru / Menambah Teks) */}
                            <div className="bg-card p-4 rounded-3xl border border-border space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-foreground flex items-center gap-1.5">
                                        <Sparkles className="w-4 h-4 text-primary" />
                                        <span>Input Teks Arab Mentah (Auto-Split Kata)</span>
                                    </span>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <textarea
                                        rows={2}
                                        value={fullTextRaw}
                                        onChange={(e) => setFullTextRaw(e.target.value)}
                                        placeholder="Tempel teks Arab di sini untuk dipecah otomatis per kata..."
                                        className="w-full px-3 py-2 text-right font-arabic text-base bg-background border border-border rounded-2xl text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                                        dir="rtl"
                                    />
                                    <button
                                        onClick={handleProcessRawText}
                                        disabled={!fullTextRaw.trim()}
                                        className="sm:w-36 px-4 py-2 bg-primary text-primary-foreground rounded-2xl font-bold text-xs hover:bg-primary/90 transition disabled:opacity-40 shrink-0 cursor-pointer"
                                    >
                                        Proses Teks
                                    </button>
                                </div>
                            </div>

                            {/* TAMPILAN MODE 1: FLOWING TEXT + INSPECTOR */}
                            {editorViewMode === 'inspector' && (
                                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                                    {/* Left: Interactive Arabic Text */}
                                    <div className="xl:col-span-7 space-y-4">
                                        <FlowingTextEditor
                                            textData={lessonData.textData || []}
                                            selectedWordLoc={selectedWordLoc}
                                            onSelectWord={(pIndex, wIndex) => setSelectedWordLoc({ pIndex, wIndex })}
                                            onInsertWord={handleInsertWord}
                                            onDeleteWord={handleDeleteWord}
                                            onAddParagraph={handleAddParagraph}
                                            onDeleteParagraph={handleDeleteParagraph}
                                        />
                                    </div>

                                    {/* Right: Sticky Inspector */}
                                    <div className={isSplitPreview ? "" : "xl:col-span-5"}>
                                        <WordInspector
                                            word={currentSelectedWord}
                                            pIndex={selectedWordLoc.pIndex}
                                            wIndex={selectedWordLoc.wIndex}
                                            totalWords={flatWordsList.length}
                                            wordIndexInChapter={currentWordFlatIndex}
                                            onWordChange={(field, val) => handleWordChange(selectedWordLoc.pIndex, selectedWordLoc.wIndex, field, val)}
                                            onNavigateNext={() => handleNavigateWord(1)}
                                            onNavigatePrev={() => handleNavigateWord(-1)}
                                            onJumpNextEmpty={handleJumpNextEmpty}
                                            onBatchApplySameWords={handleBatchUpdateSameWords}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* TAMPILAN MODE 2: TABEL SPREADSHEET LAMA */}
                            {editorViewMode === 'table' && (
                                <div className="space-y-4">
                                    {(lessonData.textData || []).map((paragraph, pIndex) => (
                                        <div key={pIndex} className="bg-card p-4 rounded-3xl border border-border space-y-3">
                                            <span className="text-xs font-bold text-muted-foreground block">Paragraf #{pIndex + 1}</span>
                                            <div className="space-y-2">
                                                {paragraph.map((word, wIndex) => (
                                                    <div key={wIndex} className="grid grid-cols-12 gap-2 items-center bg-muted/30 p-2 rounded-2xl border border-border">
                                                        <div className="col-span-3">
                                                            <input
                                                                className="w-full px-2 py-1 text-right font-arabic font-bold text-sm bg-background border border-border rounded-xl text-foreground"
                                                                value={word.berharakat || ''}
                                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'berharakat', e.target.value)}
                                                                dir="rtl"
                                                            />
                                                        </div>
                                                        <div className="col-span-3">
                                                            <input
                                                                className="w-full px-2 py-1 text-xs bg-background border border-border rounded-xl text-foreground"
                                                                placeholder="Terjemahan..."
                                                                value={word.terjemahan || ''}
                                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'terjemahan', e.target.value)}
                                                            />
                                                        </div>
                                                        <div className="col-span-3">
                                                            <input
                                                                className="w-full px-2 py-1 text-xs font-mono font-bold text-primary bg-background border border-border rounded-xl"
                                                                placeholder="Logat (top-right:م)..."
                                                                value={typeof word.simbol_logat === 'string' ? word.simbol_logat : ''}
                                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'simbol_logat', e.target.value)}
                                                            />
                                                        </div>
                                                        <div className="col-span-2">
                                                            <input
                                                                className="w-full px-2 py-1 text-xs bg-background border border-border rounded-xl text-foreground"
                                                                placeholder="Pegon..."
                                                                value={word.pegon_id || word.pegon || ''}
                                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'pegon_id', e.target.value)}
                                                            />
                                                        </div>
                                                        <div className="col-span-1 text-center">
                                                            <button
                                                                onClick={() => handleDeleteWord(pIndex, wIndex)}
                                                                className="text-muted-foreground hover:text-red-600 p-1 cursor-pointer"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ---------------- TAB 2: INFORMASI & STATUS AKSES ---------------- */}
                    {activeTab === 'metadata' && (
                        <div className="space-y-5">
                            {/* Card 1: Pengaturan Status Akses Bab */}
                            <div className="bg-card p-6 rounded-3xl border border-border space-y-4">
                                <div>
                                    <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                                        <Lock className="w-4 h-4 text-primary" />
                                        <span>Status Hak Akses Bab</span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Atur perizinan baca bagi pembaca umum, santri terdaftar, atau pelanggan Pro.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                                    {/* 1. Gratis Terbuka Bebas (Public) */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleChange('isPremium', false);
                                            handleChange('requiresLogin', false);
                                            handleChange('accessLevel', 'public');
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            !lessonData.isPremium && !lessonData.requiresLogin
                                                ? 'bg-emerald-500/10 border-emerald-500 ring-1 ring-emerald-500'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">🌐 Bebas Tanpa Login</span>
                                            {!lessonData.isPremium && !lessonData.requiresLogin && <Check className="w-4 h-4 text-emerald-600" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                            Bisa dibaca langsung oleh siapa saja sebagai sampel bebas tanpa perlu mendaftar/login.
                                        </p>
                                    </button>

                                    {/* 2. Gratis Wajib Login (Free Member) */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleChange('isPremium', false);
                                            handleChange('requiresLogin', true);
                                            handleChange('accessLevel', 'login');
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            !lessonData.isPremium && lessonData.requiresLogin
                                                ? 'bg-blue-500/10 border-blue-500 ring-1 ring-blue-500'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">🔑 Gratis (Wajib Login)</span>
                                            {!lessonData.isPremium && lessonData.requiresLogin && <Check className="w-4 h-4 text-blue-600" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                            Gratis tanpa biaya sewa, namun pembaca harus masuk akun (login) terlebih dahulu.
                                        </p>
                                    </button>

                                    {/* 3. Khusus Berbayar (Sorogan Pro) */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            handleChange('isPremium', true);
                                            handleChange('requiresLogin', true);
                                            handleChange('accessLevel', 'pro');
                                        }}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            lessonData.isPremium
                                                ? 'bg-amber-500/10 border-amber-500 ring-1 ring-amber-500'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">🔒 Khusus Pro (Berbayar)</span>
                                            {lessonData.isPremium && <Check className="w-4 h-4 text-amber-600" />}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                            Terkunci server-side. Hanya bisa dibaca oleh santri yang memiliki hak sewa/langganan aktif.
                                        </p>
                                    </button>
                                </div>
                            </div>

                            {/* Card 2: Pengaturan Tipe & Hierarki Bab */}
                            <div className="bg-card p-6 rounded-3xl border border-border space-y-4">
                                <div>
                                    <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                                        <Layers className="w-4 h-4 text-primary" />
                                        <span>Tipe & Hierarki Bab</span>
                                    </h4>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        Tentukan apakah bab ini berdiri sendiri, menjadi Kepala Bab (Induk), atau merupakan Sub-bab (Pasal).
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                                    {/* 1. Bab Utama Mandiri */}
                                    <button
                                        type="button"
                                        onClick={() => handleSetHierarchy('standalone')}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            !lessonData.isParent && !lessonData.isSubChapter
                                                ? 'bg-primary/10 border-primary ring-1 ring-primary'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="text-xs font-bold text-foreground mb-1">📄 Bab Mandiri</div>
                                        <div className="text-[11px] text-muted-foreground leading-relaxed">Bab utama tunggal tanpa sub-bab</div>
                                    </button>

                                    {/* 2. Kepala Bab (Induk) */}
                                    <button
                                        type="button"
                                        onClick={() => handleSetHierarchy('parent')}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            lessonData.isParent
                                                ? 'bg-indigo-500/10 border-indigo-500 ring-1 ring-indigo-500'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1">👑 Bab Induk</div>
                                        <div className="text-[11px] text-muted-foreground leading-relaxed">Kepala bab penampung pasal-pasal</div>
                                    </button>

                                    {/* 3. Sub-bab / Pasal */}
                                    <button
                                        type="button"
                                        onClick={() => handleSetHierarchy('subchapter')}
                                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                                            lessonData.isSubChapter
                                                ? 'bg-emerald-500/10 border-emerald-500 ring-1 ring-emerald-500'
                                                : 'bg-background border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1">↳ Sub-bab (Pasal)</div>
                                        <div className="text-[11px] text-muted-foreground leading-relaxed">Bagian/pasal di bawah bab induk</div>
                                    </button>
                                </div>

                                {/* Jika Sub-bab: Tampilkan Dropdown Pemilih Bab Induk */}
                                {lessonData.isSubChapter && (
                                    <div className="pt-2 animate-in fade-in space-y-2">
                                        <label className="block text-xs font-bold text-muted-foreground">
                                            Pilih Bab Induk Penaung
                                        </label>
                                        {parentCandidates.length === 0 ? (
                                            <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
                                                Belum ada bab induk yang terdaftar di kitab ini. Anda dapat tetap menyimpan ini sebagai sub-bab, atau jadikan salah satu bab sebelumnya sebagai "Bab Induk" terlebih dahulu.
                                            </p>
                                        ) : (
                                            <select
                                                value={lessonData.groupId || ''}
                                                onChange={(e) => handleChange('groupId', e.target.value)}
                                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
                                            >
                                                {parentCandidates.map((parent) => {
                                                    const parentId = parent.groupId || parent.chapterSlug || parent.id;
                                                    return (
                                                        <option key={parent.id} value={parentId}>
                                                            [{parent.displayNumber}] {parent.title} {parent.titleArabic ? `(${parent.titleArabic})` : ''}
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Card 3: Info Pokok & Naskah Bab */}
                            <div className="bg-card p-6 rounded-3xl border border-border space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                                            Pilih Kitab
                                        </label>
                                        <select
                                            value={lessonData.bookSlug}
                                            onChange={(e) => handleChange('bookSlug', e.target.value)}
                                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
                                        >
                                            {availableBooks.map(b => (
                                                <option key={b.slug} value={b.slug}>📖 {b.title}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                                            Judul Bab (Latin)
                                        </label>
                                        <input
                                            type="text"
                                            value={lessonData.title || ''}
                                            onChange={(e) => handleChange('title', e.target.value)}
                                            placeholder="Contoh: Pasal Menjelaskan Fardhu Wudhu"
                                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary font-medium"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-muted-foreground mb-1.5 text-right">
                                        Judul Bab (Arab)
                                    </label>
                                    <input
                                        type="text"
                                        value={lessonData.titleArabic || ''}
                                        onChange={(e) => handleChange('titleArabic', e.target.value)}
                                        placeholder="فَصْلٌ فِي فُرُوضِ الْوُضُوءِ"
                                        className="w-full px-3.5 py-2.5 text-right font-arabic font-bold text-base bg-background border border-border rounded-xl text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                                        dir="rtl"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                                        Terjemahan Lengkap Bab (Narasi Paragraf)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={lessonData.fullTranslation || ''}
                                        onChange={(e) => handleChange('fullTranslation', e.target.value)}
                                        placeholder="Terjemahan lengkap teks bab dalam satu atau beberapa alinea paragraf..."
                                        className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary leading-relaxed"
                                    />
                                </div>

                                {/* Panel Lipat: Pengaturan Lanjutan */}
                                <div className="pt-2 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={() => setShowAdvancedMeta(!showAdvancedMeta)}
                                        className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer py-1"
                                    >
                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                        <span>{showAdvancedMeta ? "Sembunyikan Pengaturan Lanjutan" : "Tampilkan Pengaturan Lanjutan"}</span>
                                    </button>

                                    {showAdvancedMeta && (
                                        <div className="pt-3 space-y-3 animate-in fade-in">
                                            <div>
                                                <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                                                    Referensi Kitab Asal / Catatan Kaki
                                                </label>
                                                <input
                                                    type="text"
                                                    value={lessonData.reference || ''}
                                                    onChange={(e) => handleChange('reference', e.target.value)}
                                                    placeholder="Contoh: Halaman 12, Cetakan Darul Kutub Ilmiyyah"
                                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ---------------- TAB 3: SOAL & KUIS ---------------- */}
                    {activeTab === 'quiz' && (
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <span>Latihan Soal Kuis Pemahaman</span>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                        {(lessonData.quizData || []).length} Soal
                                    </span>
                                </h3>

                                <button
                                    onClick={handleAddQuiz}
                                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-xs hover:bg-primary/90 transition cursor-pointer"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Tambah Soal</span>
                                </button>
                            </div>

                            {(lessonData.quizData || []).length === 0 ? (
                                <div className="p-8 text-center bg-card rounded-3xl border border-border space-y-2">
                                    <Sparkles className="w-8 h-8 mx-auto text-muted-foreground/40" />
                                    <p className="text-xs font-bold text-foreground">Belum ada soal kuis di bab ini</p>
                                    <p className="text-[11px] text-muted-foreground">Kuis membantu santri menguji pemahaman makna gandul dan i'rab.</p>
                                </div>
                            ) : (
                                (lessonData.quizData || []).map((q, qIdx) => (
                                    <div key={q.id || qIdx} className="bg-card p-5 rounded-3xl border border-border space-y-4">
                                        <div className="flex items-center justify-between pb-2 border-b border-border">
                                            <span className="font-bold text-xs text-primary">Soal #{qIdx + 1}</span>
                                            <button
                                                onClick={() => handleDeleteQuiz(qIdx)}
                                                className="p-1 text-muted-foreground hover:text-red-600 rounded-lg transition cursor-pointer"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                                                Pertanyaan Soal
                                            </label>
                                            <input
                                                type="text"
                                                value={q.question || ''}
                                                onChange={(e) => handleUpdateQuiz(qIdx, 'question', e.target.value)}
                                                placeholder="Contoh: Apa kedudukan i'rab kata 'الْحَمْدُ'?"
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground font-medium"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="block text-[11px] font-bold text-muted-foreground">
                                                Pilihan Jawaban (Klik radio untuk kunci jawaban benar):
                                            </label>
                                            {(q.options || ['', '', '', '']).map((opt, optIdx) => (
                                                <div key={optIdx} className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        name={`correct-${qIdx}`}
                                                        checked={q.correctAnswer === optIdx}
                                                        onChange={() => handleUpdateQuiz(qIdx, 'correctAnswer', optIdx)}
                                                        className="w-4 h-4 text-primary focus:ring-primary cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={opt || ''}
                                                        onChange={(e) => {
                                                            const nextOpts = [...(q.options || ['', '', '', ''])];
                                                            nextOpts[optIdx] = e.target.value;
                                                            handleUpdateQuiz(qIdx, 'options', nextOpts);
                                                        }}
                                                        placeholder={`Pilihan ${String.fromCharCode(65 + optIdx)}...`}
                                                        className={`flex-1 px-3 py-1.5 bg-background border rounded-xl text-xs text-foreground ${
                                                            q.correctAnswer === optIdx ? 'border-primary ring-1 ring-primary font-bold' : 'border-border'
                                                        }`}
                                                    />
                                                </div>
                                            ))}
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                                                Penjelasan / Pembahasan Jawaban
                                            </label>
                                            <input
                                                type="text"
                                                value={q.explanation || ''}
                                                onChange={(e) => handleUpdateQuiz(qIdx, 'explanation', e.target.value)}
                                                placeholder="Penjelasan ringkas kenapa jawaban ini benar..."
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-muted-foreground"
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>

                {/* Panel Live Preview Kanan (Split Screen Desktop) */}
                {isSplitPreview && (
                    <div className="hidden lg:block sticky top-20 max-h-[85vh] overflow-y-auto bg-card rounded-3xl border border-border p-5 shadow-xl scrollbar-thin">
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
                            <div className="flex items-center gap-2">
                                <Eye className="w-4 h-4 text-primary" />
                                <span className="text-xs font-bold text-foreground">Live Santri Reader Preview</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">
                                    Real-time Sync
                                </span>
                            </div>
                        </div>

                        {/* Sub-tab Simulator Pratinjau */}
                        <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl mb-4 border border-border">
                            <button
                                onClick={() => setPreviewSubTab('text')}
                                className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition ${
                                    previewSubTab === 'text'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Naskah Arab
                            </button>
                            {lessonData.fullTranslation && (
                                <button
                                    onClick={() => setPreviewSubTab('translation')}
                                    className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition ${
                                        previewSubTab === 'translation'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Terjemah
                                </button>
                            )}
                            {Array.isArray(lessonData.quizData) && lessonData.quizData.length > 0 && (
                                <button
                                    onClick={() => setPreviewSubTab('quiz')}
                                    className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition ${
                                        previewSubTab === 'quiz'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Kuis ({lessonData.quizData.length})
                                </button>
                            )}
                            <button
                                onClick={() => setPreviewSubTab('tasykil')}
                                className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition ${
                                    previewSubTab === 'tasykil'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Latihan Tasykil
                            </button>
                        </div>

                        {/* Interactive Reader View */}
                        <div className="space-y-4">
                            {previewSubTab === 'text' && (
                                <div className="space-y-4">
                                    <div className="text-center space-y-1 pb-3 border-b border-border/60">
                                        <h3 className="text-base font-bold text-foreground">{lessonData.title || 'Judul Bab'}</h3>
                                        {lessonData.titleArabic && (
                                            <p className="font-arabic text-xl text-primary font-medium">{lessonData.titleArabic}</p>
                                        )}
                                    </div>

                                    <LessonContent
                                        lessonData={lessonData}
                                        bookData={{ title: currentBook?.title, slug: currentBook?.slug }}
                                        setSliderState={setPreviewSliderState}
                                        showFullTranslation={false}
                                    />
                                </div>
                            )}

                            {previewSubTab === 'translation' && lessonData.fullTranslation && (
                                <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-2">
                                    <h4 className="text-xs font-bold text-primary">Terjemahan Lengkap</h4>
                                    <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-line">
                                        {lessonData.fullTranslation}
                                    </p>
                                </div>
                            )}

                            {previewSubTab === 'quiz' && (
                                <div className="rounded-2xl border border-border overflow-hidden">
                                    <Quiz
                                        lessonData={lessonData}
                                        lessonId={lessonId}
                                        onFinishQuiz={() => setPreviewSubTab('text')}
                                    />
                                </div>
                            )}

                            {previewSubTab === 'tasykil' && (
                                <div className="rounded-2xl border border-border overflow-hidden">
                                    <TasykilMode
                                        lessonData={lessonData}
                                        setSliderState={setPreviewSliderState}
                                        onExit={() => setPreviewSubTab('text')}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Pratinjau Pembaca Penuh */}
            {isPreviewOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-background text-foreground border border-border max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 rounded-3xl shadow-2xl space-y-5">
                        <div className="flex items-center justify-between pb-3 border-b border-border">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-foreground">{lessonData.title || 'Judul Bab'}</h3>
                                {lessonData.titleArabic && (
                                    <p className="font-arabic text-lg sm:text-xl text-primary">{lessonData.titleArabic}</p>
                                )}
                            </div>
                            <button
                                onClick={() => { setIsPreviewOpen(false); setPreviewSubTab('text'); }}
                                className="p-2 text-muted-foreground hover:text-foreground rounded-xl transition cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Sub-tab Simulator Pratinjau Modal */}
                        <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border">
                            <button
                                onClick={() => setPreviewSubTab('text')}
                                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                                    previewSubTab === 'text'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Naskah Arab
                            </button>
                            {lessonData.fullTranslation && (
                                <button
                                    onClick={() => setPreviewSubTab('translation')}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                                        previewSubTab === 'translation'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Terjemah
                                </button>
                            )}
                            {Array.isArray(lessonData.quizData) && lessonData.quizData.length > 0 && (
                                <button
                                    onClick={() => setPreviewSubTab('quiz')}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                                        previewSubTab === 'quiz'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Kuis ({lessonData.quizData.length})
                                </button>
                            )}
                            <button
                                onClick={() => setPreviewSubTab('tasykil')}
                                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                                    previewSubTab === 'tasykil'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Latihan Tasykil
                            </button>
                        </div>

                        {previewSubTab === 'text' && (
                            <div className="space-y-4">
                                <LessonContent
                                    lessonData={lessonData}
                                    bookData={{ title: currentBook?.title, slug: currentBook?.slug }}
                                    setSliderState={setPreviewSliderState}
                                    showFullTranslation={false}
                                />
                            </div>
                        )}

                        {previewSubTab === 'translation' && lessonData.fullTranslation && (
                            <div className="p-4 sm:p-6 rounded-2xl bg-muted/30 border border-border space-y-2">
                                <h4 className="text-xs font-bold text-primary">Terjemahan Lengkap</h4>
                                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                                    {lessonData.fullTranslation}
                                </p>
                            </div>
                        )}

                        {previewSubTab === 'quiz' && (
                            <div className="rounded-2xl border border-border overflow-hidden">
                                <Quiz
                                    lessonData={lessonData}
                                    lessonId={lessonId}
                                    onFinishQuiz={() => setPreviewSubTab('text')}
                                />
                            </div>
                        )}

                        {previewSubTab === 'tasykil' && (
                            <div className="rounded-2xl border border-border overflow-hidden">
                                <TasykilMode
                                    lessonData={lessonData}
                                    setSliderState={setPreviewSliderState}
                                    onExit={() => setPreviewSubTab('text')}
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Bottom Slider for interactive explanation popups in Studio preview */}
            <BottomSlider
                sliderState={previewSliderState}
                setSliderState={setPreviewSliderState}
            />
        </div>
    );
};

export default StudioEditor;
