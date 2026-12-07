import React, { useState, useMemo, useEffect } from 'react';
import { 
    X, ArrowUp, ArrowDown, ChevronsUp, ChevronsDown, Save, 
    Layers, BookOpen, FileText, CheckCircle2, RotateCcw,
    Search, Hash, AlertCircle, HelpCircle, CheckSquare, Square
} from 'lucide-react';
import { computeChapterNumbers, moveHierarchicalItem, canMoveHierarchical, moveItemToOrder } from '../../utils/chapterHierarchy';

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
    const [searchQuery, setSearchQuery] = useState('');
    // State lokal untuk menampung teks yang sedang diketik pada input nomor urutan masing-masing item
    const [orderInputs, setOrderInputs] = useState({});
    const [checkedKeys, setCheckedKeys] = useState(new Set());
    const [batchTargetOrder, setBatchTargetOrder] = useState('');

    // Inisialisasi daftar bab terstruktur saat modal dibuka
    useEffect(() => {
        if (isOpen) {
            const copy = JSON.parse(JSON.stringify(initialChapters || []));
            copy.sort((a, b) => {
                const oA = parseInt(a.chapterIndex ?? a.order ?? 0, 10);
                const oB = parseInt(b.chapterIndex ?? b.order ?? 0, 10);
                return oA - oB;
            });
            // Gunakan computeChapterNumbers agar sub-bab dan nomor hierarki tersinkronisasi sejak awal
            const structured = computeChapterNumbers(copy);
            setChapters(structured);
            setSelectedIdx(null);
            setSearchQuery('');
            setOrderInputs({});
            setCheckedKeys(new Set());
            setBatchTargetOrder('');
        }
    }, [isOpen, initialChapters]);

    // Live preview dari dynamic chapter numbers & hierarki
    const numberedPreview = useMemo(() => {
        return computeChapterNumbers(chapters);
    }, [chapters]);

    if (!isOpen) return null;

    const getItemKey = (item, fallbackIdx) => {
        return item.id || item.chapterSlug || item.slug || `item-${fallbackIdx}`;
    };

    /**
     * Menggeser 1 langkah ke atas (-1) atau ke bawah (1)
     */
    const moveItem = (fromIndex, direction) => {
        const updated = moveHierarchicalItem(chapters, fromIndex, direction);
        const renumbered = computeChapterNumbers(updated);
        setChapters(renumbered);
        setOrderInputs({});
        
        const movedItem = chapters[fromIndex];
        if (movedItem) {
            const movedId = getItemKey(movedItem, fromIndex);
            const newPos = renumbered.findIndex((c, i) => getItemKey(c, i) === movedId);
            if (newPos !== -1) setSelectedIdx(newPos);
        }
    };

    /**
     * Memindahkan item langsung ke nomor urutan tertentu (1-indexed).
     * Item di nomor target beserta setelahnya akan tergeser ke bawahnya.
     */
    const moveToOrder = (fromIndex, targetOrderNum) => {
        const renumbered = moveItemToOrder(chapters, fromIndex, targetOrderNum);
        setChapters(renumbered);
        setOrderInputs({});

        const item = chapters[fromIndex];
        if (item) {
            const movedId = getItemKey(item, fromIndex);
            const newPos = renumbered.findIndex((c, i) => getItemKey(c, i) === movedId);
            if (newPos !== -1) setSelectedIdx(newPos);
        }
    };

    /**
     * Loncat langsung ke posisi paling atas atau paling bawah
     */
    const jumpToExtreme = (fromIndex, extreme) => {
        if (extreme === 'top') {
            moveToOrder(fromIndex, 1);
        } else if (extreme === 'bottom') {
            moveToOrder(fromIndex, chapters.length);
        }
    };

    const toggleCheckItem = (item, originalIdx, e) => {
        if (e) e.stopPropagation();
        const skipChildren = Boolean(e?.altKey);
        const key = getItemKey(item, originalIdx);
        const childKeys = (!skipChildren && item.isParent)
            ? chapters
                .map((c, idx) => ({ c, idx }))
                .filter(({ c }) => c.isSubChapter && c.groupId === (item.groupId || item.chapterSlug || item.id))
                .map(({ c, idx }) => getItemKey(c, idx))
            : [];

        setCheckedKeys(prev => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
                childKeys.forEach(k => next.delete(k));
            } else {
                next.add(key);
                childKeys.forEach(k => next.add(k));
            }
            return next;
        });
    };

    const moveCheckedItems = (mode, param = null) => {
        if (checkedKeys.size === 0) return;

        const checked = [];
        const unchecked = [];
        const checkedIndices = [];

        chapters.forEach((chap, idx) => {
            const key = getItemKey(chap, idx);
            if (checkedKeys.has(key)) {
                checked.push(chap);
                checkedIndices.push(idx);
            } else {
                unchecked.push(chap);
            }
        });

        if (checked.length === 0 || unchecked.length === 0) return;

        let nextList = chapters;

        if (mode === 'top') {
            nextList = [...checked, ...unchecked];
        } else if (mode === 'bottom') {
            nextList = [...unchecked, ...checked];
        } else if (mode === 'order') {
            const parsed = parseInt(param, 10);
            if (Number.isNaN(parsed)) return;
            const insertIdx = Math.max(0, Math.min(unchecked.length, parsed - 1));
            nextList = [
                ...unchecked.slice(0, insertIdx),
                ...checked,
                ...unchecked.slice(insertIdx),
            ];
        } else if (mode === 'step') {
            const direction = param; // -1 (naik) atau 1 (turun)
            if (direction === -1) {
                const firstIdx = checkedIndices[0];
                if (firstIdx <= 0) return;
                let anchorIdx = firstIdx - 1;
                if (!chapters[firstIdx].isSubChapter && chapters[anchorIdx]?.isSubChapter) {
                    const targetGid = chapters[anchorIdx].groupId;
                    while (anchorIdx > 0 && chapters[anchorIdx].isSubChapter && chapters[anchorIdx].groupId === targetGid) {
                        anchorIdx--;
                    }
                }
                const anchorKey = getItemKey(chapters[anchorIdx], anchorIdx);
                const insertIdx = unchecked.findIndex((c, i) => {
                    const origIdx = chapters.indexOf(c);
                    return getItemKey(c, origIdx !== -1 ? origIdx : i) === anchorKey;
                });
                if (insertIdx === -1) return;
                nextList = [
                    ...unchecked.slice(0, insertIdx),
                    ...checked,
                    ...unchecked.slice(insertIdx),
                ];
            } else if (direction === 1) {
                const lastIdx = checkedIndices[checkedIndices.length - 1];
                if (lastIdx >= chapters.length - 1) return;
                let anchorIdx = lastIdx + 1;
                if (!chapters[lastIdx].isSubChapter && chapters[anchorIdx]?.isParent) {
                    const targetGid = chapters[anchorIdx].groupId || chapters[anchorIdx].chapterSlug || chapters[anchorIdx].id;
                    while (
                        anchorIdx + 1 < chapters.length &&
                        chapters[anchorIdx + 1].isSubChapter &&
                        chapters[anchorIdx + 1].groupId === targetGid
                    ) {
                        anchorIdx++;
                    }
                }
                const anchorKey = getItemKey(chapters[anchorIdx], anchorIdx);
                const foundIdx = unchecked.findIndex((c, i) => {
                    const origIdx = chapters.indexOf(c);
                    return getItemKey(c, origIdx !== -1 ? origIdx : i) === anchorKey;
                });
                if (foundIdx === -1) return;
                const insertIdx = foundIdx + 1;
                nextList = [
                    ...unchecked.slice(0, insertIdx),
                    ...checked,
                    ...unchecked.slice(insertIdx),
                ];
            }
        }

        const renumbered = computeChapterNumbers(nextList);
        setChapters(renumbered);
        setOrderInputs({});
        setBatchTargetOrder('');
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSaveOrders(bookSlug, chapters);
            onClose();
        } catch (err) {
            alert('Gagal menyimpan urutan: ' + (err?.message || err));
        } finally {
            setIsSaving(false);
        }
    };

    // Filter pencarian
    const filteredItemsWithOriginalIdx = numberedPreview
        .map((item, originalIdx) => ({ item, originalIdx }))
        .filter(({ item, originalIdx }) => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase().trim();
            const titleMatch = (item.title || '').toLowerCase().includes(q);
            const arabicMatch = (item.titleArabic || '').includes(q);
            const numberMatch = String(originalIdx + 1) === q || String(item.displayNumber) === q;
            return titleMatch || arabicMatch || numberMatch;
        });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-2xl rounded-3xl border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between bg-muted/30">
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
                        title="Tutup"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Sub-header: Search, Select All & Quick Guide */}
                <div className="px-4 py-3 bg-muted/20 border-b border-border flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between text-xs">
                    <div className="flex items-center gap-2 flex-1">
                        <button
                            type="button"
                            onClick={() => {
                                const visibleKeys = filteredItemsWithOriginalIdx.map(({ item, originalIdx }) => getItemKey(item, originalIdx));
                                const allChecked = visibleKeys.length > 0 && visibleKeys.every(k => checkedKeys.has(k));
                                setCheckedKeys(prev => {
                                    const next = new Set(prev);
                                    if (allChecked) {
                                        visibleKeys.forEach(k => next.delete(k));
                                    } else {
                                        visibleKeys.forEach(k => next.add(k));
                                    }
                                    return next;
                                });
                            }}
                            className="p-1.5 rounded-lg bg-background border border-border text-muted-foreground hover:text-primary hover:border-primary/40 transition cursor-pointer shrink-0 flex items-center gap-1.5"
                            title="Centang / batal centang semua bab yang tampil"
                        >
                            {filteredItemsWithOriginalIdx.length > 0 && filteredItemsWithOriginalIdx.every(({ item, originalIdx }) => checkedKeys.has(getItemKey(item, originalIdx)))
                                ? <CheckSquare size={15} className="text-primary" />
                                : <Square size={15} />
                            }
                            <span className="hidden sm:inline text-[11px] font-semibold">Semua</span>
                        </button>
                        <div className="relative flex-1">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Cari judul bab, artikel, atau nomor urut..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-8.5 pr-8 py-1.5 rounded-xl bg-background border border-border text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                                >
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 shrink-0">
                        <HelpCircle size={13} className="text-primary shrink-0" />
                        <span>Ketik angka urutan langsung lalu tekan <strong>Enter</strong></span>
                    </div>
                </div>

                {/* Bar Aksi Geser Massal */}
                {checkedKeys.size > 0 && (
                    <div className="px-4 py-2.5 bg-primary/10 border-b border-primary/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-primary text-primary-foreground font-bold text-[11px]">
                                {checkedKeys.size}
                            </span>
                            <span className="font-semibold text-foreground">bab tercentang</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => moveCheckedItems('top')}
                                className="px-2.5 py-1 rounded-lg bg-background hover:bg-muted text-foreground border border-border font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Geser semua bab tercentang ke paling atas"
                            >
                                <ChevronsUp size={13} />
                                <span className="hidden sm:inline">Atas</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => moveCheckedItems('step', -1)}
                                className="px-2.5 py-1 rounded-lg bg-background hover:bg-muted text-foreground border border-border font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Naikkan 1 langkah"
                            >
                                <ArrowUp size={13} />
                                <span>Naik</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => moveCheckedItems('step', 1)}
                                className="px-2.5 py-1 rounded-lg bg-background hover:bg-muted text-foreground border border-border font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Turunkan 1 langkah"
                            >
                                <ArrowDown size={13} />
                                <span>Turun</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => moveCheckedItems('bottom')}
                                className="px-2.5 py-1 rounded-lg bg-background hover:bg-muted text-foreground border border-border font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Geser semua bab tercentang ke paling bawah"
                            >
                                <ChevronsDown size={13} />
                                <span className="hidden sm:inline">Bawah</span>
                            </button>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (batchTargetOrder) moveCheckedItems('order', batchTargetOrder);
                                }}
                                className="flex items-center gap-1 ml-1"
                            >
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="No."
                                    value={batchTargetOrder}
                                    onChange={(e) => setBatchTargetOrder(e.target.value.replace(/[^0-9]/g, ''))}
                                    className="w-12 h-7 text-center text-xs font-bold rounded-lg bg-background border border-border focus:outline-none focus:ring-1 focus:ring-primary"
                                    title="Ketik nomor tujuan lalu tekan Enter"
                                />
                                <button
                                    type="submit"
                                    disabled={!batchTargetOrder}
                                    className="px-2 py-1 rounded-lg bg-primary text-primary-foreground font-bold text-[11px] hover:bg-primary/90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition"
                                >
                                    Pindah
                                </button>
                            </form>
                            <button
                                type="button"
                                onClick={() => setCheckedKeys(new Set())}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer ml-1"
                                title="Batalkan semua centang"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Chapter List Area */}
                <div className="p-3 sm:p-5 overflow-y-auto flex-1 space-y-2">
                    {filteredItemsWithOriginalIdx.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground text-xs">
                            Tidak ada bab atau artikel yang cocok dengan pencarian "{searchQuery}".
                        </div>
                    ) : (
                        filteredItemsWithOriginalIdx.map(({ item, originalIdx }) => {
                            const isSelected = selectedIdx === originalIdx;
                            const isArt = Boolean(item.isArticle || item.chapterType === 'article' || item.chapterType === 'mdx');
                            const itemKey = getItemKey(item, originalIdx);
                            const isChecked = checkedKeys.has(itemKey);
                            const currentInputVal = orderInputs[itemKey] !== undefined 
                                ? orderInputs[itemKey] 
                                : String(originalIdx + 1);

                            const canUp = canMoveHierarchical(chapters, originalIdx, -1);
                            const canDown = canMoveHierarchical(chapters, originalIdx, 1);

                            return (
                                <div
                                    key={itemKey}
                                    onClick={() => setSelectedIdx(originalIdx)}
                                    className={`flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all cursor-pointer ${
                                        isChecked
                                            ? 'bg-primary/10 border-primary/50 shadow-xs'
                                            : isSelected 
                                            ? 'bg-primary/15 border-primary shadow-sm ring-2 ring-primary/20' 
                                            : item.isSubChapter
                                            ? 'bg-muted/20 border-border/80 pl-6 sm:pl-8 ml-2 sm:ml-3'
                                            : 'bg-card border-border hover:border-border/80 hover:bg-muted/30'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                                        {/* Checkbox Multi-Seleksi */}
                                        <button
                                            type="button"
                                            onClick={(e) => toggleCheckItem(item, originalIdx, e)}
                                            className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition cursor-pointer shrink-0"
                                            title={isChecked ? 'Batalkan centang' : (item.isParent ? 'Klik: centang induk & pasal | Alt+Klik: induk saja' : 'Centang untuk geser serentak')}
                                        >
                                            {isChecked
                                                ? <CheckSquare size={16} className="text-primary" />
                                                : <Square size={16} />
                                            }
                                        </button>
                                        {/* Direct Number Input & Hierarchy Badge */}
                                        <div 
                                            className="flex items-center gap-1.5 shrink-0"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="relative group flex items-center" title="Ketik nomor urutan baru lalu tekan Enter untuk memindahkan">
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    pattern="[0-9]*"
                                                    value={currentInputVal}
                                                    onChange={(e) => {
                                                        const val = e.target.value.replace(/[^0-9]/g, '');
                                                        setOrderInputs(prev => ({ ...prev, [itemKey]: val }));
                                                    }}
                                                    onFocus={(e) => e.target.select()}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.currentTarget.blur();
                                                        }
                                                    }}
                                                    onBlur={() => {
                                                        if (currentInputVal && currentInputVal !== String(originalIdx + 1)) {
                                                            moveToOrder(originalIdx, currentInputVal);
                                                        } else {
                                                            // Reset
                                                            setOrderInputs(prev => {
                                                                const next = { ...prev };
                                                                delete next[itemKey];
                                                                return next;
                                                            });
                                                        }
                                                    }}
                                                    className={`w-10 sm:w-11 h-8 text-center text-xs font-bold rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-primary ${
                                                        item.isSubChapter
                                                            ? 'bg-muted/70 text-foreground border-border hover:border-primary/50'
                                                            : item.isParent
                                                            ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 hover:border-indigo-500'
                                                            : 'bg-primary/10 text-primary border-primary/20 hover:border-primary'
                                                    }`}
                                                />
                                            </div>

                                            {/* Sub-chapter display indicator */}
                                            {item.isSubChapter && item.displayNumber && (
                                                <span className="text-[10px] font-semibold text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-md border border-border/60" title={`Sub-bab nomor ${item.displayNumber}`}>
                                                    {item.displayNumber}
                                                </span>
                                            )}
                                        </div>

                                        {/* Title & Info */}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-xs sm:text-sm font-bold text-foreground truncate max-w-[200px] sm:max-w-[320px]">
                                                    {item.title || '(Tanpa Judul)'}
                                                </span>
                                                {isArt && (
                                                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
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
                                                <p className="font-arabic text-xs text-primary/70 truncate text-right mt-0.5" dir="rtl">
                                                    {item.titleArabic}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Reorder Action Controls */}
                                    <div className="flex items-center gap-1 shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                                        {/* Jump to Top */}
                                        <button
                                            type="button"
                                            disabled={!canUp}
                                            onClick={() => jumpToExtreme(originalIdx, 'top')}
                                            className="p-1.5 rounded-lg bg-background hover:bg-muted text-muted-foreground hover:text-foreground border border-border transition disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed hidden sm:inline-flex"
                                            title="Pindah ke Paling Atas"
                                        >
                                            <ChevronsUp size={13} />
                                        </button>

                                        {/* Move 1 Up */}
                                        <button
                                            type="button"
                                            disabled={!canUp}
                                            onClick={() => moveItem(originalIdx, -1)}
                                            className="p-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                                            title="Pindah 1 Langkah ke Atas"
                                        >
                                            <ArrowUp size={14} />
                                        </button>

                                        {/* Move 1 Down */}
                                        <button
                                            type="button"
                                            disabled={!canDown}
                                            onClick={() => moveItem(originalIdx, 1)}
                                            className="p-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                                            title="Pindah 1 Langkah ke Bawah"
                                        >
                                            <ArrowDown size={14} />
                                        </button>

                                        {/* Jump to Bottom */}
                                        <button
                                            type="button"
                                            disabled={!canDown}
                                            onClick={() => jumpToExtreme(originalIdx, 'bottom')}
                                            className="p-1.5 rounded-lg bg-background hover:bg-muted text-muted-foreground hover:text-foreground border border-border transition disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed hidden sm:inline-flex"
                                            title="Pindah ke Paling Bawah"
                                        >
                                            <ChevronsDown size={13} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Modal Footer */}
                <div className="p-3.5 sm:p-4 border-t border-border flex items-center justify-between bg-muted/20">
                    <button
                        type="button"
                        onClick={() => {
                            const copy = JSON.parse(JSON.stringify(initialChapters || []));
                            copy.sort((a, b) => {
                                const oA = parseInt(a.chapterIndex ?? a.order ?? 0, 10);
                                const oB = parseInt(b.chapterIndex ?? b.order ?? 0, 10);
                                return oA - oB;
                            });
                            const structured = computeChapterNumbers(copy);
                            setChapters(structured);
                            setOrderInputs({});
                            setSelectedIdx(null);
                            setCheckedKeys(new Set());
                            setBatchTargetOrder('');
                        }}
                        className="px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        title="Kembalikan urutan semula sebelum diedit"
                    >
                        <RotateCcw size={14} />
                        <span>Reset</span>
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3.5 sm:px-4 py-2 rounded-xl bg-background hover:bg-muted text-foreground text-xs font-semibold border border-border transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={isSaving}
                            className="px-4 sm:px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center gap-2 shadow-md shadow-primary/20 transition cursor-pointer disabled:opacity-50"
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
