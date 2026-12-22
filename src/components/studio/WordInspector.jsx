import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
    ScrollText,
    Sparkles,
    Zap,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
    Trash2,
    ChevronDown,
    ChevronUp,
    Heading1,
    Languages,
    Scale,
    Plus,
    X,
    CheckSquare,
    Flag,
    StickyNote,
    Scissors,
    GitMerge,
    SplitSquareHorizontal,
    Layers2,
    BookOpen,
    Type,
    Copy,
    Eraser,
    Maximize2,
    Check,
    SlidersHorizontal
} from 'lucide-react';
import ErabComposerModal from './ErabComposerModal';
import ErabJsonPasteBox from './ErabJsonPasteBox';
import QuickInsertHelper from './QuickInsertHelper';
import unifiedLogatData from '../../data/rumus-logat-unified.json';
import { getEffectivePaletteGroups } from '../../services/rumusLogatService';
import DictionaryPreviewModal from './DictionaryPreviewModal';
import { getMemorizedLexicon, saveLexiconToMemory } from '../../services/lexiconMemoryService';
import { removeHarakat, HARAKAT_OPTIONS } from '../../utils/studioUtils';

const DEFAULT_KEEP_HARAKAT = Object.fromEntries(HARAKAT_OPTIONS.map(h => [h.id, h.defaultKeep]));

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

const getLogatPositionClasses = (position) => {
    switch (position) {
        case 'top-left':
            return '-top-3.5 -left-2';
        case 'top-center':
        case 'top':
            return '-top-4 left-1/2 -translate-x-1/2';
        case 'top-right':
            return '-top-3.5 -right-2';
        case 'bottom-left':
            return '-bottom-3.5 -left-2';
        case 'bottom-center':
        case 'bottom':
            return '-bottom-4 left-1/2 -translate-x-1/2';
        case 'bottom-right':
            return '-bottom-3.5 -right-2';
        default:
            return '-top-3.5 -right-2';
    }
};

// Helper normalisasi tasykil options ke array (mendukung koma biasa, koma Arab ،, titik koma)
const normalizeTasykilOptions = (opts) => {
    if (!opts) return [];
    if (Array.isArray(opts)) {
        return opts.flatMap(item => {
            if (typeof item === 'string') {
                return item.split(/[,،;\u060C]/).map(s => s.trim()).filter(Boolean);
            }
            return item;
        }).map(s => String(s || '').trim()).filter(Boolean);
    }
    if (typeof opts === 'string') {
        return opts.split(/[,،;\u060C]/).map(s => s.trim()).filter(Boolean);
    }
    return [];
};

// Helper pembersih harakat akhir untuk variasi otomatis
const stripEndHarakat = (text) => {
    if (!text) return '';
    return text.replace(/[\u064B-\u0650\u0652]+$/g, '');
};

// Generator Variasi Harakat Otomatis
const generateHarakatOptions = (baseWord, type = 'isim') => {
    if (!baseWord) return [];
    const cleanBase = stripEndHarakat(baseWord.trim());
    let variations = [];

    if (type === 'isim') {
        // Rafa (Dhammah), Nashab (Fathah), Jar (Kasrah)
        variations = [
            cleanBase + '\u064F',
            cleanBase + '\u064E',
            cleanBase + '\u0650'
        ];
    } else if (type === 'tanwin') {
        // Dammatain, Fathatain, Kasratain
        variations = [
            cleanBase + '\u064C',
            cleanBase + '\u064B',
            cleanBase + '\u064D'
        ];
    } else if (type === 'fiil') {
        // Rafa (Dhammah), Nashab (Fathah), Jazm (Sukun)
        variations = [
            cleanBase + '\u064F',
            cleanBase + '\u064E',
            cleanBase + '\u0652'
        ];
    } else if (type === 'all4') {
        // 4 Harakat Dasar
        variations = [
            cleanBase + '\u064F',
            cleanBase + '\u064E',
            cleanBase + '\u0650',
            cleanBase + '\u0652'
        ];
    }

    const correctWord = baseWord.trim();
    return Array.from(new Set(variations.filter(v => v !== correctWord)));
};

// Konstanta konfigurasi flag
const FLAG_CONFIG = {
    review: { label: 'Perlu Tinjau', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', dot: 'bg-amber-500', icon: '🟡' },
    done: { label: 'Selesai', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', dot: 'bg-emerald-500', icon: '🟢' },
    question: { label: 'Ada Tanya', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30', dot: 'bg-blue-500', icon: '🔵' },
    error: { label: 'Ada Error', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10 border-red-500/30', dot: 'bg-red-500', icon: '🔴' },
};

const WordInspector = ({
    word,
    selectedWordLoc,
    wordIndexInChapter,
    totalWords,
    totalParagraphs = 0,
    flatWordList = [],
    onAddWord,
    onUpdateWord,
    onApplyToAllSimilar,
    onNavigatePrev,
    onNavigateNext,
    onJumpNextEmpty,
    onDeleteWord,
    onInsertTasykilBreak,
    onSplitWord,
    onMergeWords,
    onSplitParagraph,
    onMergeParagraphs,
    surroundingWords = [],
    onNavigatePrevChapter,
    onNavigateNextChapter,
    prevChapterTitle,
    nextChapterTitle,
    currentChapterIndex,
    totalChapters,
    onToggleLayoutMode,
    onActiveLangHint,
}) => {
    // Tab Mode Kerja: 'lafaz' | 'makna' | 'nahwu' | 'tasykil' | 'format' | 'struktur' | 'catatan'
    const [inspectorTab, setInspectorTab] = useState('makna');
    const [pegonTab, setPegonTab] = useState('id'); // 'id' | 'su' | 'jv'
    const [activeFocusedField, setActiveFocusedField] = useState('terjemahan');
    const [isSyairAccordionOpen, setIsSyairAccordionOpen] = useState(false);
    const [isLogatPaletteOpen, setIsLogatPaletteOpen] = useState(false);
    const [pegonExpanded, setPegonExpanded] = useState(false); // false = tab tunggal, true = tampil semua
    const [customOptionInput, setCustomOptionInput] = useState('');
    const [isErabModalOpen, setIsErabModalOpen] = useState(false);
    const [showDictPreview, setShowDictPreview] = useState(false);
    // State flag & catatan
    const [flagDropdownOpen, setFlagDropdownOpen] = useState(false);
    // State tab Struktur
    const [splitPart1, setSplitPart1] = useState('');
    const [splitPart2, setSplitPart2] = useState('');
    const [splitMode, setSplitMode] = useState(false);
    // State opsi harakat yang dipertahankan saat Otomatis Gundul (default: tasydid dipertahankan)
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

    // Keyboard shortcut Alt+1..7 untuk pindah tab Inspector
    useEffect(() => {
        const TABS = ['lafaz', 'makna', 'nahwu', 'tasykil', 'format', 'struktur', 'catatan'];
        const handler = (e) => {
            if (!e.altKey || e.ctrlKey || e.metaKey) return;
            const num = parseInt(e.key, 10);
            if (num >= 1 && num <= TABS.length) {
                e.preventDefault();
                setInspectorTab(TABS[num - 1]);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    // Auto-scroll tab button ke area pandang saat tab aktif berganti (termasuk via shortcut Alt+angka)
    useEffect(() => {
        if (!tabScrollRef.current) return;
        const activeBtn = tabScrollRef.current.querySelector(`[data-tab="${inspectorTab}"]`);
        if (activeBtn) {
            activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        }
    }, [inspectorTab]);

    // Item simbol logat terpopuler yang aktif di palet untuk akses cepat di Tab Makna
    const quickLogatItems = useMemo(() => {
        const preferredSymbols = ['م', 'خ', 'ف', 'مف', 'حل', 'تم', 'ج', 'مض', 'ص', 'ع', 'مت', 'فع'];
        const allItems = logatGroups.flatMap(g => (g.items || []).map(it => ({ ...it, color: g.color })));
        const matched = [];
        for (const sym of preferredSymbols) {
            const found = allItems.find(it => it.symbol === sym);
            if (found && !matched.some(m => m.symbol === sym)) matched.push(found);
        }
        return matched.length > 0 ? matched : allItems.slice(0, 10);
    }, [logatGroups]);

    // Refs untuk input terjemah & pegon agar sisip cepat tepat di kursor
    const inputRefs = {
        terjemahan: useRef(null),
        pegon_id: useRef(null),
        pegon_su: useRef(null),
        pegon_jv: useRef(null)
    };

    const tabScrollRef = useRef(null);
    const scrollTabs = (offset) => {
        if (tabScrollRef.current) {
            tabScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
        }
    };

    const currentTrans = typeof word?.terjemahan === 'object'
        ? (word.terjemahan?.indonesia || '')
        : (word?.terjemahan || '');

    const pIndex = selectedWordLoc?.pIndex ?? 0;
    const wIndex = selectedWordLoc?.wIndex ?? 0;

    // Helper kata sebelum dan sesudah untuk tab struktur (wajib sebelum early return agar konsisten dengan React Hook rules)
    const prevWord = useMemo(() => {
        if (!selectedWordLoc || wIndex <= 0 || !flatWordList.length) return null;
        return flatWordList.find(item => item.pIndex === pIndex && item.wIndex === wIndex - 1)?.word || null;
    }, [flatWordList, selectedWordLoc, pIndex, wIndex]);

    const nextWord = useMemo(() => {
        if (!selectedWordLoc || !flatWordList.length) return null;
        return flatWordList.find(item => item.pIndex === pIndex && item.wIndex === wIndex + 1)?.word || null;
    }, [flatWordList, selectedWordLoc, pIndex, wIndex]);

    if (!word || !selectedWordLoc) {
        return (
            <div className="bg-card border border-border rounded-3xl p-8 text-center text-muted-foreground space-y-3 shadow-xs h-full flex flex-col justify-center items-center">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6" />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-foreground">Pilih Sebuah Kata</h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                        Klik kata mana saja di editor naskah untuk membuka panel rincian terjemah, makna gandul, mode tasykil, dan format struktur.
                    </p>
                </div>
            </div>
        );
    }

    const gundul = (word.gundul || '').trim();
    const berharakat = (word.berharakat || '').trim();
    const rawArab = (berharakat || gundul).trim();

    // Deteksi Token Khusus
    const isSyairStart = Boolean(word.isSyairStart || gundul === '[SYAIR]' || berharakat === '[SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
    const isSyairEnd = Boolean(word.isSyairEnd || gundul === '[/SYAIR]' || berharakat === '[/SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
    const isDecoratedShatr = Boolean(word.isDecoratedShatr || gundul === '|*|' || berharakat === '|*|' || gundul === '❖' || berharakat === '❖' || gundul === '⁕' || berharakat === '⁕');
    const isPlainShatr = Boolean((word.isShatrDivider || gundul === '||' || berharakat === '||') && !isDecoratedShatr);
    const isBait = Boolean(word.isBaitDivider || gundul === '||||' || berharakat === '||||');
    const isNewLine = Boolean(word.isNewLine);

    // Status Judul
    const isTitle = Boolean(word.isTitle);
    const isDecoratedTitle = Boolean(word.isTitle && word.isDecoratedTitle);
    const isPlainTitle = Boolean(word.isTitle && !word.isDecoratedTitle);

    // Status Pembatas Sesi Tasykil
    const isTasykilBreak = Boolean(
        word.isTasykilBreak ||
        (typeof gundul === 'string' && gundul.startsWith('[TASYKIL_BREAK')) ||
        (typeof berharakat === 'string' && berharakat.startsWith('[TASYKIL_BREAK'))
    );
    const tasykilBreakTitle = word.tasykilBreakTitle || (
        typeof gundul === 'string' && gundul.includes(':')
            ? gundul.replace(/^\[TASYKIL_BREAK\s*:\s*/i, '').replace(/\]$/, '').trim()
            : ''
    );

    const isSyairToken = isSyairStart || isSyairEnd || isDecoratedShatr || isPlainShatr || isBait;
    const isSpecialToken = isSyairToken || isNewLine || isTitle || isTasykilBreak;

    // JIKA KATA YANG DIPILIH ADALAH PEMBATAS SESI TASYKIL (STANDALONE TOKEN)
    if (isTasykilBreak) {
        return (
            <div className="h-full flex flex-col bg-card border border-border rounded-3xl overflow-hidden shadow-xs relative">
                {/* Header */}
                <div className="p-3.5 md:p-4 border-b border-border bg-card/95 backdrop-blur-xs shrink-0 flex items-center justify-between z-10">
                    <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-center font-bold text-xs">
                            ✂️
                        </span>
                        <div>
                            <h4 className="text-xs font-bold text-foreground">Pembatas Sesi Tasykil</h4>
                            <span className="text-[10px] text-muted-foreground">Paragraf #{pIndex + 1} • Item #{wIndex + 1}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={onNavigatePrev}
                            disabled={wordIndexInChapter === 0}
                            className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                            title="Kata Sebelumnya"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={onNavigateNext}
                            disabled={wordIndexInChapter >= totalWords - 1}
                            className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                            title="Kata Berikutnya"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Body Khusus Sesi Tasykil */}
                <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                    <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                                <span>✂️</span>
                                <span>Titik Pemotong Sesi Kuis</span>
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-bold">
                                Aktif
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Komponen ini menjadi penutup sekaligus pemberi judul untuk seluruh kata di belakangnya (sejak awal naskah atau sejak pembatas sesi sebelumnya).
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground block">
                            Judul Sesi untuk Kata-Kata Sebelumnya:
                        </label>
                        <input
                            type="text"
                            value={tasykilBreakTitle || ''}
                            onChange={(e) => {
                                const newTitle = e.target.value;
                                const tokenStr = newTitle ? `[TASYKIL_BREAK: ${newTitle}]` : '[TASYKIL_BREAK]';
                                onUpdateWord({
                                    isTasykilBreak: true,
                                    tasykilBreakTitle: newTitle,
                                    berharakat: tokenStr,
                                    gundul: tokenStr
                                });
                            }}
                            placeholder="Contoh: Rukun Wudhu..."
                            className="w-full px-3.5 py-2.5 bg-background border border-cyan-500/40 rounded-xl text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500/30 shadow-2xs"
                        />
                        <p className="text-[10px] text-muted-foreground">
                            Judul ini dipakai untuk kelompok soal sebelum titik ini. Tambahkan pembatas sesi di paling akhir naskah jika ingin bagian penutup juga memiliki judul sendiri.
                        </p>
                    </div>

                    <div className="pt-4 border-t border-border">
                        <button
                            type="button"
                            onClick={() => {
                                if (window.confirm('Hapus pembatas sesi kuis ini? Kata-kata naskah tidak akan terpengaruh.')) {
                                    onDeleteWord(pIndex, wIndex);
                                }
                            }}
                            className="w-full py-2.5 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                            <Trash2 className="w-4 h-4" />
                            <span>Hapus Pembatas Sesi Ini</span>
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Nilai Makna Gandul yang sedang aktif ditampilkan
    const currentPegonText = pegonTab === 'su'
        ? (word.pegon_su || '')
        : pegonTab === 'jv'
            ? (word.pegon_jv || '')
            : (word.pegon_id || word.pegon || '');

    const currentLogat = Array.isArray(word.simbol_logat)
        ? word.simbol_logat.map(s => typeof s === 'object' ? (s.position || 'top-right') + ':' + (s.symbol || '') : s).join(', ')
        : (word.simbol_logat || word.simbolLogat || '');

    const parsedLogatList = parseLogatSymbols(word.simbol_logat || word.simbolLogat);

    // Opsi Mode Tasykil
    const currentTasykilOptions = normalizeTasykilOptions(word.tasykil_options);
    const isTasykilActive = currentTasykilOptions.length > 0;


    // Terapkan Token Standar XLSX & Judul secara atomik
    const applyToken = (type) => {
        const baseReset = {
            isSyairStart: false,
            isSyairEnd: false,
            isShatrDivider: false,
            isDecoratedShatr: false,
            isBaitDivider: false,
            isNewLine: false,
            isTitle: false,
            isDecoratedTitle: false
        };

        if (type === 'startSyair') {
            onUpdateWord({
                ...baseReset,
                isSyairStart: true,
                berharakat: '[SYAIR]',
                gundul: '[SYAIR]',
                terjemahan: ''
            });
        } else if (type === 'middleShatr') {
            onUpdateWord({
                ...baseReset,
                isDecoratedShatr: true,
                isShatrDivider: true,
                berharakat: '❖',
                gundul: '|*|',
                terjemahan: ''
            });
        } else if (type === 'middleShatrPlain') {
            onUpdateWord({
                ...baseReset,
                isShatrDivider: true,
                berharakat: '||',
                gundul: '||',
                terjemahan: ''
            });
        } else if (type === 'endBait') {
            onUpdateWord({
                ...baseReset,
                isBaitDivider: true,
                berharakat: '||||',
                gundul: '||||',
                terjemahan: ''
            });
        } else if (type === 'endSyair') {
            onUpdateWord({
                ...baseReset,
                isSyairEnd: true,
                berharakat: '[/SYAIR]',
                gundul: '[/SYAIR]',
                terjemahan: ''
            });
        } else if (type === 'titlePlain') {
            onUpdateWord({
                ...baseReset,
                isTitle: true,
                isDecoratedTitle: false
            });
        } else if (type === 'titleDecorated') {
            onUpdateWord({
                ...baseReset,
                isTitle: true,
                isDecoratedTitle: true
            });
        } else if (type === 'newLine') {
            onUpdateWord({ ...baseReset, isNewLine: true });
        } else if (type === 'resetNormal') {
            onUpdateWord({
                ...baseReset,
                isSyair: false,
                isTitle: false,
                isDecoratedTitle: false,
                berharakat: ['[SYAIR]', '[/SYAIR]', '||', '|*|', '||||', '❖', '⁕'].includes(berharakat) ? 'كلمة' : berharakat,
                gundul: ['[SYAIR]', '[/SYAIR]', '||', '|*|', '||||', '❖', '⁕'].includes(gundul) ? 'كلمة' : gundul
            });
        }
    };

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

    // Helper sisip token atau kurung siku tepat setelah kursor teks aktif
    const handleInsertTokenAtCursor = (targetField, token) => {
        const field = ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'].includes(targetField)
            ? targetField
            : pegonTab === 'su' ? 'pegon_su'
                : pegonTab === 'jv' ? 'pegon_jv'
                    : (activeFocusedField && ['terjemahan', 'pegon_id', 'pegon_su', 'pegon_jv'].includes(activeFocusedField) ? activeFocusedField : 'pegon_id');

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

    // Handler Toggle Mode Tasykil
    const handleToggleTasykil = () => {
        if (isTasykilActive) {
            onUpdateWord('tasykil_options', []);
        } else {
            const defaultOpts = generateHarakatOptions(rawArab || 'كلمة', 'isim');
            onUpdateWord('tasykil_options', defaultOpts.length > 0 ? defaultOpts : ['َ', 'ِ']);
        }
    };

    // Handler Generate Pilihan Otomatis
    const handleApplyGeneratedOptions = (type) => {
        const opts = generateHarakatOptions(rawArab, type);
        if (opts.length > 0) {
            onUpdateWord('tasykil_options', opts);
        }
    };

    // Handler Tambah Opsi Harakat Custom (bisa satu atau banyak sekaligus dipisahkan koma Arab ، atau koma biasa)
    const handleAddCustomOption = (e) => {
        e?.preventDefault();
        const trimmed = customOptionInput.trim();
        if (!trimmed) return;

        const newItems = trimmed
            .split(/[,،;\u060C]/)
            .map(s => s.trim())
            .filter(Boolean);

        const existing = [...currentTasykilOptions];
        let hasNew = false;

        newItems.forEach(item => {
            if (!existing.includes(item) && item !== rawArab) {
                existing.push(item);
                hasNew = true;
            }
        });

        if (hasNew) {
            onUpdateWord('tasykil_options', existing);
        }
        setCustomOptionInput('');
    };

    // Handler Hapus Satu Opsi
    const handleRemoveOption = (optToRemove) => {
        const updated = currentTasykilOptions.filter(o => o !== optToRemove);
        onUpdateWord('tasykil_options', updated);
    };

    const currentFlag = word?._flag || null;
    const flagCfg = currentFlag ? FLAG_CONFIG[currentFlag] : null;

    return (
        <div className="h-full flex flex-col bg-card border border-border rounded-3xl overflow-hidden shadow-xs relative">
            {/* 1. HEADER INSPECTOR (PINNED / TETAP DI ATAS) */}
            <div className="p-3.5 md:p-4 border-b border-border bg-card/95 backdrop-blur-sm shrink-0 flex items-center justify-between z-20 relative">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                        {pIndex + 1}.{wordIndexInChapter + 1}
                    </span>
                    <div className="min-w-0">
                        {/* <h4 className="text-xs font-bold text-foreground">Inspector Kata</h4> */}
                        {/* <span className="text-[10px] text-muted-foreground">Paragraf #{pIndex + 1} • Kata #{wIndex + 1}</span> */}
                    </div>

                    {/* Chip Teks Arab Kata Aktif */}
                    {rawArab && (
                        <span
                            className="font-arabic text-sm font-bold text-foreground bg-muted/70 px-2 py-0.5 rounded-lg border border-border/60 max-w-[130px] truncate shrink-0 shadow-2xs"
                            dir="rtl"
                            title={rawArab}
                        >
                            {rawArab}
                        </span>
                    )}

                    {/* Flag badge mini */}
                    <div className="relative shrink-0">
                        <button
                            type="button"
                            onClick={() => setFlagDropdownOpen(o => !o)}
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${flagCfg ? `${flagCfg.bg} ${flagCfg.color}` : 'border-border text-muted-foreground hover:bg-muted'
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
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={onNavigatePrev}
                        disabled={wordIndexInChapter === 0}
                        className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                        title="Kata Sebelumnya (Alt + Panah Kiri)"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onNavigateNext}
                        disabled={wordIndexInChapter >= totalWords - 1}
                        className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                        title="Kata Berikutnya (Alt + Panah Kanan)"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onJumpNextEmpty}
                        className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                        title="Lompat ke kata kosong berikutnya"
                    >
                        <Zap className="w-3 h-3" />
                        <span className="hidden sm:inline">Kosong</span>
                    </button>
                    {onToggleLayoutMode && (
                        <button
                            type="button"
                            onClick={onToggleLayoutMode}
                            className="p-1.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                            title="Buka Mode Zen (Dock Bawah)"
                        >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Mode Zen</span>
                        </button>
                    )}
                </div>
            </div>

            {/* 2. TAB SWITCHER (PINNED / TETAP DI ATAS DENGAN KONTROL GESER) */}
            <div className="relative border-b border-border bg-muted/20 shrink-0 flex items-center z-10">
                <button
                    type="button"
                    onClick={() => scrollTabs(-90)}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition cursor-pointer shrink-0 border-r border-border/50"
                    title="Geser tab ke kiri"
                    aria-label="Geser tab ke kiri"
                >
                    <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <div
                    ref={tabScrollRef}
                    onWheel={(e) => {
                        if (e.deltaY !== 0) {
                            e.currentTarget.scrollLeft += e.deltaY;
                        }
                    }}
                    className="p-1.5 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth flex-1"
                >
                    <button
                        type="button"
                        data-tab="lafaz"
                        title="Lafaz (Alt+1)"
                        onClick={(e) => {
                            setInspectorTab('lafaz');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                            inspectorTab === 'lafaz'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <Type className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>Lafaz</span>
                    </button>

                    <button
                        type="button"
                        data-tab="makna"
                        title="Makna (Alt+2)"
                        onClick={(e) => {
                            setInspectorTab('makna');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                            inspectorTab === 'makna'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <Languages className="w-3.5 h-3.5 text-primary" />
                        <span>Makna</span>
                    </button>

                    <button
                        type="button"
                        data-tab="nahwu"
                        title="Nahwu & Logat (Alt+3)"
                        onClick={(e) => {
                            setInspectorTab('nahwu');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                            inspectorTab === 'nahwu'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Nahwu &amp; Logat</span>
                        {parsedLogatList.length > 0 && (
                            <span className="px-1.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold">
                                {parsedLogatList.length}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        data-tab="tasykil"
                        title="Tasykil (Alt+4)"
                        onClick={(e) => {
                            setInspectorTab('tasykil');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap relative ' + (
                            inspectorTab === 'tasykil'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <CheckSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Tasykil</span>
                        {isTasykilActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block"></span>
                        )}
                    </button>

                    <button
                        type="button"
                        data-tab="format"
                        title="Format (Alt+5)"
                        onClick={(e) => {
                            setInspectorTab('format');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                            inspectorTab === 'format'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <Heading1 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Format</span>
                    </button>

                    <button
                        type="button"
                        data-tab="struktur"
                        title="Struktur (Alt+6)"
                        onClick={(e) => {
                            setInspectorTab('struktur');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                            inspectorTab === 'struktur'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <Layers2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                        <span>Struktur</span>
                    </button>

                    <button
                        type="button"
                        data-tab="catatan"
                        title="Catatan (Alt+7)"
                        onClick={(e) => {
                            setInspectorTab('catatan');
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
                        }}
                        className={'shrink-0 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap relative ' + (
                            inspectorTab === 'catatan'
                                ? 'bg-card text-foreground shadow-2xs border border-border/80'
                                : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                        )}
                    >
                        <StickyNote className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
                        <span>Catatan</span>
                        {word?._note?.trim() && (
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 inline-block" />
                        )}
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => scrollTabs(90)}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition cursor-pointer shrink-0 border-l border-border/50"
                    title="Geser tab ke kanan"
                    aria-label="Geser tab ke kanan"
                >
                    <ChevronRight className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* 3. BODY SCROLLABLE DENGAN SCROLLBAR SENDIRI */}
            <div className="p-4 md:p-5 overflow-y-auto overscroll-contain space-y-4 flex-1 [scrollbar-width:thin]">

                {/* TAB LAFAZ: TEKS ARAB, HARAKAT & AKSI KATA */}
                {inspectorTab === 'lafaz' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Banner Info */}
                        <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center gap-2 text-xs text-cyan-900 dark:text-cyan-200">
                            <Type className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                            <span><strong>Teks Arab & Lafaz</strong> — Edit teks berharakat, teks gundul, dan kelola struktur kata.</span>
                        </div>

                        {/* Input Teks Berharakat */}
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-muted-foreground block">
                                Teks Berharakat
                            </label>
                            <input
                                type="text"
                                dir="rtl"
                                value={word.berharakat || word.arab || word.arabic || ''}
                                onChange={(e) => onUpdateWord('berharakat', e.target.value)}
                                placeholder="الْكَلِمَةُ"
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-xl font-arabic font-bold text-foreground text-center focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                            />
                        </div>

                        {/* Virtual Harakat Keyboard & Template Simbol Logat Internal */}
                        <div className="p-2.5 bg-muted/40 border border-border/70 rounded-2xl space-y-2.5">
                            <div className="space-y-1.5">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Sisip Harakat Cepat:</span>
                                <div className="flex flex-wrap gap-1">
                                    {[
                                        { label: 'فّ Tasydid', char: '\u0651' },
                                        { label: 'ٰ D.Alif', char: '\u0670' },
                                        { label: 'ٱ Washlah', char: '\u0671' },
                                        { label: 'ـ Tatwil', char: '\u0640' },
                                    ].map(({ label, char }) => (
                                        <button
                                            key={char}
                                            type="button"
                                            title={label}
                                            onClick={() => {
                                                const current = word.berharakat || word.arab || word.arabic || '';
                                                onUpdateWord('berharakat', current + char);
                                            }}
                                            className="px-2 py-1 rounded-lg bg-background border border-border hover:bg-cyan-500/10 hover:border-cyan-500/40 text-sm font-arabic text-foreground transition cursor-pointer"
                                        >
                                            {'ف' + char}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-2 border-t border-border/60 space-y-1.5">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                    Template Simbol Logat Internal:
                                </span>
                                <div className="flex flex-wrap gap-1">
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
                                            onClick={() => {
                                                const current = word.berharakat || word.arab || word.arabic || '';
                                                onUpdateWord('berharakat', current + tpl.code);
                                            }}
                                            className="px-2 py-1 rounded-lg bg-background border border-border hover:bg-emerald-500/10 hover:border-emerald-500/40 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
                                            dir="ltr"
                                        >
                                            {tpl.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Input Teks Gundul + Tombol Auto-Gundul */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Teks Gundul (Tanpa Harakat)
                                </label>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        title="Atur harakat yang dipertahankan saat Otomatis Gundul"
                                        onClick={() => setShowGundulOptions(prev => !prev)}
                                        className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                            showGundulOptions
                                                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300'
                                                : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <SlidersHorizontal className="w-2.5 h-2.5" />
                                        <span>Opsi</span>
                                    </button>
                                    <button
                                        type="button"
                                        title="Otomatis: hapus harakat sesuai pengaturan lalu salin ke sini"
                                        onClick={() => {
                                            const src = word.berharakat || word.arab || word.arabic || '';
                                            onUpdateWord('gundul', removeHarakat(src, keepHarakat));
                                        }}
                                        className="flex items-center gap-1 text-[10px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                                    >
                                        <Eraser className="w-3 h-3" />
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
                                type="text"
                                dir="rtl"
                                value={word.gundul || ''}
                                onChange={(e) => onUpdateWord('gundul', e.target.value)}
                                placeholder="الكلمة"
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-xl font-arabic text-muted-foreground text-center focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                            />
                        </div>

                        {/* Toolbar Aksi Kata */}
                        <div className="p-3 bg-muted/30 border border-border rounded-2xl space-y-2">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Aksi Kata</span>
                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => onAddWord(pIndex, wIndex, 'before')}
                                    className="px-3 py-1.5 bg-background hover:bg-muted border border-border rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1.5 cursor-pointer"
                                    title="Tambah Kata di Depan (Kanan Arab)"
                                >
                                    <Plus className="w-3.5 h-3.5 text-primary" />
                                    <span>+ Sisip Kanan</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onAddWord(pIndex, wIndex, 'after')}
                                    className="px-3 py-1.5 bg-background hover:bg-muted border border-border rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1.5 cursor-pointer"
                                    title="Tambah Kata di Belakang (Kiri Arab)"
                                >
                                    <Plus className="w-3.5 h-3.5 text-primary" />
                                    <span>+ Sisip Kiri</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (window.confirm(`Hapus kata "${rawArab}" dari naskah?`)) {
                                            onDeleteWord(pIndex, wIndex);
                                        }
                                    }}
                                    className="ml-auto px-3 py-1.5 rounded-xl border border-destructive/30 hover:bg-destructive/10 text-destructive text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Hapus Kata</span>
                                </button>
                            </div>
                        </div>

                        {/* Copy ke Clipboard */}
                        <button
                            type="button"
                            onClick={() => {
                                const text = word.berharakat || word.arab || word.arabic || '';
                                if (text) navigator.clipboard?.writeText(text);
                            }}
                            className="w-full py-2 rounded-2xl border border-border bg-muted/20 hover:bg-muted/50 text-xs font-semibold text-muted-foreground hover:text-foreground transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Teks Arab ke Clipboard</span>
                        </button>
                    </div>
                )}

                {/* TAB 1: MAKNA (TERJEMAHAN, GANDUL/PEGON, KAMUS) */}
                {inspectorTab === 'makna' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Terjemahan Indonesia */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Terjemahan Indonesia (Kata Per Kata)
                                </label>
                                {word.gundul && (
                                    <button
                                        type="button"
                                        onClick={() => onApplyToAllSimilar(word.gundul, currentTrans || word.pegon_id || word.pegon)}
                                        className="text-[10px] text-primary hover:underline cursor-pointer"
                                        title="Salin terjemahan ini ke semua kata yang sama"
                                    >
                                        Terapkan ke semua "{word.gundul}"
                                    </button>
                                )}
                            </div>
                            <input
                                ref={inputRefs.terjemahan}
                                type="text"
                                dir="ltr"
                                value={currentTrans}
                                onFocus={() => { setActiveFocusedField('terjemahan'); onActiveLangHint?.('indonesia'); }}
                                onChange={(e) => onUpdateWord('terjemahan', e.target.value)}
                                placeholder="Contoh: pujian, yang maha pemurah..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-left"
                            />
                        </div>

                        {/* Makna Gandul / Pegon */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                    <span>Makna Gandul (Pegon)</span>
                                </label>

                                <div className="flex items-center gap-1">
                                    {/* Toggle tampilan: satu field vs semua field */}
                                    <button
                                        type="button"
                                        onClick={() => setPegonExpanded(v => !v)}
                                        title={pegonExpanded ? 'Tampilkan satu bahasa saja' : 'Tampilkan semua bahasa sekaligus'}
                                        className={'px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ' + (
                                            pegonExpanded
                                                ? 'bg-primary/10 border-primary/30 text-primary'
                                                : 'bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        {pegonExpanded ? '↕ Ringkas' : '≡ Semua'}
                                    </button>

                                    {/* Tab pilih bahasa — hanya tampil saat mode satu field */}
                                    {!pegonExpanded && (
                                        <div className="flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-lg text-[10px]">
                                            {[
                                                { key: 'id', label: 'Indo' },
                                                { key: 'su', label: 'Sunda' },
                                                { key: 'jv', label: 'Jawa' },
                                            ].map(({ key, label }) => (
                                                <button
                                                    key={key}
                                                    type="button"
                                                    onClick={() => { setPegonTab(key); setActiveFocusedField('pegon_' + key); }}
                                                    className={'px-2 py-0.5 rounded-md font-bold transition cursor-pointer ' + (
                                                        pegonTab === key ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                                    )}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* MODE SATU FIELD (tab aktif saja) */}
                            {!pegonExpanded && (
                                <>
                                    {pegonTab === 'id' && (
                                        <input
                                            ref={inputRefs.pegon_id}
                                            type="text"
                                            dir="rtl"
                                            value={word.pegon_id || word.pegon || ''}
                                            onFocus={() => { setPegonTab('id'); setActiveFocusedField('pegon_id'); onActiveLangHint?.('pegon_id'); }}
                                            onChange={(e) => { onUpdateWord('pegon_id', e.target.value); onUpdateWord('pegon', e.target.value); }}
                                            placeholder="Makna gandul Indonesia (utawi sekabehane puji)..."
                                            className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-arabic text-right"
                                        />
                                    )}
                                    {pegonTab === 'su' && (
                                        <input
                                            ref={inputRefs.pegon_su}
                                            type="text"
                                            dir="rtl"
                                            value={word.pegon_su || ''}
                                            onFocus={() => { setPegonTab('su'); setActiveFocusedField('pegon_su'); onActiveLangHint?.('pegon_su'); }}
                                            onChange={(e) => onUpdateWord('pegon_su', e.target.value)}
                                            placeholder="Makna gandul Sunda (ari sadayana puji)..."
                                            className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-arabic text-right"
                                        />
                                    )}
                                    {pegonTab === 'jv' && (
                                        <input
                                            ref={inputRefs.pegon_jv}
                                            type="text"
                                            dir="rtl"
                                            value={word.pegon_jv || ''}
                                            onFocus={() => { setPegonTab('jv'); setActiveFocusedField('pegon_jv'); onActiveLangHint?.('pegon_jv'); }}
                                            onChange={(e) => onUpdateWord('pegon_jv', e.target.value)}
                                            placeholder="Makna gandul Jawa (utawi sakabehane puji)..."
                                            className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-arabic text-right"
                                        />
                                    )}
                                </>
                            )}

                            {/* MODE SEMUA FIELD (tampil bersamaan untuk perbandingan) */}
                            {pegonExpanded && (
                                <div className="space-y-2">
                                    {[
                                        { key: 'id', label: 'Indo', value: word.pegon_id || word.pegon || '', placeholder: 'Makna gandul Indonesia (utawi sekabehane puji)...', onChange: (v) => { onUpdateWord('pegon_id', v); onUpdateWord('pegon', v); }, ref: inputRefs.pegon_id, color: 'focus:ring-primary/20' },
                                        { key: 'su', label: 'Sunda', value: word.pegon_su || '', placeholder: 'Makna gandul Sunda (ari sadayana puji)...', onChange: (v) => onUpdateWord('pegon_su', v), ref: inputRefs.pegon_su, color: 'focus:ring-emerald-500/20' },
                                        { key: 'jv', label: 'Jawa', value: word.pegon_jv || '', placeholder: 'Makna gandul Jawa (utawi sakabehane puji)...', onChange: (v) => onUpdateWord('pegon_jv', v), ref: inputRefs.pegon_jv, color: 'focus:ring-amber-500/20' },
                                    ].map(({ key, label, value, placeholder, onChange, ref, color }) => (
                                        <div key={key} className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-muted-foreground/60 select-none pointer-events-none z-10">
                                                {label}
                                            </span>
                                            <input
                                                ref={ref}
                                                type="text"
                                                dir="rtl"
                                                value={value}
                                                onFocus={() => { setPegonTab(key); setActiveFocusedField('pegon_' + key); onActiveLangHint?.('pegon_' + key); }}
                                                onChange={(e) => onChange(e.target.value)}
                                                placeholder={placeholder}
                                                className={`w-full pl-10 pr-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 ${color} font-arabic text-right`}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Bantuan Sisip Cepat (Accordion Default Tertutup) */}
                        <details className="group bg-muted/20 border border-border/70 rounded-2xl overflow-hidden">
                            <summary className="flex items-center justify-between px-3 py-2 cursor-pointer select-none text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors list-none">
                                <span className="flex items-center gap-1.5">
                                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Sisip Cepat Terjemahan / Istilah</span>
                                </span>
                                <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-open:rotate-180" />
                            </summary>
                            <div className="p-2 pt-1 border-t border-border/40">
                                <QuickInsertHelper
                                    activeMode={activeFocusedField}
                                    activeField={activeFocusedField}
                                    onInsert={(token, targetField) => handleInsertTokenAtCursor(targetField, token)}
                                />
                            </div>
                        </details>

                        {/* Palet Cepat Logat Inti di Tab Makna */}
                        <div className="p-2.5 bg-muted/30 border border-border/70 rounded-2xl space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                                    <span>🏷️</span>
                                    <span>Palet Cepat Logat:</span>
                                    {currentLogat && (
                                        <span className="font-mono text-[9px] text-emerald-600 dark:text-emerald-400 font-bold ml-1">
                                            ({currentLogat})
                                        </span>
                                    )}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setInspectorTab('nahwu')}
                                    className="text-[10px] text-primary hover:underline font-semibold cursor-pointer"
                                >
                                    Buka Palet Lengkap →
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                                {quickLogatItems.map((item, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => handleAddLogatShortcut(item.val || item.code || (item.position && item.symbol ? `${item.position}:${item.symbol}` : ''))}
                                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer hover:scale-105 active:scale-95 ${item.color || 'bg-muted border-border text-foreground'}`}
                                        title={item.name ? `${item.name} (${item.maknaPegon ? 'Pegon: ' + item.maknaPegon : ''})` : item.label}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Lema Kamus / Lexicon (Opsional) */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                    <span>📖</span>
                                    <span>Lema Kamus / Lexicon (Opsional)</span>
                                </label>
                                {word.lexicon && (Array.isArray(word.lexicon) ? word.lexicon.length > 0 : String(word.lexicon).trim() !== '') && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('lexicon', '')}
                                        className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                                    >
                                        Reset Default
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                dir="rtl"
                                value={Array.isArray(word.lexicon) ? word.lexicon.join('، ') : (word.lexicon || '')}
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
                                placeholder="Auto-detect (atau pisahkan koma: على، سيد)"
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-sm font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                            {!word.lexicon && (() => {
                                const mem = getMemorizedLexicon(word.berharakat || word.gundul);
                                if (!mem) return null;
                                const memStr = Array.isArray(mem) ? mem.join('، ') : mem;
                                return (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('lexicon', mem)}
                                        className="mt-1.5 w-full text-left px-2.5 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[10px] text-amber-700 dark:text-amber-300 flex items-center justify-between cursor-pointer transition-colors"
                                    >
                                        <span>💡 Pernah ditashih: <strong className="font-arabic text-xs">{memStr}</strong></span>
                                        <span className="font-bold underline">Terapkan</span>
                                    </button>
                                );
                            })()}
                            <p className="text-[10px] text-muted-foreground mt-1">
                                Jika diisi, kamus di BottomSlider mencari lema ini. Untuk frasa, pisahkan dengan koma (misal: <span className="font-arabic">على، سيد</span>).
                            </p>

                            {/* Preview Hasil Kamus (Dialog) */}
                            <button
                                type="button"
                                onClick={() => setShowDictPreview(true)}
                                className="mt-2 w-full py-1.5 px-3 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 border bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 transition-colors cursor-pointer"
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Preview Hasil Kamus</span>
                            </button>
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

                        {/* Catatan Kamus & Penjelasan Tambahan */}
                        <div>
                            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                Penjelasan Tambahan / Catatan Kamus
                            </label>
                            <textarea
                                rows={2}
                                value={word.kamus || word.catatan || ''}
                                onChange={(e) => {
                                    onUpdateWord('kamus', e.target.value);
                                    onUpdateWord('catatan', e.target.value);
                                }}
                                placeholder="Catatan syarah, faedah lughah, atau keterangan fiqih..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                            />
                        </div>
                    </div>
                )}

                {/* TAB 2: NAHWU & LOGAT (GRAMATIKA PESANTREN) */}
                {inspectorTab === 'nahwu' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Input Rumus Logat */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Rumus Logat (Posisi:Simbol)
                                </label>
                                {currentLogat && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('simbol_logat', '')}
                                        className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                                    >
                                        Bersihkan Logat
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                value={currentLogat}
                                onChange={(e) => onUpdateWord('simbol_logat', e.target.value)}
                                placeholder="posisi:simbol (contoh: top-right:م, bottom:مت)"
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-mono text-emerald-600 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>

                        {/* Palet Shortcut Logat Terstruktur (Accordion) */}
                        <div className="bg-muted/20 border border-border rounded-2xl overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setIsLogatPaletteOpen(prev => !prev)}
                                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-muted/40 transition-colors cursor-pointer text-left"
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                        Palet Cepat Simbol Logat
                                    </span>
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                                        {logatGroups.length} kategori
                                    </span>
                                </div>
                                {isLogatPaletteOpen
                                    ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                                    : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                                }
                            </button>
                            {isLogatPaletteOpen && (
                                <div className="px-3.5 pb-3.5 pt-2 border-t border-border/60 space-y-2.5">
                                    {logatGroups.map((grp, gIdx) => (
                                        <div key={gIdx} className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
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
                                                        className={'px-2 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ' + (grp.color || 'bg-muted border-border hover:bg-muted/80 text-foreground')}
                                                        title={sc.name ? `${sc.name} (${sc.maknaPegon ? 'Pegon: ' + sc.maknaPegon : ''})` : `Tambahkan ${sc.label}`}
                                                    >
                                                        {sc.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Input I'rab & Kedudukan Nahwu */}
                        <div className="space-y-2 pt-2 border-t border-border">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    I'rab & Kedudukan Nahwu
                                </label>
                                <Link
                                    to="/erab"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] text-primary hover:underline font-semibold"
                                >
                                    Buka Alat /erab ↗
                                </Link>
                            </div>

                            {/* Tombol Utama: Penyusun I'rab Interaktif */}
                            <button
                                type="button"
                                onClick={() => setIsErabModalOpen(true)}
                                className="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>{word.irab ? "Edit I'rab dengan Wizard" : "✨ Susun I'rab Baku Interaktif"}</span>
                            </button>

                            <ErabJsonPasteBox
                                word={word}
                                onApplyJson={(arabText, erabData, taxonomy) => {
                                    onUpdateWord({
                                        irab: arabText || word.irab || '',
                                        erab_data: erabData,
                                        ...(taxonomy || {}),
                                    });
                                }}
                            />

                            {word.irab ? (
                                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-right" dir="rtl">
                                    <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold block mb-1 font-sans text-left" dir="ltr">
                                        Teks I'rab Aktif di Kitab:
                                    </span>
                                    <p className="font-arabic text-base font-bold text-foreground leading-relaxed">
                                        {word.irab}
                                    </p>
                                </div>
                            ) : null}

                            {/* Input Manual Cadangan */}
                            <div className="space-y-1">
                                <span className="text-[10px] text-muted-foreground block font-medium">
                                    Atau edit teks manual (Arab):
                                </span>
                                <input
                                    type="text"
                                    dir="rtl"
                                    value={word.irab || ''}
                                    onChange={(e) => onUpdateWord('irab', e.target.value)}
                                    placeholder="مُبْتَدَأٌ مَرْفُوعٌ بِالضَّمَّةِ..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-xs font-arabic font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-right"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: MODE TASYKIL (LATIHAN & KUIS HARAKAT) */}
                {inspectorTab === 'tasykil' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Toggle Status Latihan Mode Tasykil */}
                        <div className="p-3.5 bg-muted/40 border border-border rounded-2xl flex items-center justify-between gap-3">
                            <div>
                                <h5 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                    <CheckSquare className="w-4 h-4 text-indigo-500" />
                                    <span>Latihan Mode Tasykil</span>
                                </h5>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    {isTasykilActive
                                        ? 'Kata ini aktif diuji pada Mode Tasykil santri'
                                        : 'Nonaktif (kata tidak muncul sebagai soal kuis)'}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleToggleTasykil}
                                className={'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ' + (
                                    isTasykilActive ? 'bg-indigo-600' : 'bg-muted-foreground/30'
                                )}
                            >
                                <span
                                    className={'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ' + (
                                        isTasykilActive ? 'translate-x-5' : 'translate-x-0'
                                    )}
                                />
                            </button>
                        </div>

                        {isTasykilActive ? (
                            <div className="space-y-3.5 animate-in fade-in">
                                {/* Kunci Jawaban Benar */}
                                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300 block">
                                            Kunci Jawaban Benar
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            Diambil dari teks berharakat
                                        </span>
                                    </div>
                                    <span className="font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-300 px-3 py-1 bg-background/80 rounded-xl border border-emerald-500/20" dir="rtl">
                                        {rawArab || '...'}
                                    </span>
                                </div>

                                {/* Generator Pilihan Pengecoh Cepat */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                        Generate Pilihan Cepat (Otomatis):
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleApplyGeneratedOptions('isim')}
                                            className="p-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold transition text-left cursor-pointer"
                                            title="Generate Harakat Isim (ُ / َ / ِ)"
                                        >
                                            <span>🔤 Isim (ُ / َ / ِ)</span>
                                            <span className="block text-[9px] text-muted-foreground font-normal">Rafa', Nashab, Jar</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleApplyGeneratedOptions('tanwin')}
                                            className="p-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold transition text-left cursor-pointer"
                                            title="Generate Tanwin (ٌ / ً / ٍ)"
                                        >
                                            <span>✨ Tanwin (ٌ / ً / ٍ)</span>
                                            <span className="block text-[9px] text-muted-foreground font-normal">Dammatain, Fathatain</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleApplyGeneratedOptions('fiil')}
                                            className="p-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold transition text-left cursor-pointer"
                                            title="Generate Harakat Fi'il (ُ / َ / ْ)"
                                        >
                                            <span>⚙️ Fi'il (ُ / َ / ْ)</span>
                                            <span className="block text-[9px] text-muted-foreground font-normal">Rafa', Nashab, Jazm</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleApplyGeneratedOptions('all4')}
                                            className="p-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold transition text-left cursor-pointer"
                                            title="Generate 4 Harakat Standar (ُ / َ / ِ / ْ)"
                                        >
                                            <span>🎯 4 Harakat Lengkap</span>
                                            <span className="block text-[9px] text-muted-foreground font-normal">ُ / َ / ِ / ْ</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Form Tambah Opsi Harakat Custom */}
                                <form onSubmit={handleAddCustomOption} className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Tambah Opsi Harakat Custom
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <input
                                            type="text"
                                            dir="rtl"
                                            value={customOptionInput}
                                            onChange={(e) => setCustomOptionInput(e.target.value)}
                                            placeholder="Ketik kata berharakat lain..."
                                            className="flex-1 px-3.5 py-1.5 bg-background border border-border rounded-xl text-base font-arabic text-foreground text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!customOptionInput.trim()}
                                            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Tambah</span>
                                        </button>
                                    </div>
                                </form>

                                {/* Daftar Opsi Pengecoh */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-[11px] font-bold text-muted-foreground">
                                            Daftar Opsi Pilihan Santri ({currentTasykilOptions.length} Opsi):
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => onUpdateWord('tasykil_options', [])}
                                            className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                                        >
                                            Hapus Semua
                                        </button>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {currentTasykilOptions.map((opt, idx) => (
                                            <div
                                                key={idx}
                                                className="px-3 py-1.5 bg-card border border-border rounded-xl flex items-center gap-2 shadow-2xs group hover:border-indigo-500/40 transition"
                                            >
                                                <span className="font-arabic text-base font-semibold text-foreground" dir="rtl">
                                                    {opt}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveOption(opt)}
                                                    className="text-muted-foreground hover:text-destructive transition p-0.5 rounded-md hover:bg-destructive/10 cursor-pointer"
                                                    title="Hapus pilihan ini"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Pratinjau Popover Soal Latihan Santri */}
                                <div className="p-3 bg-muted/40 border border-indigo-500/20 rounded-2xl text-center space-y-2">
                                    <span className="text-[10px] text-muted-foreground block font-bold">
                                        Pratinjau Popover Kuis Santri:
                                    </span>
                                    <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-2 bg-card/90 border border-indigo-500/30 rounded-xl shadow-xs">
                                        <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-arabic font-bold" title="Kunci Benar">
                                            {rawArab}
                                        </span>
                                        {currentTasykilOptions.map((opt, oIdx) => (
                                            <span key={oIdx} className="px-2.5 py-1 bg-muted border border-border text-foreground rounded-lg text-xs font-arabic" title="Pilihan Pengecoh">
                                                {opt}
                                            </span>
                                        ))}
                                    </div>
                                    <p className="text-[10px] text-muted-foreground">
                                        Kunci benar ditandai hijau, pilihan pengecoh berwarna netral.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="p-6 text-center text-muted-foreground bg-muted/20 border border-dashed border-border rounded-2xl space-y-2">
                                <p className="text-xs font-medium">
                                    Kata ini belum dijadikan soal kuis Mode Tasykil.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleToggleTasykil}
                                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Aktifkan Soal Tasykil untuk Kata Ini</span>
                                </button>
                            </div>
                        )}

                        {/* Pembagi Sesi Kuis (Tasykil Break) */}
                        <div className="p-3.5 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                                <h5 className="text-xs font-bold text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                                    <span>✂️</span>
                                    <span>Pembatas Sesi Kuis (Tasykil Break)</span>
                                </h5>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Sisipkan titik pemotong sesi kuis baru tepat setelah kata ini tanpa mengubah atau menimpa kata ini.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    if (onInsertTasykilBreak) {
                                        onInsertTasykilBreak(pIndex, wIndex, 'Bagian Baru');
                                    }
                                }}
                                className="w-full py-2 px-3 rounded-xl border border-cyan-500/30 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-900 dark:text-cyan-100 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Sisipkan Sesi Tasykil Baru Setelah Kata Ini</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB 4: FORMAT & STRUKTUR (JUDUL & SYAIR) */}
                {inspectorTab === 'format' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Format Judul */}
                        <div className="bg-muted/30 p-3 rounded-2xl border border-border space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                                    <Heading1 className="w-3.5 h-3.5 text-primary" />
                                    <span>Format Judul / Header</span>
                                </label>
                                {isSpecialToken && (
                                    <button
                                        type="button"
                                        onClick={() => applyToken('resetNormal')}
                                        className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1 hover:underline cursor-pointer"
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Reset Kata Biasa</span>
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => applyToken(isPlainTitle ? 'resetNormal' : 'titlePlain')}
                                    className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                        isPlainTitle
                                            ? 'bg-amber-500/20 border-amber-500 text-amber-950 dark:text-amber-100 ring-2 ring-amber-500/30'
                                            : 'bg-background hover:bg-muted/60 border-border hover:border-amber-500/40 text-foreground'
                                    )}
                                >
                                    <div>
                                        <span className="font-bold text-xs block">Judul Polos</span>
                                        <span className="text-[10px] text-muted-foreground">Teks judul besar standar</span>
                                    </div>
                                    <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">isTitle</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyToken(isDecoratedTitle ? 'resetNormal' : 'titleDecorated')}
                                    className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                        isDecoratedTitle
                                            ? 'bg-amber-500/20 border-amber-500 text-amber-950 dark:text-amber-100 ring-2 ring-amber-500/30'
                                            : 'bg-background hover:bg-muted/60 border-border hover:border-amber-500/40 text-foreground'
                                    )}
                                >
                                    <div>
                                        <span className="font-bold text-xs block">Judul Dekorasi</span>
                                        <span className="text-[10px] text-muted-foreground">Dengan border ornamen</span>
                                    </div>
                                    <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">isDecoratedTitle</span>
                                </button>
                            </div>
                        </div>

                        {/* Format Bait Syair dalam Accordion */}
                        <div className="border border-border rounded-2xl overflow-hidden bg-card transition-all">
                            <button
                                type="button"
                                onClick={() => setIsSyairAccordionOpen(prev => !prev)}
                                className="w-full p-3 bg-muted/40 hover:bg-muted/60 flex items-center justify-between text-left transition cursor-pointer"
                            >
                                <div className="flex items-center gap-2">
                                    <ScrollText className="w-4 h-4 text-primary" />
                                    <div>
                                        <span className="text-xs font-bold text-foreground block">
                                            Format Bait Syair / Nadhom
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">
                                            Pemisah syathr, awal/akhir bait & qasidah
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <span>{isSyairAccordionOpen ? 'Tutup' : 'Buka'}</span>
                                    {isSyairAccordionOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                            </button>

                            {isSyairAccordionOpen && (
                                <div className="p-3 space-y-2.5 border-t border-border/80 bg-background/50 animate-in fade-in">
                                    <div className="grid grid-cols-2 gap-2">
                                        {/* Awal Syair */}
                                        <button
                                            type="button"
                                            onClick={() => applyToken('startSyair')}
                                            className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                                isSyairStart
                                                    ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/20'
                                                    : 'bg-card hover:bg-muted border-border text-foreground'
                                            )}
                                        >
                                            <div>
                                                <span className="font-bold text-xs block">Awal Syair</span>
                                                <span className="text-[10px] text-muted-foreground">Mulai blok nadhom</span>
                                            </div>
                                            <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">[SYAIR]</span>
                                        </button>

                                        {/* Pemisah Syathr Berornamen */}
                                        <button
                                            type="button"
                                            onClick={() => applyToken('middleShatr')}
                                            className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                                isDecoratedShatr
                                                    ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/20'
                                                    : 'bg-card hover:bg-muted border-border text-foreground'
                                            )}
                                        >
                                            <div>
                                                <span className="font-bold text-xs block">Pemisah Ornamen</span>
                                                <span className="text-[10px] text-muted-foreground">Pemisah shadr & ajuz</span>
                                            </div>
                                            <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">❖ (|*|)</span>
                                        </button>

                                        {/* Pemisah Syathr Polos */}
                                        <button
                                            type="button"
                                            onClick={() => applyToken('middleShatrPlain')}
                                            className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                                isPlainShatr
                                                    ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/20'
                                                    : 'bg-card hover:bg-muted border-border text-foreground'
                                            )}
                                        >
                                            <div>
                                                <span className="font-bold text-xs block">Pemisah Polos</span>
                                                <span className="text-[10px] text-muted-foreground">Pemisah garis dua</span>
                                            </div>
                                            <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">||</span>
                                        </button>

                                        {/* Akhir Bait */}
                                        <button
                                            type="button"
                                            onClick={() => applyToken('endBait')}
                                            className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ' + (
                                                isBait
                                                    ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/20'
                                                    : 'bg-card hover:bg-muted border-border text-foreground'
                                            )}
                                        >
                                            <div>
                                                <span className="font-bold text-xs block">Akhir Bait</span>
                                                <span className="text-[10px] text-muted-foreground">Ganti ke baris bait baru</span>
                                            </div>
                                            <span className="text-[10px] font-mono mt-2 opacity-60 font-semibold">||||</span>
                                        </button>

                                        {/* Akhir Syair */}
                                        <button
                                            type="button"
                                            onClick={() => applyToken('endSyair')}
                                            className={'p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between col-span-2 ' + (
                                                isSyairEnd
                                                    ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/20'
                                                    : 'bg-card hover:bg-muted border-border text-foreground'
                                            )}
                                        >
                                            <div>
                                                <span className="font-bold text-xs block">Akhir Blok Syair</span>
                                                <span className="text-[10px] text-muted-foreground">Tutup mode syair, kembali ke teks prosa biasa</span>
                                            </div>
                                            <span className="text-[10px] font-mono mt-1 opacity-60 font-semibold">[/SYAIR]</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Baris Baru / Line Break */}
                        <div className="bg-muted/30 p-3 rounded-2xl border border-border flex items-center justify-between">
                            <div>
                                <span className="text-xs font-bold text-foreground block">Baris Baru (Enter / Newline)</span>
                                <span className="text-[10px] text-muted-foreground">Mulai baris baru pada kata ini</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => applyToken(isNewLine ? 'resetNormal' : 'newLine')}
                                className={'px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ' + (
                                    isNewLine
                                        ? 'bg-primary text-primary-foreground shadow-2xs'
                                        : 'bg-background hover:bg-muted border border-border text-muted-foreground hover:text-foreground'
                                )}
                            >
                                {isNewLine ? 'Aktif' : 'Nonaktif'}
                            </button>
                        </div>

                        {/* Pembatas Sesi Tasykil */}
                        <div className="bg-cyan-500/10 p-3 rounded-2xl border border-cyan-500/30 flex items-center justify-between">
                            <div>
                                <span className="text-xs font-bold text-cyan-900 dark:text-cyan-200 block">✂️ Pembatas Sesi Kuis Tasykil</span>
                                <span className="text-[10px] text-muted-foreground">
                                    Sisipkan pemotong sesi kuis setelah kata ini
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (onInsertTasykilBreak) {
                                        onInsertTasykilBreak(pIndex, wIndex, 'Bagian Baru');
                                    }
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-900 dark:text-cyan-100 border border-cyan-500/30 shadow-2xs"
                            >
                                Sisipkan
                            </button>
                        </div>
                    </div>
                )}

                {/* 4.5. TAB STRUKTUR: PISAH / GABUNG KATA & PARAGRAF */}
                {inspectorTab === 'struktur' && (
                    <div className="space-y-4">
                        {/* Section Header */}
                        <div className="p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-xs text-violet-950 dark:text-violet-200 flex items-start gap-2">
                            <Layers2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                            <div>
                                <span className="font-bold">Editor Struktur Teks</span>
                                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                                    Pisah atau gabungkan kata, serta kelola batas paragraf langsung dari dock samping. Semua perubahan tersimpan di riwayat Undo/Redo.
                                </p>
                            </div>
                        </div>

                        {/* 1. KELOMPOK PISAH KATA (SPLIT WORD) */}
                        <div className="p-4 bg-muted/20 border border-border rounded-2xl space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <Scissors className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                                    <h5 className="text-xs font-bold text-foreground">Pisah Kata (Split)</h5>
                                </div>
                                <span className="text-[10px] text-muted-foreground">Potong 1 kata jadi 2</span>
                            </div>

                            {!splitMode ? (
                                <div className="space-y-2">
                                    <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                                        <div className="min-w-0">
                                            <span className="text-[10px] text-muted-foreground block">Kata saat ini:</span>
                                            <span className="font-arabic text-lg font-bold text-foreground" dir="rtl">
                                                {rawArab || '...'}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSplitMode(true);
                                                if (!splitPart1 && !splitPart2) {
                                                    const clean = rawArab;
                                                    const mid = Math.ceil(clean.length / 2);
                                                    setSplitPart1(clean.slice(0, mid));
                                                    setSplitPart2(clean.slice(mid));
                                                }
                                            }}
                                            className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition cursor-pointer shadow-xs flex items-center gap-1.5"
                                        >
                                            <Scissors className="w-3.5 h-3.5" />
                                            <span>Mulai Pisah Kata</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3 p-3 bg-card border border-violet-500/30 rounded-xl">
                                    <div className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                                        Atur kedua bagian kata (RTL):
                                    </div>
                                    <div className="grid grid-cols-2 gap-2" dir="rtl">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-muted-foreground">Bagian 1 (Awal)</label>
                                            <input
                                                type="text"
                                                dir="rtl"
                                                value={splitPart1}
                                                onChange={(e) => setSplitPart1(e.target.value)}
                                                placeholder="Contoh: وَ"
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-base font-arabic font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500/20 text-right"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-bold text-muted-foreground">Bagian 2 (Akhir)</label>
                                            <input
                                                type="text"
                                                dir="rtl"
                                                value={splitPart2}
                                                onChange={(e) => setSplitPart2(e.target.value)}
                                                placeholder="Contoh: الْحَمْدُ"
                                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-base font-arabic font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500/20 text-right"
                                            />
                                        </div>
                                    </div>

                                    {/* Hasil Preview */}
                                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border flex items-center justify-between text-xs">
                                        <span className="text-[10px] text-muted-foreground">Pratinjau Hasil:</span>
                                        <div className="flex items-center gap-1.5 font-arabic font-bold text-sm" dir="rtl">
                                            <span className="px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-700 dark:text-violet-300">{splitPart1 || '?'}</span>
                                            <span className="text-muted-foreground">+</span>
                                            <span className="px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-700 dark:text-violet-300">{splitPart2 || '?'}</span>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSplitMode(false);
                                                setSplitPart1('');
                                                setSplitPart2('');
                                            }}
                                            className="px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted transition cursor-pointer"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="button"
                                            disabled={!splitPart1.trim() || !splitPart2.trim() || !onSplitWord}
                                            onClick={() => {
                                                if (onSplitWord && splitPart1.trim() && splitPart2.trim()) {
                                                    onSplitWord(pIndex, wIndex, splitPart1.trim(), splitPart2.trim());
                                                    setSplitMode(false);
                                                    setSplitPart1('');
                                                    setSplitPart2('');
                                                }
                                            }}
                                            className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                                        >
                                            Terapkan Pemisahan
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 2. KELOMPOK GABUNG KATA (MERGE WORDS) */}
                        <div className="p-4 bg-muted/20 border border-border rounded-2xl space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <GitMerge className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    <h5 className="text-xs font-bold text-foreground">Gabung Kata (Merge)</h5>
                                </div>
                                <span className="text-[10px] text-muted-foreground">Satukan 2 kata bersebelahan</span>
                            </div>

                            <div className="space-y-2">
                                {/* Gabung dengan Sebelumnya */}
                                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="text-[10px] font-bold text-muted-foreground block">
                                            {prevWord ? 'Gabung dengan Kata Sebelumnya:' : 'Kata Sebelumnya:'}
                                        </span>
                                        {prevWord ? (
                                            <div className="font-arabic text-sm font-bold text-foreground truncate mt-0.5" dir="rtl">
                                                <span className="text-emerald-600 dark:text-emerald-400">{prevWord.berharakat || prevWord.gundul}</span>
                                                <span className="text-muted-foreground mx-1">+</span>
                                                <span>{rawArab}</span>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-muted-foreground italic">Tidak ada (awal paragraf)</span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={!prevWord || !onMergeWords}
                                        onClick={() => {
                                            if (onMergeWords && prevWord) {
                                                onMergeWords(pIndex, wIndex, 'prev');
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl border border-border hover:bg-emerald-500/10 hover:border-emerald-500/30 text-xs font-bold text-foreground hover:text-emerald-600 transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0"
                                    >
                                        Gabung ke Sebelumnya
                                    </button>
                                </div>

                                {/* Gabung dengan Sesudahnya */}
                                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="text-[10px] font-bold text-muted-foreground block">
                                            {nextWord ? 'Gabung dengan Kata Sesudahnya:' : 'Kata Sesudahnya:'}
                                        </span>
                                        {nextWord ? (
                                            <div className="font-arabic text-sm font-bold text-foreground truncate mt-0.5" dir="rtl">
                                                <span>{rawArab}</span>
                                                <span className="text-muted-foreground mx-1">+</span>
                                                <span className="text-emerald-600 dark:text-emerald-400">{nextWord.berharakat || nextWord.gundul}</span>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-muted-foreground italic">Tidak ada (akhir paragraf)</span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={!nextWord || !onMergeWords}
                                        onClick={() => {
                                            if (onMergeWords && nextWord) {
                                                onMergeWords(pIndex, wIndex, 'next');
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl border border-border hover:bg-emerald-500/10 hover:border-emerald-500/30 text-xs font-bold text-foreground hover:text-emerald-600 transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0"
                                    >
                                        Gabung ke Sesudahnya
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 3. KELOMPOK PARAGRAF (PECAH / GABUNG PARAGRAF) */}
                        <div className="p-4 bg-muted/20 border border-border rounded-2xl space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <SplitSquareHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                    <h5 className="text-xs font-bold text-foreground">Struktur Paragraf</h5>
                                </div>
                                <span className="text-[10px] text-muted-foreground">Kelola pemisahan bab</span>
                            </div>

                            <div className="space-y-2">
                                {/* Pecah Paragraf di Kata Ini */}
                                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="text-xs font-bold text-foreground block">Pecah Paragraf di Sini</span>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {wIndex === 0
                                                ? 'Kata ini sudah berada di awal paragraf'
                                                : `Kata "${rawArab}" akan jadi kata pertama di paragraf baru`}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={wIndex === 0 || !onSplitParagraph}
                                        onClick={() => {
                                            if (onSplitParagraph && wIndex > 0) {
                                                onSplitParagraph(pIndex, wIndex);
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0"
                                    >
                                        Pecah Paragraf
                                    </button>
                                </div>

                                {/* Gabung ke Paragraf Sebelumnya */}
                                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="text-xs font-bold text-foreground block">Gabung ke Paragraf Atas</span>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {pIndex === 0
                                                ? 'Ini sudah paragraf pertama'
                                                : `Gabungkan Paragraf #${pIndex + 1} ke Paragraf #${pIndex}`}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={pIndex === 0 || !onMergeParagraphs}
                                        onClick={() => {
                                            if (onMergeParagraphs && pIndex > 0) {
                                                onMergeParagraphs(pIndex);
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0"
                                    >
                                        Gabung Paragraf
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 4. KELOMPOK SISIP / HAPUS KATA CEPAT */}
                        <div className="p-4 bg-muted/20 border border-border rounded-2xl space-y-3">
                            <h5 className="text-xs font-bold text-foreground">Aksi Kata Cepat</h5>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => onAddWord && onAddWord(pIndex, wIndex, 'before')}
                                    className="p-2.5 rounded-xl bg-card border border-border hover:bg-muted text-xs font-bold text-foreground transition cursor-pointer text-center"
                                >
                                    + Sisip Kanan (Sebelum)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onAddWord && onAddWord(pIndex, wIndex, 'after')}
                                    className="p-2.5 rounded-xl bg-card border border-border hover:bg-muted text-xs font-bold text-foreground transition cursor-pointer text-center"
                                >
                                    + Sisip Kiri (Sesudah)
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (window.confirm(`Hapus kata "${rawArab}" dari naskah?`)) {
                                        onDeleteWord && onDeleteWord(pIndex, wIndex);
                                    }
                                }}
                                className="w-full p-2.5 rounded-xl border border-destructive/30 hover:bg-destructive/10 text-destructive text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus Kata Ini</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* 4.6. TAB CATATAN EDITOR INTERNAL */}
                {inspectorTab === 'catatan' && (
                    <div className="space-y-4">
                        {/* Banner Info */}
                        <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-start gap-2.5">
                            <StickyNote className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
                            <div className="text-xs text-orange-950 dark:text-orange-200">
                                <p className="font-bold">Catatan Internal Editor</p>
                                <p className="text-[11px] opacity-80 mt-0.5 leading-relaxed">
                                    Catatan ini hanya disimpan untuk keperluan pentashih dan editor, dan tidak akan ditampilkan kepada pembaca umum.
                                </p>
                            </div>
                        </div>

                        {/* Quick Tag Templates */}
                        <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Sisip Template Cepat:</span>
                            <div className="flex flex-wrap gap-1.5">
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
                                        className="px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 text-[10px] font-medium text-foreground transition cursor-pointer border border-border"
                                    >
                                        + {tag}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Textarea */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground">Isi Catatan:</label>
                                <span className="text-[10px] text-muted-foreground">
                                    {(word._note || '').length} / 1000 karakter
                                </span>
                            </div>
                            <textarea
                                value={word._note || ''}
                                onChange={(e) => onUpdateWord('_note', e.target.value)}
                                rows={7}
                                maxLength={1000}
                                placeholder="Tulis catatan editor, ikhtilaf naskah, keraguan terjemah, atau referensi kitab di sini..."
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-none shadow-2xs leading-relaxed"
                            />
                        </div>

                        {/* Action button: Hapus Catatan */}
                        {word._note && (
                            <div className="flex justify-end pt-1">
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
                )}
            </div>

            {/* Modal Penyusun I'rab Interaktif Terintegrasi */}
            <ErabComposerModal
                isOpen={isErabModalOpen}
                onClose={() => setIsErabModalOpen(false)}
                word={word}
                availableTargetWords={surroundingWords}
                onApply={(arabText, erabData, appliedLogat, taxonomy) => {
                    const updatePayload = {
                        irab: arabText,
                        erab_data: erabData,
                        ...(taxonomy || {})
                    };
                    if (appliedLogat && Array.isArray(appliedLogat) && appliedLogat.length > 0) {
                        updatePayload.simbol_logat = appliedLogat;
                    }
                    onUpdateWord(updatePayload);
                }}
            />
        </div>
    );
};

export default WordInspector;
