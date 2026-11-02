import React from 'react';
import { Plus, Trash2, CornerDownLeft, Sparkles, Tag, Columns2, ScrollText } from 'lucide-react';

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
    activeMatchLoc = null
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
        <div className="space-y-6">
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
                            className="flex flex-wrap gap-2.5 items-center text-right"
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

                                const tr = typeof word.terjemahan === 'object' ? word.terjemahan?.indonesia : word.terjemahan;
                                const isFilled = Boolean((tr && tr.trim()) || (word.pegon && word.pegon.trim()) || (word.pegon_id && word.pegon_id.trim()) || (word.pegon_jv && word.pegon_jv.trim()) || (word.pegon_su && word.pegon_su.trim()));
                                const displayTrans = tr || word.pegon_id || word.pegon || '';

                                const isMatchedInSearch = searchMatches.some(m => m.pIndex === pIndex && m.wIndex === wIndex);
                                const isActiveMatchInSearch = activeMatchLoc?.pIndex === pIndex && activeMatchLoc?.wIndex === wIndex;

                                return (
                                    <React.Fragment key={wIndex}>
                                        <div className="relative group">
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
                                                    className={`relative p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-between min-w-[76px] cursor-pointer ${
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

                                                    {/* Teks Arab Berharakat */}
                                                    <span className={`font-arabic text-xl leading-relaxed text-foreground select-none ${
                                                        isTitle ? 'font-bold text-amber-600 dark:text-amber-400' : ''
                                                    }`}>
                                                        {word.berharakat || word.gundul || word.arab || word.arabic || '...'}
                                                    </span>

                                                    {/* Sub-label Terjemahan / Tag */}
                                                    <div className="mt-1 flex items-center justify-center gap-1">
                                                        {isTitle ? (
                                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                                                🏷️ Judul
                                                            </span>
                                                        ) : (
                                                            <div className="flex items-center gap-1 max-w-[90px] overflow-hidden text-ellipsis whitespace-nowrap">
                                                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                    isFilled ? 'bg-emerald-500' : 'bg-muted-foreground/30'
                                                                }`} />
                                                                <span className="text-[10px] text-muted-foreground font-sans truncate">
                                                                    {displayTrans || (isWordInsideSyair ? '(syair)' : '(kosong)')}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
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
