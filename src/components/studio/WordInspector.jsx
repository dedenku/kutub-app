import React, { useState, useMemo, useRef } from 'react';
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
    Eye,
    EyeOff,
    Plus, 
    X, 
    CheckSquare 
} from 'lucide-react';
import Word from '../learning/Word';
import ErabComposerModal from './ErabComposerModal';
import QuickInsertHelper from './QuickInsertHelper';
import paletSimbolLogatData from '../../data/palet-simbol-logat.json';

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

const WordInspector = ({
    word,
    selectedWordLoc,
    wordIndexInChapter,
    totalWords,
    onAddWord,
    onUpdateWord,
    onApplyToAllSimilar,
    onNavigatePrev,
    onNavigateNext,
    onJumpNextEmpty,
    onDeleteWord,
    onInsertTasykilBreak,
    surroundingWords = []
}) => {
    // Tab Mode Kerja: 'makna' | 'nahwu' | 'tasykil' | 'format'
    const [inspectorTab, setInspectorTab] = useState('makna');
    const [pegonTab, setPegonTab] = useState('id'); // 'id' | 'su' | 'jv'
    const [previewHarakat, setPreviewHarakat] = useState(true);
    const [previewLang, setPreviewLang] = useState('auto'); // 'auto' | 'indonesia' | 'pegon_id' | 'pegon_su' | 'pegon_jv'
    const [previewShowLogat, setPreviewShowLogat] = useState(true);
    const [activeFocusedField, setActiveFocusedField] = useState('terjemahan');
    const [isSyairAccordionOpen, setIsSyairAccordionOpen] = useState(false);
    const [customOptionInput, setCustomOptionInput] = useState('');
    const [isErabModalOpen, setIsErabModalOpen] = useState(false);

    // Refs untuk input terjemah & pegon agar sisip cepat tepat di kursor
    const inputRefs = {
        terjemahan: useRef(null),
        pegon_id: useRef(null),
        pegon_su: useRef(null),
        pegon_jv: useRef(null)
    };

    const currentTrans = typeof word?.terjemahan === 'object'
        ? (word.terjemahan?.indonesia || '')
        : (word?.terjemahan || '');

    // Bahasa preview efektif — jika 'auto', ikuti fokus input dan subtab bahasa yang aktif
    const effectivePreviewLang = useMemo(() => {
        if (previewLang !== 'auto') return previewLang;
        if (activeFocusedField === 'pegon_su' || (activeFocusedField === 'pegon' && pegonTab === 'su')) return 'pegon_su';
        if (activeFocusedField === 'pegon_jv' || (activeFocusedField === 'pegon' && pegonTab === 'jv')) return 'pegon_jv';
        if (activeFocusedField === 'pegon_id' || (activeFocusedField === 'pegon' && pegonTab === 'id')) return 'pegon_id';
        if (activeFocusedField === 'terjemahan') return 'indonesia';
        if (pegonTab === 'su') return 'pegon_su';
        if (pegonTab === 'jv') return 'pegon_jv';
        return currentTrans ? 'indonesia' : 'pegon_id';
    }, [previewLang, activeFocusedField, pegonTab, currentTrans]);

    // Data kata untuk preview Word component (100% sinkron)
    const activePreviewWordData = useMemo(() => {
        if (!word) return null;

        let pegonDisplay = '';
        if (effectivePreviewLang === 'pegon_su') {
            pegonDisplay = word.pegon_su || '';
        } else if (effectivePreviewLang === 'pegon_jv') {
            pegonDisplay = word.pegon_jv || '';
        } else {
            pegonDisplay = word.pegon_id || word.pegon || '';
        }

        return {
            ...word,
            berharakat: word.berharakat || word.arab || word.arabic || '',
            gundul: word.gundul || '',
            terjemahan: currentTrans,
            pegon: pegonDisplay,
            pegon_id: word.pegon_id || word.pegon || '',
            pegon_su: word.pegon_su || '',
            pegon_jv: word.pegon_jv || '',
            simbol_logat: word.simbol_logat || word.simbolLogat || []
        };
    }, [word, effectivePreviewLang, currentTrans]);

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

    const { pIndex, wIndex } = selectedWordLoc;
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

    // Palet Logat Tematik Terstruktur dari Data JSON (src/data/palet-simbol-logat.json)
    const logatGroups = paletSimbolLogatData?.groups || [];

    const handleAddLogatShortcut = (symbolCode) => {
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

        let newText = '';
        let newCursorPos = 0;

        if (inputEl && typeof inputEl.selectionStart === 'number') {
            const start = inputEl.selectionStart;
            const end = inputEl.selectionEnd;

            const before = currentVal.substring(0, start);
            const after = currentVal.substring(end);

            const needLeadingSpace = before.length > 0 && !/\s$/.test(before);
            const needTrailingSpace = after.length > 0 && !/^\s/.test(after);

            const insertText = (needLeadingSpace ? ' ' : '') + token + (needTrailingSpace ? ' ' : '');
            newText = before + insertText + after;
            newCursorPos = start + insertText.length;
        } else {
            const needSpace = currentVal.length > 0 && !/\s$/.test(currentVal);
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

    return (
        <div className="h-full flex flex-col bg-card border border-border rounded-3xl overflow-hidden shadow-xs relative">
            {/* 1. HEADER INSPECTOR (PINNED / TETAP DI ATAS) */}
            <div className="p-3.5 md:p-4 border-b border-border bg-card/95 backdrop-blur-xs shrink-0 flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                        {wordIndexInChapter + 1}
                    </span>
                    <div>
                        <h4 className="text-xs font-bold text-foreground">Inspector Kata</h4>
                        <span className="text-[10px] text-muted-foreground">Paragraf #{pIndex + 1} • Kata #{wIndex + 1}</span>
                    </div>
                </div>

                <div className="flex items-center gap-1">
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
                        <span>Kosong</span>
                    </button>
                </div>
            </div>

            {/* 2. TAB SWITCHER (PINNED / TETAP DI ATAS) */}
            <div className="p-2 border-b border-border bg-muted/20 shrink-0 flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                    type="button"
                    onClick={() => setInspectorTab('makna')}
                    className={'flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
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
                    onClick={() => setInspectorTab('nahwu')}
                    className={'flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                        inspectorTab === 'nahwu'
                            ? 'bg-card text-foreground shadow-2xs border border-border/80'
                            : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                    )}
                >
                    <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Nahwu</span>
                </button>

                <button
                    type="button"
                    onClick={() => setInspectorTab('tasykil')}
                    className={'flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap relative ' + (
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
                    onClick={() => setInspectorTab('format')}
                    className={'flex-1 py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ' + (
                        inspectorTab === 'format'
                            ? 'bg-card text-foreground shadow-2xs border border-border/80'
                            : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                    )}
                >
                    <Heading1 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Format</span>
                </button>
            </div>

            {/* 3. BODY SCROLLABLE DENGAN SCROLLBAR SENDIRI */}
            <div className="p-4 md:p-5 overflow-y-auto overscroll-contain space-y-4 flex-1 [scrollbar-width:thin]">
                {/* PREVIEW KATA AKTIF (SAMA SEPERTI ZENWORDDOCK, TANPA OPSI TAMBAH KONTEKS) */}
                <div className="bg-gradient-to-b from-muted/30 to-transparent border border-border rounded-2xl p-3.5 space-y-3 relative overflow-hidden">
                    <div className="flex items-center justify-between pb-1.5 border-b border-border/40 text-[10px] gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-muted-foreground flex items-center gap-1 shrink-0">
                                <Eye className="w-3.5 h-3.5 text-primary" />
                                <span>Pratinjau Kata:</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold shrink-0">
                                {effectivePreviewLang === 'indonesia' ? 'Terjemah Latin' : effectivePreviewLang === 'pegon_id' ? 'Pegon ID' : effectivePreviewLang === 'pegon_su' ? 'Pegon SU' : 'Pegon JV'}
                            </span>
                            {previewLang === 'auto' && <span className="text-[9px] text-muted-foreground italic shrink-0">(otomatis)</span>}
                        </div>
                        
                        <div className="flex items-center gap-1 flex-wrap">
                            <button
                                type="button"
                                onClick={() => setPreviewHarakat(p => !p)}
                                className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${previewHarakat ? 'bg-primary/10 text-primary border-primary/30' : 'border-border text-muted-foreground hover:bg-muted'}`}
                                title="Toggle Harakat / Gundul"
                            >
                                <Sparkles className="w-3 h-3" />
                                <span>{previewHarakat ? 'Harakat' : 'Gundul'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPreviewShowLogat(p => !p)}
                                className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${previewShowLogat ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'border-border text-muted-foreground hover:bg-muted'}`}
                                title="Toggle Simbol Logat"
                            >
                                {previewShowLogat ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                <span>Logat</span>
                            </button>
                            <div className="h-3.5 w-px bg-border/60 mx-0.5" />
                            {['auto', 'indonesia', 'pegon_id', 'pegon_su', 'pegon_jv'].map((langKey) => (
                                <button
                                    key={langKey}
                                    type="button"
                                    onClick={() => setPreviewLang(langKey)}
                                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${previewLang === langKey ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted'}`}
                                >
                                    {langKey === 'auto' ? 'Auto' : langKey === 'indonesia' ? 'Latin' : langKey.replace('pegon_', '').toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Satu Kata Aktif Saja (Tanpa Frame Pembungkus) */}
                    <div className="py-3 flex items-center justify-center">
                        <div className="relative inline-flex flex-col items-center justify-center p-1 z-10 shrink-0">
                            <Word
                                wordData={activePreviewWordData}
                                translationLang={effectivePreviewLang}
                                isHarakatVisible={previewHarakat}
                                isTranslationVisible={effectivePreviewLang === 'indonesia'}
                                isNgaLogatVisible={previewShowLogat}
                                isPegonVisible={effectivePreviewLang.startsWith('pegon_')}
                            />
                        </div>
                    </div>

                    {/* Simulasi Popover Pilihan Harakat jika di Tab Tasykil */}
                    {inspectorTab === 'tasykil' && isTasykilActive && (
                        <div className="mt-1 pt-2 border-t border-border/40 text-center animate-in fade-in">
                            <span className="text-[10px] text-muted-foreground block mb-1.5 font-bold">
                                Pratinjau Popover Soal Latihan:
                            </span>
                            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-card/90 border border-indigo-500/30 rounded-xl shadow-xs">
                                <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-arabic font-bold" title="Kunci Benar">
                                    {rawArab}
                                </span>
                                {currentTasykilOptions.map((opt, oIdx) => (
                                    <span key={oIdx} className="px-2 py-0.5 bg-muted border border-border text-foreground rounded-lg text-xs font-arabic" title="Pilihan Pengecoh">
                                        {opt}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* EDIT TEKS ARAB DASAR & AKSI KATA */}
                <div className="bg-muted/30 p-3 rounded-2xl border border-border space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                                Teks Berharakat
                            </label>
                            <input
                                type="text"
                                dir="rtl"
                                value={word.berharakat || word.arab || word.arabic || ''}
                                onChange={(e) => onUpdateWord('berharakat', e.target.value)}
                                placeholder="الْكَلِمَةُ"
                                className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-base font-arabic font-bold text-foreground text-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                                Teks Gundul
                            </label>
                            <input
                                type="text"
                                dir="rtl"
                                value={word.gundul || ''}
                                onChange={(e) => onUpdateWord('gundul', e.target.value)}
                                placeholder="الكلمة"
                                className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-base font-arabic text-muted-foreground text-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                    </div>

                    {/* Toolbar Aksi Kata: Tambah Kanan/Kiri & Hapus */}
                    <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => onAddWord(pIndex, wIndex, 'before')}
                                className="px-2.5 py-1 bg-background hover:bg-muted border border-border rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1 cursor-pointer"
                                title="Tambah Kata di Depan (Kanan Arab)"
                            >
                                <Plus className="w-3 h-3 text-primary" />
                                <span>+ Kanan</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onAddWord(pIndex, wIndex, 'after')}
                                className="px-2.5 py-1 bg-background hover:bg-muted border border-border rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1 cursor-pointer"
                                title="Tambah Kata di Belakang (Kiri Arab)"
                            >
                                <Plus className="w-3 h-3 text-primary" />
                                <span>+ Kiri</span>
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => onDeleteWord(pIndex, wIndex)}
                            className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition cursor-pointer"
                            title="Hapus kata ini"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>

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
                                value={currentTrans}
                                onFocus={() => setActiveFocusedField('terjemahan')}
                                onChange={(e) => onUpdateWord('terjemahan', e.target.value)}
                                placeholder="Contoh: pujian, yang maha pemurah..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>

                        {/* Makna Gandul / Pegon */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                    <span>Makna Gandul (Pegon Pesantren)</span>
                                </label>
                                
                                <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg text-[10px]">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPegonTab('id');
                                            setActiveFocusedField('pegon_id');
                                        }}
                                        className={'px-2 py-0.5 rounded-md font-bold transition cursor-pointer ' + (
                                            pegonTab === 'id' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        Indo
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPegonTab('su');
                                            setActiveFocusedField('pegon_su');
                                        }}
                                        className={'px-2 py-0.5 rounded-md font-bold transition cursor-pointer ' + (
                                            pegonTab === 'su' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        Sunda
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPegonTab('jv');
                                            setActiveFocusedField('pegon_jv');
                                        }}
                                        className={'px-2 py-0.5 rounded-md font-bold transition cursor-pointer ' + (
                                            pegonTab === 'jv' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        Jawa
                                    </button>
                                </div>
                            </div>

                            {pegonTab === 'id' && (
                                <input
                                    ref={inputRefs.pegon_id}
                                    type="text"
                                    dir="rtl"
                                    value={word.pegon_id || word.pegon || ''}
                                    onFocus={() => {
                                        setPegonTab('id');
                                        setActiveFocusedField('pegon_id');
                                    }}
                                    onChange={(e) => {
                                        onUpdateWord('pegon_id', e.target.value);
                                        onUpdateWord('pegon', e.target.value);
                                    }}
                                    placeholder="Makna gandul Bahasa Indonesia (contoh: utawi sekabehane puji)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}

                            {pegonTab === 'su' && (
                                <input
                                    ref={inputRefs.pegon_su}
                                    type="text"
                                    dir="rtl"
                                    value={word.pegon_su || ''}
                                    onFocus={() => {
                                        setPegonTab('su');
                                        setActiveFocusedField('pegon_su');
                                    }}
                                    onChange={(e) => onUpdateWord('pegon_su', e.target.value)}
                                    placeholder="Makna gandul Bahasa Sunda (contoh: ari sadayana puji)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}

                            {pegonTab === 'jv' && (
                                <input
                                    ref={inputRefs.pegon_jv}
                                    type="text"
                                    dir="rtl"
                                    value={word.pegon_jv || ''}
                                    onFocus={() => {
                                        setPegonTab('jv');
                                        setActiveFocusedField('pegon_jv');
                                    }}
                                    onChange={(e) => onUpdateWord('pegon_jv', e.target.value)}
                                    placeholder="Makna gandul Bahasa Jawa (contoh: utawi sekabehane puji)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}
                        </div>

                        {/* Bantuan Sisip Cepat yang Berubah Sesuai Mode Aktif */}
                        <QuickInsertHelper
                            activeMode={activeFocusedField}
                            activeField={activeFocusedField}
                            onInsert={(token, targetField) => handleInsertTokenAtCursor(targetField, token)}
                        />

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

                        {/* Palet Shortcut Logat Terstruktur */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                Palet Cepat Simbol Logat:
                            </label>
                            <div className="space-y-2">
                                {logatGroups.map((grp, gIdx) => (
                                    <div key={gIdx} className="space-y-1">
                                        <span className="text-[10px] font-bold text-muted-foreground block">
                                            {grp.category}
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {grp.items.map((sc, sIdx) => (
                                                <button
                                                    key={sIdx}
                                                    type="button"
                                                    onClick={() => handleAddLogatShortcut(sc.val)}
                                                    className={'px-2 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ' + grp.color}
                                                    title={sc.name ? `${sc.name} (${sc.maknaPegon ? 'Pegon: ' + sc.maknaPegon : ''})` : `Tambahkan ${sc.label}`}
                                                >
                                                    {sc.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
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
            </div>

            {/* Modal Penyusun I'rab Interaktif Terintegrasi */}
            <ErabComposerModal
                isOpen={isErabModalOpen}
                onClose={() => setIsErabModalOpen(false)}
                word={word}
                availableTargetWords={surroundingWords}
                onApply={(arabText, erabData) => {
                    onUpdateWord({
                        irab: arabText,
                        erab_data: erabData
                    });
                }}
            />
        </div>
    );
};

export default WordInspector;
