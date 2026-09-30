import React from 'react';
import { Plus, Trash2, Split, ArrowDown, CornerDownLeft, Sparkles, CheckCircle2 } from 'lucide-react';

export const FlowingTextEditor = ({
    textData = [],
    selectedWordLoc,
    onSelectWord,
    onInsertWord,
    onDeleteWord,
    onAddParagraph,
    onDeleteParagraph
}) => {
    return (
        <div className="space-y-4">
            {textData.map((paragraph, pIndex) => {
                if (!Array.isArray(paragraph)) return null;

                const flatWordsInPara = paragraph.filter(w => !w.isNewLine && !w.isShatrDivider && !w.isBaitDivider);
                const translatedInPara = flatWordsInPara.filter(w => w.terjemahan && w.terjemahan.trim()).length;
                const percentInPara = flatWordsInPara.length > 0 ? Math.round((translatedInPara / flatWordsInPara.length) * 100) : 0;

                return (
                    <div 
                        key={pIndex} 
                        className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-4 transition-all hover:border-border/80"
                    >
                        {/* Paragraph Header */}
                        <div className="flex items-center justify-between pb-2 border-b border-border text-xs">
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-muted text-foreground font-bold text-[11px]">
                                    Paragraf #{pIndex + 1}
                                </span>
                                <span className="text-muted-foreground text-[11px]">
                                    {flatWordsInPara.length} kata • <strong className={percentInPara >= 80 ? 'text-emerald-600' : 'text-amber-600'}>{percentInPara}% terisi</strong>
                                </span>
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => onInsertWord(pIndex, paragraph.length)}
                                    className="p-1 px-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] transition flex items-center gap-1 cursor-pointer"
                                    title="Tambah Kata di Akhir Paragraf"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Kata</span>
                                </button>

                                {textData.length > 1 && (
                                    <button
                                        onClick={() => onDeleteParagraph(pIndex)}
                                        className="p-1.5 text-muted-foreground hover:text-red-600 rounded-xl hover:bg-red-500/10 transition cursor-pointer"
                                        title="Hapus Paragraf Ini"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Flowing Arabic Words Flow */}
                        <div className="flex flex-wrap flex-row-reverse gap-2.5 items-end justify-start py-2 leading-relaxed" dir="rtl">
                            {paragraph.map((word, wIndex) => {
                                const isSelected = selectedWordLoc.pIndex === pIndex && selectedWordLoc.wIndex === wIndex;
                                const hasTranslation = Boolean(word.terjemahan && word.terjemahan.trim());
                                const hasLogat = Boolean(word.simbol_logat || word.pegon || word.pegon_id || word.pegon_su || word.pegon_jv);
                                const isComplete = hasTranslation && hasLogat;

                                if (word.isNewLine) {
                                    return (
                                        <div key={wIndex} className="w-full flex items-center justify-center my-2 text-muted-foreground">
                                            <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full font-mono flex items-center gap-1">
                                                <CornerDownLeft className="w-3 h-3" /> Baris Baru
                                            </span>
                                        </div>
                                    );
                                }

                                if (word.isShatrDivider) {
                                    return (
                                        <div key={wIndex} className="px-3 py-1 bg-amber-500/10 text-amber-600 rounded-xl font-bold font-mono text-xs">
                                            ||
                                        </div>
                                    );
                                }

                                return (
                                    <button
                                        key={wIndex}
                                        onClick={() => onSelectWord(pIndex, wIndex)}
                                        className={`group relative px-3 py-2 rounded-2xl border text-center transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-emerald-500/15 border-emerald-500 shadow-md ring-2 ring-emerald-500 scale-105 z-10'
                                                : isComplete
                                                ? 'bg-emerald-500/5 border-emerald-500/30 hover:border-emerald-500/60'
                                                : hasTranslation
                                                ? 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/60'
                                                : 'bg-muted/40 border-dashed border-border hover:border-foreground/40'
                                        }`}
                                    >
                                        {/* Teks Arab Berharakat */}
                                        <div className="font-arabic font-bold text-lg text-foreground tracking-wide">
                                            {word.berharakat || word.gundul || '...'}
                                        </div>

                                        {/* Sub-label: Simbol Logat & Terjemahan */}
                                        <div className="mt-1 flex items-center justify-center gap-1 text-[10px]" dir="ltr">
                                            {word.simbol_logat && (
                                                <span className="font-mono text-primary font-bold bg-primary/10 px-1 rounded-sm">
                                                    {typeof word.simbol_logat === 'string' ? word.simbol_logat.split(':').pop() : '•'}
                                                </span>
                                            )}
                                            <span className={`truncate max-w-[80px] ${hasTranslation ? 'text-muted-foreground' : 'text-amber-500/80 italic'}`}>
                                                {word.terjemahan || '(kosong)'}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}

            {/* Tombol Tambah Paragraf Baru */}
            <button
                onClick={onAddParagraph}
                className="w-full py-3.5 border-2 border-dashed border-border hover:border-primary/50 text-muted-foreground hover:text-primary rounded-3xl font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer bg-card/50 hover:bg-card"
            >
                <Plus className="w-4 h-4" />
                <span>Tambah Paragraf Baru</span>
            </button>
        </div>
    );
};

export default FlowingTextEditor;
