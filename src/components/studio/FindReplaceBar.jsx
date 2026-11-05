import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    Search,
    Replace,
    ChevronUp,
    ChevronDown,
    X,
    SlidersHorizontal,
    Check,
    Layers,
    List,
    AlertCircle,
    CornerDownLeft,
    Languages,
    BookOpen,
    Library,
    Loader2
} from 'lucide-react';
import { isArabicText } from '../../utils/findReplaceUtils';

const TARGET_FIELDS = [
    { id: 'all', label: 'Semua', tooltip: 'Cari di seluruh kolom teks' },
    { id: 'arab', label: 'Arab', tooltip: 'Teks Arab Berharakat & Gundul' },
    { id: 'id_latin', label: 'Id Latin', tooltip: 'Terjemahan Bahasa Indonesia Huruf Latin' },
    { id: 'pegon_id', label: 'Pegon Id', tooltip: 'Transliterasi Pegon Bahasa Indonesia' },
    { id: 'pegon_su', label: 'Pegon Su', tooltip: 'Transliterasi Pegon Bahasa Sunda' },
    { id: 'pegon_jv', label: 'Pegon Jv', tooltip: 'Transliterasi Pegon Bahasa Jawa' }
];

const FindReplaceBar = ({
    isOpen = false,
    onClose,
    mode = 'find', // 'find' | 'replace'
    onToggleMode,
    searchQuery = '',
    onSearchChange,
    replaceQuery = '',
    onReplaceQueryChange,
    matches = [],
    activeMatchIndex = 0,
    onNavigateMatch,
    onJumpToMatch,
    options = {
        targetField: ['all'],
        matchCase: false,
        wholeWord: false,
        ignoreHarakat: true,
        scope: 'chapter'
    },
    onOptionsChange,
    onReplaceCurrent,
    onReplaceAll,
    totalChapters = 1,
    isProcessing = false
}) => {

    // Normalisasi targetField: selalu array
    const targetFields = Array.isArray(options.targetField)
        ? options.targetField
        : [options.targetField || 'all'];

    const isFieldActive = (fieldId) => targetFields.includes(fieldId);

    const handleToggleField = (fieldId) => {
        if (fieldId === 'all') {
            // Klik "Semua" → reset ke ['all']
            onOptionsChange({ ...options, targetField: ['all'] });
            return;
        }
        // Hapus 'all' dari seleksi jika ada field spesifik dipilih
        let next = targetFields.filter(f => f !== 'all');
        if (next.includes(fieldId)) {
            // Sudah aktif → hapus dari seleksi
            next = next.filter(f => f !== fieldId);
            // Jika tidak ada yang tersisa, kembali ke 'all'
            if (next.length === 0) next = ['all'];
        } else {
            // Belum aktif → tambahkan
            next = [...next, fieldId];
        }
        onOptionsChange({ ...options, targetField: next });
    };
    const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);
    const [isResultListOpen, setIsResultListOpen] = useState(false);
    const searchInputRef = useRef(null);
    const replaceInputRef = useRef(null);

    // Auto focus ke search input saat pertama kali dibuka
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                searchInputRef.current?.focus();
                searchInputRef.current?.select();
            }, 50);
        }
    }, [isOpen]);

    // Jika mode berubah ke replace, fokus ke replace input jika search sudah ada
    useEffect(() => {
        if (isOpen && mode === 'replace' && searchQuery) {
            setTimeout(() => {
                replaceInputRef.current?.focus();
            }, 50);
        }
    }, [mode, isOpen]);

    if (!isOpen) return null;

    const totalMatches = matches.length;
    const currentNumber = totalMatches > 0 ? activeMatchIndex + 1 : 0;
    const isArabQuery = isArabicText(searchQuery);

    const handleKeyDownInSearch = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (e.shiftKey) {
                onNavigateMatch('prev');
            } else {
                onNavigateMatch('next');
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
        }
    };

    const handleKeyDownInReplace = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (e.ctrlKey || e.metaKey) {
                onReplaceAll();
            } else {
                onReplaceCurrent();
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
        }
    };

    const content = (
        <div 
            style={{ position: 'fixed', top: '76px', right: '24px', zIndex: 99999 }}
            className="max-w-lg w-[calc(100vw-3rem)] sm:w-[460px] bg-card/95 backdrop-blur-md border border-border shadow-2xl rounded-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
        >
            {/* Header / Main Bar */}
            <div className="p-3 space-y-2.5">
                {/* Baris 1: Search Input & Controls */}
                <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            ref={searchInputRef}
                            dir={isArabQuery ? 'rtl' : 'ltr'}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            onKeyDown={handleKeyDownInSearch}
                            placeholder="Cari kata atau frasa..."
                            className={`w-full pl-9 pr-8 py-1.5 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-foreground placeholder:text-muted-foreground ${
                                isArabQuery ? 'font-arabic text-sm' : 'font-sans'
                            }`}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => {
                                    onSearchChange('');
                                    searchInputRef.current?.focus();
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition p-0.5"
                                title="Hapus teks pencarian"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Counter Match */}
                    <div className="px-2 py-1 rounded-lg bg-muted text-[11px] font-mono font-medium text-muted-foreground shrink-0 min-w-[58px] text-center">
                        {searchQuery.trim() ? (
                            totalMatches > 0 ? (
                                <span className="text-foreground font-bold">
                                    {currentNumber}/{totalMatches}
                                </span>
                            ) : (
                                <span className="text-destructive font-bold">0/0</span>
                            )
                        ) : (
                            <span>- / -</span>
                        )}
                    </div>

                    {/* Navigasi Prev / Next */}
                    <div className="flex items-center bg-muted/60 rounded-xl p-0.5 border border-border/50 shrink-0">
                        <button
                            type="button"
                            onClick={() => onNavigateMatch('prev')}
                            disabled={totalMatches === 0}
                            className="p-1 hover:bg-background rounded-lg text-foreground disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                            title="Sebelumnya (Shift + Enter)"
                        >
                            <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigateMatch('next')}
                            disabled={totalMatches === 0}
                            className="p-1 hover:bg-background rounded-lg text-foreground disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                            title="Berikutnya (Enter)"
                        >
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* Toggle Opsi Filter */}
                    <button
                        type="button"
                        onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}
                        className={`p-1.5 rounded-xl border transition cursor-pointer ${
                            isOptionsExpanded
                                ? 'bg-primary/10 border-primary text-primary'
                                : 'bg-background hover:bg-muted border-border text-muted-foreground hover:text-foreground'
                        }`}
                        title="Opsi Pencarian & Filter Target"
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>

                    {/* Toggle Mode Replace */}
                    <button
                        type="button"
                        onClick={onToggleMode}
                        className={`p-1.5 rounded-xl border transition cursor-pointer ${
                            mode === 'replace'
                                ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                : 'bg-background hover:bg-muted border-border text-muted-foreground hover:text-foreground'
                        }`}
                        title={mode === 'replace' ? 'Tutup baris ganti' : 'Buka mode Ganti (Ctrl + H)'}
                    >
                        <Replace className="w-3.5 h-3.5" />
                    </button>

                    {/* Tombol Tutup */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition cursor-pointer"
                        title="Tutup (Esc)"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Baris 2: Replace Input (Jika Mode Replace Aktif) */}
                {mode === 'replace' && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-border/60 animate-in fade-in duration-150">
                        <div className="relative flex-1">
                            <Replace className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                ref={replaceInputRef}
                                dir={isArabicText(replaceQuery) ? 'rtl' : 'ltr'}
                                type="text"
                                value={replaceQuery}
                                onChange={(e) => onReplaceQueryChange(e.target.value)}
                                onKeyDown={handleKeyDownInReplace}
                                placeholder="Ganti dengan... (kosongkan untuk hapus)"
                                className={`w-full pl-9 pr-8 py-1.5 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition text-foreground placeholder:text-muted-foreground ${
                                    isArabicText(replaceQuery) ? 'font-arabic text-sm' : 'font-sans'
                                }`}
                            />
                            {replaceQuery && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onReplaceQueryChange('');
                                        replaceInputRef.current?.focus();
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition p-0.5"
                                    title="Hapus teks pengganti"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        {/* Tombol Ganti Satuan */}
                        <button
                            type="button"
                            onClick={onReplaceCurrent}
                            disabled={totalMatches === 0 || isProcessing}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border disabled:opacity-40 transition cursor-pointer flex items-center gap-1"
                            title="Ganti kata aktif (Enter)"
                        >
                            <Check className="w-3 h-3 text-primary" />
                            <span>Ganti</span>
                        </button>

                        {/* Tombol Ganti Semua */}
                        <button
                            type="button"
                            onClick={onReplaceAll}
                            disabled={totalMatches === 0 || isProcessing}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-40 transition cursor-pointer flex items-center gap-1 shadow-xs"
                            title={
                                options.scope === 'book'
                                    ? `Ganti seluruh ${totalMatches} kata yang cocok di seluruh bab kitab ini`
                                    : 'Ganti seluruh hasil yang cocok di bab ini (Ctrl + Enter)'
                            }
                        >
                            {isProcessing ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                            ) : options.scope === 'book' ? (
                                <Library className="w-3 h-3" />
                            ) : (
                                <Layers className="w-3 h-3" />
                            )}
                            <span>
                                {options.scope === 'book' ? `Semua Kitab (${totalMatches})` : `Semua (${totalMatches})`}
                            </span>
                        </button>
                    </div>
                )}

                {/* Baris 3: Target Kolom & Opsi Filter Lanjutan (Jika Terbuka) */}
                {isOptionsExpanded && (
                    <div className="pt-2 border-t border-border/60 space-y-2.5 animate-in fade-in duration-150 text-xs">
                        {/* Selektor Cakupan: Bab Ini vs Seluruh Kitab */}
                        <div>
                            <div className="text-[11px] font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
                                <BookOpen className="w-3 h-3 text-primary" />
                                <span>Cakupan Pencarian:</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => onOptionsChange({ ...options, scope: 'chapter' })}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer flex items-center gap-1 ${
                                        (options.scope || 'chapter') === 'chapter'
                                            ? 'bg-primary text-primary-foreground border-primary shadow-2xs font-bold'
                                            : 'bg-background hover:bg-muted border-border text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Bab Ini Saja
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onOptionsChange({ ...options, scope: 'book' })}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer flex items-center gap-1.5 ${
                                        options.scope === 'book'
                                            ? 'bg-primary text-primary-foreground border-primary shadow-2xs font-bold'
                                            : 'bg-background hover:bg-muted border-border text-muted-foreground hover:text-foreground'
                                    }`}
                                    title="Cari di seluruh bab dalam kitab ini"
                                >
                                    <Library className="w-3 h-3" />
                                    <span>Seluruh Kitab {totalChapters > 1 ? `(${totalChapters} Bab)` : ''}</span>
                                </button>
                            </div>
                        </div>

                        {/* Selektor Target Kolom (Pill Buttons — Multi-Select) */}
                        <div>
                            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground mb-1.5">
                                <span className="flex items-center gap-1.5">
                                    Target Kolom:
                                    {/* Badge jumlah seleksi jika bukan 'all' */}
                                    {!(targetFields.length === 1 && targetFields[0] === 'all') && (
                                        <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[9px] font-bold leading-none">
                                            {targetFields.length}
                                        </span>
                                    )}
                                </span>
                                {totalMatches > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsResultListOpen(!isResultListOpen)}
                                        className="text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                                    >
                                        <List className="w-3 h-3" />
                                        <span>{isResultListOpen ? 'Sembunyikan Daftar' : 'Lihat Hasil'}</span>
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                                {TARGET_FIELDS.map((f) => {
                                    const isSelected = isFieldActive(f.id);
                                    const isAll = f.id === 'all';
                                    return (
                                        <button
                                            key={f.id}
                                            type="button"
                                            onClick={() => handleToggleField(f.id)}
                                            className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer flex items-center gap-1 ${
                                                isSelected
                                                    ? isAll
                                                        ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                                                        : 'bg-primary/15 text-primary border-primary/50 shadow-2xs'
                                                    : 'bg-background hover:bg-muted border-border text-muted-foreground hover:text-foreground'
                                            }`}
                                            title={f.tooltip + (!isAll ? ' (klik untuk pilih/batalkan)' : '')}
                                        >
                                            {isSelected && !isAll && (
                                                <Check className="w-2.5 h-2.5 shrink-0" />
                                            )}
                                            {f.label}
                                        </button>
                                    );
                                })}
                            </div>
                            {/* Hint multi-select */}
                            {!(targetFields.length === 1 && targetFields[0] === 'all') && (
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    Mencari di: <span className="font-medium text-foreground">{targetFields.join(', ')}</span> — klik lagi untuk batalkan pilihan
                                </p>
                            )}
                        </div>

                        {/* Checkbox Pencocokan */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 border-t border-border/40 text-[11px] text-foreground">
                            <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={options.ignoreHarakat}
                                    onChange={(e) => onOptionsChange({ ...options, ignoreHarakat: e.target.checked })}
                                    className="rounded border-border text-primary focus:ring-primary/40 cursor-pointer"
                                />
                                <span>Abaikan Harakat Arab</span>
                            </label>

                            <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={options.matchCase}
                                    onChange={(e) => onOptionsChange({ ...options, matchCase: e.target.checked })}
                                    className="rounded border-border text-primary focus:ring-primary/40 cursor-pointer"
                                />
                                <span>Match Case</span>
                            </label>

                            <label className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={options.wholeWord}
                                    onChange={(e) => onOptionsChange({ ...options, wholeWord: e.target.checked })}
                                    className="rounded border-border text-primary focus:ring-primary/40 cursor-pointer"
                                />
                                <span>Kata Utuh</span>
                            </label>
                        </div>
                    </div>
                )}
            </div>

            {/* Panel Daftar Hasil Pratinjau (*Match Results Drawer*) */}
            {isResultListOpen && totalMatches > 0 && (
                <div className="border-t border-border bg-muted/30 max-h-56 overflow-y-auto divide-y divide-border/60 text-xs">
                    {matches.map((m, idx) => {
                        const isActive = idx === activeMatchIndex;
                        return (
                            <div
                                key={m.id || idx}
                                onClick={() => onJumpToMatch(idx, m)}
                                className={`p-2.5 flex items-center justify-between gap-2 hover:bg-primary/5 cursor-pointer transition ${
                                    isActive ? 'bg-primary/10 border-l-3 border-primary' : ''
                                }`}
                            >
                                <div className="space-y-0.5 min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono flex-wrap">
                                        <span className="font-bold text-foreground">
                                            #{idx + 1}
                                        </span>
                                        {m.chapterTitle && (
                                            <>
                                                <span>•</span>
                                                <span
                                                    className={`px-1.5 py-0.2 rounded text-[9px] font-sans font-semibold max-w-[150px] truncate border ${
                                                        m.isCurrentChapter
                                                            ? 'bg-primary/20 text-primary border-primary/30'
                                                            : 'bg-background text-foreground border-border'
                                                    }`}
                                                    title={m.chapterTitle}
                                                >
                                                    {m.chapterTitle}
                                                </span>
                                            </>
                                        )}
                                        <span>•</span>
                                        <span>P{m.pIndex + 1} : K{m.wIndex + 1}</span>
                                        <span className="px-1 py-0.2 rounded bg-muted text-[9px] uppercase font-sans">
                                            {m.field}
                                        </span>
                                    </div>
                                    <div className="text-foreground text-xs truncate font-medium">
                                        {m.originalVal || m.matchedText}
                                    </div>
                                    {m.snippet && (
                                        <div dir="rtl" className="text-[11px] font-arabic text-muted-foreground truncate">
                                            {m.snippet}
                                        </div>
                                    )}
                                </div>

                                <div className="text-[10px] text-primary shrink-0 font-medium">
                                    {isActive
                                        ? 'Aktif'
                                        : (m.isCurrentChapter || !m.chapterSlug ? 'Lompat ↗' : 'Buka Bab ↗')
                                    }
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );

    return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

export default FindReplaceBar;

