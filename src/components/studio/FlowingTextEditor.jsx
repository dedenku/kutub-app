import React from 'react';
import { Plus, Trash2, CornerDownLeft, Sparkles, Tag, Columns2 } from 'lucide-react';

const FlowingTextEditor = ({
    textData = [],
    flowingText,
    selectedWordLoc,
    onSelectWord,
    onAddParagraph,
    onDeleteParagraph,
    onAddWord,
    onDeleteWord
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
                const isCurrentPSelected = selectedWordLoc?.pIndex === pIndex;

                return (
                    <div
                        key={pIndex}
                        className={`bg-card border rounded-3xl p-5 shadow-xs transition-all ${
                            isCurrentPSelected ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
                        }`}
                    >
                        {/* Header Paragraf */}
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-border">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground">
                                    Paragraf #{pIndex + 1}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    {totalWordsInP} kata • {pct}% terisi
                                </span>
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
                            className="flex flex-wrap gap-2.5 items-start text-right"
                        >
                            {paragraph.map((word, wIndex) => {
                                if (!word) return null;
                                const isSelected = selectedWordLoc?.pIndex === pIndex && selectedWordLoc?.wIndex === wIndex;
                                const tr = typeof word.terjemahan === 'object' ? word.terjemahan?.indonesia : word.terjemahan;
                                const isFilled = Boolean((tr && tr.trim()) || (word.pegon && word.pegon.trim()) || (word.pegon_id && word.pegon_id.trim()) || (word.pegon_jv && word.pegon_jv.trim()) || (word.pegon_su && word.pegon_su.trim()));
                                const isNewLine = Boolean(word.isNewLine);
                                const isShatr = Boolean(word.isShatrDivider || word.berharakat === '||');
                                const isDecoratedShatr = Boolean(word.isDecoratedShatr || word.berharakat === '|*|');
                                const isBaitDivider = Boolean(word.isBaitDivider || word.berharakat === '||||');
                                const isTitle = Boolean(word.isTitle);

                                const isSpecialDivider = isNewLine || isShatr || isDecoratedShatr || isBaitDivider || isTitle;
                                const displayTrans = tr || word.pegon_id || word.pegon || '';

                                return (
                                    <React.Fragment key={wIndex}>
                                        <div className="relative group">
                                            <button
                                                dir="rtl"
                                                type="button"
                                                onClick={() => onSelectWord(pIndex, wIndex)}
                                                className={`relative p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-between min-w-[76px] cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-primary/10 border-primary shadow-sm ring-2 ring-primary/30'
                                                        : isSpecialDivider
                                                            ? 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/60'
                                                            : 'bg-background hover:bg-muted/40 border-border hover:border-primary/30'
                                                }`}
                                            >
                                                {/* Teks Arab Berharakat */}
                                                <span className={`font-arabic text-xl leading-relaxed text-foreground select-none ${
                                                    isTitle ? 'font-bold text-amber-600 dark:text-amber-400' : ''
                                                }`}>
                                                    {isDecoratedShatr ? '❖' : (word.berharakat || word.gundul || word.arab || word.arabic || '...')}
                                                </span>

                                                {/* Sub-label Terjemahan / Penanda Khusus */}
                                                <div className="mt-1 flex items-center justify-center gap-1">
                                                    {isSpecialDivider ? (
                                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                                            {isNewLine && '↵ Baris'}
                                                            {isDecoratedShatr && '❖ Syathir'}
                                                            {isShatr && !isDecoratedShatr && '|| Syathir'}
                                                            {isBaitDivider && '|||| Bait'}
                                                            {isTitle && '🏷️ Judul'}
                                                        </span>
                                                    ) : (
                                                        <div className="flex items-center gap-1 max-w-[90px] overflow-hidden text-ellipsis whitespace-nowrap">
                                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                isFilled ? 'bg-emerald-500' : 'bg-muted-foreground/30'
                                                            }`} />
                                                            <span className="text-[10px] text-muted-foreground font-sans truncate">
                                                                {displayTrans || '(kosong)'}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </button>

                                            {/* Tombol Aksi Sisi Kiri Kata: × (Hapus Kata) di atas & + (Sisip Kata) di bawahnya */}
                                            <div
                                                dir="ltr"
                                                className="absolute -left-2 top-1 bottom-1 flex flex-col justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-auto"
                                            >
                                                {/* Tombol Hapus Kata (×) di sisi kiri atas */}
                                                {paragraph.length > 1 ? (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onDeleteWord(pIndex, wIndex);
                                                        }}
                                                        className="w-4 h-4 rounded-full bg-destructive text-destructive-foreground hover:scale-110 transition flex items-center justify-center text-[10px] font-bold shadow-xs cursor-pointer"
                                                        title="Hapus kata ini"
                                                    >
                                                        ×
                                                    </button>
                                                ) : <div className="w-4 h-4" />}

                                                {/* Tombol Tambah Kata (+) di sisi kiri bawah */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAddWord(pIndex, wIndex);
                                                    }}
                                                    className="w-4 h-4 rounded-full bg-primary text-primary-foreground hover:scale-110 transition flex items-center justify-center text-[11px] font-bold shadow-xs cursor-pointer"
                                                    title="Sisip kata baru di depan kata ini"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>

                                        {/* Jika ada ganti baris atau pemisah bait lengkap, beri pembatas visual di editor */}
                                        {isNewLine && (
                                            <div className="w-full flex items-center justify-center my-1.5 py-1 text-muted-foreground/50 text-[10px] font-sans border-t border-dashed border-border select-none">
                                                <CornerDownLeft className="w-3 h-3 mr-1 inline" /> Baris Baru
                                            </div>
                                        )}
                                        {isBaitDivider && (
                                            <div className="w-full flex items-center justify-center my-2 py-1 text-amber-600/70 dark:text-amber-400/70 text-[10px] font-bold border-y border-dashed border-amber-500/30 select-none">
                                                <Columns2 className="w-3.5 h-3.5 mr-1 inline" /> Pemisah Bait Nazham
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
