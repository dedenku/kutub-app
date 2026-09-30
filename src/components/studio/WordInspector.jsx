import React, { useState } from 'react';
import { 
    ChevronLeft, 
    ChevronRight, 
    Zap, 
    Sparkles, 
    CornerDownLeft, 
    Tag, 
    Trash2, 
    BookOpen, 
    Columns2,
    Globe
} from 'lucide-react';

const WordInspector = ({
    word,
    selectedWordLoc,
    onUpdateWord,
    onNavigatePrev,
    onNavigateNext,
    onJumpNextEmpty,
    onApplyToAllSimilar,
    onDeleteWord,
    totalWords,
    wordIndexInChapter
}) => {
    const [pegonTab, setPegonTab] = useState('id'); // 'id' | 'su' | 'jv'

    if (!word || !selectedWordLoc) {
        return (
            <div className="bg-card border border-border rounded-3xl p-8 text-center text-muted-foreground space-y-2 sticky top-20">
                <Sparkles className="w-8 h-8 mx-auto text-muted-foreground/40" />
                <p className="text-xs font-bold text-foreground">Pilih sebuah kata di teks Arab</p>
                <p className="text-[11px]">Klik kata mana saja di editor naskah untuk membuka panel rincian, terjemah, logat, dan kamus.</p>
            </div>
        );
    }

    const { pIndex, wIndex } = selectedWordLoc;

    const currentLogat = Array.isArray(word.simbol_logat)
        ? word.simbol_logat.map(s => typeof s === 'object' ? `${s.position || 'top-right'}:${s.symbol || ''}` : s).join(', ')
        : (word.simbol_logat || word.simbolLogat || '');

    const currentTrans = typeof word.terjemahan === 'object'
        ? (word.terjemahan?.indonesia || '')
        : (word.terjemahan || '');

    // Quick Logat buttons
    const logatShortcuts = [
        { label: 'م (Mubtada)', val: 'top-right:م' },
        { label: 'خ (Khabar)', val: 'top-right:خ' },
        { label: 'ف (Fa\'il)', val: 'top-right:ف' },
        { label: 'ن (Naibul Fa\'il)', val: 'top-right:ن' },
        { label: 'مـ (Maf\'ul)', val: 'top-right:مـ' },
        { label: 'هـ (Hal)', val: 'top-right:هـ' },
        { label: 'مضاف إليه', val: 'top-right:مض' },
        { label: 'ظ (Zharf)', val: 'top-right:ظ' },
        { label: 'ت (Tamyiz)', val: 'top-right:ت' }
    ];

    const handleAddLogatShortcut = (val) => {
        let existing = currentLogat.trim();
        if (!existing) {
            onUpdateWord('simbol_logat', val);
        } else if (!existing.includes(val)) {
            onUpdateWord('simbol_logat', `${existing}, ${val}`);
        }
    };

    // Toggle Divider Formats
    const toggleFormat = (key, val) => {
        if (key === 'isShatrDivider') {
            onUpdateWord('isShatrDivider', !word.isShatrDivider);
            if (!word.isShatrDivider) {
                onUpdateWord('isDecoratedShatr', false);
                if (!word.berharakat || word.berharakat === '...') onUpdateWord('berharakat', '||');
                if (!word.gundul || word.gundul === '...') onUpdateWord('gundul', '||');
            }
        } else if (key === 'isDecoratedShatr') {
            onUpdateWord('isDecoratedShatr', !word.isDecoratedShatr);
            if (!word.isDecoratedShatr) {
                onUpdateWord('isShatrDivider', false);
                if (!word.berharakat || word.berharakat === '...') onUpdateWord('berharakat', '|*|');
                if (!word.gundul || word.gundul === '...') onUpdateWord('gundul', '|*|');
            }
        } else if (key === 'isBaitDivider') {
            onUpdateWord('isBaitDivider', !word.isBaitDivider);
            if (!word.isBaitDivider) {
                if (!word.berharakat || word.berharakat === '...') onUpdateWord('berharakat', '||||');
                if (!word.gundul || word.gundul === '...') onUpdateWord('gundul', '||||');
            }
        } else {
            onUpdateWord(key, val);
        }
    };

    return (
        <div className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-4 sticky top-20">
            {/* Header Inspector & Navigation */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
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

            {/* Input Kata Berharakat & Gundul (RTL) */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                        Kata Berharakat
                    </label>
                    <input
                        type="text"
                        dir="rtl"
                        value={word.berharakat || word.arab || word.arabic || ''}
                        onChange={(e) => onUpdateWord('berharakat', e.target.value)}
                        placeholder="مُقَدِّمَةٌ"
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-lg font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                </div>
                <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                        Kata Gundul
                    </label>
                    <input
                        type="text"
                        dir="rtl"
                        value={word.gundul || ''}
                        onChange={(e) => onUpdateWord('gundul', e.target.value)}
                        placeholder="مقدمة"
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-base font-arabic text-muted-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                </div>
            </div>

            {/* Input Terjemahan Kata Indonesia */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-muted-foreground">
                        Terjemahan Kata (Arti Dasar)
                    </label>
                    {word.gundul && (
                        <button
                            type="button"
                            onClick={() => onApplyToAllSimilar(word.gundul, currentTrans || word.pegon_id || word.pegon)}
                            className="text-[10px] text-primary hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                            title="Salin arti ini ke semua kata yang sama di bab ini"
                        >
                            <Zap className="w-2.5 h-2.5" />
                            Terapkan ke semua "{word.gundul}"
                        </button>
                    )}
                </div>
                <input
                    type="text"
                    value={currentTrans}
                    onChange={(e) => {
                        if (typeof word.terjemahan === 'object') {
                            onUpdateWord('terjemahan', { ...word.terjemahan, indonesia: e.target.value });
                        } else {
                            onUpdateWord('terjemahan', e.target.value);
                        }
                    }}
                    placeholder="Contoh: bermula, bagi, atas..."
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
            </div>

            {/* Rumus Simbol Logat Nahwu */}
            <div>
                <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                    Rumus Logat (Nahwu Singkat)
                </label>
                <div className="flex flex-wrap gap-1 mb-1.5">
                    {logatShortcuts.map((sc, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => handleAddLogatShortcut(sc.val)}
                            className="px-1.5 py-0.5 bg-muted/60 hover:bg-primary/10 hover:text-primary rounded text-[10px] font-arabic transition cursor-pointer"
                        >
                            {sc.label}
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    value={currentLogat}
                    onChange={(e) => onUpdateWord('simbol_logat', e.target.value)}
                    placeholder="top-right:م, bottom:خ..."
                    className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs text-muted-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
            </div>

            {/* Makna Pegon Terpisah: Indonesia / Sunda / Jawa */}
            <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                        <Globe className="w-3 h-3 text-primary" />
                        Makna Pegon (Dialek Bahasa)
                    </label>
                    <div className="flex items-center gap-1 p-0.5 bg-muted rounded-lg border border-border text-[10px]">
                        <button
                            type="button"
                            onClick={() => setPegonTab('id')}
                            className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                                pegonTab === 'id' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            🇮🇩 Indonesia
                        </button>
                        <button
                            type="button"
                            onClick={() => setPegonTab('su')}
                            className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                                pegonTab === 'su' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            🌄 Sunda
                        </button>
                        <button
                            type="button"
                            onClick={() => setPegonTab('jv')}
                            className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                                pegonTab === 'jv' ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            🌾 Jawa
                        </button>
                    </div>
                </div>

                {pegonTab === 'id' && (
                    <div>
                        <input
                            type="text"
                            value={word.pegon_id !== undefined ? word.pegon_id : (word.pegon || '')}
                            onChange={(e) => {
                                onUpdateWord('pegon_id', e.target.value);
                                onUpdateWord('pegon', e.target.value);
                            }}
                            placeholder="Pegon Indonesia (contoh: utawi, iku, halna, kelawan...)"
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">Makna pegon terjemah standar / nasional</span>
                    </div>
                )}

                {pegonTab === 'su' && (
                    <div>
                        <input
                            type="text"
                            value={word.pegon_su !== undefined ? word.pegon_su : (word.pegonSu || '')}
                            onChange={(e) => {
                                onUpdateWord('pegon_su', e.target.value);
                                onUpdateWord('pegonSu', e.target.value);
                            }}
                            placeholder="Pegon Sunda (contoh: ari, eta, tegesna, bari...)"
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">Makna pegon dialek logat Sunda</span>
                    </div>
                )}

                {pegonTab === 'jv' && (
                    <div>
                        <input
                            type="text"
                            value={word.pegon_jv !== undefined ? word.pegon_jv : (word.pegonJv || '')}
                            onChange={(e) => {
                                onUpdateWord('pegon_jv', e.target.value);
                                onUpdateWord('pegonJv', e.target.value);
                            }}
                            placeholder="Pegon Jawa (contoh: utawi, iku, ing dalem, sartane...)"
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">Makna pegon dialek logat Jawa / Mataram</span>
                    </div>
                )}
            </div>

            {/* Penjelasan I'rab & Kaidah */}
            <div>
                <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                    Penjelasan I'rab & Kaidah
                </label>
                <input
                    type="text"
                    value={word.irab || ''}
                    onChange={(e) => onUpdateWord('irab', e.target.value)}
                    placeholder="Contoh: Fa'il marfu' dengan tanda dhammah zhahirah..."
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
            </div>

            {/* Kolom Kamus & Penjelasan Tambahan (Faidah) */}
            <div>
                <label className="text-[11px] font-bold text-muted-foreground block mb-1 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                    Kamus & Penjelasan Tambahan (Faidah)
                </label>
                <textarea
                    rows={2}
                    value={word.kamus || ''}
                    onChange={(e) => onUpdateWord('kamus', e.target.value)}
                    placeholder="Catatan faidah, asal kata (sharaf), mufrodat, atau rujukan syarah..."
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed"
                />
            </div>

            {/* Tombol Format Khusus: Baris Baru, Syathir, Syathir Ornamen, Bait Baru, Judul */}
            <div>
                <label className="text-[11px] font-bold text-muted-foreground block mb-1.5">
                    Format Khusus & Pemisah Bait Syair
                </label>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => toggleFormat('isNewLine', !word.isNewLine)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            word.isNewLine
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                        }`}
                        title="Pindah ke baris baru setelah kata ini"
                    >
                        <CornerDownLeft className="w-3.5 h-3.5" />
                        <span>Baris Baru</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleFormat('isShatrDivider')}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            word.isShatrDivider && !word.isDecoratedShatr
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                        }`}
                        title="Pemisah Shadr dan 'Ajuz pada bait nazham (||)"
                    >
                        <span>|| Syathir</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleFormat('isDecoratedShatr')}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            word.isDecoratedShatr
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                        }`}
                        title="Pemisah Syathir berornamen bintang/bunga (❖ / |*|)"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>❖ Ornamen</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleFormat('isBaitDivider')}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            word.isBaitDivider
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                        }`}
                        title="Pemisah penutup bait nazham menuju bait baru (||||)"
                    >
                        <Columns2 className="w-3.5 h-3.5" />
                        <span>|||| Bait</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => toggleFormat('isTitle', !word.isTitle)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            word.isTitle
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                        }`}
                        title="Format sebagai judul pasal / fashl"
                    >
                        <Tag className="w-3.5 h-3.5" />
                        <span>Judul</span>
                    </button>
                </div>
            </div>

            {/* Tindakan Hapus Kata */}
            <div className="pt-3 border-t border-border">
                <button
                    type="button"
                    onClick={() => {
                        if (window.confirm(`Hapus kata "${word.berharakat || word.gundul || 'ini'}"?`)) {
                            onDeleteWord(pIndex, wIndex);
                        }
                    }}
                    className="w-full py-2.5 px-3 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    title="Hapus kata ini dari naskah"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Kata Ini</span>
                </button>
            </div>
        </div>
    );
};

export default WordInspector;
