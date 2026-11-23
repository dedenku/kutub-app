import React, { useMemo, useContext, useState } from 'react';
import { AppContext } from '../../contexts/AppContext';
import {
    Plus,
    Trash2,
    CornerDownLeft,
    Sparkles,
    Tag,
    Columns2,
    ScrollText,
    Languages,
    WrapText,
    Eye,
    EyeOff
} from 'lucide-react';
import { removeHarakat } from '../../utils/studioUtils';
import {
    parseWordSimbolLogat,
    normalizeLogatPosition,
    renderPegonFormattedText,
    attachPegonSymbols,
    getNgaLogatPositionStyle,
    renderArabicContent,
    splitSafePipe,
    cleanPegonTokens
} from '../learning/Word';
import { formatArabicNumerals } from '../../lib/utils';
import {
    stripArabicMarkup,
    getPegonAngle,
    toFrame,
    assignGroups,
    solveInternal,
    calcExternalMargin
} from '../../utils/pegonLayout';

// Helper pengukuran lebar teks Arab menggunakan kanvas 2D untuk presisi layout miring
let _measCanvas = null;
export const measureArabicText = (str, fontSize = 28) => {
    if (!str) return 0;
    if (typeof document === 'undefined') return str.length * fontSize * 0.55;
    if (!_measCanvas) _measCanvas = document.createElement('canvas');
    const ctx = _measCanvas.getContext('2d');
    if (!ctx) return str.length * fontSize * 0.55;
    ctx.font = `bold ${fontSize}px "Noto Naskh Arabic", serif`;
    return ctx.measureText(str).width;
};

// Helper hitung margin eksternal per kata di editor untuk mencegah tabrakan kartu
export const calcEditorWordOverflow = (arabicText, pegonText, nextWord, arabicSize = 28, pegonSize = 16) => {
    if (!pegonText) return 0;
    const hasDouble = /(?<!\|)\|\|(?!\|)/.test(pegonText);
    const pegonSegments = hasDouble ? splitSafePipe(pegonText, true) : [pegonText];
    const subWords = arabicText ? arabicText.split(/\s+/).filter(Boolean) : [];
    const isMulti = hasDouble && subWords.length > 1;

    const angleRad = getPegonAngle();
    const lineH = Math.round(pegonSize * 1.35);
    const P = lineH / Math.sin(angleRad);

    const targetSubWords = isMulti ? subWords : [arabicText || ''];
    const targetSegments = hasDouble ? pegonSegments : [pegonText];
    const groups = assignGroups(targetSubWords, targetSegments);

    const groupItems = groups.map(g => {
        let width = 0;
        g.subWords.forEach((sw, idx) => {
            width += measureArabicText(stripArabicMarkup(sw), arabicSize);
            if (idx > 0) width += 6;
        });
        if (width === 0) width = measureArabicText(stripArabicMarkup(arabicText || ''), arabicSize);
        let lines = 0;
        g.segmentIndices.forEach(si => {
            const seg = pegonSegments[si] || '';
            const forced = splitSafePipe(cleanPegonTokens(seg), false);
            lines += Math.max(1, forced.length);
        });
        return { width, lines, subWords: g.subWords, segmentIndices: g.segmentIndices };
    });

    const { tail, arabicWidth } = solveInternal(groupItems, { P, eps: 1, g0: 6, maxShiftRatio: 0 });

    const isNextPunct = /[.،؟:!()"«»]/.test(nextWord?.gundul || '') && (nextWord?.gundul || '').length < 3;
    const nextHasPegon = nextWord !== undefined
        ? Boolean(nextWord && !isNextPunct && (nextWord.pegon || nextWord.terjemahan || nextWord.pegon_id || nextWord.pegon_su || nextWord.pegon_jv))
        : true;

    // padX = 20 (padding horizontal kartu px-2.5 = 10px kanan + 10px kiri), wordSpacingPx = 14 (gap-x-3.5)
    return calcExternalMargin({
        tail,
        pitch: P + 1,
        arabicWidth,
        padX: 20,
        wordSpacingPx: 14,
        nextHasPegon,
        clearanceBuffer: 8
    });
};

// Helper pembersih teks Arab dari embedded logat mikro {...} atau [...]
const cleanArabicWordText = (text) => {
    if (!text) return '';
    return text.replace(/(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+}|<sup[^>]*>[\s\S]*?<\/sup>|<sub[^>]*>[\s\S]*?<\/sub>|\^[^\^\s]+?\^|~[^~\s]+?~)/gi, '').trim();
};

// Helper ekstraksi embedded logat internal yang tersemat di dalam teks Arab
const extractEmbeddedLogatFromWord = (rawText) => {
    if (!rawText) return [];
    const matches = rawText.matchAll(/(\[([^\]:]+):([^\]]+)\]|\{([^}:]+):([^}]+)\})/g);
    const result = [];
    for (const m of matches) {
        const sym = m[2] || m[4];
        const pos = m[3] || m[5];
        if (sym) {
            result.push({ symbol: sym.trim(), position: pos ? pos.trim() : 'top-right', isInternal: true });
        }
    }
    return result;
};

// Helper warna komplementer (kebalikan RGB tema pilihan aplikasi) KHUSUS editor studio untuk simbol logat internal
const getComplementaryLogatColor = (themeColor = 'green', isDark = false) => {
    switch (themeColor) {
        case 'green':
            return {
                text: isDark ? 'text-rose-400' : 'text-rose-600',
                border: isDark ? 'border-rose-400/70' : 'border-rose-500/70',
                bg: isDark ? 'bg-rose-500/25' : 'bg-rose-500/15',
                hex: isDark ? '#fb7185' : '#e11d48',
                label: 'Rose / Merah'
            };
        case 'blue':
            return {
                text: isDark ? 'text-amber-400' : 'text-amber-600',
                border: isDark ? 'border-amber-400/70' : 'border-amber-500/70',
                bg: isDark ? 'bg-amber-500/25' : 'bg-amber-500/15',
                hex: isDark ? '#fbbf24' : '#d97706',
                label: 'Amber / Oranye'
            };
        case 'orange':
            return {
                text: isDark ? 'text-blue-400' : 'text-blue-600',
                border: isDark ? 'border-blue-400/70' : 'border-blue-500/70',
                bg: isDark ? 'bg-blue-500/25' : 'bg-blue-500/15',
                hex: isDark ? '#60a5fa' : '#2563eb',
                label: 'Biru'
            };
        case 'red':
        case 'rose':
            return {
                text: isDark ? 'text-emerald-400' : 'text-emerald-600',
                border: isDark ? 'border-emerald-400/70' : 'border-emerald-500/70',
                bg: isDark ? 'bg-emerald-500/25' : 'bg-emerald-500/15',
                hex: isDark ? '#34d399' : '#059669',
                label: 'Emerald / Hijau'
            };
        case 'violet':
            return {
                text: isDark ? 'text-amber-300' : 'text-amber-500',
                border: isDark ? 'border-amber-400/70' : 'border-amber-500/70',
                bg: isDark ? 'bg-amber-500/25' : 'bg-amber-500/15',
                hex: isDark ? '#fcd34d' : '#f59e0b',
                label: 'Gold / Emas'
            };
        case 'yellow':
            return {
                text: isDark ? 'text-violet-400' : 'text-violet-600',
                border: isDark ? 'border-violet-400/70' : 'border-violet-500/70',
                bg: isDark ? 'bg-violet-500/25' : 'bg-violet-500/15',
                hex: isDark ? '#a78bfa' : '#7c3aed',
                label: 'Violet / Ungu'
            };
        case 'neutral':
        default:
            return {
                text: isDark ? 'text-red-400' : 'text-red-600',
                border: isDark ? 'border-red-400/70' : 'border-red-500/70',
                bg: isDark ? 'bg-red-500/25' : 'bg-red-500/15',
                hex: isDark ? '#f87171' : '#dc2626',
                label: 'Merah'
            };
    }
};

// Helper pemecah dan pemosisian baris Pegon persis Word.jsx (bermula dari sisi kanan kata Arab & baris baru di ATAS/DEPAN)
const EditorPegonRenderer = React.memo(function EditorPegonRenderer({ text, wrapMode = 'wrap', fontSize = 12, arabicText = '', arabicSize = 24 }) {
    if (!text || !text.trim()) return null;

    const angle = 35;
    const angleRad = (angle * Math.PI) / 180;
    const lineHeight = Math.round(fontSize * 1.35); // px dinamis mengikuti ukuran font Pegon

    const lines = useMemo(() => {
        const bondedPegonText = attachPegonSymbols(formatArabicNumerals(text, 'arabic'));
        if (wrapMode !== 'wrap') {
            return [{ text: bondedPegonText, top: 0, right: 0 }];
        }

        const maxWrapWidth = Math.round(fontSize * 6); // px batas lebar satu baris pegon proporsional

        // Fungsi untuk membersihkan teks agar dapat diukur lebarnya
        const makeDisplayable = (raw) => raw
            .replace(/\[|\]/g, '')
            .replace(/\{([^}]+)\}/g, (_, inner) => inner.split(/[,،;؛|]/)[0] || '')
            .replace(/<[^>]+>/g, '')
            .replace(/\^([^\^\s]+?)\^/g, '$1')
            .replace(/~([^~\s]+?)~/g, '$1');

        let measureTextWidth = (str) => str.length * (fontSize * 0.58);
        let measureArabicWidth = (str) => str.length * (arabicSize * 0.55);
        if (typeof document !== 'undefined') {
            const canvas = EditorPegonRenderer._canvas || (EditorPegonRenderer._canvas = document.createElement('canvas'));
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.font = `${fontSize}px "Noto Naskh Arabic", serif`;
                measureTextWidth = (str) => ctx.measureText(str).width;
                measureArabicWidth = (str) => {
                    ctx.font = `bold ${arabicSize}px "Noto Naskh Arabic", serif`;
                    return ctx.measureText(str).width;
                };
            }
        }

        // --- Helper: hitung baris untuk satu segmen (mendukung | paksa-baris) ---
        const computeSegmentLines = (rawSeg) => {
            const bonded = attachPegonSymbols(formatArabicNumerals(rawSeg, 'arabic'));
            // Belah dulu pada | paksa-baris
            const forcedGroups = splitSafePipe(bonded, false);
            const resultOriginalLines = [];
            let segMaxWidth = 0;

            forcedGroups.forEach(group => {
                const displayable = makeDisplayable(group);
                const words = displayable.split(' ');
                const origWords = group.split(' ');
                let currentLine = '';
                let lineWordCount = 0;
                let wordIndex = 0;

                words.forEach((w) => {
                    const testLine = currentLine ? currentLine + ' ' + w : w;
                    const testWidth = measureTextWidth(testLine);
                    if (testWidth > maxWrapWidth && currentLine !== '') {
                        const chunk = origWords.slice(wordIndex, wordIndex + lineWordCount);
                        resultOriginalLines.push(chunk.join(' '));
                        const lw = measureTextWidth(currentLine);
                        if (lw > segMaxWidth) segMaxWidth = lw;
                        wordIndex += lineWordCount;
                        currentLine = w;
                        lineWordCount = 1;
                    } else {
                        currentLine = testLine;
                        lineWordCount++;
                    }
                });
                if (currentLine) {
                    const chunk = origWords.slice(wordIndex);
                    resultOriginalLines.push(chunk.join(' '));
                    const lw = measureTextWidth(currentLine);
                    if (lw > segMaxWidth) segMaxWidth = lw;
                }
            });
            return { lines: resultOriginalLines, maxW: segMaxWidth };
        };

        // --- Deteksi || (sub-word distributor) ---
        const hasDoubleBar = /(?<!\|)\|\|(?!\|)/.test(text);
        const pegonSegments = hasDoubleBar ? splitSafePipe(text, true) : [text];
        const arabicSubWords = arabicText ? arabicText.split(/\s+/).filter(Boolean) : [];
        const isMultiSubWord = hasDoubleBar && arabicSubWords.length > 1;

        const segCalculated = pegonSegments.map(seg => computeSegmentLines(seg));

        const targetSubWords = isMultiSubWord ? arabicSubWords : [arabicText || ''];
        const targetSegments = hasDoubleBar ? pegonSegments : [text];
        const groups = assignGroups(targetSubWords, targetSegments);

        const groupItems = groups.map(g => {
            let width = 0;
            g.subWords.forEach((sw, idx) => {
                const swW = measureArabicWidth(stripArabicMarkup(sw));
                width += swW;
                if (idx > 0) width += 6;
            });
            if (width === 0) width = measureArabicWidth(stripArabicMarkup(arabicText || ''));
            let lines = 0;
            g.segmentIndices.forEach(si => {
                lines += (segCalculated[si]?.lines?.length || 1);
            });
            return { width, lines, subWords: g.subWords, segmentIndices: g.segmentIndices };
        });

        const P = lineHeight / Math.sin(angleRad);
        const { slots } = solveInternal(groupItems, { P, eps: 1, g0: 6, maxShiftRatio: 0 });

        const allLines = [];
        groups.forEach((g, gi) => {
            const slot = slots[gi];
            let lineInGroup = 0;
            g.segmentIndices.forEach(si => {
                const sc = segCalculated[si];
                if (!sc) return;
                sc.lines.forEach(lineText => {
                    const lineAnchor = slot.anchor + lineInGroup * (P + 1);
                    const { right, top } = toFrame(lineAnchor, angleRad);
                    allLines.push({ text: lineText, top, right });
                    lineInGroup++;
                });
            });
        });

        return allLines.length > 0 ? allLines : [{ text: bondedPegonText, top: 0, right: 0 }];
    }, [text, wrapMode, angleRad, lineHeight, fontSize, arabicText, arabicSize]);

    const hasMultiLines = lines.length > 1;
    const verticalSpacerHeight = hasMultiLines ? Math.round(fontSize * 3.6) : Math.round(fontSize * 2.6);

    return (
        <div
            className="w-full relative overflow-visible select-none z-20 pointer-events-none mt-0.5"
            style={{ height: `${verticalSpacerHeight}px` }}
        >
            {/* Kontainer Miring Persis Word.jsx: Bermula dari Sisi Kanan (right: 0px) dan Rapat ke Kata Arab (top: 0px) */}
            <div
                dir="rtl"
                className="font-arabic pointer-events-none select-none text-right z-30"
                style={{
                    position: 'absolute',
                    top: '2px',
                    right: '0px',
                    transformOrigin: 'top right',
                    transform: `rotate(-${angle}deg)`
                }}
            >
                {lines.map((item, idx) => (
                    <div
                        key={idx}
                        style={{
                            position: 'absolute',
                            top: `${item.top}px`,
                            right: `${item.right}px`,
                            fontSize: `${fontSize}px`,
                            lineHeight: 1.35,
                            whiteSpace: 'nowrap',
                            textAlign: 'right'
                        }}
                        className="text-foreground/90 font-arabic select-none leading-none"
                    >
                        {renderPegonFormattedText(item.text, {
                            pegonHideBrackets: true,
                            pegonBracketBold: true,
                            pegonBracketUseSymbolColor: true
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
});

// Helper ambil teks terjemahan berdasarkan bahasa yang dipilih
const getWordTranslation = (word, lang) => {
    if (!word) return '';
    const tr = typeof word.terjemahan === 'object' ? word.terjemahan?.indonesia : word.terjemahan;
    switch (lang) {
        case 'pegon_id': return word.pegon_id || word.pegon || '';
        case 'pegon_su': return word.pegon_su || '';
        case 'pegon_jv': return word.pegon_jv || '';
        case 'none': return '';
        case 'indonesia':
        default: return tr || '';
    }
};

const FlowingTextEditor = ({
    textData = [],
    flowingText,
    selectedWordLoc,
    onSelectWord,
    onAddParagraph,
    onDeleteParagraph,
    onAddWord,
    onDeleteWord,
    searchMatches = [],
    activeMatchLoc = null,
    editorDisplayLang = 'indonesia',
    onChangeDisplayLang,
    editorShowLogat = true,
    onToggleShowLogat,
    editorShowHarakat = true,
    onToggleShowHarakat,
    editorTranslationWrap = 'wrap',
    onToggleTranslationWrap,
    editorArabicSize: propArabicSize,
    onChangeArabicSize: propOnChangeArabicSize,
    editorPegonSize: propPegonSize,
    onChangePegonSize: propOnChangePegonSize
}) => {
    const { themeColor = 'green', theme = 'light', settings = {} } = useContext(AppContext) || {};
    const isDark = theme === 'dark';
    const compStyle = useMemo(() => getComplementaryLogatColor(themeColor, isDark), [themeColor, isDark]);

    // Fallback internal state untuk ukuran font bila tidak dipassing dari parent
    const [internalArabicSize, setInternalArabicSize] = useState(() => {
        try {
            const val = parseInt(localStorage.getItem('sorogan_studio_arabic_size'), 10);
            return !isNaN(val) && val >= 18 && val <= 38 ? val : 24;
        } catch (_) { return 24; }
    });
    const [internalPegonSize, setInternalPegonSize] = useState(() => {
        try {
            const val = parseInt(localStorage.getItem('sorogan_studio_pegon_size'), 10);
            return !isNaN(val) && val >= 10 && val <= 20 ? val : 12;
        } catch (_) { return 12; }
    });

    const editorArabicSize = propArabicSize !== undefined ? propArabicSize : internalArabicSize;
    const editorPegonSize = propPegonSize !== undefined ? propPegonSize : internalPegonSize;

    const onChangeArabicSize = (size) => {
        if (propOnChangeArabicSize) propOnChangeArabicSize(size);
        else {
            setInternalArabicSize(size);
            try { localStorage.setItem('sorogan_studio_arabic_size', String(size)); } catch (_) {}
        }
    };
    const onChangePegonSize = (size) => {
        if (propOnChangePegonSize) propOnChangePegonSize(size);
        else {
            setInternalPegonSize(size);
            try { localStorage.setItem('sorogan_studio_pegon_size', String(size)); } catch (_) {}
        }
    };

    // Skala simbol logat proporsional terhadap ukuran teks Arab (default scale 0.6x)
    const symbolScale = settings?.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6;
    const editorLogatSize = Math.round(editorArabicSize * symbolScale * 10) / 10;
    const isPegonModeActive = editorDisplayLang.startsWith('pegon_');

    // Standardize paragraphs from textData or legacy flowingText
    const paragraphs = Array.isArray(textData) && textData.length > 0
        ? textData
        : (flowingText?.paragraphs || []);

    if (paragraphs.length === 0) {
        return (
            <div className="bg-card border border-border rounded-3xl p-8 text-center space-y-4 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Plus className="w-6 h-6" />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-foreground">Belum Ada Teks Naskah</h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                        Mulai dengan menambahkan paragraf baru atau gunakan fitur konversi teks Arab mentah di tab Info Bab.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAddParagraph}
                    className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-2xl transition cursor-pointer"
                >
                    + Tambah Paragraf Pertama
                </button>
            </div>
        );
    }

    return (
        <div
            className="space-y-4"
            style={{
                '--editor-arabic-size': `${editorArabicSize}px`,
                '--ngalogat-font-size': `${editorLogatSize}px`,
                '--pegon-font-size': `${editorPegonSize}px`,
            }}
        >
            {/* WYSIWYG Editor Control Bar */}
            <div className="bg-card/95 backdrop-blur-xs border border-border rounded-2xl p-2.5 sm:p-3 shadow-2xs flex flex-wrap items-center justify-between gap-2.5 sticky top-0 z-30">
                {/* Switcher Bahasa Terjemahan */}
                <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-muted-foreground mr-1 flex items-center gap-1 shrink-0">
                        <Languages className="w-3.5 h-3.5 text-primary" />
                        <span>Terjemahan:</span>
                    </span>
                    {[
                        { id: 'indonesia', label: 'ID Latin' },
                        { id: 'pegon_id', label: 'Pegon ID' },
                        { id: 'pegon_su', label: 'Pegon SU' },
                        { id: 'pegon_jv', label: 'Pegon JV' },
                        { id: 'none', label: 'Sembunyi' }
                    ].map(item => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onChangeDisplayLang?.(item.id)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${editorDisplayLang === item.id
                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {/* Kontrol Visual Teks: Ukuran Font, Logat, Harakat, Wrap */}
                <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Stepper Ukuran Font Teks Arab */}
                    <div className="flex items-center bg-muted/40 border border-border rounded-xl p-0.5 text-xs shadow-2xs">
                        <span className="px-1.5 text-[10px] font-bold text-muted-foreground flex items-center gap-1 select-none" title={`Ukuran Teks Arab: ${editorArabicSize}px (Simbol Logat Relatif: ${editorLogatSize}px)`}>
                            <span className="font-arabic font-bold text-xs text-primary">ع</span>
                            <span className="hidden sm:inline">Arab</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => onChangeArabicSize(Math.max(18, editorArabicSize - 2))}
                            disabled={editorArabicSize <= 18}
                            className="w-5 h-5 flex items-center justify-center rounded-lg hover:bg-muted text-foreground font-bold disabled:opacity-30 cursor-pointer transition text-xs"
                            title="Perkecil Font Arab (Min 18px)"
                        >
                            -
                        </button>
                        <button
                            type="button"
                            onClick={() => onChangeArabicSize(24)}
                            className="px-1 text-[11px] font-mono font-bold text-primary hover:underline cursor-pointer"
                            title="Klik untuk reset ukuran teks Arab ke 24px"
                        >
                            {editorArabicSize}
                        </button>
                        <button
                            type="button"
                            onClick={() => onChangeArabicSize(Math.min(38, editorArabicSize + 2))}
                            disabled={editorArabicSize >= 38}
                            className="w-5 h-5 flex items-center justify-center rounded-lg hover:bg-muted text-foreground font-bold disabled:opacity-30 cursor-pointer transition text-xs"
                            title="Perbesar Font Arab (Maks 38px)"
                        >
                            +
                        </button>
                    </div>

                    {/* Stepper Ukuran Makna Pegon (Tampil saat mode terjemahan Pegon aktif) */}
                    {isPegonModeActive && (
                        <div className="flex items-center bg-muted/40 border border-border rounded-xl p-0.5 text-xs shadow-2xs animate-in fade-in duration-150">
                            <span className="px-1.5 text-[10px] font-bold text-muted-foreground flex items-center gap-1 select-none" title={`Ukuran Font Makna Pegon: ${editorPegonSize}px`}>
                                <span className="font-arabic font-bold text-xs text-amber-600 dark:text-amber-400">پ</span>
                                <span className="hidden sm:inline">Pegon</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => onChangePegonSize(Math.max(10, editorPegonSize - 1))}
                                disabled={editorPegonSize <= 10}
                                className="w-5 h-5 flex items-center justify-center rounded-lg hover:bg-muted text-foreground font-bold disabled:opacity-30 cursor-pointer transition text-xs"
                                title="Perkecil Font Pegon (Min 10px)"
                            >
                                -
                            </button>
                            <button
                                type="button"
                                onClick={() => onChangePegonSize(12)}
                                className="px-1 text-[11px] font-mono font-bold text-primary hover:underline cursor-pointer"
                                title="Klik untuk reset ukuran Pegon ke 12px"
                            >
                                {editorPegonSize}
                            </button>
                            <button
                                type="button"
                                onClick={() => onChangePegonSize(Math.min(20, editorPegonSize + 1))}
                                disabled={editorPegonSize >= 20}
                                className="w-5 h-5 flex items-center justify-center rounded-lg hover:bg-muted text-foreground font-bold disabled:opacity-30 cursor-pointer transition text-xs"
                                title="Perbesar Font Pegon (Maks 20px)"
                            >
                                +
                            </button>
                        </div>
                    )}

                    {/* Toggle Simbol Logat */}
                    <button
                        type="button"
                        onClick={onToggleShowLogat}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${editorShowLogat
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
                            }`}
                        title="Tampilkan / Sembunyikan Simbol Logat Nahwu di kartu kata"
                    >
                        <Tag className="w-3.5 h-3.5" />
                        <span>Logat: {editorShowLogat ? 'ON' : 'OFF'}</span>
                    </button>

                    {/* Toggle Harakat */}
                    <button
                        type="button"
                        onClick={onToggleShowHarakat}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${editorShowHarakat
                            ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30'
                            : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
                            }`}
                        title="Beralih antara Teks Berharakat dan Teks Gundul"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{editorShowHarakat ? 'Harakat' : 'Gundul'}</span>
                    </button>

                    {/* Toggle Wrap Terjemahan */}
                    {editorDisplayLang !== 'none' && (
                        <button
                            type="button"
                            onClick={onToggleTranslationWrap}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${editorTranslationWrap === 'wrap'
                                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
                                }`}
                            title={editorTranslationWrap === 'wrap' ? "Mode Wrap: Teks terjemahan tampil utuh tanpa terpotong" : "Mode Kompak: Teks terjemahan satu baris"}
                        >
                            <WrapText className="w-3.5 h-3.5" />
                            <span>{editorTranslationWrap === 'wrap' ? 'Wrap Utuh' : 'Kompak'}</span>
                        </button>
                    )}
                </div>
            </div>

            {paragraphs.map((paragraph, pIndex) => {
                if (!Array.isArray(paragraph)) return null;
                const totalWordsInP = paragraph.length;
                const filledWords = paragraph.filter(w => {
                    if (!w) return false;
                    const tr = typeof w.terjemahan === 'object' ? w.terjemahan?.indonesia : w.terjemahan;
                    return Boolean((tr && tr.trim()) || (w.pegon && w.pegon.trim()) || (w.pegon_id && w.pegon_id.trim()));
                }).length;
                const pct = totalWordsInP > 0 ? Math.round((filledWords / totalWordsInP) * 100) : 0;
                const flaggedCount = paragraph.filter(w => w && w._flag).length;
                const notesCount = paragraph.filter(w => w && w._note?.trim()).length;
                const isCurrentPSelected = selectedWordLoc?.pIndex === pIndex;

                // Track active syair block inside paragraph for styling
                let inSyairZone = false;

                return (
                    <div
                        key={pIndex}
                        className={`bg-card border rounded-3xl p-5 shadow-xs transition-all ${isCurrentPSelected ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
                            }`}
                    >
                        {/* Header Paragraf */}
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-foreground">
                                    Paragraf #{pIndex + 1}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    {totalWordsInP} kata • {pct}% terisi
                                </span>
                                {flaggedCount > 0 && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                        🚩 {flaggedCount} ditandai
                                    </span>
                                )}
                                {notesCount > 0 && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-orange-500/10 text-orange-700 dark:text-orange-300 border border-orange-500/20">
                                        📝 {notesCount} catatan
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5">
                                {paragraphs.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (window.confirm(`Hapus seluruh Paragraf #${pIndex + 1} (${totalWordsInP} kata)?`)) {
                                                onDeleteParagraph(pIndex);
                                            }
                                        }}
                                        className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition cursor-pointer"
                                        title="Hapus Paragraf"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Daftar Kata Flowing - Format RTL Alami */}
                        <div
                            dir="rtl"
                            className={`isolate flex flex-wrap items-start text-right ${editorDisplayLang.startsWith('pegon_') ? 'gap-x-3.5 gap-y-6' : 'gap-2.5 items-center'
                                }`}
                        >
                            {paragraph.map((word, wIndex) => {
                                if (!word) return null;
                                const isSelected = selectedWordLoc?.pIndex === pIndex && selectedWordLoc?.wIndex === wIndex;
                                const gundul = (word.gundul || '').trim();
                                const berharakat = (word.berharakat || '').trim();
                                const rawArab = (berharakat || gundul).trim();

                                const isSyairStart = Boolean(word.isSyairStart || gundul === '[SYAIR]' || berharakat === '[SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
                                const isSyairEnd = Boolean(word.isSyairEnd || gundul === '[/SYAIR]' || berharakat === '[/SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
                                const isDecoratedShatr = Boolean(word.isDecoratedShatr || gundul === '|*|' || berharakat === '|*|' || gundul === '❖' || berharakat === '❖' || gundul === '⁕' || berharakat === '⁕');
                                const isPlainShatr = Boolean((word.isShatrDivider || gundul === '||' || berharakat === '||') && !isDecoratedShatr);
                                const isBaitDivider = Boolean(word.isBaitDivider || gundul === '||||' || berharakat === '||||');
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
                                const isNewLine = Boolean(word.isNewLine);
                                const isTitle = Boolean(word.isTitle);
                                const isDecoratedTitle = Boolean(word.isTitle && word.isDecoratedTitle);

                                if (isSyairStart) inSyairZone = true;
                                const isWordInsideSyair = inSyairZone || Boolean(word.isSyair);
                                if (isSyairEnd) inSyairZone = false;

                                // Logika Teks Arab Sesuai Pengaturan Harakat
                                const rawDisplayText = editorShowHarakat
                                    ? (berharakat || gundul || word.arab || word.arabic || '...')
                                    : (gundul || removeHarakat(berharakat || '') || word.arab || word.arabic || '...');

                                // Bersihkan embedded logat {ف:tr} atau [ف:tr] dari teks Arab
                                const displayText = cleanArabicWordText(rawDisplayText);
                                const embeddedLogat = extractEmbeddedLogatFromWord(rawDisplayText);

                                // Logika Terjemahan Sesuai Bahasa Aktif
                                const activeTrans = getWordTranslation(word, editorDisplayLang);
                                const isTransFilled = Boolean(activeTrans && activeTrans.trim());
                                const isPegonLang = editorDisplayLang.startsWith('pegon_');

                                // Simbol Logat Internal (tersemat di dalam string teks Arab kata ini)
                                const internalLogatList = extractEmbeddedLogatFromWord(rawDisplayText);
                                const hasInternalLogat = internalLogatList.length > 0;

                                // Simbol Logat Eksternal (berasal dari metadata word.simbol_logat)
                                const externalLogatList = (word.simbol_logat || word.simbolLogat)
                                    ? parseWordSimbolLogat(word.simbol_logat || word.simbolLogat).map(s => ({ ...s, isInternal: false }))
                                    : [];

                                // Gabungkan simbol yang perlu ditampilkan di editor
                                const parsedLogatList = editorShowLogat
                                    ? [
                                        ...internalLogatList.map(s => ({ ...s, isInternal: true })),
                                        ...externalLogatList
                                    ]
                                    : [];

                                const isMatchedInSearch = searchMatches.some(m => m.pIndex === pIndex && m.wIndex === wIndex);
                                const isActiveMatchInSearch = activeMatchLoc?.pIndex === pIndex && activeMatchLoc?.wIndex === wIndex;

                                const nextWord = paragraph[wIndex + 1];
                                const cardOverflow = isPegonLang && isTransFilled && !isTitle
                                    ? calcEditorWordOverflow(rawDisplayText, activeTrans, nextWord, editorArabicSize, editorPegonSize)
                                    : 0;

                                return (
                                    <React.Fragment key={wIndex}>
                                        <div
                                            className="relative group"
                                            style={{
                                                zIndex: Math.max(1, 500 - wIndex),
                                                marginLeft: cardOverflow > 0 ? `${cardOverflow}px` : undefined
                                            }}
                                        >
                                            {/* 1. BADGE [SYAIR] - AWAL SYAIR */}
                                            {isSyairStart ? (
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[80px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-emerald-500/20 border-emerald-500 shadow-sm ring-2 ring-emerald-500/40 text-emerald-950 dark:text-emerald-100'
                                                                : 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/60 text-emerald-700 dark:text-emerald-300'
                                                        }`}
                                                    title="Penanda Awal Blok Syair [SYAIR]"
                                                >
                                                    <span className="text-xs font-bold font-mono text-emerald-700 dark:text-emerald-400">[SYAIR]</span>
                                                    <span className="text-[9px] font-bold mt-0.5 uppercase tracking-wider text-emerald-800 dark:text-emerald-300">Awal Syair</span>
                                                </button>
                                            ) : isSyairEnd ? (
                                                /* 2. BADGE [/SYAIR] - AKHIR SYAIR */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[80px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-rose-500/20 border-rose-500 shadow-sm ring-2 ring-rose-500/40 text-rose-950 dark:text-rose-100'
                                                                : 'bg-rose-500/10 border-rose-500/30 hover:border-rose-500/60 text-rose-700 dark:text-rose-300'
                                                        }`}
                                                    title="Penanda Akhir Blok Syair [/SYAIR]"
                                                >
                                                    <span className="text-xs font-bold font-mono text-rose-700 dark:text-rose-400">[/SYAIR]</span>
                                                    <span className="text-[9px] font-bold mt-0.5 uppercase tracking-wider text-rose-800 dark:text-rose-300">Akhir Syair</span>
                                                </button>
                                            ) : isDecoratedShatr ? (
                                                /* 3. BADGE ❖ - TENGAH BAIT (SYATHIR ORNAMEN) */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[68px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-amber-500/20 border-amber-500 shadow-sm ring-2 ring-amber-500/40 text-amber-950 dark:text-amber-100'
                                                                : 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60 text-amber-700 dark:text-amber-300'
                                                        }`}
                                                    title="Pemisah Tengah Bait (Syathir ❖)"
                                                >
                                                    <span className="text-xl font-bold font-arabic leading-none">❖</span>
                                                    <span className="text-[9px] font-bold mt-1 uppercase tracking-wider text-amber-700 dark:text-amber-400">Syathir</span>
                                                </button>
                                            ) : isPlainShatr ? (
                                                /* 4. BADGE || - TENGAH BAIT (SYATHIR POLOS) */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[64px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-indigo-500/20 border-indigo-500 shadow-sm ring-2 ring-indigo-500/40 text-indigo-950 dark:text-indigo-100'
                                                                : 'bg-indigo-500/10 border-indigo-500/30 hover:border-indigo-500/60 text-indigo-700 dark:text-indigo-300'
                                                        }`}
                                                    title="Pemisah Tengah Bait (Syathir ||)"
                                                >
                                                    <span className="text-sm font-bold font-mono tracking-widest text-indigo-700 dark:text-indigo-400">||</span>
                                                    <span className="text-[9px] font-bold mt-1 uppercase tracking-wider text-indigo-800 dark:text-indigo-300">Syathir</span>
                                                </button>
                                            ) : isBaitDivider ? (
                                                /* 5. BADGE |||| - AKHIR BAIT LENGKAP */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[70px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-violet-500/20 border-violet-500 shadow-sm ring-2 ring-violet-500/40 text-violet-950 dark:text-violet-100'
                                                                : 'bg-violet-500/10 border-violet-500/30 hover:border-violet-500/60 text-violet-700 dark:text-violet-300'
                                                        }`}
                                                    title="Pemisah Akhir Bait (||||)"
                                                >
                                                    <span className="text-sm font-bold font-mono tracking-widest text-violet-700 dark:text-violet-400">||||</span>
                                                    <span className="text-[9px] font-bold mt-1 uppercase tracking-wider text-violet-800 dark:text-violet-300">Bait</span>
                                                </button>
                                            ) : isTasykilBreak ? (
                                                /* 6. BADGE BATAS SESI [TASYKIL_BREAK] */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[76px] cursor-pointer ${isActiveMatchInSearch
                                                        ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500'
                                                        : isMatchedInSearch
                                                            ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                            : isSelected
                                                                ? 'bg-sky-500/20 border-sky-500 shadow-sm ring-2 ring-sky-500/40 text-sky-950 dark:text-sky-100'
                                                                : 'bg-sky-500/10 border-sky-500/30 hover:border-sky-500/60 text-sky-700 dark:text-sky-300'
                                                        }`}
                                                    title={`Pemisah Sesi: ${tasykilBreakTitle || 'Batas Sesi'}`}
                                                >
                                                    <span className="text-xs font-bold font-mono text-sky-700 dark:text-sky-400">✂️ Batas</span>
                                                    <span className="text-[9px] font-bold mt-0.5 max-w-[80px] truncate text-sky-800 dark:text-sky-300">
                                                        {tasykilBreakTitle || 'Batas Sesi'}
                                                    </span>
                                                </button>
                                            ) : (
                                                /* 7. KARTU KATA NORMAL / KATA DI DALAM SYAIR */
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`relative ${isPegonLang && isTransFilled ? 'px-2.5 pt-2 pb-3 min-h-[76px]' : 'p-2.5 min-h-[72px]'
                                                        } rounded-2xl border text-center transition-all flex flex-col items-center justify-between min-w-[76px] overflow-visible cursor-pointer ${isActiveMatchInSearch
                                                            ? 'bg-amber-500/25 border-amber-500 shadow-md ring-3 ring-amber-500 font-bold'
                                                            : isMatchedInSearch
                                                                ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                                                                : isSelected
                                                                    ? 'bg-primary/10 border-primary shadow-sm ring-2 ring-primary/30'
                                                                    : isWordInsideSyair
                                                                        ? 'bg-indigo-500/5 border-indigo-500/30 hover:border-indigo-500/60'
                                                                        : isTitle
                                                                            ? 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/60'
                                                                            : 'bg-background hover:bg-muted/40 border-border hover:border-primary/30'
                                                        }`}
                                                >
                                                    {/* Indikator Match Badge */}
                                                    {isActiveMatchInSearch && (
                                                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 bg-amber-500 text-amber-950 font-bold text-[9px] rounded-full shadow-xs tracking-wider z-20">
                                                            MATCH
                                                        </span>
                                                    )}

                                                    {/* Indikator Flag */}
                                                    {word._flag && (
                                                        <span
                                                            className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-background z-10 ${word._flag === 'review'
                                                                ? 'bg-amber-500'
                                                                : word._flag === 'done'
                                                                    ? 'bg-emerald-500'
                                                                    : word._flag === 'question'
                                                                        ? 'bg-blue-500'
                                                                        : 'bg-red-500'
                                                                }`}
                                                            title={`Status: ${word._flag === 'review' ? 'Perlu Tinjau' :
                                                                word._flag === 'done' ? 'Selesai' :
                                                                    word._flag === 'question' ? 'Ada Pertanyaan' : 'Ada Error'
                                                                }`}
                                                        />
                                                    )}

                                                    {/* Indikator Catatan Editor */}
                                                    {word._note?.trim() && (
                                                        <span
                                                            className="absolute -top-1.5 -left-1.5 text-[10px] leading-none z-10 drop-shadow-xs"
                                                            title="Ada Catatan Editor"
                                                        >
                                                            📝
                                                        </span>
                                                    )}

                                                    {/* Wadah Teks Arab & Makna Pegon (Persis Word.jsx: Pegon sejajar dengan sisi kanan teks Arab) */}
                                                    <div className="relative inline-flex flex-col items-center justify-start my-0.5 overflow-visible">
                                                        {/* Teks Arab & Simbol Logat */}
                                                        <div className="relative inline-flex items-center justify-center pt-2.5">
                                                            <span className={`relative z-10 inline-block font-arabic font-bold leading-none select-none tracking-wide ${isTitle ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                                                                }`} dir="rtl" style={{ fontFamily: '"Noto Naskh Arabic", serif', fontSize: `${editorArabicSize}px` }}>
                                                                {/* Simbol Logat Internal: dirender langsung via renderArabicContent dengan warna komplementer pada morfem/posisi yang tepat persis Word.jsx */}
                                                                {(() => {
                                                                    const edSubWords = rawDisplayText ? rawDisplayText.split(/\s+/).filter(Boolean) : [];
                                                                    const hasEdDouble = isPegonLang && isTransFilled && /(?<!\|)\|\|(?!\|)/.test(activeTrans);
                                                                    if (hasEdDouble && edSubWords.length > 1) {
                                                                        const edSegments = splitSafePipe(activeTrans, true);
                                                                        const edGroups = assignGroups(edSubWords, edSegments);
                                                                        const edLineH = Math.round(editorPegonSize * 1.35);
                                                                        const edP = edLineH / Math.sin(getPegonAngle());
                                                                        const edGroupItems = edGroups.map(g => {
                                                                            let width = 0;
                                                                            g.subWords.forEach((sw, idx) => {
                                                                                width += measureArabicText(stripArabicMarkup(sw), editorArabicSize);
                                                                                if (idx > 0) width += 6;
                                                                            });
                                                                            let lines = 0;
                                                                            g.segmentIndices.forEach(si => {
                                                                                const seg = edSegments[si] || '';
                                                                                const forced = splitSafePipe(cleanPegonTokens(seg), false);
                                                                                lines += Math.max(1, forced.length);
                                                                            });
                                                                            return { width, lines, subWords: g.subWords, segmentIndices: g.segmentIndices };
                                                                        });
                                                                        const { slots: edSlots } = solveInternal(edGroupItems, { P: edP, eps: 1, g0: 6, maxShiftRatio: 0 });

                                                                        let subWordGaps = [];
                                                                        let groupIdx = 0;
                                                                        for (let swIdx = 0; swIdx < edSubWords.length - 1; swIdx++) {
                                                                            const nextSw = edSubWords[swIdx + 1];
                                                                            if (groupIdx + 1 < edGroups.length && edGroups[groupIdx + 1].subWords[0] === nextSw) {
                                                                                groupIdx++;
                                                                                subWordGaps.push(edSlots[groupIdx]?.gap ?? 6);
                                                                            } else {
                                                                                subWordGaps.push(6);
                                                                            }
                                                                        }

                                                                        return (
                                                                            <span className="inline-flex flex-row items-baseline" dir="rtl">
                                                                                {edSubWords.map((sw, sIdx) => {
                                                                                    const gap = subWordGaps[sIdx] ?? 6;
                                                                                    return (
                                                                                        <span
                                                                                            key={sIdx}
                                                                                            style={{
                                                                                                marginLeft: sIdx < edSubWords.length - 1 ? `${gap}px` : undefined
                                                                                            }}
                                                                                        >
                                                                                            {renderArabicContent(sw, editorShowLogat, {}, {
                                                                                                className: compStyle.text,
                                                                                                style: { color: compStyle.hex },
                                                                                                borderColor: compStyle.hex,
                                                                                                backgroundColor: compStyle.bg
                                                                                            })}
                                                                                        </span>
                                                                                    );
                                                                                })}
                                                                            </span>
                                                                        );
                                                                    }
                                                                    return renderArabicContent(rawDisplayText, editorShowLogat, {}, {
                                                                        className: compStyle.text,
                                                                        style: { color: compStyle.hex },
                                                                        borderColor: compStyle.hex,
                                                                        backgroundColor: compStyle.bg
                                                                    });
                                                                })()}

                                                                {/* Simbol Logat Eksternal (Metadata word.simbol_logat): dirender dengan warna tema normal (text-primary) persis Word.jsx */}
                                                                {editorShowLogat && externalLogatList.length > 0 && externalLogatList.map((logat, sIdx) => {
                                                                    const rawSymbol = String(logat.symbol || '').trim();
                                                                    if (!rawSymbol) return null;
                                                                    const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
                                                                    const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
                                                                    const displaySymbol = formatArabicNumerals(cleanSymbol, 'arabic');
                                                                    const isCompact = cleanSymbol.length <= 2;

                                                                    return (
                                                                        <span
                                                                            key={sIdx}
                                                                            className={`absolute whitespace-nowrap z-10 text-primary pointer-events-none select-none font-arabic font-bold ${isBracketed
                                                                                ? 'inline-flex items-center justify-center rounded-full border border-primary/50 text-center bg-transparent'
                                                                                : 'leading-none'
                                                                                }`}
                                                                            style={{
                                                                                fontSize: isBracketed ? 'calc(var(--ngalogat-font-size, 1.35rem) * 0.85)' : 'var(--ngalogat-font-size, 1.35rem)',
                                                                                borderColor: isBracketed ? 'hsl(var(--primary) / 0.5)' : undefined,
                                                                                borderWidth: isBracketed ? '1px' : undefined,
                                                                                borderStyle: isBracketed ? 'solid' : undefined,
                                                                                backgroundColor: isBracketed ? 'transparent' : undefined,
                                                                                width: isBracketed && isCompact ? '1.4em' : undefined,
                                                                                height: isBracketed ? '1.4em' : undefined,
                                                                                minWidth: isBracketed ? '1.4em' : undefined,
                                                                                aspectRatio: isBracketed && isCompact ? '1 / 1' : undefined,
                                                                                padding: isBracketed ? (isCompact ? '0' : '0 0.3em') : undefined,
                                                                                lineHeight: 1,
                                                                                boxSizing: 'border-box',
                                                                                ...getNgaLogatPositionStyle(logat.position)
                                                                            }}
                                                                            dir="rtl"
                                                                            title={`Simbol Logat Eksternal: ${cleanSymbol} (${logat.position})`}
                                                                        >
                                                                            <span className={isBracketed ? "flex items-center justify-center w-full h-full text-center leading-none" : "leading-none"}>
                                                                                {displaySymbol}
                                                                            </span>
                                                                        </span>
                                                                    );
                                                                })}
                                                            </span>
                                                        </div>

                                                        {/* Makna Pegon Miring: Diletakkan TEPAT di Bawah Teks Arab dan Sejajar Sisi Kanan Teks Arab */}
                                                        {editorDisplayLang !== 'none' && isPegonLang && isTransFilled && !isTitle && (
                                                            <EditorPegonRenderer text={activeTrans} wrapMode={editorTranslationWrap} fontSize={editorPegonSize} arabicText={rawDisplayText} arabicSize={editorArabicSize} />
                                                        )}
                                                    </div>

                                                    {/* Sub-label Terjemahan Indonesia Latin / Tag (WYSIWYG Sejati) */}
                                                    {editorDisplayLang !== 'none' && (!isPegonLang || !isTransFilled || isTitle) && (
                                                        <div className="mt-1 w-full flex items-center justify-center">
                                                            {isTitle ? (
                                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                                                    🏷️ Judul
                                                                </span>
                                                            ) : !isTransFilled ? (
                                                                /* Jika Terjemah Kosong: Biarkan Kosong (Tanpa tulisan (kosong)) */
                                                                <div className="h-3 flex items-center justify-center opacity-25">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
                                                                </div>
                                                            ) : editorTranslationWrap === 'wrap' ? (
                                                                /* Mode Latin Wrap: Teks Terjemahan Utuh Tidak Terpotong (LTR Sesuai Word.jsx) */
                                                                <div dir="ltr" className="flex items-start justify-center gap-1 w-full max-w-[140px] px-0.5">
                                                                    <span className="w-1.5 h-1.5 rounded-full shrink-0 mt-1 bg-emerald-500" />
                                                                    <span className="text-center font-sans text-[11px] text-muted-foreground leading-snug break-words">
                                                                        {renderPegonFormattedText(activeTrans, {
                                                                            arabicNumeralPreference: 'latin',
                                                                            pegonHideBrackets: true,
                                                                            pegonBracketBold: true,
                                                                            pegonBracketUseSymbolColor: true
                                                                        })}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                /* Mode Latin Kompak: Satu Baris (LTR Sesuai Word.jsx) */
                                                                <div dir="ltr" className="flex items-center justify-center gap-1 max-w-[100px] overflow-hidden text-ellipsis whitespace-nowrap px-0.5">
                                                                    <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-500" />
                                                                    <span className="font-sans text-[10px] text-muted-foreground truncate">
                                                                        {renderPegonFormattedText(activeTrans, {
                                                                            arabicNumeralPreference: 'latin',
                                                                            pegonHideBrackets: true,
                                                                            pegonBracketBold: true,
                                                                            pegonBracketUseSymbolColor: true
                                                                        })}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </button>
                                            )}

                                            {/* Tombol Aksi Sisi Kiri Kata: × (Hapus) & + (Sisip Kiri) */}
                                            <div
                                                dir="ltr"
                                                className="absolute -left-2 top-1 bottom-1 flex flex-col justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-auto"
                                            >
                                                {paragraph.length > 1 ? (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onDeleteWord(pIndex, wIndex);
                                                        }}
                                                        className="w-4 h-4 rounded-full bg-destructive text-destructive-foreground hover:scale-110 transition flex items-center justify-center text-[10px] font-bold shadow-xs cursor-pointer"
                                                        title="Hapus kata / penanda ini"
                                                    >
                                                        ×
                                                    </button>
                                                ) : <div className="w-4 h-4" />}

                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAddWord(pIndex, wIndex, 'after');
                                                    }}
                                                    className="w-4 h-4 rounded-full bg-primary text-primary-foreground hover:scale-110 transition flex items-center justify-center text-[11px] font-bold shadow-xs cursor-pointer"
                                                    title="Sisipkan kata baru di sebelah kiri (setelah ini)"
                                                >
                                                    +
                                                </button>
                                            </div>

                                            {/* Tombol Tambah Kata (+) di Sisi Kanan Bawah */}
                                            <div
                                                dir="ltr"
                                                className="absolute -right-2 bottom-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-auto"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAddWord(pIndex, wIndex, 'before');
                                                    }}
                                                    className="w-4 h-4 rounded-full bg-teal-600 hover:bg-teal-700 text-white hover:scale-110 transition flex items-center justify-center text-[11px] font-bold shadow-xs cursor-pointer"
                                                    title="Sisipkan kata baru di sebelah kanan (sebelum ini)"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>

                                        {/* Jika ada ganti baris atau pemisah bait lengkap, beri pembatas visual di editor */}
                                        {isNewLine && (
                                            <div className="w-full flex items-center justify-center my-1 py-0.5 text-muted-foreground/50 text-[9px] font-sans border-t border-dashed border-border/80 select-none">
                                                <CornerDownLeft className="w-2.5 h-2.5 mr-1 inline opacity-70" /> Baris Baru
                                            </div>
                                        )}
                                        {isBaitDivider && (
                                            <div className="w-full flex items-center justify-center my-2 py-1 text-purple-700 dark:text-purple-300 text-[11px] font-bold border-y border-dashed border-purple-500/40 bg-purple-500/5 rounded-lg select-none">
                                                <Columns2 className="w-3.5 h-3.5 mr-1 inline" /> ─── Akhir Bait / Ganti Baris Bait Nazham (||||) ───
                                            </div>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            {/* Tombol Tambah Paragraf */}
            <button
                type="button"
                onClick={onAddParagraph}
                className="w-full py-4 border-2 border-dashed border-border hover:border-primary/40 rounded-3xl flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary hover:bg-primary/5 transition cursor-pointer"
            >
                <Plus className="w-4 h-4" />
                <span>Tambah Paragraf Baru</span>
            </button>
        </div>
    );
};

export default FlowingTextEditor;
