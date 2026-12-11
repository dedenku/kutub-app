import MdxStudioEditor from '../../components/studio/MdxStudioEditor';
import ReorderChaptersModal from '../../components/studio/ReorderChaptersModal';
import { updateChapterOrdersInSupabase, saveChapterToSupabase } from '../../utils/supabaseBookService';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
    Save,
    ArrowLeft,
    Eye,
    Columns,
    Sparkles,
    CheckCircle2,
    AlertTriangle,
    X,
    Undo2,
    Redo2,
    Layers,
    ShieldCheck,
    Unlock,
    UserCheck,
    Lock,
    BookOpen,
    FileText,
    Loader2,
    PanelBottom,
    PanelRight,
    ChevronLeft,
    ChevronRight,
    Search
} from 'lucide-react';
import FlowingTextEditor from '../../components/studio/FlowingTextEditor';
import WordInspector from '../../components/studio/WordInspector';
import ZenWordDock from '../../components/studio/ZenWordDock';
import FindReplaceBar from '../../components/studio/FindReplaceBar';
import { findMatchesInChapter, findMatchesInBook, applyReplacementToWord, applyReplacementsToTextData } from '../../utils/findReplaceUtils';
import LessonContent from '../../components/learning/LessonContent';
import Quiz from '../../components/learning/Quiz';
import FullTranslation from '../../components/learning/FullTranslation';
import FullTranslationStudioEditor from '../../components/studio/FullTranslationStudioEditor';
import TasykilMode from '../../components/learning/TasykilMode';
import BottomSlider from '../../components/ui/BottomSlider';
import { getChapterCompleteness, getReadinessChecklist } from '../../utils/studioMetrics';
import { getParentCandidates } from '../../utils/chapterHierarchy';
import { removeHarakat, parseInlineLogatToken } from '../../utils/studioUtils';

const MAX_HISTORY = 40;

const normalizeLesson = (raw) => {
    if (!raw) return null;
    const data = { ...raw };

    // Standardize textData as array of paragraphs
    if (!Array.isArray(data.textData)) {
        if (Array.isArray(data.flowingText?.paragraphs)) {
            data.textData = data.flowingText.paragraphs;
        } else if (Array.isArray(data.content?.text)) {
            data.textData = data.content.text;
        } else if (Array.isArray(data.content_data?.textData)) {
            data.textData = data.content_data.textData;
        } else if (Array.isArray(data.content_data?.text)) {
            data.textData = data.content_data.text;
        } else {
            data.textData = [];
        }
    }

    if (!Array.isArray(data.quizData)) {
        if (Array.isArray(data.quiz)) {
            data.quizData = data.quiz;
        } else if (Array.isArray(data.content?.quiz)) {
            data.quizData = data.content.quiz;
        } else if (Array.isArray(data.content_data?.quizData)) {
            data.quizData = data.content_data.quizData;
        } else {
            data.quizData = [];
        }
    }

    return data;
};

const StudioEditor = ({
    initialData,
    lessonId,
    availableBooks = [],
    allLessons = [],
    onBack,
    onSave,
    onNavigateChapter,
    onRefreshAllLessons
}) => {
    const location = useLocation();
    const [lessonData, setLessonData] = useState(() => normalizeLesson(initialData));
    const [activeTab, setActiveTab] = useState('editor');
    const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
    const [isUnsavedPromptOpen, setIsUnsavedPromptOpen] = useState(false);
    // target navigasi bab: null (back) atau objek lesson (navigasi bab)
    const [chapterNavTarget, setChapterNavTarget] = useState(null);
    const [chapterNavState, setChapterNavState] = useState(null);

    // Layout Inspector Kata: 'bottom' (Luas Selebar Layar) | 'side' (Panel Samping)
    const [inspectorLayout, setInspectorLayout] = useState(() => {
        return localStorage.getItem('studio_inspector_layout') || 'bottom';
    });

    const handleToggleInspectorLayout = () => {
        const next = inspectorLayout === 'bottom' ? 'side' : 'bottom';
        setInspectorLayout(next);
        localStorage.setItem('studio_inspector_layout', next);
    };

    const bookChaptersForReorder = useMemo(() => {
        return allLessons.filter(l => (l.bookSlug || '').trim().toLowerCase() === (lessonData.bookSlug || '').trim().toLowerCase());
    }, [allLessons, lessonData.bookSlug]);

    // Bab-bab dalam buku ini, diurutkan berdasarkan order/chapterIndex
    const sortedBookChapters = useMemo(() => {
        return [...bookChaptersForReorder].sort((a, b) => {
            const ao = a.order ?? a.chapterIndex ?? 0;
            const bo = b.order ?? b.chapterIndex ?? 0;
            return ao - bo;
        });
    }, [bookChaptersForReorder]);

    const currentChapterIdx = useMemo(() => {
        const currentId = lessonId || lessonData?.id || lessonData?.chapterSlug;
        return sortedBookChapters.findIndex(c =>
            (c.id || c.chapterSlug) === currentId || c.chapterSlug === lessonData?.chapterSlug
        );
    }, [sortedBookChapters, lessonId, lessonData?.id, lessonData?.chapterSlug]);

    const prevChapter = currentChapterIdx > 0 ? sortedBookChapters[currentChapterIdx - 1] : null;
    const nextChapter = currentChapterIdx >= 0 && currentChapterIdx < sortedBookChapters.length - 1
        ? sortedBookChapters[currentChapterIdx + 1]
        : null;

    // Navigasi ke bab lain: cek unsaved dulu
    const handleNavigateChapterRequest = (targetLesson, navState = null) => {
        if (saveStatus === 'unsaved') {
            setChapterNavTarget(targetLesson);
            setChapterNavState(navState);
            setIsUnsavedPromptOpen(true);
        } else {
            onNavigateChapter?.(targetLesson, navState);
        }
    };

    const parentCandidates = useMemo(() => {
        return getParentCandidates(allLessons, lessonId, lessonData.bookSlug);
    }, [allLessons, lessonId, lessonData.bookSlug]); // 'editor' | 'metadata' | 'quiz'
    const [selectedWordLoc, setSelectedWordLoc] = useState(null); // { pIndex, wIndex }
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'unsaved' | 'saving'
    const [rawArabicText, setRawArabicText] = useState('');

    // History Undo / Redo Stacks
    const [undoStack, setUndoStack] = useState([]);
    const [redoStack, setRedoStack] = useState([]);

    // Mode Pratinjau & Split View
    const [isSplitView, setIsSplitView] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewSubTab, setPreviewSubTab] = useState('text'); // 'text' | 'translation' | 'quiz' | 'tasykil'
    const [previewSliderState, setPreviewSliderState] = useState({ isOpen: false, data: null });

    // Preferensi Tampilan Editor Naskah WYSIWYG
    const [editorDisplayLang, setEditorDisplayLang] = useState(() => {
        try {
            return localStorage.getItem('sorogan_studio_display_lang') || 'indonesia';
        } catch (e) {
            return 'indonesia';
        }
    });
    const [editorShowLogat, setEditorShowLogat] = useState(() => {
        try {
            const saved = localStorage.getItem('sorogan_studio_show_logat');
            return saved !== null ? saved === 'true' : true;
        } catch (e) {
            return true;
        }
    });
    const [editorShowHarakat, setEditorShowHarakat] = useState(() => {
        try {
            const saved = localStorage.getItem('sorogan_studio_show_harakat');
            return saved !== null ? saved === 'true' : true;
        } catch (e) {
            return true;
        }
    });
    const [editorTranslationWrap, setEditorTranslationWrap] = useState(() => {
        try {
            return localStorage.getItem('sorogan_studio_trans_wrap') || 'wrap';
        } catch (e) {
            return 'wrap';
        }
    });

    const handleUpdateDisplayLang = (lang) => {
        setEditorDisplayLang(lang);
        setEditorLangHint(null); // reset hint saat user pilih manual
        try { localStorage.setItem('sorogan_studio_display_lang', lang); } catch (e) { }
    };
    const handleToggleShowLogat = () => {
        setEditorShowLogat(prev => {
            const next = !prev;
            try { localStorage.setItem('sorogan_studio_show_logat', String(next)); } catch (e) { }
            return next;
        });
    };
    const handleToggleShowHarakat = () => {
        setEditorShowHarakat(prev => {
            const next = !prev;
            try { localStorage.setItem('sorogan_studio_show_harakat', String(next)); } catch (e) { }
            return next;
        });
    };
    const handleToggleTranslationWrap = () => {
        setEditorTranslationWrap(prev => {
            const next = prev === 'wrap' ? 'truncate' : 'wrap';
            try { localStorage.setItem('sorogan_studio_trans_wrap', next); } catch (e) { }
            return next;
        });
    };

    const [editorArabicSize, setEditorArabicSize] = useState(() => {
        try {
            const val = parseInt(localStorage.getItem('sorogan_studio_arabic_size'), 10);
            return !isNaN(val) && val >= 18 && val <= 38 ? val : 24;
        } catch (e) {
            return 24;
        }
    });
    const [editorPegonSize, setEditorPegonSize] = useState(() => {
        try {
            const val = parseInt(localStorage.getItem('sorogan_studio_pegon_size'), 10);
            return !isNaN(val) && val >= 10 && val <= 20 ? val : 12;
        } catch (e) {
            return 12;
        }
    });

    const handleUpdateArabicSize = (size) => {
        setEditorArabicSize(size);
        try { localStorage.setItem('sorogan_studio_arabic_size', String(size)); } catch (e) { }
    };
    const handleUpdatePegonSize = (size) => {
        setEditorPegonSize(size);
        try { localStorage.setItem('sorogan_studio_pegon_size', String(size)); } catch (e) { }
    };

    // Lang hint: auto-sync editorDisplayLang saat field terjemah aktif di WordInspector
    const [editorLangHint, setEditorLangHint] = useState(null);
    const handleLangHint = (lang) => setEditorLangHint(lang);
    // Computed: gunakan hint jika ada, fallback ke pilihan manual
    const activeDisplayLang = editorLangHint || editorDisplayLang;

    // Sync when initialData changes from outside (e.g. user navigates to a new lesson)
    const activeLessonIdRef = useRef(lessonId);
    const hasLoadedInitialRef = useRef(Boolean(initialData));

    useEffect(() => {
        const isNewLesson = lessonId && lessonId !== activeLessonIdRef.current;
        const isLateInitialLoad = !hasLoadedInitialRef.current && Boolean(initialData);

        if (isNewLesson || isLateInitialLoad) {
            activeLessonIdRef.current = lessonId;
            if (initialData) {
                hasLoadedInitialRef.current = true;
                setLessonData(normalizeLesson(initialData));
                setSelectedWordLoc(null);
                setUndoStack([]);
                setRedoStack([]);
                setSaveStatus('saved');
            }
        }
    }, [initialData, lessonId]);

    // Save snapshot to history stack before mutating state
    const pushSnapshot = useCallback((dataToSave) => {
        if (!dataToSave) return;
        setUndoStack(prev => {
            const next = [...prev, JSON.parse(JSON.stringify(dataToSave))];
            if (next.length > MAX_HISTORY) next.shift();
            return next;
        });
        setRedoStack([]);
        setSaveStatus('unsaved');
    }, []);

    // Undo action
    const handleUndo = useCallback(() => {
        if (undoStack.length === 0) return;
        setUndoStack(prevUndo => {
            const newUndo = [...prevUndo];
            const previousState = newUndo.pop();
            setRedoStack(prevRedo => [...prevRedo, JSON.parse(JSON.stringify(lessonData))]);
            setLessonData(previousState);
            setSaveStatus('unsaved');
            return newUndo;
        });
    }, [undoStack, lessonData]);

    // Redo action
    const handleRedo = useCallback(() => {
        if (redoStack.length === 0) return;
        setRedoStack(prevRedo => {
            const newRedo = [...prevRedo];
            const nextState = newRedo.pop();
            setUndoStack(prevUndo => [...prevUndo, JSON.parse(JSON.stringify(lessonData))]);
            setLessonData(nextState);
            setSaveStatus('unsaved');
            return newRedo;
        });
    }, [redoStack, lessonData]);

    // State & Handlers Find & Replace
    const [isFindBarOpen, setIsFindBarOpen] = useState(false);
    const [findMode, setFindMode] = useState('find'); // 'find' | 'replace'
    const [searchQuery, setSearchQuery] = useState('');
    const [replaceQuery, setReplaceQuery] = useState('');
    const [findOptions, setFindOptions] = useState({
        targetField: ['all'],
        matchCase: false,
        wholeWord: false,
        ignoreHarakat: true,
        scope: 'chapter'
    });
    const [activeMatchIndex, setActiveMatchIndex] = useState(0);
    const [isReplacingBook, setIsReplacingBook] = useState(false);

    // Pulihkan state Find & Replace atau targetLoc jika diarahkan dari bab lain
    useEffect(() => {
        if (location?.state?.findBarState) {
            const { isOpen, searchQuery: sq, replaceQuery: rq, findOptions: fo, activeMatchIndex: ami } = location.state.findBarState;
            if (isOpen) setIsFindBarOpen(true);
            if (sq !== undefined) setSearchQuery(sq);
            if (rq !== undefined) setReplaceQuery(rq);
            if (fo) setFindOptions(fo);
            if (ami !== undefined) setActiveMatchIndex(ami);
        }
        if (location?.state?.targetLoc) {
            setSelectedWordLoc(location.state.targetLoc);
        }
        if (location?.state) {
            window.history.replaceState({}, document.title);
        }
    }, [location?.key]);

    // Hitung seluruh kecocokan (dalam bab aktif atau seluruh kitab)
    const searchMatches = useMemo(() => {
        if (!isFindBarOpen || !searchQuery || !searchQuery.trim()) return [];
        if (findOptions.scope === 'book' && sortedBookChapters && sortedBookChapters.length > 0) {
            return findMatchesInBook(
                sortedBookChapters,
                searchQuery,
                findOptions,
                lessonData?.chapterSlug,
                lessonData
            );
        }
        return findMatchesInChapter(lessonData?.textData, searchQuery, findOptions);
    }, [isFindBarOpen, lessonData, searchQuery, findOptions, sortedBookChapters]);

    // Sesuaikan activeMatchIndex jika hasil pencarian berubah
    useEffect(() => {
        if (activeMatchIndex >= searchMatches.length) {
            setActiveMatchIndex(searchMatches.length > 0 ? 0 : 0);
        }
    }, [searchMatches.length, activeMatchIndex]);

    // Sinkronisasi kata aktif dan auto-scroll ke layar (hanya jika match berada di bab aktif)
    useEffect(() => {
        if (isFindBarOpen && searchMatches.length > 0 && activeMatchIndex >= 0 && activeMatchIndex < searchMatches.length) {
            const activeMatch = searchMatches[activeMatchIndex];
            if (activeMatch && (activeMatch.isCurrentChapter || !activeMatch.chapterSlug || activeMatch.chapterSlug === lessonData?.chapterSlug)) {
                setSelectedWordLoc({ pIndex: activeMatch.pIndex, wIndex: activeMatch.wIndex });
                const timer = setTimeout(() => {
                    const el = document.querySelector(`[data-word-loc="${activeMatch.pIndex}-${activeMatch.wIndex}"]`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 60);
                return () => clearTimeout(timer);
            }
        }
    }, [isFindBarOpen, activeMatchIndex, searchMatches, lessonData?.chapterSlug]);

    const handleJumpToMatch = useCallback((idx, targetMatch) => {
        if (idx >= 0 && idx < searchMatches.length) {
            setActiveMatchIndex(idx);
            const match = targetMatch || searchMatches[idx];
            if (!match) return;

            // Jika match ini di bab yang sedang dibuka:
            if (!match.chapterSlug || match.chapterSlug === lessonData?.chapterSlug || match.isCurrentChapter) {
                setSelectedWordLoc({ pIndex: match.pIndex, wIndex: match.wIndex });
                return;
            }

            // Jika match ini di bab lain:
            const targetChapter = sortedBookChapters.find(c =>
                c.chapterSlug === match.chapterSlug ||
                c.id === match.chapterSlug ||
                (c.id && c.id.endsWith(`/${match.chapterSlug}`))
            );

            if (targetChapter) {
                handleNavigateChapterRequest(targetChapter, {
                    targetLoc: { pIndex: match.pIndex, wIndex: match.wIndex },
                    findBarState: {
                        isOpen: true,
                        searchQuery,
                        replaceQuery,
                        findOptions,
                        activeMatchIndex: idx
                    }
                });
            }
        }
    }, [searchMatches, lessonData?.chapterSlug, sortedBookChapters, handleNavigateChapterRequest, searchQuery, replaceQuery, findOptions]);

    const handleNavigateMatch = useCallback((direction) => {
        if (searchMatches.length === 0) return;
        let nextIdx;
        if (direction === 'next') {
            nextIdx = (activeMatchIndex + 1) % searchMatches.length;
        } else {
            nextIdx = (activeMatchIndex - 1 + searchMatches.length) % searchMatches.length;
        }
        handleJumpToMatch(nextIdx, searchMatches[nextIdx]);
    }, [searchMatches, activeMatchIndex, handleJumpToMatch]);

    // Eksekusi Ganti Kata Aktif
    const handleReplaceCurrent = useCallback(() => {
        if (searchMatches.length === 0 || activeMatchIndex < 0 || activeMatchIndex >= searchMatches.length) return;
        const match = searchMatches[activeMatchIndex];
        if (!match) return;

        // Jika match ini berada di bab lain:
        if (match.chapterSlug && match.chapterSlug !== lessonData?.chapterSlug && !match.isCurrentChapter) {
            if (window.confirm(`Kata ini berada di "${match.chapterTitle}". Buka bab tersebut terlebih dahulu untuk menggantinya?`)) {
                handleJumpToMatch(activeMatchIndex, match);
            }
            return;
        }

        pushSnapshot(lessonData);
        setLessonData(prev => {
            const nextData = JSON.parse(JSON.stringify(prev));
            const word = nextData.textData?.[match.pIndex]?.[match.wIndex];
            if (word) {
                nextData.textData[match.pIndex][match.wIndex] = applyReplacementToWord(
                    word,
                    match.field,
                    searchQuery,
                    replaceQuery,
                    findOptions
                );
            }
            return nextData;
        });

        // Otomatis arahkan ke hasil berikutnya
        handleNavigateMatch('next');
    }, [searchMatches, activeMatchIndex, lessonData, pushSnapshot, searchQuery, replaceQuery, findOptions, handleJumpToMatch, handleNavigateMatch]);

    // Eksekusi Ganti Semua Kata yang Cocok (Bab Ini atau Seluruh Kitab)
    const handleReplaceAll = useCallback(async () => {
        if (searchMatches.length === 0) return;
        const count = searchMatches.length;

        // SKENARIO 1: GANTI SEMUA DI SELURUH KITAB
        if (findOptions.scope === 'book') {
            const matchesByChapter = {};
            searchMatches.forEach(m => {
                const cSlug = m.chapterSlug || lessonData?.chapterSlug || 'current';
                if (!matchesByChapter[cSlug]) matchesByChapter[cSlug] = [];
                matchesByChapter[cSlug].push(m);
            });

            const affectedSlugs = Object.keys(matchesByChapter);
            const isDeleting = !replaceQuery;
            const confirmMsg = isDeleting
                ? `Hapus seluruh ${count} kemunculan teks "${searchQuery}" (mengosongkan teks yang cocok) pada ${affectedSlugs.length} bab dalam kitab ini?\n\nPerubahan pada seluruh bab akan langsung disimpan ke database cloud.`
                : `Ganti seluruh ${count} kemunculan "${searchQuery}" dengan "${replaceQuery}" pada ${affectedSlugs.length} bab dalam kitab ini?\n\nPerubahan pada seluruh bab akan langsung disimpan ke database cloud.`;
            if (!window.confirm(confirmMsg)) return;

            setIsReplacingBook(true);
            try {
                // 1. Perbarui bab aktif di editor
                const currentSlug = lessonData?.chapterSlug;
                const currentMatches = matchesByChapter[currentSlug] || matchesByChapter['current'] || [];

                if (currentMatches.length > 0) {
                    pushSnapshot(lessonData);
                    const updatedCurrentText = applyReplacementsToTextData(
                        lessonData.textData,
                        currentMatches,
                        searchQuery,
                        replaceQuery,
                        findOptions
                    );
                    const updatedCurrentLesson = {
                        ...lessonData,
                        content_data: {
                            ...(lessonData.content_data || {}),
                            textData: updatedCurrentText
                        },
                        textData: updatedCurrentText
                    };
                    setLessonData(updatedCurrentLesson);
                    await saveChapterToSupabase(updatedCurrentLesson);
                }

                // 2. Perbarui bab-bab lain
                for (const slug of affectedSlugs) {
                    if (slug === currentSlug || slug === 'current') continue;

                    const chapterObj = sortedBookChapters.find(c =>
                        c.chapterSlug === slug ||
                        c.id === slug ||
                        (c.id && c.id.endsWith(`/${slug}`))
                    );
                    if (!chapterObj) continue;

                    const rawText = chapterObj.textData || chapterObj.content_data?.textData || [];
                    const newTextData = applyReplacementsToTextData(
                        rawText,
                        matchesByChapter[slug],
                        searchQuery,
                        replaceQuery,
                        findOptions
                    );

                    const updatedChapter = {
                        ...chapterObj,
                        content_data: {
                            ...(chapterObj.content_data || {}),
                            textData: newTextData
                        },
                        textData: newTextData
                    };

                    await saveChapterToSupabase(updatedChapter);
                }

                onRefreshAllLessons?.();
                const actionLabel = isDeleting ? 'dihapus/dikosongkan' : 'diganti';
                alert(`✓ Berhasil: ${count} kemunculan telah ${actionLabel} pada ${affectedSlugs.length} bab di kitab ini!`);
            } catch (err) {
                console.error('Gagal ganti semua di seluruh kitab:', err);
                alert(`Terjadi kesalahan saat memproses di seluruh kitab: ${err.message}`);
            } finally {
                setIsReplacingBook(false);
            }
            return;
        }

        // SKENARIO 2: GANTI SEMUA DI BAB AKTIF
        const isDeleting = !replaceQuery;
        const confirmMsg = isDeleting
            ? `Hapus seluruh ${count} kemunculan teks "${searchQuery}" (mengosongkan teks yang cocok) di bab ini?`
            : `Ganti seluruh ${count} kemunculan "${searchQuery}" dengan "${replaceQuery}" di bab ini?`;

        if (!window.confirm(confirmMsg)) {
            return;
        }

        pushSnapshot(lessonData);
        setLessonData(prev => {
            const nextData = JSON.parse(JSON.stringify(prev));
            searchMatches.forEach(match => {
                const word = nextData.textData?.[match.pIndex]?.[match.wIndex];
                if (word) {
                    nextData.textData[match.pIndex][match.wIndex] = applyReplacementToWord(
                        word,
                        match.field,
                        searchQuery,
                        replaceQuery,
                        findOptions
                    );
                }
            });
            return nextData;
        });

        const actionLabel = isDeleting ? 'dihapus/dikosongkan' : 'diganti';
        alert(`✓ Berhasil: ${count} kemunculan telah ${actionLabel} di bab ini. Tekan Ctrl+Z untuk membatalkan jika diperlukan.`);
    }, [searchMatches, searchQuery, replaceQuery, findOptions, lessonData, pushSnapshot, sortedBookChapters, onRefreshAllLessons]);

    // Update word property
    const handleUpdateWord = (fieldOrObj, value) => {
        if (!selectedWordLoc) return;
        pushSnapshot(lessonData);
        const { pIndex, wIndex } = selectedWordLoc;
        setLessonData(prev => {
            const nextData = JSON.parse(JSON.stringify(prev));
            if (nextData.textData?.[pIndex]?.[wIndex]) {
                const target = nextData.textData[pIndex][wIndex];
                if (typeof fieldOrObj === 'object' && fieldOrObj !== null) {
                    Object.assign(target, fieldOrObj);
                } else {
                    target[fieldOrObj] = value;
                    if (fieldOrObj === 'berharakat' && !target.gundul) {
                        target.gundul = removeHarakat(value);
                    }
                }
            }
            return nextData;
        });
    };

    // Apply translation to all identical words in chapter
    const handleApplyToAllSimilar = (gundulWord, translationVal) => {
        if (!gundulWord || !translationVal) return;
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        let count = 0;

        nextData.textData?.forEach(p => {
            p.forEach(w => {
                const tr = typeof w.terjemahan === 'object' ? w.terjemahan?.indonesia : w.terjemahan;
                if (w.gundul === gundulWord && (!tr || tr.trim() === '')) {
                    if (typeof w.terjemahan === 'object') {
                        w.terjemahan.indonesia = translationVal;
                    } else {
                        w.terjemahan = translationVal;
                    }
                    count++;
                }
            });
        });

        if (count > 0) {
            setLessonData(nextData);
            alert(`Berhasil menyalin terjemahan ke ${count} kata "${gundulWord}" lainnya di bab ini.`);
        } else {
            alert(`Tidak ada kata "${gundulWord}" kosong lainnya di bab ini.`);
        }
    };

    // Add Word
    const handleAddWord = (pIndex, targetWIndex = null, position = 'after') => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const newWord = {
            berharakat: 'كَلِمَةٌ',
            gundul: 'كلمة',
            terjemahan: '',
            pegon: '',
            pegon_id: '',
            pegon_su: '',
            pegon_jv: '',
            simbol_logat: [],
            irab: '',
            kamus: ''
        };

        if (!Array.isArray(nextData.textData)) nextData.textData = [];
        const p = nextData.textData[pIndex];
        if (!p) return;

        if (targetWIndex !== null && targetWIndex >= 0 && targetWIndex < p.length) {
            if (position === 'before') {
                p.splice(targetWIndex, 0, newWord);
                setLessonData(nextData);
                setSelectedWordLoc({ pIndex, wIndex: targetWIndex });
            } else {
                p.splice(targetWIndex + 1, 0, newWord);
                setLessonData(nextData);
                setSelectedWordLoc({ pIndex, wIndex: targetWIndex + 1 });
            }
        } else {
            p.push(newWord);
            setLessonData(nextData);
            setSelectedWordLoc({ pIndex, wIndex: p.length - 1 });
        }
    };

    // Delete Word
    const handleDeleteWord = (pIndex, wIndex) => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const p = nextData.textData?.[pIndex];
        if (!p || p.length === 0) return;

        p.splice(wIndex, 1);

        if (p.length === 0) {
            p.push({
                berharakat: '...',
                gundul: '...',
                terjemahan: '',
                pegon: '',
                pegon_id: '',
                pegon_su: '',
                pegon_jv: ''
            });
        }

        setLessonData(nextData);

        const newWIndex = Math.min(wIndex, p.length - 1);
        if (newWIndex >= 0) {
            setSelectedWordLoc({ pIndex, wIndex: newWIndex });
        } else {
            setSelectedWordLoc(null);
        }
    };

    // Insert Tasykil Break after selected word
    const handleInsertTasykilBreak = (pIndex, targetWIndex, title = 'Bagian Baru') => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const tokenStr = title ? `[TASYKIL_BREAK: ${title}]` : '[TASYKIL_BREAK]';
        const breakItem = {
            isTasykilBreak: true,
            tasykilBreakTitle: title,
            berharakat: tokenStr,
            gundul: tokenStr,
            terjemahan: '',
            pegon_id: '',
            simbol_logat: []
        };

        if (!Array.isArray(nextData.textData)) nextData.textData = [];
        const p = nextData.textData[pIndex];
        if (!p) return;

        const insertIdx = (targetWIndex !== null && targetWIndex >= 0) ? targetWIndex + 1 : p.length;
        p.splice(insertIdx, 0, breakItem);
        setLessonData(nextData);
        setSelectedWordLoc({ pIndex, wIndex: insertIdx });
    };

    // Add Paragraph
    const handleAddParagraph = () => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        if (!Array.isArray(nextData.textData)) nextData.textData = [];
        nextData.textData.push([
            {
                berharakat: 'بِسْمِ',
                gundul: 'بسم',
                terjemahan: 'Dengan menyebut',
                pegon: '',
                pegon_id: '',
                pegon_su: '',
                pegon_jv: '',
                simbol_logat: []
            }
        ]);
        setLessonData(nextData);
        setSelectedWordLoc({
            pIndex: nextData.textData.length - 1,
            wIndex: 0
        });
    };

    // Delete Paragraph
    const handleDeleteParagraph = (pIndex) => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        nextData.textData.splice(pIndex, 1);
        setLessonData(nextData);
        setSelectedWordLoc(null);
    };

    // Split Word — pisah 1 kata menjadi 2 kata
    const handleSplitWord = (pIndex, wIndex, part1, part2) => {
        if (!part1.trim() || !part2.trim()) return;
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const p = nextData.textData?.[pIndex];
        if (!p) return;
        const original = p[wIndex];
        const word1 = {
            ...original,
            berharakat: part1.trim(),
            gundul: removeHarakat(part1.trim()),
        };
        const word2 = {
            berharakat: part2.trim(),
            gundul: removeHarakat(part2.trim()),
            terjemahan: '',
            pegon: '',
            pegon_id: '',
            pegon_su: '',
            pegon_jv: '',
            simbol_logat: [],
            irab: '',
            kamus: '',
        };
        p.splice(wIndex, 1, word1, word2);
        setLessonData(nextData);
        setSelectedWordLoc({ pIndex, wIndex });
    };

    // Merge Words — gabung kata aktif dengan kata sebelumnya atau sesudahnya
    const handleMergeWords = (pIndex, wIndex, direction) => {
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const p = nextData.textData?.[pIndex];
        if (!p) return;

        const aIdx = direction === 'prev' ? wIndex - 1 : wIndex;
        const bIdx = direction === 'prev' ? wIndex : wIndex + 1;
        if (aIdx < 0 || bIdx >= p.length) return;

        const wA = p[aIdx];
        const wB = p[bIdx];

        const joinedBerharakat = (wA.berharakat || wA.gundul || '') + (wB.berharakat || wB.gundul || '');
        const joinedGundul = (wA.gundul || '') + (wB.gundul || '');

        const trA = typeof wA.terjemahan === 'object' ? (wA.terjemahan?.indonesia || '') : (wA.terjemahan || '');
        const trB = typeof wB.terjemahan === 'object' ? (wB.terjemahan?.indonesia || '') : (wB.terjemahan || '');
        const joinedTrans = [trA, trB].filter(Boolean).join(' ');

        const irabA = (wA.irab || wA.erab || '').trim();
        const irabB = (wB.irab || wB.erab || '').trim();
        const joinedIrab = [irabA, irabB].filter(Boolean).join('\n');

        const merged = {
            ...wA,
            berharakat: joinedBerharakat,
            gundul: joinedGundul,
            terjemahan: joinedTrans,
            irab: joinedIrab,
            pegon: [wA.pegon, wB.pegon].filter(Boolean).join(' '),
            pegon_id: [wA.pegon_id, wB.pegon_id].filter(Boolean).join(' '),
            pegon_su: [wA.pegon_su, wB.pegon_su].filter(Boolean).join(' '),
            pegon_jv: [wA.pegon_jv, wB.pegon_jv].filter(Boolean).join(' '),
            isNewLine: Boolean(wA.isNewLine || wB.isNewLine),
        };

        p.splice(aIdx, 2, merged);
        setLessonData(nextData);
        setSelectedWordLoc({ pIndex, wIndex: aIdx });
    };

    // Split Paragraph — pecah paragraf menjadi 2, kata aktif jadi awal paragraf baru
    const handleSplitParagraph = (pIndex, wIndex) => {
        if (wIndex === 0) return; // tidak ada yang tersisa di kiri
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const p = nextData.textData?.[pIndex];
        if (!p) return;

        const leftP = p.slice(0, wIndex);
        const rightP = p.slice(wIndex);

        nextData.textData.splice(pIndex, 1, leftP, rightP);
        setLessonData(nextData);
        setSelectedWordLoc({ pIndex: pIndex + 1, wIndex: 0 });
    };

    // Merge Paragraphs — gabung paragraf aktif dengan paragraf di atasnya
    const handleMergeParagraphs = (pIndex) => {
        if (pIndex === 0) return;
        pushSnapshot(lessonData);
        const nextData = JSON.parse(JSON.stringify(lessonData));
        const prevLen = nextData.textData[pIndex - 1].length;
        const merged = [...nextData.textData[pIndex - 1], ...nextData.textData[pIndex]];
        nextData.textData.splice(pIndex - 1, 2, merged);
        setLessonData(nextData);
        setSelectedWordLoc({ pIndex: pIndex - 1, wIndex: prevLen });
    };

    // Process Raw Arabic Text into word tokens with inline logat markup support ({simbol:posisi}kata)
    const handleProcessRawText = () => {
        if (!rawArabicText.trim()) return;
        pushSnapshot(lessonData);

        const paragraphs = rawArabicText.split(/\n\s*\n/).filter(p => p.trim());
        const newTextData = paragraphs.map(p => {
            return p.trim().split(/\s+/).filter(Boolean).map(rawToken => {
                const { cleanArabic, simbolLogat } = parseInlineLogatToken(rawToken);
                return {
                    berharakat: cleanArabic,
                    gundul: removeHarakat(cleanArabic),
                    terjemahan: '',
                    irab: '',
                    kamus: '',
                    pegon: '',
                    pegon_id: '',
                    pegon_su: '',
                    pegon_jv: '',
                    simbol_logat: simbolLogat
                };
            });
        });

        const nextData = JSON.parse(JSON.stringify(lessonData));
        nextData.textData = [...(nextData.textData || []), ...newTextData];
        setLessonData(nextData);
        setRawArabicText('');
        setActiveTab('editor');
    };

    // Global Keyboard Shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleManualSave();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
                e.preventDefault();
                setIsFindBarOpen(true);
                setFindMode('find');
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
                e.preventDefault();
                setIsFindBarOpen(true);
                setFindMode('replace');
            }
            if (e.key === 'Escape') {
                setIsFindBarOpen(false);
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
                e.preventDefault();
                handleUndo();
            }
            if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
                ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')) {
                e.preventDefault();
                handleRedo();
            }
            if (e.altKey && e.key === 'ArrowRight') {
                e.preventDefault();
                handleNavigateWord(-1);
            }
            if (e.altKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                handleNavigateWord(1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lessonData, undoStack, redoStack, selectedWordLoc, handleUndo, handleRedo]);


    // Peringatan jika pengguna menutup tab/browser saat ada perubahan belum disimpan
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (saveStatus === 'unsaved') {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [saveStatus]);

    const handleBackClick = () => {
        if (saveStatus === 'unsaved') {
            setChapterNavTarget(null); // null = kembali ke daftar
            setIsUnsavedPromptOpen(true);
        } else {
            onBack?.();
        }
    };

    const handleSaveAndBack = async () => {
        if (onSave) {
            setIsSaving(true);
            setSaveStatus('saving');
            try {
                await onSave(lessonId, lessonData);
                setSaveStatus('saved');
                setIsUnsavedPromptOpen(false);
                if (chapterNavTarget) {
                    onNavigateChapter?.(chapterNavTarget, chapterNavState);
                } else {
                    onBack?.();
                }
                setChapterNavTarget(null);
                setChapterNavState(null);
            } catch (err) {
                console.error('Save failed:', err);
                setSaveStatus('unsaved');
                alert('Gagal menyimpan perubahan ke server.');
            } finally {
                setIsSaving(false);
            }
        } else {
            setIsUnsavedPromptOpen(false);
            if (chapterNavTarget) {
                onNavigateChapter?.(chapterNavTarget, chapterNavState);
            } else {
                onBack?.();
            }
            setChapterNavTarget(null);
            setChapterNavState(null);
        }
    };

    const handleDiscardAndBack = () => {
        setIsUnsavedPromptOpen(false);
        if (chapterNavTarget) {
            onNavigateChapter?.(chapterNavTarget, chapterNavState);
        } else {
            onBack?.();
        }
        setChapterNavTarget(null);
        setChapterNavState(null);
    };

    const handleManualSave = async () => {
        if (!onSave || isSaving) return;
        setIsSaving(true);
        setSaveStatus('saving');
        try {
            await onSave(lessonId, lessonData);
            setSaveStatus('saved');
        } catch (err) {
            console.error('Save failed:', err);
            setSaveStatus('unsaved');
            alert('Gagal menyimpan perubahan ke server.');
        } finally {
            setIsSaving(false);
        }
    };

    // Navigation between words
    const flatWordList = [];
    lessonData?.textData?.forEach((p, pIdx) => {
        if (Array.isArray(p)) {
            p.forEach((w, wIdx) => {
                flatWordList.push({ pIndex: pIdx, wIndex: wIdx, word: w });
            });
        }
    });

    const currentFlatIndex = selectedWordLoc
        ? flatWordList.findIndex(
            item => item.pIndex === selectedWordLoc.pIndex && item.wIndex === selectedWordLoc.wIndex
        )
        : -1;

    // Kata-kata sekitar untuk referensi ta'alluq & tabi' di inspector
    const surroundingWords = React.useMemo(() => {
        if (!selectedWordLoc || currentFlatIndex === -1) return [];
        const start = Math.max(0, currentFlatIndex - 6);
        const end = Math.min(flatWordList.length, currentFlatIndex + 7);
        return flatWordList.slice(start, end)
            .filter(item => item.pIndex === selectedWordLoc.pIndex && !(item.pIndex === selectedWordLoc.pIndex && item.wIndex === selectedWordLoc.wIndex))
            .map(item => ({
                text: (item.word.berharakat || item.word.gundul || '').trim(),
                pilihan: item.word.erab_data?.pilihan || item.word.erab_data
            }))
            .filter(item => item.text);
    }, [selectedWordLoc, currentFlatIndex, flatWordList]);

    const handleNavigateWord = (step) => {
        if (flatWordList.length === 0) return;
        let nextIndex = currentFlatIndex + step;
        if (nextIndex < 0) nextIndex = 0;
        if (nextIndex >= flatWordList.length) nextIndex = flatWordList.length - 1;
        const target = flatWordList[nextIndex];
        if (target) {
            setSelectedWordLoc({ pIndex: target.pIndex, wIndex: target.wIndex });
        }
    };

    const handleJumpNextEmpty = () => {
        if (flatWordList.length === 0) return;
        const startIndex = currentFlatIndex >= 0 ? currentFlatIndex + 1 : 0;
        const nextEmpty = flatWordList.slice(startIndex).find(item => {
            const tr = typeof item.word.terjemahan === 'object' ? item.word.terjemahan?.indonesia : item.word.terjemahan;
            return !tr && !item.word.pegon && !item.word.pegon_id;
        });

        if (nextEmpty) {
            setSelectedWordLoc({ pIndex: nextEmpty.pIndex, wIndex: nextEmpty.wIndex });
        } else {
            const firstEmpty = flatWordList.find(item => {
                const tr = typeof item.word.terjemahan === 'object' ? item.word.terjemahan?.indonesia : item.word.terjemahan;
                return !tr && !item.word.pegon && !item.word.pegon_id;
            });
            if (firstEmpty) {
                setSelectedWordLoc({ pIndex: firstEmpty.pIndex, wIndex: firstEmpty.wIndex });
            } else {
                alert('Semua kata pada bab ini sudah terisi maknanya!');
            }
        }
    };

    if (!lessonData) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center space-y-3">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs text-muted-foreground">Memuat naskah editor...</p>
                </div>
            </div>
        );
    }

    const metrics = getChapterCompleteness(lessonData);
    const checklist = getReadinessChecklist(lessonData);
    const selectedWord = (selectedWordLoc && lessonData?.textData?.[selectedWordLoc.pIndex]?.[selectedWordLoc.wIndex]) || null;
    const resolvedLessonId = lessonId || lessonData?.id || (lessonData?.title ? 'chapter-' + lessonData.title.toLowerCase().replace(/[^a-z0-9]/g, '-') : '');

    return (
        <div className="space-y-6 pb-20">
            {/* Header Studio Editor */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-4 rounded-3xl shadow-xs sticky top-4 z-40 backdrop-blur-md bg-card/90">
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleBackClick}
                        className="p-2 rounded-2xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Kembali ke Daftar Bab"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    {/* Navigasi Bab Cepat di Menu Bar Tab */}
                    {sortedBookChapters.length > 1 && (
                        <div className="flex items-center gap-0.5 p-0.5 bg-card border border-border rounded-xl shrink-0" title="Navigasi Bab/Pasal">
                            <button
                                type="button"
                                onClick={() => prevChapter && handleNavigateChapterRequest(prevChapter)}
                                disabled={!prevChapter}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                title={prevChapter ? `Bab Sebelumnya: ${prevChapter.title || 'Bab Sebelumnya'}` : 'Sudah di bab pertama'}
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[10px] font-bold text-muted-foreground px-1.5 select-none flex items-center gap-1">
                                <BookOpen className="w-3 h-3 text-primary" />
                                {currentChapterIdx >= 0 ? `${currentChapterIdx + 1}/${sortedBookChapters.length}` : 'Bab'}
                            </span>
                            <button
                                type="button"
                                onClick={() => nextChapter && handleNavigateChapterRequest(nextChapter)}
                                disabled={!nextChapter}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                title={nextChapter ? `Bab Berikutnya: ${nextChapter.title || 'Bab Berikutnya'}` : 'Sudah di bab terakhir'}
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}

                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-foreground truncate max-w-[240px] sm:max-w-md">
                                {lessonData.title || 'Bab Tanpa Judul'}
                            </h2>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${saveStatus === 'saved'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : saveStatus === 'saving'
                                    ? 'bg-primary/10 text-primary animate-pulse'
                                    : 'bg-amber-500/10 text-amber-600'
                                }`}>
                                {saveStatus === 'saved' ? '✓ Tersimpan' : saveStatus === 'saving' ? 'Menyimpan...' : '● Belum Simpan'}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground font-arabic truncate">
                            {lessonData.titleArabic || 'العنوان بالعربية'}
                        </p>
                    </div>
                </div>

                {/* Toolbar Aksi & Kontrol */}
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* Undo / Redo Buttons */}
                    <div className="flex items-center gap-0.5 p-1 bg-muted/60 rounded-2xl border border-border">
                        <button
                            type="button"
                            onClick={handleUndo}
                            disabled={undoStack.length === 0}
                            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-background transition disabled:opacity-30 cursor-pointer"
                            title="Undo (Ctrl + Z)"
                        >
                            <Undo2 className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleRedo}
                            disabled={redoStack.length === 0}
                            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-background transition disabled:opacity-30 cursor-pointer"
                            title="Redo (Ctrl + Y)"
                        >
                            <Redo2 className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Badge Kesiapan */}
                    <div className="flex items-center gap-1 px-3 py-1.5 bg-muted rounded-2xl text-xs font-bold text-foreground border border-border">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        <span>Kesiapan {checklist.passedCount}/{checklist.totalCount}</span>
                    </div>

                    {/* Atur Urutan Daftar Isi Modal */}
                    <button
                        type="button"
                        onClick={() => setIsReorderModalOpen(true)}
                        className="p-2.5 rounded-2xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                        title="Atur Urutan Seluruh Bab di Daftar Isi Kitab Ini"
                    >
                        <Layers className="w-4 h-4 text-primary" />
                        {/* <span className="hidden md:inline">Atur Urutan</span> */}
                    </button>

                    {/* Split View Toggle */}
                    <button
                        onClick={() => setIsSplitView(!isSplitView)}
                        className={`p-2.5 rounded-2xl border transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${isSplitView
                            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                            : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                            }`}
                        title="Toggle Tampilan Berdampingan"
                    >
                        <Columns className="w-4 h-4" />
                        {/* <span className="hidden sm:inline">Split View</span> */}
                    </button>

                    {/* Toggle Tata Letak Inspector (Dock Bawah Luas vs Samping) */}
                    <button
                        onClick={handleToggleInspectorLayout}
                        className={`p-2.5 rounded-2xl border transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${inspectorLayout === 'bottom'
                            ? 'bg-primary/10 text-primary border-primary/30'
                            : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                            }`}
                        title={inspectorLayout === 'bottom' ? "Beralih ke Panel Samping Klasik" : "Beralih ke Dock Bawah (Luas Selebar Layar)"}
                    >
                        {inspectorLayout === 'bottom' ? <PanelBottom className="w-4 h-4" /> : <PanelRight className="w-4 h-4" />}
                        {/* <span className="hidden sm:inline">{inspectorLayout === 'bottom' ? 'Dock Bawah' : 'Dock Samping'}</span> */}
                    </button>

                    {/* Pratinjau Modal Button */}
                    <button
                        onClick={() => {
                            setIsPreviewOpen(true);
                            setPreviewSubTab('text');
                        }}
                        className="p-2.5 rounded-2xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                        title="Pratinjau Hasil Akhir Pembaca"
                    >
                        <Eye className="w-4 h-4" />
                        {/* <span className="hidden sm:inline">Preview</span> */}
                    </button>

                    {/* Tombol Find & Replace (Ctrl + F / Ctrl + H) */}
                    <button
                        type="button"
                        onClick={() => {
                            setIsFindBarOpen(prev => {
                                const next = !prev;
                                if (next) setFindMode('find');
                                return next;
                            });
                        }}
                        className={`p-2.5 rounded-2xl border transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${isFindBarOpen
                                ? 'bg-primary text-primary-foreground border-primary shadow-xs ring-2 ring-primary/20'
                                : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                            }`}
                        title="Cari & Ganti Teks (Ctrl + F / Ctrl + H)"
                    >
                        <Search className="w-4 h-4" />
                    </button>

                    {/* Tombol Simpan */}
                    <button
                        onClick={handleManualSave}
                        disabled={isSaving}
                        className="px-4 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl text-xs font-bold flex items-center gap-2 shadow-sm transition disabled:opacity-50 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        {/* <span>Simpan</span> */}
                        {/* <kbd className="hidden sm:inline-block text-[10px] px-1 py-0.2 bg-black/20 text-white rounded">Ctrl+S</kbd> */}
                    </button>
                </div>
            </div>

            {/* Layout Utama Editor */}
            <div className={`grid gap-6 ${isSplitView ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1 lg:grid-cols-12'} items-start`}>
                {/* Panel Atas / Utama: Naskah Flowing / Syarah / Metadata */}
                <div className={`${activeTab !== 'editor'
                    ? 'lg:col-span-12 w-full'
                    : inspectorLayout === 'bottom'
                        ? (isSplitView ? 'lg:col-span-8' : 'lg:col-span-12 w-full')
                        : (isSplitView ? 'lg:col-span-4' : 'lg:col-span-8')
                    } space-y-6 transition-all duration-300`}>
                    {/* Tab Pilihan Konten */}
                    <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 bg-muted/60 rounded-2xl border border-border">
                        <div className="flex items-center gap-2 flex-1 min-w-[280px]">
                            <button
                                onClick={() => setActiveTab('editor')}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'editor'
                                    ? 'bg-card text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                <span>Naskah Kata ({metrics.totalWords})</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('mdx')}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'mdx'
                                    ? 'bg-card text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                <span>Syarah & MDX</span>
                                {(lessonData.rawMdxContent || lessonData.content_mdx) && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                )}
                            </button>

                            <button
                                onClick={() => setActiveTab('metadata')}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'metadata'
                                    ? 'bg-card text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                <span>Info Bab</span>
                            </button>
                        </div>
                    </div>

                    {activeTab === 'editor' && (
                        <div className={`space-y-4 ${inspectorLayout === 'bottom' ? 'pb-28' : ''}`}>
                            <div className={inspectorLayout === 'bottom' ? "bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-2xs" : ""}>
                                <FlowingTextEditor
                                    textData={lessonData.textData}
                                    selectedWordLoc={selectedWordLoc}
                                    onSelectWord={(pIndex, wIndex) => setSelectedWordLoc({ pIndex, wIndex })}
                                    onAddParagraph={handleAddParagraph}
                                    onDeleteParagraph={handleDeleteParagraph}
                                    onAddWord={handleAddWord}
                                    onDeleteWord={handleDeleteWord}
                                    searchMatches={isFindBarOpen ? (
                                        findOptions.scope === 'book'
                                            ? searchMatches.filter(m => m.isCurrentChapter || !m.chapterSlug || m.chapterSlug === lessonData?.chapterSlug)
                                            : searchMatches
                                    ) : []}
                                    activeMatchLoc={isFindBarOpen && searchMatches[activeMatchIndex] && (
                                        searchMatches[activeMatchIndex].isCurrentChapter ||
                                        !searchMatches[activeMatchIndex].chapterSlug ||
                                        searchMatches[activeMatchIndex].chapterSlug === lessonData?.chapterSlug
                                    ) ? {
                                        pIndex: searchMatches[activeMatchIndex].pIndex,
                                        wIndex: searchMatches[activeMatchIndex].wIndex
                                    } : null}
                                    editorDisplayLang={activeDisplayLang}
                                    onChangeDisplayLang={handleUpdateDisplayLang}
                                    editorShowLogat={editorShowLogat}
                                    onToggleShowLogat={handleToggleShowLogat}
                                    editorShowHarakat={editorShowHarakat}
                                    onToggleShowHarakat={handleToggleShowHarakat}
                                    editorTranslationWrap={editorTranslationWrap}
                                    onToggleTranslationWrap={handleToggleTranslationWrap}
                                    editorArabicSize={editorArabicSize}
                                    onChangeArabicSize={handleUpdateArabicSize}
                                    editorPegonSize={editorPegonSize}
                                    onChangePegonSize={handleUpdatePegonSize}
                                />
                            </div>

                            {/* PORTAL TRANSISI BAB DI AKHIR NASKAH (SEAMLESS CHAPTER CONTINUATION) */}
                            <div className="bg-card border border-border rounded-3xl p-5 md:p-6 shadow-xs space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
                                            📜
                                        </span>
                                        <div className="min-w-0">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                                Akhir Pasal / Bab #{currentChapterIdx >= 0 ? currentChapterIdx + 1 : 1} dari {sortedBookChapters.length || 1}
                                            </span>
                                            <h4 className="text-sm font-bold text-foreground truncate">
                                                {lessonData.title || `Bab #${currentChapterIdx + 1}`}
                                            </h4>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 self-start sm:self-center bg-muted/60 px-3 py-1.5 rounded-xl border border-border text-xs shrink-0">
                                        <span className="font-semibold text-foreground">{metrics.totalWords} kata</span>
                                        <span className="text-muted-foreground">•</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{metrics.percentCompleted}% selesai</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    {prevChapter ? (
                                        <button
                                            type="button"
                                            onClick={() => handleNavigateChapterRequest(prevChapter)}
                                            className="p-3.5 rounded-2xl border border-border bg-background hover:bg-muted text-left transition flex items-center gap-3 cursor-pointer group shadow-2xs"
                                        >
                                            <div className="w-8 h-8 rounded-xl bg-muted group-hover:bg-card flex items-center justify-center text-muted-foreground group-hover:text-foreground shrink-0 transition">
                                                <ChevronLeft className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="text-[10px] font-bold text-muted-foreground block">Bab Sebelumnya</span>
                                                <span className="text-xs font-bold text-foreground truncate block">
                                                    {prevChapter.title || `Bab #${currentChapterIdx}`}
                                                </span>
                                            </div>
                                        </button>
                                    ) : (
                                        <div className="p-3.5 rounded-2xl border border-dashed border-border/70 text-muted-foreground text-xs flex items-center justify-center">
                                            <span>Awal Kitab (Bab Pertama)</span>
                                        </div>
                                    )}

                                    {nextChapter ? (
                                        <button
                                            type="button"
                                            onClick={() => handleNavigateChapterRequest(nextChapter)}
                                            className="p-3.5 rounded-2xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-left transition flex items-center justify-between gap-3 cursor-pointer group shadow-2xs hover:border-primary/50"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <span className="text-[10px] font-bold text-primary block">
                                                    Lanjut ke Bab Berikutnya →
                                                </span>
                                                <span className="text-xs font-bold text-foreground truncate block">
                                                    {nextChapter.title || `Bab #${currentChapterIdx + 2}`}
                                                </span>
                                            </div>
                                            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-transform shadow-2xs">
                                                <ChevronRight className="w-4 h-4" />
                                            </div>
                                        </button>
                                    ) : (
                                        <div className="p-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
                                            <span>🎉 Ini adalah bab terakhir dari kitab!</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'mdx' && (
                        <MdxStudioEditor
                            value={lessonData.rawMdxContent || lessonData.content_mdx || ''}
                            onChange={(newMdx) => {
                                pushSnapshot(lessonData);
                                setLessonData({
                                    ...lessonData,
                                    rawMdxContent: newMdx,
                                    content_mdx: newMdx
                                });
                            }}
                            chapterType={lessonData.chapterType || (lessonData.rawMdxContent ? 'mdx' : 'json')}
                            onChapterTypeChange={(newType) => {
                                pushSnapshot(lessonData);
                                setLessonData({
                                    ...lessonData,
                                    chapterType: newType
                                });
                            }}
                            chapterTitle={lessonData.title || 'Naskah Syarah'}
                            onNavigatePrevChapter={prevChapter ? () => handleNavigateChapterRequest(prevChapter) : null}
                            onNavigateNextChapter={nextChapter ? () => handleNavigateChapterRequest(nextChapter) : null}
                            prevChapterTitle={prevChapter?.title}
                            nextChapterTitle={nextChapter?.title}
                            currentChapterIndex={currentChapterIdx}
                            totalChapters={sortedBookChapters.length}
                        />
                    )}

                    {activeTab === 'metadata' && (
                        <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-6">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <Layers size={16} className="text-primary" />
                                <span>Informasi Bab, Tingkat Akses & Hierarki</span>
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-1">Judul Bab (Latin)</label>
                                    <input
                                        type="text"
                                        value={lessonData.title || ''}
                                        onChange={(e) => {
                                            pushSnapshot(lessonData);
                                            setLessonData({ ...lessonData, title: e.target.value });
                                        }}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 font-semibold"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-1">Judul Bab (Arab)</label>
                                    <input
                                        type="text"
                                        dir="rtl"
                                        value={lessonData.titleArabic || ''}
                                        onChange={(e) => {
                                            pushSnapshot(lessonData);
                                            setLessonData({ ...lessonData, titleArabic: e.target.value });
                                        }}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-base font-arabic font-bold text-foreground text-right focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>

                            {/* Tingkat Akses Pembaca (3 Tiers) */}
                            <div className="pt-2 border-t border-border space-y-3">
                                <div>
                                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <ShieldCheck size={14} className="text-primary" />
                                        <span>Tingkat Akses Pembaca</span>
                                    </h4>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Tentukan siapa yang berhak mengakses bab ini.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            setLessonData({
                                                ...lessonData,
                                                accessLevel: 'public',
                                                isPremium: false,
                                                requiresLogin: false,
                                                isFree: true
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${(lessonData.accessLevel === 'public' || (!lessonData.isPremium && !lessonData.requiresLogin))
                                            ? 'bg-emerald-500/10 border-emerald-500 ring-2 ring-emerald-500/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                                <Unlock size={13} />
                                            </span>
                                            {(lessonData.accessLevel === 'public' || (!lessonData.isPremium && !lessonData.requiresLogin)) && (
                                                <CheckCircle2 size={14} className="text-emerald-500" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">Full Gratis</div>
                                            <div className="text-[10px] text-muted-foreground">Bebas dibaca tanpa login</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            setLessonData({
                                                ...lessonData,
                                                accessLevel: 'login',
                                                isPremium: false,
                                                requiresLogin: true,
                                                isFree: true
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${lessonData.accessLevel === 'login' || (lessonData.requiresLogin && !lessonData.isPremium)
                                            ? 'bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                                <UserCheck size={13} />
                                            </span>
                                            {(lessonData.accessLevel === 'login' || (lessonData.requiresLogin && !lessonData.isPremium)) && (
                                                <CheckCircle2 size={14} className="text-blue-500" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">Wajib Login</div>
                                            <div className="text-[10px] text-muted-foreground">Gratis, harus masuk akun</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            setLessonData({
                                                ...lessonData,
                                                accessLevel: 'pro',
                                                isPremium: true,
                                                requiresLogin: true,
                                                isFree: false
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${lessonData.accessLevel === 'pro' || lessonData.isPremium
                                            ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                                <Lock size={13} />
                                            </span>
                                            {(lessonData.accessLevel === 'pro' || lessonData.isPremium) && (
                                                <CheckCircle2 size={14} className="text-amber-500" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">PRO / Premium</div>
                                            <div className="text-[10px] text-muted-foreground">Khusus sewa / beli kitab</div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Tipe & Hierarki Bab (3 Pilihan) */}
                            <div className="pt-2 border-t border-border space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <Layers size={14} className="text-primary" />
                                        <span>Tipe & Hierarki Bab</span>
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={() => setIsReorderModalOpen(true)}
                                        className="px-2.5 py-1 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-bold border border-primary/20 transition cursor-pointer"
                                    >
                                        ↕️ Atur Urutan Daftar Isi
                                    </button>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Tentukan apakah bab ini berdiri sendiri, menjadi Kepala Bab, atau Sub-bab (Pasal).
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            setLessonData({
                                                ...lessonData,
                                                isParent: false,
                                                isSubChapter: false,
                                                groupId: null
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${!lessonData.isParent && !lessonData.isSubChapter
                                            ? 'bg-primary/10 border-primary ring-2 ring-primary/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                                <BookOpen size={13} />
                                            </span>
                                            {!lessonData.isParent && !lessonData.isSubChapter && (
                                                <CheckCircle2 size={14} className="text-primary" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">Bab Mandiri</div>
                                            <div className="text-[10px] text-muted-foreground">Bab tunggal (Bab 1, 2)</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            setLessonData({
                                                ...lessonData,
                                                isParent: true,
                                                isSubChapter: false,
                                                groupId: lessonData.chapterSlug || lessonData.id || 'group-' + Date.now()
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${lessonData.isParent
                                            ? 'bg-indigo-500/10 border-indigo-500 ring-2 ring-indigo-500/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                                <Layers size={13} />
                                            </span>
                                            {lessonData.isParent && (
                                                <CheckCircle2 size={14} className="text-indigo-500" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">Bab Induk</div>
                                            <div className="text-[10px] text-muted-foreground">Membawahi sub-bab</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            pushSnapshot(lessonData);
                                            const defaultParent = parentCandidates[0]?.chapterSlug || parentCandidates[0]?.id || null;
                                            setLessonData({
                                                ...lessonData,
                                                isParent: false,
                                                isSubChapter: true,
                                                groupId: lessonData.groupId || defaultParent
                                            });
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${lessonData.isSubChapter
                                            ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20'
                                            : 'bg-background border-border hover:border-border/80'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                                <FileText size={13} />
                                            </span>
                                            {lessonData.isSubChapter && (
                                                <CheckCircle2 size={14} className="text-amber-500" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-foreground">Sub-bab (Pasal)</div>
                                            <div className="text-[10px] text-muted-foreground">Pasal turunan (1.1, 1.2)</div>
                                        </div>
                                    </button>
                                </div>

                                {lessonData.isSubChapter && (
                                    <div className="pt-2 border-t border-border">
                                        <label className="text-[11px] font-bold text-foreground block mb-1">
                                            Pilih Bab Induk Payung:
                                        </label>
                                        {parentCandidates.length > 0 ? (
                                            <select
                                                value={lessonData.groupId || ''}
                                                onChange={(e) => {
                                                    pushSnapshot(lessonData);
                                                    setLessonData({ ...lessonData, groupId: e.target.value });
                                                }}
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                                            >
                                                <option value="" disabled>-- Pilih Bab Induk --</option>
                                                {parentCandidates.map((p) => (
                                                    <option key={p.id} value={p.chapterSlug || p.id}>
                                                        {p.displayNumber ? `Bab ${p.displayNumber}: ` : ''}{p.title}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300">
                                                ⚠️ Belum ada Bab Induk pada kitab ini.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <BookOpen className="w-4 h-4 text-primary" />
                                        <span>Editor Terjemahan Utuh (Markdown)</span>
                                    </label>
                                    <span className="text-[11px] text-muted-foreground">
                                        Mendukung format heading, list, tabel, dan catatan faidah
                                    </span>
                                </div>
                                <FullTranslationStudioEditor
                                    value={lessonData.fullTranslation || ''}
                                    chapterTitle={lessonData.title || ''}
                                    onChange={(val) => {
                                        pushSnapshot(lessonData);
                                        setLessonData({ ...lessonData, fullTranslation: val });
                                    }}
                                />
                            </div>

                            {/* Konversi Cepat Teks Arab Mentah */}
                            <div className="pt-4 border-t border-border space-y-3">
                                <h4 className="text-xs font-bold text-foreground">Impor Teks Arab Mentah</h4>
                                <p className="text-[11px] text-muted-foreground">
                                    Tempelkan teks Arab berharakat di bawah ini untuk dipecah otomatis menjadi kata per kata.
                                </p>
                                <textarea
                                    rows={4}
                                    dir="rtl"
                                    value={rawArabicText}
                                    onChange={(e) => setRawArabicText(e.target.value)}
                                    placeholder="بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ..."
                                    className="w-full px-4 py-3 bg-background border border-border rounded-2xl text-base font-arabic text-foreground text-right leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                                <button
                                    type="button"
                                    onClick={handleProcessRawText}
                                    className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl transition cursor-pointer"
                                >
                                    Konversi Menjadi Kata Per Kata →
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Panel Inspector Kata (Bawah Kompak atau Samping Klasik) */}
                {activeTab === 'editor' && (
                    <div className={`${inspectorLayout === 'bottom'
                        ? 'col-span-12 w-full'
                        : (isSplitView ? 'lg:col-span-4' : 'lg:col-span-4') + ' sticky top-[84px] z-30 isolate h-[calc(100vh-104px)] max-h-[calc(100vh-104px)]'
                        } animate-in fade-in duration-200`}>
                        {inspectorLayout === 'bottom' ? (
                            <ZenWordDock
                                word={selectedWord}
                                selectedWordLoc={selectedWordLoc}
                                onUpdateWord={handleUpdateWord}
                                onNavigatePrev={() => handleNavigateWord(-1)}
                                onNavigateNext={() => handleNavigateWord(1)}
                                onJumpNextEmpty={handleJumpNextEmpty}
                                onApplyToAllSimilar={handleApplyToAllSimilar}
                                totalWords={flatWordList.length}
                                wordIndexInChapter={currentFlatIndex}
                                flatWordList={flatWordList}
                                onSelectWordLoc={(pIdx, wIdx) => setSelectedWordLoc({ pIndex: pIdx, wIndex: wIdx })}
                                onToggleLayoutMode={handleToggleInspectorLayout}
                                onSave={handleManualSave}
                                isSaving={isSaving}
                                surroundingWords={surroundingWords}
                                onNavigatePrevChapter={prevChapter ? () => handleNavigateChapterRequest(prevChapter) : null}
                                onNavigateNextChapter={nextChapter ? () => handleNavigateChapterRequest(nextChapter) : null}
                                prevChapterTitle={prevChapter?.title}
                                nextChapterTitle={nextChapter?.title}
                                currentChapterIndex={currentChapterIdx}
                                totalChapters={sortedBookChapters.length}
                                onActiveLangHint={handleLangHint}
                            />
                        ) : (
                            <WordInspector
                                word={selectedWord}
                                selectedWordLoc={selectedWordLoc}
                                onUpdateWord={handleUpdateWord}
                                onToggleLayoutMode={handleToggleInspectorLayout}
                                onNavigatePrev={() => handleNavigateWord(-1)}
                                onNavigateNext={() => handleNavigateWord(1)}
                                onJumpNextEmpty={handleJumpNextEmpty}
                                onApplyToAllSimilar={handleApplyToAllSimilar}
                                onAddWord={handleAddWord}
                                onDeleteWord={handleDeleteWord}
                                onInsertTasykilBreak={handleInsertTasykilBreak}
                                onSplitWord={handleSplitWord}
                                onMergeWords={handleMergeWords}
                                onSplitParagraph={handleSplitParagraph}
                                onMergeParagraphs={handleMergeParagraphs}
                                totalWords={flatWordList.length}
                                wordIndexInChapter={currentFlatIndex}
                                surroundingWords={surroundingWords}
                                flatWordList={flatWordList}
                                totalParagraphs={lessonData?.textData?.length || 0}
                                onNavigatePrevChapter={prevChapter ? () => handleNavigateChapterRequest(prevChapter) : null}
                                onNavigateNextChapter={nextChapter ? () => handleNavigateChapterRequest(nextChapter) : null}
                                prevChapterTitle={prevChapter?.title}
                                nextChapterTitle={nextChapter?.title}
                                currentChapterIndex={currentChapterIdx}
                                totalChapters={sortedBookChapters.length}
                                onActiveLangHint={handleLangHint}
                            />
                        )}
                    </div>
                )}

                {/* Panel Split View: Live Preview Simulator */}
                {isSplitView && activeTab === 'editor' && (
                    <div className="lg:col-span-4 space-y-4">
                        <div className="bg-card border border-border rounded-3xl p-5 shadow-xs sticky top-[84px] max-h-[calc(100vh-104px)] h-[calc(100vh-104px)] overflow-y-auto space-y-4 [scrollbar-width:thin]">
                            <div className="flex items-center justify-between pb-2 border-b border-border">
                                <div className="flex items-center gap-1.5">
                                    <Eye className="w-4 h-4 text-primary" />
                                    <h4 className="text-xs font-bold text-foreground">Live Split Simulator</h4>
                                </div>
                                <span className="text-[10px] text-muted-foreground">Pratinjau Instan</span>
                            </div>

                            {/* Sub-tab Pratinjau */}
                            <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-xl border border-border text-[11px]">
                                <button
                                    onClick={() => setPreviewSubTab('text')}
                                    className={`flex-1 py-1 rounded-lg font-bold transition ${previewSubTab === 'text'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Naskah
                                </button>
                                <button
                                    onClick={() => setPreviewSubTab('translation')}
                                    className={`flex-1 py-1 rounded-lg font-bold transition ${previewSubTab === 'translation'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Terjemah
                                </button>
                                <button
                                    onClick={() => setPreviewSubTab('tasykil')}
                                    className={`flex-1 py-1 rounded-lg font-bold transition ${previewSubTab === 'tasykil'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Tasykil
                                </button>
                            </div>

                            {previewSubTab === 'text' && (
                                <div className="pt-2">
                                    <LessonContent
                                        lessonData={lessonData}
                                        setSliderState={setPreviewSliderState}
                                        showFullTranslation={false}
                                    />
                                </div>
                            )}

                            {previewSubTab === 'translation' && (
                                <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-2">
                                    <h5 className="text-xs font-bold text-primary">Terjemahan Utuh:</h5>
                                    <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-line">
                                        {lessonData.fullTranslation || 'Belum ada terjemahan utuh.'}
                                    </p>
                                </div>
                            )}

                            {previewSubTab === 'tasykil' && (
                                <div className="rounded-2xl border border-border overflow-hidden">
                                    <TasykilMode
                                        lessonData={lessonData}
                                        setSliderState={setPreviewSliderState}
                                        onExit={() => setPreviewSubTab('text')}
                                        isEmbedded={true}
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
                                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${previewSubTab === 'text'
                                    ? 'bg-background text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                Naskah Arab
                            </button>
                            {lessonData.fullTranslation && (
                                <button
                                    onClick={() => setPreviewSubTab('translation')}
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${previewSubTab === 'translation'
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
                                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${previewSubTab === 'quiz'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                >
                                    Kuis ({lessonData.quizData.length})
                                </button>
                            )}
                            <button
                                onClick={() => setPreviewSubTab('tasykil')}
                                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${previewSubTab === 'tasykil'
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
                                    setSliderState={setPreviewSliderState}
                                    showFullTranslation={false}
                                />
                            </div>
                        )}

                        {previewSubTab === 'translation' && lessonData.fullTranslation && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between pb-2 border-b border-border">
                                    <h4 className="text-xs sm:text-sm font-bold text-primary flex items-center gap-1.5">
                                        <BookOpen className="w-4 h-4" /> Terjemahan Lengkap (Markdown Rendered)
                                    </h4>
                                    <span className="text-[11px] text-muted-foreground">
                                        Simulasi tampilan pembaca mode kitab
                                    </span>
                                </div>
                                <FullTranslation text={lessonData.fullTranslation} isVisible={true} />
                            </div>
                        )}

                        {previewSubTab === 'quiz' && (
                            <div className="rounded-2xl border border-border overflow-hidden">
                                <Quiz
                                    lessonData={lessonData}
                                    lessonId={resolvedLessonId}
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
                                    isEmbedded={true}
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


            {/* Modal Konfirmasi Perubahan Belum Disimpan */}
            {isUnsavedPromptOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-card text-card-foreground border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-5 animate-in zoom-in-95">
                        <div className="flex items-start gap-3.5">
                            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-base font-bold text-foreground">Perubahan Belum Disimpan</h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Ada perubahan naskah atau data bab yang belum Anda simpan ke server. Apa yang ingin Anda lakukan?
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={handleSaveAndBack}
                                disabled={isSaving}
                                className="w-full sm:flex-1 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>Simpan & Kembali</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDiscardAndBack}
                                disabled={isSaving}
                                className="w-full sm:flex-1 py-2.5 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-bold text-xs rounded-xl transition cursor-pointer"
                            >
                                Buang Perubahan
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsUnsavedPromptOpen(false)}
                                disabled={isSaving}
                                className="w-full sm:w-auto py-2.5 px-4 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition cursor-pointer"
                            >
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Atur Urutan Daftar Isi */}
            <ReorderChaptersModal
                isOpen={isReorderModalOpen}
                onClose={() => setIsReorderModalOpen(false)}
                bookTitle={availableBooks.find(b => b.slug === lessonData.bookSlug)?.title || lessonData.bookSlug}
                bookSlug={lessonData.bookSlug}
                initialChapters={bookChaptersForReorder.length > 0 ? bookChaptersForReorder : [lessonData]}
                onSaveOrders={async (bSlug, reorderedList) => {
                    await updateChapterOrdersInSupabase(bSlug, reorderedList);
                    // Update local lesson order
                    const currentIdx = reorderedList.findIndex(c => (c.chapterSlug || c.id) === (lessonData.chapterSlug || lessonData.id || lessonId));
                    if (currentIdx !== -1) {
                        pushSnapshot(lessonData);
                        setLessonData(prev => ({
                            ...prev,
                            order: currentIdx + 1,
                            chapterIndex: currentIdx + 1
                        }));
                    }
                    alert('Urutan daftar isi kitab berhasil diperbarui di cloud!');
                }}
            />
            {/* Floating Find & Replace Toolbar (Ctrl + F / Ctrl + H) */}
            <FindReplaceBar
                isOpen={isFindBarOpen}
                onClose={() => setIsFindBarOpen(false)}
                mode={findMode}
                onToggleMode={() => setFindMode(prev => prev === 'find' ? 'replace' : 'find')}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                replaceQuery={replaceQuery}
                onReplaceQueryChange={setReplaceQuery}
                matches={searchMatches}
                activeMatchIndex={activeMatchIndex}
                onNavigateMatch={handleNavigateMatch}
                onJumpToMatch={handleJumpToMatch}
                options={findOptions}
                onOptionsChange={setFindOptions}
                onReplaceCurrent={handleReplaceCurrent}
                onReplaceAll={handleReplaceAll}
                totalChapters={sortedBookChapters.length}
                isProcessing={isReplacingBook}
            />
        </div>
    );
};

export default StudioEditor;
