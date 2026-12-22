import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
    Languages,
    Scale,
    Sparkles,
    Zap,
    ChevronLeft,
    ChevronRight,
    Minus,
    Plus,
    Eye,
    EyeOff,
    PanelRight,
    Wand2,
    Save,
    Check,
    X,
    Loader2,
    Maximize2,
    ExternalLink,
    Flag,
    StickyNote,
    Trash2,
    BookOpen,
    Type,
    Copy,
    Eraser,
    Columns2,
    Columns4,
    SlidersHorizontal
} from 'lucide-react';
import Word from '../learning/Word';
import ErabComposerModal from './ErabComposerModal';
import ErabJsonPasteBox from './ErabJsonPasteBox';
import QuickInsertHelper from './QuickInsertHelper';
import unifiedLogatData from '../../data/rumus-logat-unified.json';
import { getEffectivePaletteGroups } from '../../services/rumusLogatService';
import DictionaryPreviewModal from './DictionaryPreviewModal';
import { getMemorizedLexicon, saveLexiconToMemory } from '../../services/lexiconMemoryService';
import { removeHarakat, HARAKAT_OPTIONS } from '../../utils/studioUtils';

const DEFAULT_KEEP_HARAKAT = Object.fromEntries(HARAKAT_OPTIONS.map(h => [h.id, h.defaultKeep]));

const FLAG_CONFIG = {
    review: { label: 'Perlu Tinjau', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', dot: 'bg-amber-500', icon: '🟡' },
    done: { label: 'Selesai', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-500', icon: '🟢' },
    question: { label: 'Ada Tanya', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30', dot: 'bg-blue-500', icon: '🔵' },
    error: { label: 'Ada Error', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 border-red-500/30', dot: 'bg-red-500', icon: '🔴' },
};

// Helper parse string simbol_logat (e.g. "top-right:U., bottom:Or") ke array objek
const parseLogatSymbols = (simbolLogatProp) => {
    if (!simbolLogatProp) return [];
    if (Array.isArray(simbolLogatProp)) {
        return simbolLogatProp.map(s => {
            if (typeof s === 'object' && s !== null) return s;
            const str = String(s || '').trim();
            const colon = str.indexOf(':');
            if (colon !== -1) {
                return { position: str.substring(0, colon).trim(), symbol: str.substring(colon + 1).trim() };
            }
            return { position: 'top-right', symbol: str };
        });
    }
    const raw = String(simbolLogatProp).trim();
    if (!raw) return [];

    return raw.split(',').map(item => {
        const str = item.trim();
        const colon = str.indexOf(':');
        if (colon !== -1) {
            return { position: str.substring(0, colon).trim(), symbol: str.substring(colon + 1).trim() };
        }
        return { position: 'top-right', symbol: str };
    }).filter(s => s.symbol);
};

const ZenWordDock = ({
    word,
    selectedWordLoc,
    totalWords,
    wordIndexInChapter,
    flatWordList = [],
    onSelectWordLoc,
    onUpdateWord,
    onNavigatePrev,
    onNavigateNext,
    onJumpNextEmpty,
    onApplyToAllSimilar,
    onToggleLayoutMode,
    onSave,
    isSaving = false,
    onNavigatePrevChapter,
    onNavigateNextChapter,
    prevChapterTitle,
    nextChapterTitle,
    currentChapterIndex,
    totalChapters
}) => {
    // -------------------------------------------------------------
    // HOOKS (Dideklarasikan di paling atas untuk mematuhi React Rules of Hooks)
    // -------------------------------------------------------------
    const [zenTab, setZenTab] = useState('makna'); // 'lafaz' | 'makna' | 'nahwu' | 'catatan'
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Layout Tab Makna: 'focus' (2 kolom lega: Latin + Pegon terpilih) | 'matrix' (4 kolom komparatif)
    const [maknaLayoutMode, setMaknaLayoutMode] = useState('focus');
    const [zenPegonLang, setZenPegonLang] = useState('id'); // 'id' | 'su' | 'jv'

    const [contextPrevCount, setContextPrevCount] = useState(2);
    const [contextNextCount, setContextNextCount] = useState(2);
    const [previewLang, setPreviewLang] = useState('auto');
    const [previewHarakat, setPreviewHarakat] = useState(true);
    const [previewShowLogat, setPreviewShowLogat] = useState(true);
    const [isPreviewVisible, setIsPreviewVisible] = useState(true);
    const [previewScale, setPreviewScale] = useState(() => {
        try {
            const saved = localStorage.getItem('zen_dock_preview_scale');
            return saved ? Math.min(2.2, Math.max(0.6, parseFloat(saved))) : 1;
        } catch (e) {
            return 1;
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('zen_dock_preview_scale', String(previewScale));
        } catch (e) {
            // ignore
        }
    }, [previewScale]);

    const [activeFocusedField, setActiveFocusedField] = useState('terjemahan');
    const [isErabModalOpen, setIsErabModalOpen] = useState(false);
    const [flagDropdownOpen, setFlagDropdownOpen] = useState(false);
    const [keepHarakat, setKeepHarakat] = useState(DEFAULT_KEEP_HARAKAT);
    const [showGundulOptions, setShowGundulOptions] = useState(false);
    const toggleKeepHarakat = (id) => {
        setKeepHarakat(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Palet Logat Tematik Terstruktur dari Data Terpadu & StudioRumuzEditor (wajib di top-level sebelum early return)
    const [logatGroups, setLogatGroups] = useState(() => getEffectivePaletteGroups());

    useEffect(() => {
        const syncPalette = () => {
            setLogatGroups(getEffectivePaletteGroups());
        };
        window.addEventListener('sorogan-palette-updated', syncPalette);
        window.addEventListener('storage', syncPalette);
        return () => {
            window.removeEventListener('sorogan-palette-updated', syncPalette);
            window.removeEventListener('storage', syncPalette);
        };
    }, []);

    // Item simbol logat terpopuler yang aktif di palet untuk akses cepat di Tab Makna
    const quickLogatItems = useMemo(() => {
        const preferredSymbols = ['م', 'خ', 'ف', 'مف', 'حل', 'تم', 'ج', 'مض', 'ص', 'ع', 'مت', 'فع'];
        const allItems = logatGroups.flatMap(g => (g.items || []).map(it => ({ ...it, color: g.color })));
        const matched = [];
        for (const sym of preferredSymbols) {
            const found = allItems.find(it => it.symbol === sym);
            if (found && !matched.some(m => m.symbol === sym)) matched.push(found);
        }
        return matched.length > 0 ? matched : allItems.slice(0, 12);
    }, [logatGroups]);

    // Refs untuk input teks Arab, terjemah & pegon agar sisip cepat tepat di posisi kursor
    const inputRefs = {
        berharakat: useRef(null),
        gundul: useRef(null),
        terjemahan: useRef(null),
        pegon_id: useRef(null),
        pegon_su: useRef(null),
        pegon_jv: useRef(null)
    };

    // Lock body scroll when fullscreen
    useEffect(() => {
        if (isFullscreen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isFullscreen]);

    const [justSaved, setJustSaved] = useState(false);
    const [showDictPreview, setShowDictPreview] = useState(false);
    const prevIsSavingRef = useRef(isSaving);

    useEffect(() => {
        if (prevIsSavingRef.current && !isSaving) {
            setJustSaved(true);
            const timer = setTimeout(() => setJustSaved(false), 2500);
            return () => clearTimeout(timer);
        }
        prevIsSavingRef.current = isSaving;
    }, [isSaving]);

    // Keyboard shortcut Alt+Z to toggle Zen Mode fullscreen
    useEffect(() => {
        const handler = (e) => {
            if (e.altKey && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                setIsFullscreen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    // Keyboard shortcuts in fullscreen: Escape to exit, Ctrl+S to save, Alt+ArrowLeft/Right to navigate words, Alt+ArrowUp/Down to switch translation fields
    useEffect(() => {
        if (!isFullscreen) return;
        const handler = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                setIsFullscreen(false);
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                onSave?.();
            }
            if ((e.altKey) && e.key === 'ArrowLeft') {
                e.preventDefault();
                onNavigateNext?.();
            }
            if ((e.altKey) && e.key === 'ArrowRight') {
                e.preventDefault();
                onNavigatePrev?.();
            }
            if (e.altKey && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
                e.preventDefault();
                const tabs = ['lafaz', 'makna', 'nahwu', 'catatan'];
                const targetTab = tabs[parseInt(e.key, 10) - 1];
                if (targetTab) setZenTab(targetTab);
            }
            if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                e.preventDefault();
                setZenTab('makna');
                const TRANSLATION_FIELDS = ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'];
                setActiveFocusedField(prevField => {
                    const currentIdx = TRANSLATION_FIELDS.indexOf(prevField);
                    const validIdx = currentIdx === -1 ? 0 : currentIdx;
                    const nextIdx = e.key === 'ArrowUp'
                        ? (validIdx + 1) % TRANSLATION_FIELDS.length
                        : (validIdx - 1 + TRANSLATION_FIELDS.length) % TRANSLATION_FIELDS.length;
                    const nextField = TRANSLATION_FIELDS[nextIdx];

                    requestAnimationFrame(() => {
                        const el = inputRefs[nextField]?.current;
                        if (el) {
                            el.focus();
                            try {
                                const len = el.value.length;
                                el.setSelectionRange(len, len);
                            } catch (err) {
                                // ignore
                            }
                        }
                    });

                    return nextField;
                });

            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isFullscreen, onNavigatePrev, onNavigateNext, onSave]);

    // Cari indeks kata aktif di flat list
    const currentFlatIdx = useMemo(() => {
        if (!selectedWordLoc || !Array.isArray(flatWordList) || flatWordList.length === 0) return -1;
        return flatWordList.findIndex(
            item => item.pIndex === selectedWordLoc.pIndex && item.wIndex === selectedWordLoc.wIndex
        );
    }, [selectedWordLoc, flatWordList]);

    // Kata-kata sekeliling untuk ta'alluq target di ErabComposerModal
    const surroundingWords = useMemo(() => {
        if (!Array.isArray(flatWordList) || currentFlatIdx === -1) return [];
        const start = Math.max(0, currentFlatIdx - 10);
        const end = Math.min(flatWordList.length, currentFlatIdx + 11);
        return flatWordList.slice(start, end).map(item => item.word);
    }, [flatWordList, currentFlatIdx]);

    // Kata-kata sebelum kata aktif (dalam urutan baca Arab RTL, kata sebelumnya di sebelah KANAN)
    const wordsBefore = useMemo(() => {
        if (currentFlatIdx <= 0 || !Array.isArray(flatWordList)) return [];
        const start = Math.max(0, currentFlatIdx - contextPrevCount);
        return flatWordList.slice(start, currentFlatIdx);
    }, [currentFlatIdx, flatWordList, contextPrevCount]);

    // Kata-kata sesudah kata aktif (dalam urutan baca Arab RTL, kata sesudahnya di sebelah KIRI)
    const wordsAfter = useMemo(() => {
        if (currentFlatIdx === -1 || !Array.isArray(flatWordList)) return [];
        const end = Math.min(flatWordList.length, currentFlatIdx + 1 + contextNextCount);
        return flatWordList.slice(currentFlatIdx + 1, end);
    }, [currentFlatIdx, flatWordList, contextNextCount]);

    // Bahasa terjemahan aktif yang sedang di-preview
    // Jika 'auto', preview akan otomatis mengikuti input field yang sedang difokuskan pengguna!
    const effectivePreviewLang = useMemo(() => {
        if (previewLang !== 'auto') return previewLang;
        if (activeFocusedField === 'pegon_su') return 'pegon_su';
        if (activeFocusedField === 'pegon_jv') return 'pegon_jv';
        if (activeFocusedField === 'pegon_id') return 'pegon_id';
        return 'indonesia';
    }, [previewLang, activeFocusedField]);

    // Objek data kata aktif untuk preview asli 100%
    const activePreviewWordData = useMemo(() => {
        if (!word) return null;

        // Pilih teks pegon sesuai bahasa yang aktif
        let pegonDisplay = '';
        if (effectivePreviewLang === 'pegon_su') {
            pegonDisplay = word.pegon_su || '';
        } else if (effectivePreviewLang === 'pegon_jv') {
            pegonDisplay = word.pegon_jv || '';
        } else {
            // pegon_id atau indonesia — keduanya tetap tampilkan pegon_id
            pegonDisplay = word.pegon_id || word.pegon || '';
        }

        // terjemahan latin hanya muncul saat effectivePreviewLang === 'indonesia'
        const translationDisplay = typeof word.terjemahan === 'object'
            ? (word.terjemahan?.indonesia || '')
            : (word.terjemahan || '');

        return {
            ...word,
            berharakat: word.berharakat || word.arab || word.arabic || '',
            gundul: word.gundul || '',
            terjemahan: translationDisplay,
            pegon: pegonDisplay,
            pegon_id: word.pegon_id || word.pegon || '',
            pegon_su: word.pegon_su || '',
            pegon_jv: word.pegon_jv || '',
            simbol_logat: word.simbol_logat || word.simbolLogat || []
        };
    }, [word, effectivePreviewLang]);

    // Generator kata konteks di preview
    const getContextWordData = (w) => {
        let pegonDisplay = w.pegon_id || w.pegon || '';
        let translationDisplay = w.terjemahan || '';

        if (effectivePreviewLang === 'pegon_su') {
            pegonDisplay = w.pegon_su || '';
        } else if (effectivePreviewLang === 'pegon_jv') {
            pegonDisplay = w.pegon_jv || '';
        } else if (effectivePreviewLang === 'pegon_id') {
            pegonDisplay = w.pegon_id || w.pegon || '';
        }

        return {
            ...w,
            berharakat: w.berharakat || w.arab || w.arabic || '',
            gundul: w.gundul || '',
            terjemahan: translationDisplay,
            pegon: pegonDisplay,
            pegon_id: w.pegon_id || w.pegon || '',
            pegon_su: w.pegon_su || '',
            pegon_jv: w.pegon_jv || '',
            simbol_logat: w.simbol_logat || w.simbolLogat || []
        };
    };

    // -------------------------------------------------------------
    // -------------------------------------------------------------
    // EARLY RETURN JIKA BELUM ADA KATA YANG DIPILIH (FLOATING HINT)
    // -------------------------------------------------------------
    if (!word || !selectedWordLoc) {
        return (
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-card/95 backdrop-blur-md border border-border shadow-lg px-4 py-2.5 rounded-full text-xs font-semibold text-muted-foreground flex items-center gap-2 select-none pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-200">
                <Maximize2 className="w-3.5 h-3.5 text-primary" />
                <span>Pilih salah satu kata pada naskah untuk membuka Mode Zen</span>
            </div>
        );
    }

    const { pIndex, wIndex } = selectedWordLoc;

    const currentTrans = typeof word.terjemahan === 'object'
        ? (word.terjemahan?.indonesia || '')
        : (word.terjemahan || '');

    const currentLogat = Array.isArray(word.simbol_logat)
        ? word.simbol_logat.map(s => typeof s === 'object' ? (s.position || 'top-right') + ':' + (s.symbol || '') : s).join(', ')
        : (word.simbol_logat || word.simbolLogat || '');

    const parsedLogatList = parseLogatSymbols(word.simbol_logat || word.simbolLogat);

    // Helper sisip token atau kurung siku tepat setelah kursor teks aktif
    const handleInsertTokenAtCursor = (targetField, token) => {
        const field = ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'].includes(targetField)
            ? targetField
            : (activeFocusedField && ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'].includes(activeFocusedField) ? activeFocusedField : 'terjemahan');

        const inputEl = inputRefs[field]?.current;
        const currentVal = (field === 'terjemahan'
            ? (typeof word?.terjemahan === 'object' ? (word?.terjemahan?.indonesia || '') : (word?.terjemahan || ''))
            : (word?.[field] || ''));

        const isPegon = field.startsWith('pegon_');
        let newText = '';
        let newCursorPos = 0;

        if (inputEl && typeof inputEl.selectionStart === 'number') {
            const start = inputEl.selectionStart;
            const end = inputEl.selectionEnd;

            const before = currentVal.substring(0, start);
            const after = currentVal.substring(end);

            // Spasi otomatis dinonaktifkan pada Pegon agar harakat dan huruf khusus tidak terpisah spasi
            const needLeadingSpace = !isPegon && before.length > 0 && !/\s$/.test(before);
            const needTrailingSpace = !isPegon && after.length > 0 && !/^\s/.test(after);

            const insertText = (needLeadingSpace ? ' ' : '') + token + (needTrailingSpace ? ' ' : '');
            newText = before + insertText + after;
            newCursorPos = start + insertText.length;
        } else {
            const needSpace = !isPegon && currentVal.length > 0 && !/\s$/.test(currentVal);
            newText = currentVal + (needSpace ? ' ' : '') + token;
            newCursorPos = newText.length;
        }

        onUpdateWord(field, newText);
        if (field === 'pegon_id') {
            onUpdateWord('pegon', newText);
        }

        if (inputEl) {
            requestAnimationFrame(() => {
                try {
                    inputEl.focus();
                    inputEl.setSelectionRange(newCursorPos, newCursorPos);
                } catch (err) {
                    // ignore
                }
            });
        }
    };

    // Helper sisip kurung siku tepat di kursor
    const handleInsertBracket = (fieldName) => {
        handleInsertTokenAtCursor(fieldName, '[...]');
    };

    // Helper sisip token pemisah (|| atau |) langsung ke kolom yang sedang difokuskan pengguna
    const handleInsertTokenAtActiveField = (token) => {
        const targetField = (activeFocusedField && inputRefs[activeFocusedField])
            ? activeFocusedField
            : (effectivePreviewLang !== 'indonesia' ? effectivePreviewLang : 'terjemahan');
        handleInsertTokenAtCursor(targetField, token);
    };

    // Helper sisip karakter harakat/abjad virtual langsung ke posisi kursor input teks berharakat
    const handleInsertHarakatChar = (char) => {
        const inputEl = inputRefs.berharakat?.current;
        const currentVal = word.berharakat || word.arab || word.arabic || '';
        let newText = '';
        let newCursorPos = 0;

        if (inputEl && typeof inputEl.selectionStart === 'number') {
            const start = inputEl.selectionStart;
            const end = inputEl.selectionEnd;
            const before = currentVal.substring(0, start);
            const after = currentVal.substring(end);
            newText = before + char + after;
            newCursorPos = start + char.length;
        } else {
            newText = currentVal + char;
            newCursorPos = newText.length;
        }

        onUpdateWord('berharakat', newText);

        if (inputEl) {
            requestAnimationFrame(() => {
                try {
                    inputEl.focus();
                    inputEl.setSelectionRange(newCursorPos, newCursorPos);
                } catch (e) {
                    // ignore
                }
            });
        }
    };

    // Helper tambah shortcut logat
    const handleAddLogatShortcut = (symbolCode) => {
        if (!symbolCode) return;
        let currentArr = parseLogatSymbols(word.simbol_logat || word.simbolLogat);
        const incoming = parseLogatSymbols(symbolCode);

        incoming.forEach(inc => {
            const existsIndex = currentArr.findIndex(x => x.position === inc.position);
            if (existsIndex !== -1) {
                currentArr[existsIndex] = inc;
            } else {
                currentArr.push(inc);
            }
        });

        const newStr = currentArr.map(s => s.position + ':' + s.symbol).join(', ');
        onUpdateWord('simbol_logat', newStr);
    };


    // -----------------------------------------------------------------------
    // Computed values (outside the portal, so they're always available)
    // -----------------------------------------------------------------------
    const wordArabic = word?.berharakat || word?.arab || word?.arabic || word?.gundul || 'â€”';
    const currentFlag = word?._flag || null;
    const flagCfg = currentFlag ? FLAG_CONFIG[currentFlag] : null;

    // -----------------------------------------------------------------------
    // FULLSCREEN PORTAL CONTENT
    // -----------------------------------------------------------------------
    const fullscreenContent = (
        <div className="fixed inset-0 z-[9999] flex flex-col bg-background">
            {/* â”€â”€ TOP BAR â”€â”€ */}
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-border bg-card shrink-0 gap-3">
                {/* Left: word + nav */}
                <div className="flex items-center gap-3 min-w-0">
                    <span className="font-arabic text-2xl font-bold leading-none shrink-0" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{wordArabic}</span>
                    <div className="shrink-0">
                        <div className="text-[10px] text-muted-foreground font-bold">P#{pIndex + 1}</div>
                        <div className="text-[11px] text-foreground font-semibold">
                            Kata {(wordIndexInChapter ?? wIndex) + 1}/{totalWords}
                        </div>
                    </div>

                    {/* Flag badge dropdown */}
                    <div className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() => setFlagDropdownOpen(o => !o)}
                            className={`px-2 py-1 rounded-xl border text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${flagCfg ? `${flagCfg.bg} ${flagCfg.color}` : 'border-border text-muted-foreground hover:bg-muted'
                                }`}
                            title="Tandai kata ini"
                        >
                            {flagCfg ? <span>{flagCfg.icon}</span> : <Flag className="w-3 h-3" />}
                            <span className="hidden sm:inline">{flagCfg ? flagCfg.label : 'Tandai'}</span>
                        </button>
                        {flagDropdownOpen && (
                            <div className="absolute left-0 top-full mt-1 z-50 bg-card border border-border rounded-2xl shadow-2xl p-1.5 min-w-[160px] animate-in fade-in slide-in-from-top-2">
                                <button type="button" onClick={() => { onUpdateWord('_flag', null); setFlagDropdownOpen(false); }}
                                    className="w-full px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-muted-foreground hover:bg-muted text-left flex items-center gap-2 cursor-pointer transition">
                                    <span className="w-3 h-3 rounded-full bg-muted-foreground/30" /> Hapus Tanda
                                </button>
                                {Object.entries(FLAG_CONFIG).map(([key, cfg]) => (
                                    <button key={key} type="button"
                                        onClick={() => { onUpdateWord('_flag', key); setFlagDropdownOpen(false); }}
                                        className={`w-full px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-left flex items-center gap-2 cursor-pointer transition hover:bg-muted ${currentFlag === key ? cfg.bg + ' ' + cfg.color : 'text-foreground'
                                            }`}>
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
                                        {cfg.icon} {cfg.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button type="button" onClick={onJumpNextEmpty} className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0" title="Lompat ke kata kosong">
                        <Zap className="w-3 h-3" /><span className="hidden sm:inline">Kosong</span>
                    </button>

                    {/* Navigasi Bab Sebelumnya / Berikutnya */}
                    {(onNavigatePrevChapter || onNavigateNextChapter) && (
                        <div className="flex items-center gap-0.5 p-0.5 bg-muted/60 rounded-xl border border-border shrink-0 ml-1" title="Navigasi Bab/Pasal">
                            <button
                                type="button"
                                onClick={onNavigatePrevChapter}
                                disabled={!onNavigatePrevChapter}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                title={prevChapterTitle ? `Bab Sebelumnya: ${prevChapterTitle}` : 'Sudah di bab pertama'}
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[9px] font-bold text-muted-foreground px-1 select-none flex items-center gap-1">
                                <BookOpen className="w-3 h-3 text-primary" />
                                {typeof currentChapterIndex === 'number' && typeof totalChapters === 'number' ? `${currentChapterIndex + 1}/${totalChapters}` : 'Bab'}
                            </span>
                            <button
                                type="button"
                                onClick={onNavigateNextChapter}
                                disabled={!onNavigateNextChapter}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                title={nextChapterTitle ? `Bab Berikutnya: ${nextChapterTitle}` : 'Sudah di bab terakhir'}
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Center: view toggles */}
                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    <button type="button" onClick={() => setPreviewHarakat(p => !p)} className={`px-2 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${previewHarakat ? 'bg-primary/10 text-primary border-primary/30' : 'border-border text-muted-foreground hover:bg-muted'}`} title="Toggle Harakat/Gundul">
                        <Sparkles className="w-3 h-3" /><span>{previewHarakat ? 'Harakat' : 'Gundul'}</span>
                    </button>
                    <button type="button" onClick={() => setPreviewShowLogat(p => !p)} className={`px-2 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${previewShowLogat ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'border-border text-muted-foreground hover:bg-muted'}`} title="Toggle Simbol Logat">
                        {previewShowLogat ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>Logat</span>
                    </button>
                    <button type="button" onClick={() => setIsPreviewVisible(p => !p)} className="p-1.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer" title={isPreviewVisible ? 'Sembunyikan Preview' : 'Tampilkan Preview'}>
                        {isPreviewVisible ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                </div>

                {/* Right: Save + Exit */}
                <div className="flex items-center gap-2 shrink-0">
                    {onSave && (
                        <button
                            type="button"
                            onClick={onSave}
                            disabled={isSaving}
                            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shadow-sm ${justSaved
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                }`}
                            title="Simpan Perubahan ke Supabase (Ctrl+S)"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Menyimpan...</span>
                                </>
                            ) : justSaved ? (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Tersimpan!</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Simpan</span>
                                </>
                            )}
                        </button>
                    )}
                    <button type="button" onClick={() => setIsFullscreen(false)} className="px-3 py-2 rounded-xl border border-border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer hover:bg-muted text-foreground" title="Keluar Mode Zen (Esc)">
                        <X className="w-3.5 h-3.5" />
                        {/* <span className="hidden sm:inline">Keluar Zen</span> */}
                    </button>
                </div>
            </div>

            {/* â”€â”€ PREVIEW STRIP â”€â”€ */}
            {isPreviewVisible && (
                <div className="px-6 py-4 border-b border-border bg-gradient-to-b from-muted/30 to-transparent shrink-0 min-h-[165px] sm:min-h-[180px] flex flex-col justify-between">
                    <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-border/40 text-[10px] gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-muted-foreground">Pratinjau Kata:</span>
                            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                {effectivePreviewLang === 'indonesia' ? 'Terjemah Latin' : effectivePreviewLang === 'pegon_id' ? 'Pegon ID' : effectivePreviewLang === 'pegon_su' ? 'Pegon SU' : 'Pegon JV'}
                            </span>
                            {previewLang === 'auto' && <span className="text-[9px] text-muted-foreground italic">(otomatis)</span>}

                            {/* Kontrol Ukuran Teks Preview: Dua Tombol - dan + Proporsional */}
                            <div className="flex items-center gap-0.5 bg-muted/60 border border-border rounded-lg p-0.5 ml-1">
                                <button
                                    type="button"
                                    onClick={() => setPreviewScale(s => Math.max(0.6, +(s - 0.1).toFixed(2)))}
                                    className="p-1 hover:bg-card rounded cursor-pointer text-muted-foreground hover:text-foreground transition disabled:opacity-30"
                                    title="Kecilkan Ukuran Teks Preview (-)"
                                    disabled={previewScale <= 0.6}
                                >
                                    <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="text-[9px] font-bold px-1 text-foreground min-w-[28px] text-center select-none" title="Ukuran Teks Preview">
                                    {Math.round(previewScale * 100)}%
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPreviewScale(s => Math.min(2.2, +(s + 0.1).toFixed(2)))}
                                    className="p-1 hover:bg-card rounded cursor-pointer text-muted-foreground hover:text-foreground transition disabled:opacity-30"
                                    title="Besarkan Ukuran Teks Preview (+)"
                                    disabled={previewScale >= 2.2}
                                >
                                    <Plus className="w-2.5 h-2.5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-muted-foreground hidden sm:inline">Bahasa:</span>
                            {['auto', 'indonesia', 'pegon_id', 'pegon_su', 'pegon_jv'].map((langKey) => (
                                <button key={langKey} type="button" onClick={() => setPreviewLang(langKey)} className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${previewLang === langKey ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted'}`}>
                                    {langKey === 'auto' ? 'Auto' : langKey === 'indonesia' ? 'Latin' : langKey.replace('pegon_', '').toUpperCase()}
                                </button>
                            ))}

                            {/* Tombol Sisip Cepat Penanda || dan | untuk Pratinjau */}
                            <div className="flex items-center gap-1 pl-1.5 border-l border-border/50 ml-1">
                                <button
                                    type="button"
                                    onClick={() => handleInsertTokenAtActiveField(' || ')}
                                    className="px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold font-mono transition cursor-pointer shadow-2xs hover:scale-105 active:scale-95 flex items-center gap-1"
                                    title="Sisip penanda || (bagi pegon per sub-kata Arab) ke kolom aktif"
                                >
                                    <span>||</span>
                                    <span className="hidden sm:inline font-sans text-[9px] font-medium">Sub-kata</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleInsertTokenAtActiveField(' | ')}
                                    className="px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold font-mono transition cursor-pointer shadow-2xs hover:scale-105 active:scale-95 flex items-center gap-1"
                                    title="Sisip penanda | (potong baris baru manual) ke kolom aktif"
                                >
                                    <span>|</span>
                                    <span className="hidden sm:inline font-sans text-[9px] font-medium">Baris Baru</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 py-2 flex-1 min-h-[110px] sm:min-h-[125px]">
                        <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-xl border border-border shrink-0">
                            <button type="button" onClick={onNavigateNext} disabled={wordIndexInChapter >= totalWords - 1} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 transition cursor-pointer" title="Kata Berikutnya (Alt+←)">
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 p-1 bg-muted/60 rounded-xl border border-border text-[10px]">
                            <button type="button" onClick={() => setContextNextCount(p => Math.max(0, p - 1))} className="p-1 hover:bg-card rounded-md cursor-pointer text-muted-foreground hover:text-foreground"><Minus className="w-2.5 h-2.5" /></button>
                            <span className="font-bold px-1 text-foreground">+{contextNextCount}</span>
                            <button type="button" onClick={() => setContextNextCount(p => Math.min(6, p + 1))} className="p-1 hover:bg-card rounded-md cursor-pointer text-muted-foreground hover:text-foreground"><Plus className="w-2.5 h-2.5" /></button>
                        </div>
                        <div className="flex-1 flex items-center justify-center overflow-x-auto [scrollbar-width:none] pt-7 pb-3 px-3">
                            <div
                                className="inline-flex items-center gap-6 sm:gap-8 min-w-max transition-all duration-200"
                                dir="rtl"
                                style={{
                                    fontFamily: '"Noto Naskh Arabic", serif',
                                    '--arabic-font-family': '"Noto Naskh Arabic", serif',
                                    '--arabic-font-size': `${1.875 * previewScale}rem`,
                                    '--ngalogat-font-size': `${1.35 * previewScale}rem`,
                                    '--pegon-font-size': `${1.05 * previewScale}rem`,
                                    '--tooltip-font-size': `${0.875 * previewScale}rem`,
                                    '--word-spacing': `${0.35 * previewScale}rem`,
                                    fontSize: `${1.875 * previewScale}rem`
                                }}
                            >
                                {wordsBefore.map((item, idx) => {
                                    const nextItem = idx < wordsBefore.length - 1 ? wordsBefore[idx + 1]?.word : word;
                                    const itemNextHasPegon = Boolean(nextItem && (nextItem.pegon || nextItem.terjemahan || nextItem.pegon_id || nextItem.pegon_su || nextItem.pegon_jv));
                                    return (
                                        <div
                                            key={`fs-prev-${item.pIndex}-${item.wIndex}`}
                                            onClick={() => onSelectWordLoc?.(item.pIndex, item.wIndex)}
                                            className="opacity-50 hover:opacity-100 transition-all cursor-pointer hover:scale-105 pt-4 pb-2 px-2.5 rounded-2xl hover:bg-muted/50 text-center shrink-0 overflow-visible"
                                        >
                                            <Word
                                                wordData={getContextWordData(item.word)}
                                                translationLang={effectivePreviewLang}
                                                isHarakatVisible={previewHarakat}
                                                isTranslationVisible={effectivePreviewLang === 'indonesia'}
                                                isNgaLogatVisible={previewShowLogat}
                                                isPegonVisible={effectivePreviewLang.startsWith('pegon_')}
                                                nextHasPegon={itemNextHasPegon}
                                            />
                                        </div>
                                    );
                                })}
                                <div className="relative inline-flex flex-col items-center justify-center pt-4 pb-2 px-3 rounded-2xl bg-muted/40 border border-border/60 scale-105 z-10 shrink-0 overflow-visible shadow-xs">
                                    {(() => {
                                        const activeNextWord = wordsAfter.length > 0 ? wordsAfter[0]?.word : undefined;
                                        const activeNextHasPegon = activeNextWord !== undefined
                                            ? Boolean(activeNextWord && (activeNextWord.pegon || activeNextWord.terjemahan || activeNextWord.pegon_id || activeNextWord.pegon_su || activeNextWord.pegon_jv))
                                            : true;
                                        return (
                                            <Word
                                                wordData={activePreviewWordData}
                                                translationLang={effectivePreviewLang}
                                                isHarakatVisible={previewHarakat}
                                                isTranslationVisible={effectivePreviewLang === 'indonesia'}
                                                isNgaLogatVisible={previewShowLogat}
                                                isPegonVisible={effectivePreviewLang.startsWith('pegon_')}
                                                nextHasPegon={activeNextHasPegon}
                                            />
                                        );
                                    })()}
                                </div>
                                {wordsAfter.map((item, idx) => {
                                    const nextAfterItem = wordsAfter[idx + 1]?.word;
                                    const afterNextHasPegon = nextAfterItem !== undefined
                                        ? Boolean(nextAfterItem && (nextAfterItem.pegon || nextAfterItem.terjemahan || nextAfterItem.pegon_id || nextAfterItem.pegon_su || nextAfterItem.pegon_jv))
                                        : true;
                                    return (
                                        <div
                                            key={`fs-next-${item.pIndex}-${item.wIndex}`}
                                            onClick={() => onSelectWordLoc?.(item.pIndex, item.wIndex)}
                                            className="opacity-50 hover:opacity-100 transition-all cursor-pointer hover:scale-105 pt-4 pb-2 px-2.5 rounded-2xl hover:bg-muted/50 text-center shrink-0 overflow-visible"
                                        >
                                            <Word
                                                wordData={getContextWordData(item.word)}
                                                translationLang={effectivePreviewLang}
                                                isHarakatVisible={previewHarakat}
                                                isTranslationVisible={effectivePreviewLang === 'indonesia'}
                                                isNgaLogatVisible={previewShowLogat}
                                                isPegonVisible={effectivePreviewLang.startsWith('pegon_')}
                                                nextHasPegon={afterNextHasPegon}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 p-1 bg-muted/60 rounded-xl border border-border text-[10px]">
                            <button type="button" onClick={() => setContextPrevCount(p => Math.max(0, p - 1))} className="p-1 hover:bg-card rounded-md cursor-pointer text-muted-foreground hover:text-foreground"><Minus className="w-2.5 h-2.5" /></button>
                            <span className="font-bold px-1 text-foreground">+{contextPrevCount}</span>
                            <button type="button" onClick={() => setContextPrevCount(p => Math.min(6, p + 1))} className="p-1 hover:bg-card rounded-md cursor-pointer text-muted-foreground hover:text-foreground"><Plus className="w-2.5 h-2.5" /></button>
                        </div>
                        <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-xl border border-border shrink-0">
                            <button type="button" onClick={onNavigatePrev} disabled={wordIndexInChapter === 0} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 transition cursor-pointer" title="Kata Sebelumnya (Alt+→)">
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* â”€â”€ TAB SWITCHER â”€â”€ */}
            <div className="px-6 py-2 border-b border-border bg-muted/20 shrink-0 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setZenTab('lafaz')} className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${zenTab === 'lafaz' ? 'bg-card text-foreground shadow-xs border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'}`}>
                        <Type className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /><span>🔤 Lafaz Arab</span>
                    </button>
                    <button type="button" onClick={() => setZenTab('makna')} className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${zenTab === 'makna' ? 'bg-card text-foreground shadow-xs border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'}`}>
                        <Languages className="w-3.5 h-3.5 text-primary" /><span>Detail Makna &amp; Terjemah</span>
                    </button>
                    <button type="button" onClick={() => setZenTab('nahwu')} className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${zenTab === 'nahwu' ? 'bg-card text-foreground shadow-xs border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'}`}>
                        <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /><span>Nahwu &amp; Rumuz Logat</span>
                        {parsedLogatList.length > 0 && <span className="px-1.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px]">{parsedLogatList.length}</span>}
                    </button>
                    <button type="button" onClick={() => setZenTab('catatan')} className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer relative ${zenTab === 'catatan' ? 'bg-card text-foreground shadow-xs border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'}`}>
                        <StickyNote className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" /><span>Catatan Editor</span>
                        {word?._note?.trim() && <span className="w-1.5 h-1.5 rounded-full bg-orange-500 inline-block" />}
                    </button>
                </div>
                <div className="text-[11px] text-muted-foreground hidden sm:flex items-center gap-2">
                    <span>Input aktif:</span>
                    <span className="font-bold text-foreground font-mono bg-muted px-2 py-0.5 rounded-lg border border-border">{activeFocusedField}</span>
                    <span className="text-[10px] text-muted-foreground/80 font-mono bg-muted/60 px-1.5 py-0.5 rounded border border-border/50" title="Pindah kolom input terjemahan aktif">Alt+↑ / Alt+↓</span>
                </div>
            </div>

            {/* â”€â”€ SCROLLABLE EDITOR AREA â”€â”€ */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 [scrollbar-width:thin]">
                {/* ── TAB LAFAZ: TEKS BERHARAKAT & GUNDUL BERDAMPINGAN ── */}
                {zenTab === 'lafaz' && (
                    <div className="space-y-3 animate-in fade-in duration-150 max-w-5xl mx-auto">
                        {/* Banner Ringkas & Tombol Salin */}
                        <div className="px-4 py-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between gap-3 text-xs text-cyan-950 dark:text-cyan-200">
                            <div className="flex items-center gap-2 min-w-0">
                                <Type className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                                <span className="truncate"><strong>Penyuntingan Lafaz Arab</strong> — Sesuaikan teks berharakat dan teks gundul secara berdampingan tanpa perlu scroll.</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    const text = word.berharakat || word.arab || word.arabic || '';
                                    if (text) navigator.clipboard?.writeText(text);
                                }}
                                className="px-3 py-1 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:bg-muted transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
                                title="Salin teks Arab ke clipboard"
                            >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Salin</span>
                            </button>
                        </div>

                        {/* Dua Kolom Berdampingan: Berharakat (Kiri) & Gundul (Kanan) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                            {/* KOLOM 1: TEKS BERHARAKAT */}
                            <div className="p-4 bg-card border border-border rounded-2xl space-y-3 shadow-xs flex flex-col justify-between">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                                            <span>Teks Berharakat (Tasykil)</span>
                                        </label>
                                        <span className="text-[11px] text-muted-foreground font-mono">
                                            {(word.berharakat || word.arab || word.arabic || '').length} huruf
                                        </span>
                                    </div>
                                    <input
                                        ref={inputRefs.berharakat}
                                        type="text"
                                        dir="rtl"
                                        value={word.berharakat || word.arab || word.arabic || ''}
                                        onChange={(e) => onUpdateWord('berharakat', e.target.value)}
                                        placeholder="الْكَلِمَةُ"
                                        className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-2xl font-arabic font-bold text-foreground text-center focus:outline-none focus:ring-2 focus:ring-cyan-500/30 shadow-2xs"
                                        style={{ fontFamily: '"Noto Naskh Arabic", serif' }}
                                    />
                                </div>

                                {/* Virtual Harakat Keyboard & Template Simbol Logat Internal */}
                                <div className="pt-2 border-t border-border/60 space-y-2.5">
                                    <div>
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">
                                            Sisip Harakat Cepat di Posisi Kursor:
                                        </span>
                                        <div className="flex flex-wrap gap-1" dir="rtl">
                                            {[
                                                { label: 'ّ', name: 'Tasydid', char: '\u0651' },
                                                { label: 'ٰ', name: 'Dagger Alif', char: '\u0670' },
                                                { label: 'ٱ', name: 'Alif Washlah', char: '\u0671' },
                                                { label: 'ـ', name: 'Tatwil', char: '\u0640' },
                                            ].map(({ label, name, char }) => (
                                                <button
                                                    key={char}
                                                    type="button"
                                                    title={name + ' (' + char + ')'}
                                                    onClick={() => handleInsertHarakatChar(char)}
                                                    className="w-8 h-8 bg-muted/60 hover:bg-cyan-500/10 hover:border-cyan-500/40 hover:text-cyan-700 dark:hover:text-cyan-300 border border-border rounded-xl text-sm font-arabic font-bold flex items-center justify-center transition cursor-pointer active:scale-95 shadow-2xs"
                                                >
                                                    {'ف' + label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-border/60">
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">
                                            Template Simbol Logat Internal (di Kursor):
                                        </span>
                                        <div className="flex flex-wrap gap-1" dir="ltr">
                                            {[
                                                { label: '[م:tr]', code: '[م:tr]', title: 'Kanan atas (contoh: [م:tr])' },
                                                { label: '[ف:tl]', code: '[ف:tl]', title: 'Kiri atas (contoh: [ف:tl])' },
                                                { label: '[ج:br]', code: '[ج:br]', title: 'Kanan bawah (contoh: [ج:br])' },
                                                { label: '[خ:bl]', code: '[خ:bl]', title: 'Kiri bawah (contoh: [خ:bl])' },
                                                { label: '[مت:t]', code: '[مت:t]', title: 'Tengah atas (contoh: [مت:t])' },
                                                { label: '[صح:b]', code: '[صح:b]', title: 'Tengah bawah (contoh: [صح:b])' },
                                                { label: '{[م]:tr}', code: '{[م]:tr}', title: 'Simbol kurung bulat (contoh: {[م]:tr})' },
                                                { label: '[:tr]', code: '[:tr]', title: 'Template kosong (isi simbol sebelum titik dua)' },
                                            ].map((tpl) => (
                                                <button
                                                    key={tpl.code}
                                                    type="button"
                                                    title={tpl.title}
                                                    onClick={() => handleInsertHarakatChar(tpl.code)}
                                                    className="px-2 py-1 bg-muted/60 hover:bg-emerald-500/10 hover:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 border border-border rounded-xl text-[11px] font-mono font-bold transition cursor-pointer active:scale-95 shadow-2xs"
                                                >
                                                    {tpl.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* KOLOM 2: TEKS GUNDUL */}
                            <div className="p-4 bg-card border border-border rounded-2xl space-y-3 shadow-xs flex flex-col justify-between">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-muted-foreground/60"></span>
                                            <span>Teks Gundul (Tanpa Harakat)</span>
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                title="Atur harakat yang dipertahankan saat Otomatis Gundul"
                                                onClick={() => setShowGundulOptions(prev => !prev)}
                                                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                                                    showGundulOptions
                                                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                                                        : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                <SlidersHorizontal className="w-3 h-3" />
                                                <span>Opsi</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const src = word.berharakat || word.arab || word.arabic || '';
                                                    onUpdateWord('gundul', removeHarakat(src, keepHarakat));
                                                }}
                                                className="flex items-center gap-1 text-xs font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                                                title="Otomatis: hapus harakat sesuai pengaturan lalu salin ke teks gundul"
                                            >
                                                <Eraser className="w-3.5 h-3.5" />
                                                <span>Otomatis Gundul</span>
                                            </button>
                                        </div>
                                    </div>
                                    {showGundulOptions && (
                                        <div className="bg-muted/30 border border-border rounded-2xl p-2.5 space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] font-bold text-foreground">Harakat yang dipertahankan:</span>
                                                <span className="text-[10px] text-muted-foreground">Default: Tasydid dipertahankan</span>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {HARAKAT_OPTIONS.map(h => (
                                                    <button
                                                        key={h.id}
                                                        type="button"
                                                        onClick={() => toggleKeepHarakat(h.id)}
                                                        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                                            keepHarakat[h.id]
                                                                ? 'bg-primary/10 border-primary/30 text-primary'
                                                                : 'bg-card border-border text-muted-foreground hover:border-primary/20'
                                                        }`}
                                                    >
                                                        <span className={`w-2.5 h-2.5 rounded-xs border flex items-center justify-center shrink-0 ${
                                                            keepHarakat[h.id] ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                                                        }`}>
                                                            {keepHarakat[h.id] && <Check className="w-2 h-2" />}
                                                        </span>
                                                        <span>{h.label.replace(/\s*\([^)]*\)/, '')}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <input
                                        ref={inputRefs.gundul}
                                        type="text"
                                        dir="rtl"
                                        value={word.gundul || ''}
                                        onChange={(e) => onUpdateWord('gundul', e.target.value)}
                                        placeholder="الكلمة"
                                        className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-2xl font-arabic text-muted-foreground text-center focus:outline-none focus:ring-2 focus:ring-cyan-500/30 shadow-2xs"
                                        style={{ fontFamily: '"Noto Naskh Arabic", serif' }}
                                    />
                                </div>

                                <div className="pt-2 border-t border-border/60 flex-1 flex flex-col justify-between space-y-2">
                                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                                        Digunakan untuk pencarian leksikon, kamus, dan sinkronisasi penyeragaman makna pada kata-kata serupa.
                                    </p>
                                    {word.gundul && onApplyToAllSimilar && (
                                        <button
                                            type="button"
                                            onClick={() => onApplyToAllSimilar(word.gundul, currentTrans || word.pegon_id || word.pegon)}
                                            className="w-full py-1.5 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            title="Salin terjemahan & pegon ini ke semua kata yang sama di naskah"
                                        >
                                            <span>Terapkan ke semua "{word.gundul}"</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {/* ── TAB MAKNA: ADAPTIF (FOKUS 2 KOLOM ATAU MATRIKS 4 KOLOM) ── */}
                {zenTab === 'makna' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                        {/* Selector Mode Layout Makna */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                            <span className="text-xs font-bold text-muted-foreground">Tata Letak Kolom Terjemahan:</span>
                            <div className="inline-flex items-center p-0.5 bg-muted rounded-xl border border-border self-start sm:self-auto">
                                <button
                                    type="button"
                                    onClick={() => setMaknaLayoutMode('focus')}
                                    className={'px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ' + (
                                        maknaLayoutMode === 'focus' ? 'bg-card text-foreground shadow-2xs border border-border/60' : 'text-muted-foreground hover:text-foreground'
                                    )}
                                    title="Mode Fokus: 2 Kolom Lega (Latin + Pegon Pilihan)"
                                >
                                    <Columns2 className="w-3.5 h-3.5 text-primary" />
                                    <span>Mode Fokus (2 Kolom)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMaknaLayoutMode('matrix')}
                                    className={'px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ' + (
                                        maknaLayoutMode === 'matrix' ? 'bg-card text-foreground shadow-2xs border border-border/60' : 'text-muted-foreground hover:text-foreground'
                                    )}
                                    title="Mode Matriks: Bandingkan 4 Kolom Sekaligus"
                                >
                                    <Columns4 className="w-3.5 h-3.5 text-primary" />
                                    <span>Bandingkan Semua (4 Kolom)</span>
                                </button>
                            </div>
                        </div>

                        {/* MODE FOKUS (2 KOLOM LEGA) */}
                        {maknaLayoutMode === 'focus' ? (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* KOLOM 1: Terjemahan Latin */}
                                <div className={'p-4 rounded-3xl border transition-all flex flex-col justify-between ' + (activeFocusedField === 'terjemahan' ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-card border-border')}>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                <span>🇮🇩</span>
                                                <span>Terjemahan Indonesia (Latin)</span>
                                            </label>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => handleInsertBracket('terjemahan')} className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('terjemahan', ' || ')} className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('terjemahan', ' | ')} className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                            </div>
                                        </div>
                                        <textarea
                                            ref={inputRefs.terjemahan}
                                            rows={6}
                                            value={currentTrans}
                                            onFocus={() => setActiveFocusedField('terjemahan')}
                                            onChange={(e) => onUpdateWord('terjemahan', e.target.value)}
                                            placeholder="Ketik terjemahan kata per kata dalam Bahasa Indonesia..."
                                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                                        />
                                    </div>
                                    <div className="pt-2.5 flex items-center justify-between border-t border-border/50 text-[11px]">
                                        <span className="text-muted-foreground">{currentTrans.length} karakter</span>
                                        {currentTrans && onApplyToAllSimilar && (
                                            <button type="button" onClick={() => onApplyToAllSimilar(word.gundul, currentTrans)} className="text-primary hover:underline font-bold cursor-pointer">
                                                Terapkan ke Semua "{word.gundul}"
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* KOLOM 2: Makna Gandul Pegon Pilihan */}
                                <div className={'p-4 rounded-3xl border transition-all flex flex-col justify-between ' + (activeFocusedField.startsWith('pegon_') ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-card border-border')}>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                <span>📜</span>
                                                <span>Makna Gandul (Pegon Pesantren)</span>
                                            </label>

                                            <div className="flex items-center gap-2 flex-wrap">
                                                {/* Sub-tab pilihan bahasa Pegon */}
                                                <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-xl border border-border text-xs">
                                                    {[
                                                        { key: 'id', label: 'Indo' },
                                                        { key: 'su', label: 'Sunda' },
                                                        { key: 'jv', label: 'Jawa' }
                                                    ].map(({ key, label }) => (
                                                        <button
                                                            key={key}
                                                            type="button"
                                                            onClick={() => {
                                                                setZenPegonLang(key);
                                                                setActiveFocusedField('pegon_' + key);
                                                            }}
                                                            className={'px-2.5 py-1 rounded-lg font-bold text-xs transition cursor-pointer ' + (
                                                                zenPegonLang === key ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                                            )}
                                                        >
                                                            {label}
                                                        </button>
                                                    ))}
                                                </div>

                                                {/* Tombol Sisip Cepat Penanda */}
                                                <div className="flex items-center gap-1">
                                                    <button type="button" onClick={() => handleInsertBracket('pegon_' + zenPegonLang)} className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                    <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_' + zenPegonLang, ' || ')} className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                    <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_' + zenPegonLang, ' | ')} className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Textarea Pegon sesuai bahasa aktif */}
                                        {zenPegonLang === 'id' && (
                                            <textarea
                                                ref={inputRefs.pegon_id}
                                                rows={6}
                                                dir="rtl"
                                                value={word.pegon_id || word.pegon || ''}
                                                onFocus={() => setActiveFocusedField('pegon_id')}
                                                onChange={(e) => {
                                                    onUpdateWord('pegon_id', e.target.value);
                                                    onUpdateWord('pegon', e.target.value);
                                                }}
                                                placeholder="Makna gandul Bahasa Indonesia (contoh: utawi sekabehane puji)..."
                                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-base font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                                                style={{ fontFamily: '"Noto Naskh Arabic", serif' }}
                                            />
                                        )}

                                        {zenPegonLang === 'su' && (
                                            <textarea
                                                ref={inputRefs.pegon_su}
                                                rows={6}
                                                dir="rtl"
                                                value={word.pegon_su || ''}
                                                onFocus={() => setActiveFocusedField('pegon_su')}
                                                onChange={(e) => onUpdateWord('pegon_su', e.target.value)}
                                                placeholder="Makna gandul Bahasa Sunda (contoh: ari sadayana puji)..."
                                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-base font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                                                style={{ fontFamily: '"Noto Naskh Arabic", serif' }}
                                            />
                                        )}

                                        {zenPegonLang === 'jv' && (
                                            <textarea
                                                ref={inputRefs.pegon_jv}
                                                rows={6}
                                                dir="rtl"
                                                value={word.pegon_jv || ''}
                                                onFocus={() => setActiveFocusedField('pegon_jv')}
                                                onChange={(e) => onUpdateWord('pegon_jv', e.target.value)}
                                                placeholder="Makna gandul Bahasa Jawa (contoh: utawi sakabehane puji)..."
                                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-base font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed"
                                                style={{ fontFamily: '"Noto Naskh Arabic", serif' }}
                                            />
                                        )}
                                    </div>

                                    <div className="pt-2.5 flex items-center justify-between border-t border-border/50 text-[11px]">
                                        <span className="text-muted-foreground">
                                            {((zenPegonLang === 'id' ? (word.pegon_id || word.pegon) : word['pegon_' + zenPegonLang]) || '').length} huruf
                                        </span>
                                        {onApplyToAllSimilar && ((zenPegonLang === 'id' ? (word.pegon_id || word.pegon) : word['pegon_' + zenPegonLang])) && (
                                            <button
                                                type="button"
                                                onClick={() => onApplyToAllSimilar(word.gundul, (zenPegonLang === 'id' ? (word.pegon_id || word.pegon) : word['pegon_' + zenPegonLang]))}
                                                className="text-primary hover:underline font-bold cursor-pointer"
                                            >
                                                Terapkan ke Semua "{word.gundul}"
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* MODE MATRIKS (4 KOLOM KOMPARATIF SEPERTI SEMULA) */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {/* KOLOM 1: Terjemahan Indonesia */}
                                <div className={'p-3 rounded-2xl border transition-all flex flex-col justify-between ' + (activeFocusedField === 'terjemahan' ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-background border-border')}>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-foreground flex items-center gap-1"><span>🇮🇩</span><span>Terjemah Indonesia (Latin)</span></label>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => handleInsertBracket('terjemahan')} className="text-[10px] px-1 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('terjemahan', ' || ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('terjemahan', ' | ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                            </div>
                                        </div>
                                        <textarea ref={inputRefs.terjemahan} rows={4} value={currentTrans} onFocus={() => setActiveFocusedField('terjemahan')} onChange={(e) => onUpdateWord('terjemahan', e.target.value)} placeholder="Arti bahasa Indonesia..." className="w-full px-3 py-2 bg-card border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed" />
                                    </div>
                                    <div className="pt-2 flex items-center justify-between border-t border-border/50 text-[10px]">
                                        <span className="text-muted-foreground">{currentTrans.length} karakter</span>
                                        {currentTrans && onApplyToAllSimilar && <button type="button" onClick={() => onApplyToAllSimilar(word.gundul, currentTrans)} className="text-primary hover:underline font-bold cursor-pointer">Terapkan ke Semua</button>}
                                    </div>
                                </div>
                                {/* KOLOM 2: Pegon Indonesia */}
                                <div className={'p-3 rounded-2xl border transition-all flex flex-col justify-between ' + (activeFocusedField === 'pegon_id' ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-background border-border')}>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-foreground flex items-center gap-1"><span>📜</span><span>Pegon Indonesia</span></label>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => handleInsertBracket('pegon_id')} className="text-[10px] px-1 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_id', ' || ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_id', ' | ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                            </div>
                                        </div>
                                        <textarea ref={inputRefs.pegon_id} rows={4} dir="rtl" value={word.pegon_id || word.pegon || ''} onFocus={() => setActiveFocusedField('pegon_id')} onChange={(e) => { onUpdateWord('pegon_id', e.target.value); onUpdateWord('pegon', e.target.value); }} placeholder="Pegon Indonesia..." className="w-full px-3 py-2 bg-card border border-border rounded-xl text-sm font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed" />
                                    </div>
                                    <div className="pt-2 flex items-center justify-between border-t border-border/50 text-[10px]">
                                        <span className="text-muted-foreground">{(word.pegon_id || word.pegon || '').length} huruf</span>
                                        {onApplyToAllSimilar && (word.pegon_id || word.pegon) && <button type="button" onClick={() => onApplyToAllSimilar(word.gundul, word.pegon_id || word.pegon)} className="text-primary hover:underline font-bold cursor-pointer">Terapkan ke Semua</button>}
                                    </div>
                                </div>
                                {/* KOLOM 3: Pegon Sunda */}
                                <div className={'p-3 rounded-2xl border transition-all flex flex-col justify-between ' + (activeFocusedField === 'pegon_su' ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-background border-border')}>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-foreground flex items-center gap-1"><span>🍛</span><span>Pegon Sunda</span></label>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => handleInsertBracket('pegon_su')} className="text-[10px] px-1 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_su', ' || ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_su', ' | ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                            </div>
                                        </div>
                                        <textarea ref={inputRefs.pegon_su} rows={4} dir="rtl" value={word.pegon_su || ''} onFocus={() => setActiveFocusedField('pegon_su')} onChange={(e) => onUpdateWord('pegon_su', e.target.value)} placeholder="Pegon Sunda..." className="w-full px-3 py-2 bg-card border border-border rounded-xl text-sm font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed" />
                                    </div>
                                    <div className="pt-2 flex items-center justify-between border-t border-border/50 text-[10px]">
                                        <span className="text-muted-foreground">{(word.pegon_su || '').length} huruf</span>
                                        {onApplyToAllSimilar && word.pegon_su && <button type="button" onClick={() => onApplyToAllSimilar(word.gundul, word.pegon_su)} className="text-primary hover:underline font-bold cursor-pointer">Terapkan ke Semua</button>}
                                    </div>
                                </div>
                                {/* KOLOM 4: Pegon Jawa */}
                                <div className={'p-3 rounded-2xl border transition-all flex flex-col justify-between ' + (activeFocusedField === 'pegon_jv' ? 'bg-primary/5 border-primary ring-2 ring-primary/20' : 'bg-background border-border')}>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[11px] font-bold text-foreground flex items-center gap-1"><span>🌾</span><span>Pegon Jawa</span></label>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => handleInsertBracket('pegon_jv')} className="text-[10px] px-1 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground font-mono cursor-pointer" title="Sisip kurung siku [...] di posisi kursor">[...]</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_jv', ' || ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip pemisah sub-kata ( || )">||</button>
                                                <button type="button" onClick={() => handleInsertTokenAtCursor('pegon_jv', ' | ')} className="text-[10px] px-1 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary font-mono font-bold cursor-pointer" title="Sisip baris baru ( | )">|</button>
                                            </div>
                                        </div>
                                        <textarea ref={inputRefs.pegon_jv} rows={4} dir="rtl" value={word.pegon_jv || ''} onFocus={() => setActiveFocusedField('pegon_jv')} onChange={(e) => onUpdateWord('pegon_jv', e.target.value)} placeholder="Pegon Jawa..." className="w-full px-3 py-2 bg-card border border-border rounded-xl text-sm font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none leading-relaxed" />
                                    </div>
                                    <div className="pt-2 flex items-center justify-between border-t border-border/50 text-[10px]">
                                        <span className="text-muted-foreground">{(word.pegon_jv || '').length} huruf</span>
                                        {onApplyToAllSimilar && word.pegon_jv && <button type="button" onClick={() => onApplyToAllSimilar(word.gundul, word.pegon_jv)} className="text-primary hover:underline font-bold cursor-pointer">Terapkan ke Semua</button>}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Sisip Cepat Istilah Gandul — Terpisah & Dinamis Sesuai Mode */}
                        <QuickInsertHelper
                            activeMode={activeFocusedField}
                            activeField={activeFocusedField}
                            onInsert={(token, targetField) => handleInsertTokenAtCursor(targetField, token)}
                        />

                        {/* Palet Cepat Logat Inti di Tab Makna */}
                        <div className="p-3 bg-card border border-border rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                    <span>🏷️</span>
                                    <span>Palet Cepat Simbol Logat:</span>
                                    {currentLogat && (
                                        <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold ml-1">
                                            ({currentLogat})
                                        </span>
                                    )}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setZenTab('nahwu')}
                                    className="text-xs text-primary hover:underline font-bold cursor-pointer"
                                >
                                    Buka Palet Lengkap 7 Kategori (Tab Nahwu & Rumuz Logat) →
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {quickLogatItems.map((item, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => handleAddLogatShortcut(item.val || item.code || (item.position && item.symbol ? (item.position + ':' + item.symbol) : ''))}
                                        className={'px-2.5 py-1 rounded-xl border text-xs font-bold transition cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-2xs ' + (item.color || 'bg-card border-border hover:bg-emerald-500/10 text-foreground')}
                                        title={item.name ? (item.name + ' (' + (item.maknaPegon ? 'Pegon: ' + item.maknaPegon : '') + ')') : item.label}
                                    >
                                        <span className="font-bold font-arabic text-sm">{item.symbol}</span>
                                        <span className="text-[10px] opacity-80">{item.name || item.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Lema Kamus / Lexicon & Preview (Tab Makna) */}
                        <div className="p-3.5 bg-card border border-border rounded-2xl space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                        <span>📖</span>
                                        <span>Lema Kamus / Lexicon (Opsional)</span>
                                    </span>
                                    {word.lexicon && (Array.isArray(word.lexicon) ? word.lexicon.length > 0 : String(word.lexicon).trim() !== '') && (
                                        <button
                                            type="button"
                                            onClick={() => onUpdateWord('lexicon', '')}
                                            className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer font-semibold"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowDictPreview(true)}
                                    className="px-3 py-1 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 border bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 transition-colors cursor-pointer self-start sm:self-auto"
                                >
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>Preview Hasil Kamus</span>
                                </button>
                            </div>
                            <input
                                type="text"
                                value={Array.isArray(word.lexicon) ? word.lexicon.join('، ') : (word.lexicon || '')}
                                onFocus={() => setActiveFocusedField('lexicon')}
                                onChange={(e) => onUpdateWord('lexicon', e.target.value)}
                                onBlur={(e) => {
                                    const val = e.target.value.trim();
                                    let finalVal = val;
                                    if (val.includes(',') || val.includes('،')) {
                                        const arr = val.split(/[,،]+/).map(s => s.trim()).filter(Boolean);
                                        finalVal = arr.length > 1 ? arr : (arr[0] || '');
                                        onUpdateWord('lexicon', finalVal);
                                    }
                                    if (finalVal) saveLexiconToMemory(word.berharakat || word.gundul, finalVal);
                                }}
                                placeholder="Kosongkan untuk auto-detect, atau isi lema dasar (pisah koma untuk frasa: على، سيد)"
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm font-arabic text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-right"
                                dir="rtl"
                            />
                            {!word.lexicon && (() => {
                                const mem = getMemorizedLexicon(word.berharakat || word.gundul);
                                if (!mem) return null;
                                const memStr = Array.isArray(mem) ? mem.join('، ') : mem;
                                return (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('lexicon', mem)}
                                        className="w-full text-left px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] text-amber-700 dark:text-amber-300 flex items-center justify-between cursor-pointer transition-colors"
                                    >
                                        <span>💡 Pernah ditashih di kata lain: <strong className="font-arabic text-sm">{memStr}</strong></span>
                                        <span className="font-bold underline">Terapkan</span>
                                    </button>
                                );
                            })()}
                            <DictionaryPreviewModal
                                isOpen={showDictPreview}
                                onClose={() => setShowDictPreview(false)}
                                arabicWord={word.berharakat || word.gundul || ''}
                                explicitLexicon={word.lexicon}
                                onSaveLexicon={(val) => {
                                    onUpdateWord('lexicon', val);
                                    if (val) saveLexiconToMemory(word.berharakat || word.gundul, val);
                                }}
                            />
                        </div>
                    </div>
                )}

                {zenTab === 'nahwu' && (
                    <div className="space-y-6 animate-in fade-in duration-150 max-w-7xl mx-auto pb-4">
                        {/* CARD UTAMA: I'rab & Kedudukan Nahwu (Wizard Interaktif & Teks Baku) */}
                        <div className="p-5 md:p-6 bg-card border border-border/80 rounded-3xl shadow-xs space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        <Scale className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                            <span>I'rab & Kedudukan Nahwu</span>
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                                Standar Baku
                                            </span>
                                        </h3>
                                        <p className="text-[11px] text-muted-foreground">
                                            Penyusunan kedudukan gramatika Arab komprehensif dengan wizard interaktif atau edit teks manual.
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    to="/erab"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-bold transition self-start sm:self-auto cursor-pointer"
                                >
                                    <span>Buka Alat /erab Lengkap</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                            </div>

                            {/* Tombol Banner Utama Wizard I'rab */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
                                <button
                                    type="button"
                                    onClick={() => setIsErabModalOpen(true)}
                                    className="md:col-span-2 py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-xs md:text-sm font-bold transition shadow-sm flex items-center justify-between gap-3 cursor-pointer group active:scale-[0.99]"
                                >
                                    <div className="flex items-center gap-3 text-left">
                                        <div className="p-2 rounded-xl bg-white/20 text-white shrink-0">
                                            <Sparkles className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="text-white font-bold">
                                                {(word.irab || word.erab) ? "Edit I'rab dengan Wizard Interaktif" : "✨ Susun I'rab Baku Interaktif (Wizard)"}
                                            </div>
                                            <div className="text-[11px] text-emerald-100 font-normal">
                                                Generator otomatis kedudukan isim/fi'il/harf, wujuh, & tanda i'rab
                                            </div>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-xl bg-white/20 text-white text-[11px] font-bold shrink-0">
                                        Buka Wizard ↗
                                    </span>
                                </button>

                                {/* Quick status card */}
                                <div className="p-3.5 bg-muted/40 border border-border rounded-2xl flex flex-col justify-between">
                                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                        Status I'rab:
                                    </span>
                                    <div className="flex items-center justify-between mt-1">
                                        <span className={`text-xs font-bold ${word.irab || word.erab ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                                            {word.irab || word.erab ? '✓ Terisi Baku' : 'Belum disusun'}
                                        </span>
                                        {(word.irab || word.erab) && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onUpdateWord('irab', '');
                                                    onUpdateWord('erab', '');
                                                    onUpdateWord('erab_data', null);
                                                }}
                                                className="text-[10px] text-destructive hover:underline cursor-pointer font-bold"
                                            >
                                                Kosongkan
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <ErabJsonPasteBox
                                word={word}
                                onApplyJson={(arabText, erabData, taxonomy) => {
                                    onUpdateWord({
                                        irab: arabText || word.irab || '',
                                        erab: arabText || word.erab || '',
                                        erab_data: erabData,
                                        ...(taxonomy || {}),
                                    });
                                }}
                            />

                            {/* Display Box Teks I'rab Aktif di Kitab (Jika Ada) */}
                            {(word.irab || word.erab) && (
                                <div className="p-4 md:p-5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl space-y-2 text-right" dir="rtl">
                                    <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2" dir="ltr">
                                        <span className="text-xs text-emerald-800 dark:text-emerald-300 font-bold font-sans">
                                            Teks I'rab Aktif di Kitab:
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setIsErabModalOpen(true)}
                                                className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                            >
                                                Edit dengan Wizard
                                            </button>
                                        </div>
                                    </div>
                                    <p className="font-arabic text-xl md:text-2xl font-bold text-foreground leading-loose tracking-wide py-1">
                                        {word.irab || word.erab}
                                    </p>
                                </div>
                            )}

                            {/* Input Manual Cadangan */}
                            <div className="space-y-1.5 pt-1">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-muted-foreground">
                                        Atau edit / tulis teks manual I'rab (Arab):
                                    </label>
                                    <span className="text-[10px] text-muted-foreground">Tersinkronisasi otomatis dengan database</span>
                                </div>
                                <input
                                    type="text"
                                    dir="rtl"
                                    value={word.irab || word.erab || ''}
                                    onFocus={() => setActiveFocusedField('irab')}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        onUpdateWord('irab', val);
                                        onUpdateWord('erab', val);
                                    }}
                                    placeholder="مُبْتَدَأٌ مَرْفُوعٌ بِالضَّمَّةِ الظَّاهِرَةِ..."
                                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-right placeholder:text-muted-foreground/40"
                                />
                            </div>
                        </div>

                        {/* CARD KEDUA: Morfologi & Ta'alluq */}
                        <div className="p-5 bg-card border border-border/80 rounded-3xl shadow-xs space-y-3">
                            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                                <span>Morfologi & Hubungan Sintaksis (Ta'alluq)</span>
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-muted-foreground">Jenis Kata / Wazan (Arab)</label>
                                    <input
                                        type="text"
                                        value={word.wazan || word.jenisKata || ''}
                                        onFocus={() => setActiveFocusedField('wazan')}
                                        onChange={(e) => onUpdateWord('wazan', e.target.value)}
                                        placeholder="Contoh: فَعَلَ / اِسْمُ فَاعِلٍ / مَصْدَرٌ..."
                                        className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-arabic text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-right"
                                        dir="rtl"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-muted-foreground">Ta'alluq (Kaitan Gramatikal)</label>
                                    <input
                                        type="text"
                                        value={word.taalluq || word.ta_alluq || ''}
                                        onFocus={() => setActiveFocusedField('taalluq')}
                                        onChange={(e) => onUpdateWord('taalluq', e.target.value)}
                                        placeholder="Berkaitan dengan kata/jumlah..."
                                        className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* CARD KETIGA: Simbol Logat Pesantren */}
                        <div className="p-5 bg-card border border-border/80 rounded-3xl shadow-xs space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <span>🏷️</span>
                                        <span>Rumus Simbol Logat Gandul (Pesantren)</span>
                                    </h4>
                                    <p className="text-[11px] text-muted-foreground">
                                        Simbol kedudukan nahwu khas pegon pesantren (contoh: mubtada <code>utawi</code>, khabar <code>iku</code>, fa'il <code>sapa/apa</code>).
                                    </p>
                                </div>
                                {currentLogat && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('simbol_logat', '')}
                                        className="text-xs font-bold text-muted-foreground hover:text-destructive cursor-pointer"
                                    >
                                        Bersihkan Logat
                                    </button>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <input
                                    type="text"
                                    value={currentLogat}
                                    onFocus={() => setActiveFocusedField('simbol_logat')}
                                    onChange={(e) => onUpdateWord('simbol_logat', e.target.value)}
                                    placeholder="posisi:simbol (contoh: top-right:م, bottom:مت)"
                                    className="w-full px-4 py-2 bg-background border border-border rounded-xl text-xs font-mono text-emerald-600 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    Format posisi: <code>top-right</code>, <code>top-left</code>, <code>bottom-right</code>, <code>bottom-left</code>, <code>top</code>, <code>bottom</code>, <code>sup</code>, <code>sub</code>.
                                </p>
                            </div>

                            {/* Palet Shortcut Logat Cepat */}
                            <div className="space-y-3 pt-2 border-t border-border/60">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-muted-foreground">
                                        Palet Cepat Gramatika Pesantren (Klik untuk menambahkan):
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {logatGroups.map((grp, gIdx) => (
                                        <div key={gIdx} className="p-3 bg-muted/30 border border-border rounded-2xl space-y-2 hover:bg-muted/50 transition">
                                            <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
                                                <span className="text-xs font-bold text-foreground flex items-center gap-1">
                                                    <span>{grp.icon || '📌'}</span>
                                                    <span>{grp.category}</span>
                                                </span>
                                                <span className="text-[9px] text-muted-foreground">{grp.items?.length || 0}</span>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {grp.items?.map((sc, sIdx) => (
                                                    <button
                                                        key={sIdx}
                                                        type="button"
                                                        onClick={() => handleAddLogatShortcut(sc.val || sc.code || (sc.position && sc.symbol ? `${sc.position}:${sc.symbol}` : ''))}
                                                        className={`px-2 py-1 rounded-xl border text-xs font-bold transition cursor-pointer text-left flex items-center gap-1.5 shadow-2xs ${grp.color || 'bg-card border-border hover:bg-emerald-500/10 hover:border-emerald-500/30 text-foreground'}`}
                                                        title={sc.name ? `${sc.name} (${sc.maknaPegon ? 'Pegon: ' + sc.maknaPegon : ''})` : `${sc.label} → ${sc.val || sc.code}`}
                                                    >
                                                        <span className="font-bold font-arabic text-sm">{sc.symbol || sc.label}</span>
                                                        <span className="text-[10px] opacity-80 truncate max-w-[85px]">{sc.name || sc.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {zenTab === 'catatan' && (
                    <div className="space-y-4 animate-in fade-in duration-150 max-w-4xl mx-auto">
                        <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-start gap-3">
                            <StickyNote className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                            <div className="text-xs text-orange-950 dark:text-orange-200">
                                <p className="font-bold text-sm">Catatan Internal Editor</p>
                                <p className="text-xs opacity-80 mt-1 leading-relaxed">
                                    Catatan ini hanya disimpan untuk keperluan pentashih dan tim penyusun, dan tidak akan ditampilkan kepada pembaca umum.
                                </p>
                            </div>
                        </div>

                        {/* Quick Tag Templates */}
                        <div className="space-y-2">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Sisip Template Cepat:</span>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    '[Ikhtilaf Naskah]',
                                    '[Tashih Ulang]',
                                    '[Perlu Rujuk Kamus]',
                                    '[Catatan I\'rab]',
                                    '[Rujukan Kitab Lain]',
                                    '[Catatan Makna]'
                                ].map(tag => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => {
                                            const current = word._note || '';
                                            const updated = current ? `${current}\n${tag} ` : `${tag} `;
                                            onUpdateWord('_note', updated);
                                        }}
                                        className="px-2.5 py-1 rounded-xl bg-card hover:bg-muted text-xs font-medium text-foreground transition cursor-pointer border border-border"
                                    >
                                        + {tag}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Textarea */}
                        <div className="space-y-2 bg-card border border-border rounded-3xl p-5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground">Isi Catatan Internal:</label>
                                <span className="text-xs text-muted-foreground">
                                    {(word._note || '').length} / 1000 karakter
                                </span>
                            </div>
                            <textarea
                                value={word._note || ''}
                                onChange={(e) => onUpdateWord('_note', e.target.value)}
                                rows={8}
                                maxLength={1000}
                                placeholder="Tulis catatan editor, ikhtilaf naskah, keraguan terjemah, atau referensi kitab di sini..."
                                className="w-full px-4 py-3 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none leading-relaxed"
                            />
                            {word._note && (
                                <div className="flex justify-end pt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (window.confirm('Hapus seluruh catatan editor untuk kata ini?')) {
                                                onUpdateWord('_note', '');
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-destructive hover:bg-destructive/10 transition cursor-pointer flex items-center gap-1.5"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Hapus Catatan</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal I'rab Composer */}
            <ErabComposerModal
                isOpen={isErabModalOpen}
                onClose={() => setIsErabModalOpen(false)}
                word={word}
                availableTargetWords={surroundingWords}
                onApply={(arabText, erabData, appliedLogat, taxonomy) => {
                    const updatePayload = {
                        irab: arabText,
                        erab: arabText,
                        erab_data: erabData,
                        ...(taxonomy || {})
                    };
                    if (appliedLogat && Array.isArray(appliedLogat) && appliedLogat.length > 0) {
                        updatePayload.simbol_logat = appliedLogat;
                    }
                    onUpdateWord(updatePayload);
                    setIsErabModalOpen(false);
                }}
            />
        </div>
    );

    // -----------------------------------------------------------------------
    // -----------------------------------------------------------------------
    // FLOATING ZEN DOCK (Fixed at bottom so user never needs to scroll down)
    // -----------------------------------------------------------------------
    return (
        <>
            {/* Floating bottom dock */}
            <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl bg-card/95 backdrop-blur-md border border-border shadow-2xl rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200">
                <div className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
                    {/* Left: word + position + snippet */}
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="font-arabic text-2xl font-bold leading-none shrink-0" dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif' }}>{wordArabic}</span>
                        <div className="min-w-0">
                            <div className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                                <span>Kata {(wordIndexInChapter ?? wIndex) + 1}/{totalWords} — P#{pIndex + 1}</span>
                                {flagCfg && (
                                    <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-bold border ${flagCfg.bg} ${flagCfg.color}`}>
                                        {flagCfg.icon} {flagCfg.label}
                                    </span>
                                )}
                                {word._note?.trim() && (
                                    <span className="text-[10px]" title="Ada catatan editor">📝</span>
                                )}
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate max-w-[150px] sm:max-w-xs">
                                {currentTrans ? `"${currentTrans.slice(0, 40)}${currentTrans.length > 40 ? '…' : ''}"` : 'Belum ada terjemahan'}
                            </div>
                        </div>
                    </div>

                    {/* Right: navigation buttons + Buka Mode Zen */}
                    <div className="flex items-center gap-2 shrink-0">
                        {/* Navigasi Bab Sebelumnya / Berikutnya */}
                        {(onNavigatePrevChapter || onNavigateNextChapter) && (
                            <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-muted/60 rounded-xl border border-border" title="Navigasi Bab/Pasal">
                                <button
                                    type="button"
                                    onClick={onNavigatePrevChapter}
                                    disabled={!onNavigatePrevChapter}
                                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                    title={prevChapterTitle ? `Bab Sebelumnya: ${prevChapterTitle}` : 'Sudah di bab pertama'}
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[9px] font-bold text-muted-foreground px-1 select-none flex items-center gap-0.5">
                                    <BookOpen className="w-3 h-3 text-primary" />
                                    {typeof currentChapterIndex === 'number' && typeof totalChapters === 'number' ? `${currentChapterIndex + 1}/${totalChapters}` : 'Bab'}
                                </span>
                                <button
                                    type="button"
                                    onClick={onNavigateNextChapter}
                                    disabled={!onNavigateNextChapter}
                                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                                    title={nextChapterTitle ? `Bab Berikutnya: ${nextChapterTitle}` : 'Sudah di bab terakhir'}
                                >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                        <div className="flex items-center gap-0.5 p-0.5 bg-muted/60 rounded-xl border border-border">
                            <button type="button" onClick={onNavigatePrev} disabled={wordIndexInChapter === 0} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 transition cursor-pointer" title="Kata Sebelumnya (Alt+←)"><ChevronLeft className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={onNavigateNext} disabled={wordIndexInChapter >= totalWords - 1} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-card disabled:opacity-30 transition cursor-pointer" title="Kata Berikutnya (Alt+→)"><ChevronRight className="w-3.5 h-3.5" /></button>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsFullscreen(true)}
                            className="px-3.5 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer hover:bg-primary/90 shadow-md active:scale-95"
                            title="Buka editor kata dalam mode Zen Fullscreen (Alt+Z)"
                        >
                            <Maximize2 className="w-4 h-4" />
                            <span>Buka Mode Zen</span>
                        </button>
                        {onToggleLayoutMode && (
                            <button type="button" onClick={onToggleLayoutMode} className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer" title="Beralih ke Panel Samping Klasik">
                                <PanelRight className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Fullscreen portal */}
            {isFullscreen && createPortal(fullscreenContent, document.body)}
        </>
    );
};

export default ZenWordDock;
