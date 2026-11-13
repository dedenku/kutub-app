import React, { useMemo } from 'react';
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
    attachPegonSymbols
} from '../learning/Word';
import { formatArabicNumerals } from '../../lib/utils';

// Helper pembersih teks Arab dari embedded logat mikro {...} atau [...]
const cleanArabicWordText = (text) => {
    if (!text) return '';
    return text.replace(/(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+}|<sup[^>]*>[\s\S]*?<\/sup>|<sub[^>]*>[\s\S]*?<\/sub>|\^[^\^\s]+?\^|~[^~\s]+?~)/gi, '').trim();
};

// Helper ekstraksi embedded logat jika simbol_logat tidak terisi
const extractEmbeddedLogatFromWord = (rawText) => {
    if (!rawText) return [];
    const matches = rawText.matchAll(/(\[([^\]:]+):([^\]]+)\]|\{([^}:]+):([^}]+)\})/g);
    const result = [];
    for (const m of matches) {
        const sym = m[2] || m[4];
        const pos = m[3] || m[5];
        if (sym) {
            result.push({ symbol: sym.trim(), position: pos ? pos.trim() : 'top-right' });
        }
    }
    return result;
};

// Helper pemecah dan pemosisian baris Pegon persis Word.jsx (bermula dari sisi kanan kata Arab & baris baru di ATAS/DEPAN)
const EditorPegonRenderer = React.memo(function EditorPegonRenderer({ text, wrapMode = 'wrap' }) {
    if (!text || !text.trim()) return null;

    const angle = 35;
    const angleRad = (angle * Math.PI) / 180;
    const lineHeight = 16; // px

    const lines = useMemo(() => {
        const bondedPegonText = attachPegonSymbols(formatArabicNumerals(text, 'arabic'));
        if (wrapMode !== 'wrap') {
            return [{ text: bondedPegonText, top: 0, right: 0 }];
        }

        const maxWrapWidth = 72; // px batas lebar satu baris pegon
        const displayableText = bondedPegonText
            .replace(/\[|\]/g, '')
            .replace(/\{([^}]+)\}/g, (_, inner) => inner.split(/[,،;؛|]/)[0] || '')
            .replace(/<[^>]+>/g, '')
            .replace(/\^([^\^\s]+?)\^/g, '$1')
            .replace(/~([^~\s]+?)~/g, '$1');

        let measureTextWidth = (str) => str.length * 6.8;
        if (typeof document !== 'undefined') {
            const canvas = EditorPegonRenderer._canvas || (EditorPegonRenderer._canvas = document.createElement('canvas'));
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.font = '12px "Noto Naskh Arabic", serif';
                measureTextWidth = (str) => ctx.measureText(str).width;
            }
        }

        const words = displayableText.split(' ');
        const originalWords = bondedPegonText.split(' ');

        let resultLines = [];
        let currentLine = '';
        let lineWordCount = 0;
        let wordIndex = 0;
        let originalLines = [];

        words.forEach((w) => {
            const testLine = currentLine ? currentLine + ' ' + w : w;
            const testWidth = measureTextWidth(testLine);

            if (testWidth > maxWrapWidth && currentLine !== '') {
                resultLines.push(currentLine);
                const chunk = originalWords.slice(wordIndex, wordIndex + lineWordCount);
                originalLines.push(chunk.join(' '));
                wordIndex += lineWordCount;

                currentLine = w;
                lineWordCount = 1;
            } else {
                currentLine = testLine;
                lineWordCount++;
            }
        });

        if (currentLine) {
            resultLines.push(currentLine);
            const chunk = originalWords.slice(wordIndex);
            originalLines.push(chunk.join(' '));
        }

        // Posisi persis Word.jsx:
        // Baris 0: top = 0, right = 0
        // Baris 1: top = -lineHeight, right = lineHeight / Math.tan(angleRad)  (Di ATAS / DEPANNYA)
        // Baris 2: top = -2*lineHeight, right = 2*lineHeight / Math.tan(angleRad)
        return originalLines.map((lineText, idx) => ({
            text: lineText,
            top: -idx * lineHeight,
            right: (idx * lineHeight) / Math.tan(angleRad)
        }));
    }, [text, wrapMode, angleRad, lineHeight]);

    const hasMultiLines = lines.length > 1;
    const verticalSpacerHeight = hasMultiLines ? 44 : 32;

    return (
        <div 
            className="w-full relative overflow-visible select-none z-20 pointer-events-none mt-0.5"
            style={{ height: `${verticalSpacerHeight}px` }}
        >
            {/* Kontainer Miring Persis Word.jsx: Bermula dari Sisi Kanan (right: -2px) dan Rapat ke Kata Arab (top: -2px) */}
            <div
                dir="rtl"
                className="font-arabic pointer-events-none select-none text-right z-30"
                style={{
                    position: 'absolute',
                    top: hasMultiLines ? '4px' : '0px',
                    right: '-2px',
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
                            fontSize: '12px',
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

// Helper posisi CSS untuk simbol logat mikro relatif terhadap teks Arab
const getLogatPositionStyle = (position) => {
    const norm = normalizeLogatPosition(position);
    switch (norm) {
        case 'top': return { top: '-0.9em', left: '50%', transform: 'translateX(-50%)' };
        case 'bottom': return { bottom: '-0.65em', left: '50%', transform: 'translateX(-50%)' };
        case 'top-left': return { top: '-0.9em', left: '-0.35em' };
        case 'top-right': return { top: '-0.9em', right: '-0.35em' };
        case 'bottom-left': return { bottom: '-0.65em', left: '-0.2em' };
        case 'bottom-right': return { bottom: '-0.65em', right: '-0.2em' };
        case 'sup': return { top: '-0.9em', right: '-0.35em' };
        case 'sub': return { bottom: '-0.65em', right: '-0.2em' };
        default: return { top: '-0.9em', right: '-0.35em' };
    }
};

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
    onToggleTranslationWrap
}) => {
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
        <div className="space-y-4">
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
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                                editorDisplayLang === item.id
                                    ? 'bg-primary text-primary-foreground shadow-2xs'
                                    : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {/* Kontrol Visual Teks: Logat, Harakat, Wrap */}
                <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Toggle Simbol Logat */}
                    <button
                        type="button"
                        onClick={onToggleShowLogat}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                            editorShowLogat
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
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                            editorShowHarakat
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
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                                editorTranslationWrap === 'wrap'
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
                        className={`bg-card border rounded-3xl p-5 shadow-xs transition-all ${
                            isCurrentPSelected ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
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
                            className={`isolate flex flex-wrap items-start text-right ${
                                editorDisplayLang.startsWith('pegon_') ? 'gap-x-3.5 gap-y-6' : 'gap-2.5 items-center'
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

                                // Parse Simbol Logat Mikro (parser cerdas + fallback embedded)
                                const parsedLogatList = editorShowLogat
                                    ? (word.simbol_logat || word.simbolLogat 
                                        ? parseWordSimbolLogat(word.simbol_logat || word.simbolLogat) 
                                        : embeddedLogat)
                                    : [];

                                const isMatchedInSearch = searchMatches.some(m => m.pIndex === pIndex && m.wIndex === wIndex);
                                const isActiveMatchInSearch = activeMatchLoc?.pIndex === pIndex && activeMatchLoc?.wIndex === wIndex;

                                return (
                                    <React.Fragment key={wIndex}>
                                        <div 
                                            className="relative group"
                                            style={{ zIndex: Math.max(1, 500 - wIndex) }}
                                        >
                                            {/* 1. BADGE [SYAIR] - AWAL SYAIR */}
                                            {isSyairStart ? (
                                                <button
                                                    dir="rtl"
                                                    type="button"
                                                    data-word-loc={`${pIndex}-${wIndex}`}
                                                    onClick={() => onSelectWord(pIndex, wIndex)}
                                                    className={`px-3 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[80px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`px-3 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[80px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[68px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[64px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[70px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`px-3.5 py-2 rounded-2xl border transition-all flex flex-col items-center justify-center min-w-[76px] cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                    className={`relative ${
                                                        isPegonLang && isTransFilled ? 'px-2.5 pt-2 pb-3 min-h-[76px]' : 'p-2.5 min-h-[72px]'
                                                    } rounded-2xl border text-center transition-all flex flex-col items-center justify-between min-w-[76px] overflow-visible cursor-pointer ${
                                                        isActiveMatchInSearch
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
                                                            className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ring-2 ring-background z-10 ${
                                                                word._flag === 'review'
                                                                    ? 'bg-amber-500'
                                                                    : word._flag === 'done'
                                                                    ? 'bg-emerald-500'
                                                                    : word._flag === 'question'
                                                                    ? 'bg-blue-500'
                                                                    : 'bg-red-500'
                                                            }`}
                                                            title={`Status: ${
                                                                word._flag === 'review' ? 'Perlu Tinjau' :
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

                                                    {/* Wadah Teks Arab & Simbol Logat Mikro */}
                                                    <div className="relative inline-flex flex-col items-center justify-center my-0.5 px-1.5 overflow-visible w-full">
                                                        {/* Teks Arab Bersih & Simbol Logat */}
                                                        <div className="relative inline-flex items-center justify-center">
                                                            {/* Simbol Logat Mikro */}
                                                            {editorShowLogat && parsedLogatList.map((logat, lIdx) => {
                                                                const rawSymbol = String(logat.symbol || '').trim();
                                                                if (!rawSymbol) return null;
                                                                const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
                                                                const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
                                                                const isCompact = cleanSymbol.length <= 2;

                                                                return (
                                                                    <span
                                                                        key={lIdx}
                                                                        className={`absolute whitespace-nowrap z-10 pointer-events-none select-none font-arabic text-primary ${
                                                                            isBracketed
                                                                                ? 'inline-flex items-center justify-center rounded-full border border-primary/50 text-[11px] font-bold bg-background/80'
                                                                                : 'text-xs font-bold leading-none'
                                                                        }`}
                                                                        style={{
                                                                            lineHeight: 1,
                                                                            ...getLogatPositionStyle(logat.position),
                                                                            ...(isBracketed && isCompact ? { minWidth: '1.35em', height: '1.35em', padding: '0 2px' } : {})
                                                                        }}
                                                                        dir="rtl"
                                                                        title={`Simbol Logat: ${cleanSymbol} (${logat.position})`}
                                                                    >
                                                                        {cleanSymbol}
                                                                    </span>
                                                                );
                                                            })}

                                                            {/* Teks Arab (Berharakat / Gundul) */}
                                                            <span dir="rtl" className={`font-arabic text-xl leading-relaxed text-foreground select-none ${
                                                                isTitle ? 'font-bold text-amber-600 dark:text-amber-400' : ''
                                                            }`}>
                                                                {displayText}
                                                            </span>
                                                        </div>

                                                        {/* Makna Pegon Miring: Diletakkan TEPAT di Bawah Teks Arab Bermula dari Sisi Kanan */}
                                                        {editorDisplayLang !== 'none' && isPegonLang && isTransFilled && !isTitle && (
                                                            <EditorPegonRenderer text={activeTrans} wrapMode={editorTranslationWrap} />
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
