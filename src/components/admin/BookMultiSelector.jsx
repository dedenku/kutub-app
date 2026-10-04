import React, { useState, useMemo } from 'react';
import { 
    Search, 
    BookOpen, 
    Check, 
    X, 
    Globe, 
    Layers, 
    CheckSquare, 
    Square, 
    Filter,
    ChevronDown,
    Sparkles
} from 'lucide-react';

/**
 * BookMultiSelector - Komponen Modern Pemilih Kitab (Multi-Select & Fan Filter)
 * 
 * Props:
 * - availableBooks: Array objek kitab [{ slug, title, titleArabic, fan, ... }]
 * - selectedSlugs: Array string slug terpilih (contoh: ['matan-taqrib', 'safinatun-najah'])
 * - onChange: Callback (newSlugs: string[]) => void
 * - allowUniversal: Boolean (default: true) - mengizinkan opsi "Semua Kitab (Universal)"
 * - label: String (default: "Berlaku Khusus Kitab")
 */
export const BookMultiSelector = ({
    availableBooks = [],
    selectedSlugs = [],
    onChange,
    allowUniversal = true,
    label = 'Cakupan Kitab'
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFan, setSelectedFan] = useState('all'); // 'all' atau nama Fan spesifik

    // Apakah saat ini dalam mode universal (semua kitab)
    const isUniversal = allowUniversal && (!selectedSlugs || selectedSlugs.length === 0);

    // Kumpulkan daftar unik Fan/Kategori dari buku-buku yang ada
    const fansList = useMemo(() => {
        const fanMap = new Map();
        availableBooks.forEach(b => {
            const fan = (b.fan || 'Lainnya').trim();
            fanMap.set(fan, (fanMap.get(fan) || 0) + 1);
        });
        return Array.from(fanMap.entries()).map(([name, count]) => ({ name, count }));
    }, [availableBooks]);

    // Filter daftar kitab berdasarkan Fan dan Teks Pencarian
    const filteredBooks = useMemo(() => {
        return availableBooks.filter(b => {
            const matchFan = selectedFan === 'all' || (b.fan || 'Lainnya').trim().toLowerCase() === selectedFan.toLowerCase();
            if (!matchFan) return false;

            if (!searchQuery.trim()) return true;
            const query = searchQuery.toLowerCase().trim();
            const titleMatch = (b.title || '').toLowerCase().includes(query);
            const arabicMatch = (b.titleArabic || '').includes(query);
            const slugMatch = (b.slug || '').toLowerCase().includes(query);
            const authorMatch = (b.author || '').toLowerCase().includes(query);

            return titleMatch || arabicMatch || slugMatch || authorMatch;
        });
    }, [availableBooks, selectedFan, searchQuery]);

    // Handle toggle satu kitab
    const toggleBook = (slug) => {
        if (!slug) return;
        const exists = selectedSlugs.includes(slug);
        let nextSlugs = exists 
            ? selectedSlugs.filter(s => s !== slug)
            : [...selectedSlugs, slug];
        onChange(nextSlugs);
    };

    // Handle tombol Universal (Semua Kitab)
    const handleSetUniversal = () => {
        onChange([]);
    };

    // Handle pilih semua kitab yang sedang terfilter
    const handleSelectAllFiltered = () => {
        const filteredSlugs = filteredBooks.map(b => b.slug);
        const combined = Array.from(new Set([...selectedSlugs, ...filteredSlugs]));
        onChange(combined);
    };

    // Handle batalkan semua kitab yang sedang terfilter
    const handleDeselectFiltered = () => {
        const filteredSlugSet = new Set(filteredBooks.map(b => b.slug));
        const remaining = selectedSlugs.filter(slug => !filteredSlugSet.has(slug));
        onChange(remaining);
    };

    // Handle bersihkan seluruh seleksi kitab
    const handleClearAll = () => {
        onChange([]);
    };

    // Dapatkan data buku dari slug terpilih untuk chip preview
    const selectedBookObjects = useMemo(() => {
        const map = new Map(availableBooks.map(b => [b.slug, b]));
        return selectedSlugs.map(slug => map.get(slug) || { slug, title: slug });
    }, [availableBooks, selectedSlugs]);

    return (
        <div className="space-y-3">
            {/* Header Label & Mode Selector */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                    <span>{label}</span>
                </label>

                {allowUniversal && (
                    <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-xl border border-border text-[11px]">
                        <button
                            type="button"
                            onClick={handleSetUniversal}
                            className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                isUniversal 
                                    ? 'bg-card text-primary shadow-xs border border-border/80' 
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Globe className="w-3 h-3 text-emerald-500" />
                            <span>Semua Kitab (Universal)</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (isUniversal && availableBooks.length > 0) {
                                    // Beralih ke mode spesifik: pilih kitab pertama jika sebelumnya universal
                                    onChange([availableBooks[0].slug]);
                                }
                            }}
                            className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                !isUniversal 
                                    ? 'bg-primary text-primary-foreground shadow-xs' 
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Layers className="w-3 h-3" />
                            <span>Pilih Spesifik ({selectedSlugs.length})</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Jika mode universal aktif */}
            {isUniversal ? (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-foreground flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Globe className="w-4 h-4" />
                        </div>
                        <div>
                            <p className="font-bold text-foreground">Berlaku untuk Seluruh Kitab</p>
                            <p className="text-[11px] text-muted-foreground">Kupon diskon dapat digunakan pada transaksi semua judul kitab di perpustakaan.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => availableBooks.length > 0 && onChange([availableBooks[0].slug])}
                        className="px-3 py-1.5 rounded-xl bg-card border border-border hover:bg-muted text-[11px] font-bold text-foreground transition shrink-0 cursor-pointer shadow-2xs"
                    >
                        Pilih Kitab Tertentu
                    </button>
                </div>
            ) : (
                /* Mode Pemilihan Multi-Kitab Aktif */
                <div className="p-3.5 rounded-2xl border border-border bg-card shadow-2xs space-y-3 animate-in fade-in">
                    {/* Bar Tag Kitab Terpilih */}
                    {selectedBookObjects.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-primary/5 border border-primary/20 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-primary flex items-center gap-1">
                                    <Sparkles className="w-3 h-3" />
                                    <span>{selectedBookObjects.length} Kitab Terpilih:</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={handleClearAll}
                                    className="text-[10px] text-rose-500 hover:text-rose-600 font-bold hover:underline cursor-pointer"
                                >
                                    Bersihkan Semua
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                                {selectedBookObjects.map(b => (
                                    <span 
                                        key={b.slug}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-primary/20 text-foreground text-[11px] font-medium shadow-2xs group"
                                    >
                                        <span className="font-bold text-foreground truncate max-w-[180px]">
                                            {b.title}
                                        </span>
                                        {b.fan && (
                                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-semibold">
                                                {b.fan}
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => toggleBook(b.slug)}
                                            className="text-muted-foreground hover:text-rose-500 transition cursor-pointer p-0.5"
                                            title={`Hapus ${b.title}`}
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Filter Fan Tabs (Chips) */}
                    <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="font-bold flex items-center gap-1">
                                <Filter className="w-3 h-3" />
                                <span>Filter Berdasarkan Fan / Cabang Ilmu:</span>
                            </span>
                            <span className="text-[10px]">
                                Menampilkan {filteredBooks.length} dari {availableBooks.length} kitab
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
                            <button
                                type="button"
                                onClick={() => setSelectedFan('all')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer ${
                                    selectedFan === 'all'
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Semua Fan ({availableBooks.length})
                            </button>
                            {fansList.map(fan => {
                                const isFanActive = selectedFan.toLowerCase() === fan.name.toLowerCase();
                                return (
                                    <button
                                        key={fan.name}
                                        type="button"
                                        onClick={() => setSelectedFan(fan.name)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer flex items-center gap-1.5 ${
                                            isFanActive
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <span>{fan.name}</span>
                                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                            isFanActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background/80 text-muted-foreground'
                                        }`}>
                                            {fan.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Input Pencarian & Tombol Aksi Massal */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari judul kitab (Latin / Arab), pengarang, atau slug..."
                                className="w-full pl-8 pr-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={handleSelectAllFiltered}
                                className="px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-[11px] font-bold text-foreground transition cursor-pointer"
                                title="Centang seluruh kitab yang tampil di bawah"
                            >
                                + Pilih Semua Terfilter
                            </button>
                            <button
                                type="button"
                                onClick={handleDeselectFiltered}
                                className="px-2.5 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-[11px] font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
                                title="Batalkan centang kitab yang tampil di bawah"
                            >
                                Batalkan Terfilter
                            </button>
                        </div>
                    </div>

                    {/* Daftar Kartu Kitab Interaktif */}
                    <div className="border border-border/80 rounded-xl overflow-hidden bg-background/50">
                        <div className="max-h-56 overflow-y-auto divide-y divide-border/60 p-1">
                            {filteredBooks.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    Tidak ada kitab yang sesuai dengan pencarian atau filter fan aktif.
                                </div>
                            ) : (
                                filteredBooks.map((b) => {
                                    const isChecked = selectedSlugs.includes(b.slug);
                                    return (
                                        <div
                                            key={b.slug}
                                            onClick={() => toggleBook(b.slug)}
                                            className={`p-2.5 rounded-xl transition flex items-center justify-between gap-3 cursor-pointer select-none ${
                                                isChecked 
                                                    ? 'bg-primary/10 border border-primary/20 text-foreground' 
                                                    : 'hover:bg-muted/40 border border-transparent'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                {/* Checkbox Icon */}
                                                <div className={`w-4 h-4 rounded-md flex items-center justify-center border transition shrink-0 ${
                                                    isChecked 
                                                        ? 'bg-primary border-primary text-primary-foreground shadow-2xs' 
                                                        : 'border-muted-foreground/40 bg-card'
                                                }`}>
                                                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                                </div>

                                                {/* Info Kitab */}
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-foreground truncate flex items-center gap-2">
                                                        <span>{b.title}</span>
                                                        {b.titleArabic && (
                                                            <span className="font-arabic text-[11px] text-muted-foreground opacity-80" dir="rtl">
                                                                {b.titleArabic}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                                                        <span className="font-mono text-primary/80">{b.slug}</span>
                                                        {b.author && <span>• {b.author}</span>}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Badge Fan & Status */}
                                            <div className="flex items-center gap-2 shrink-0">
                                                {b.fan && (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/60">
                                                        {b.fan}
                                                    </span>
                                                )}
                                                <span className={`text-[11px] font-bold ${isChecked ? 'text-primary' : 'text-muted-foreground/60'}`}>
                                                    {isChecked ? 'Terpilih' : '+ Centang'}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BookMultiSelector;
