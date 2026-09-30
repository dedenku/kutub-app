import React, { useState, useMemo } from 'react';
import { 
    X, ArrowUp, ArrowDown, ChevronsUp, ChevronsDown, Save, 
    Layers, BookOpen, FileText, CheckCircle2, RotateCcw
} from 'lucide-react';
import { computeChapterNumbers, moveHierarchicalItem, canMoveHierarchical } from '../../utils/chapterHierarchy';

const ReorderChaptersModal = ({ 
    isOpen, 
    onClose, 
    bookTitle, 
    bookSlug,
    initialChapters = [], 
    onSaveOrders 
}) => {
    const [chapters, setChapters] = useState([]);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [titleLanguageMode, setTitleLanguageMode] = useState('both');

    // Initialize list when modal opens
    React.useEffect(() => {
        if (isOpen) {
            const copy = JSON.parse(JSON.stringify(initialChapters));
            copy.sort((a, b) => {
                const oA = parseInt(a.chapterIndex ?? a.order ?? 0, 10);
                const oB = parseInt(b.chapterIndex ?? b.order ?? 0, 10);
                return oA - oB;
            });
            setChapters(copy);
            setSelectedIdx(null);
        }
    }, [isOpen, initialChapters]);

    // Live preview of dynamic chapter numbers
    const numberedPreview = useMemo(() => {
        return computeChapterNumbers(chapters);
    }, [chapters]);

    if (!isOpen) return null;

    const moveItem = (fromIndex, direction) => {
        const updated = moveHierarchicalItem(chapters, fromIndex, direction);
        const renumbered = computeChapterNumbers(updated);
        setChapters(renumbered);
        const movedItem = chapters[fromIndex];
        if (movedItem) {
            const newPos = renumbered.findIndex(c => (c.id || c.chapterSlug) === (movedItem.id || movedItem.chapterSlug));
            if (newPos !== -1) setSelectedIdx(newPos);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSaveOrders(bookSlug, chapters);
            onClose();
        } catch (err) {
            alert('Gagal menyimpan urutan: ' + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-2xl rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="p-5 border-b border-border flex items-center justify-between bg-muted/30">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                            <Layers size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">
                                Atur Urutan Daftar Isi
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Kitab: <strong>{bookTitle || bookSlug}</strong> ({chapters.length} Bab & Artikel)
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Info Tips */}
                <div className="px-6 py-3 bg-primary/5 border-b border-primary/10 text-xs text-primary dark:text-primary/90 flex items-center justify-between">
                    <span>💡 Klik pada bab untuk memilih, lalu gunakan tombol panah untuk menaikkan atau menurunkan posisi.</span>
                </div>

                {/* Chapter List Area */}
                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2">
                    {numberedPreview.map((item, idx) => {
                        const isSelected = selectedIdx === idx;
                        const isArt = Boolean(item.isArticle || item.chapterType === 'article' || item.chapterType === 'mdx');

                        return (
                            <div
                                key={item.id || item.chapterSlug || idx}
                                onClick={() => setSelectedIdx(idx)}
                                className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                                    isSelected 
                                        ? 'bg-primary/15 border-primary shadow-sm ring-2 ring-primary/20' 
                                        : item.isSubChapter
                                        ? 'bg-muted/20 border-border/80 pl-8 ml-3'
                                        : 'bg-card border-border hover:border-border/80 hover:bg-muted/30'
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    {/* Number / Badge */}
                                    <div className={`flex shrink-0 items-center justify-center min-w-8 h-8 px-2 rounded-xl text-xs font-bold border ${
                                        item.isSubChapter
                                            ? 'bg-muted text-muted-foreground border-border'
                                            : item.isParent
                                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                                            : 'bg-primary/10 text-primary border-primary/20'
                                    }`}>
                                        {item.displayNumber || idx + 1}
                                    </div>

                                    {/* Title & Info */}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                                                {item.title}
                                            </span>
                                            {isArt && (
                                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                                    MDX
                                                </span>
                                            )}
                                            {item.isParent && (
                                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                                    Induk
                                                </span>
                                            )}
                                            {item.isSubChapter && (
                                                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground border border-border">
                                                    Pasal
                                                </span>
                                            )}
                                        </div>
                                        {item.titleArabic && (
                                            <p className="font-arabic text-xs text-primary/70 truncate text-right" dir="rtl">
                                                {item.titleArabic}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Reorder Controls for this row */}
                                <div className="flex items-center gap-1 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => moveItem(idx, idx - 1)}
                                        className="p-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-30 cursor-pointer"
                                        title="Pindah ke Atas"
                                    >
                                        <ArrowUp size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === chapters.length - 1}
                                        onClick={() => moveItem(idx, idx + 1)}
                                        className="p-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-30 cursor-pointer"
                                        title="Pindah ke Bawah"
                                    >
                                        <ArrowDown size={14} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Modal Footer */}
                <div className="p-4 border-t border-border flex items-center justify-between bg-muted/20">
                    <button
                        type="button"
                        onClick={() => {
                            const copy = JSON.parse(JSON.stringify(initialChapters));
                            setChapters(copy);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                        <RotateCcw size={14} />
                        <span>Reset</span>
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-background hover:bg-muted text-foreground text-xs font-semibold border border-border transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center gap-2 shadow-md shadow-primary/20 transition cursor-pointer disabled:opacity-50"
                        >
                            <Save size={15} />
                            <span>{isSaving ? 'Menyimpan...' : 'Simpan Urutan'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReorderChaptersModal;
