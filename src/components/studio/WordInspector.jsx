import React from 'react';
import { 
    ChevronLeft, ChevronRight, Sparkles, Check, 
    Copy, Zap, Tag, Type, BookOpen, Layers
} from 'lucide-react';
import { removeHarakat } from '../../utils/studioUtils';

const PRESET_LOGAT = [
    { label: 'م (Mubtada)', val: 'top-right:م' },
    { label: 'خ (Khabar)', val: 'bottom:خ' },
    { label: "ف (Fa'il)", val: 'top-left:ف' },
    { label: "ن (Naibul Fa'il)", val: 'top-left:ن' },
    { label: "مـ (Maf'ul)", val: 'bottom:مـ' },
    { label: 'حـ (Hal)', val: 'bottom:حـ' },
    { label: 'مضاف إليه', val: 'bottom:مضاف إليه' }
];

export const WordInspector = ({
    word,
    pIndex,
    wIndex,
    totalWords,
    wordIndexInChapter,
    onWordChange,
    onNavigateNext,
    onNavigatePrev,
    onJumpNextEmpty,
    onBatchApplySameWords
}) => {
    if (!word) {
        return (
            <div className="bg-card border border-border p-6 rounded-3xl text-center space-y-2 text-muted-foreground">
                <BookOpen className="w-8 h-8 mx-auto text-muted-foreground/50" />
                <p className="text-xs font-bold">Pilih sebuah kata di teks Arab</p>
                <p className="text-[11px]">Klik kata mana saja untuk membuka panel rincian dan makna gandul.</p>
            </div>
        );
    }

    const currentLogat = Array.isArray(word.simbol_logat)
        ? word.simbol_logat.map(s => typeof s === 'object' ? `${s.position}:${s.symbol}` : s).join(', ')
        : (word.simbol_logat || '');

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
                        onClick={onNavigatePrev}
                        disabled={wordIndexInChapter === 0}
                        className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                        title="Kata Sebelumnya (Alt + Panah Kiri)"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        onClick={onNavigateNext}
                        disabled={wordIndexInChapter >= totalWords - 1}
                        className="p-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition disabled:opacity-40 cursor-pointer"
                        title="Kata Berikutnya (Alt + Panah Kanan)"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                        onClick={onJumpNextEmpty}
                        className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-xl text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                        title="Lompat ke kata berikutnya yang belum ada terjemahannya"
                    >
                        <Zap className="w-3 h-3" />
                        <span className="hidden sm:inline">Kosong</span>
                    </button>
                </div>
            </div>

            {/* Input Kata Berharakat & Gundul */}
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                    <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 text-right">
                            Kata Berharakat
                        </label>
                        <input
                            type="text"
                            value={word.berharakat || ''}
                            onChange={(e) => {
                                const val = e.target.value;
                                onWordChange('berharakat', val);
                                if (!word.gundul || word.gundul === removeHarakat(word.berharakat || '')) {
                                    onWordChange('gundul', removeHarakat(val));
                                }
                            }}
                            className="w-full px-3 py-2 text-right font-arabic font-bold text-base bg-background border border-border rounded-xl text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                            dir="rtl"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-muted-foreground mb-1 text-right">
                            Kata Gundul
                        </label>
                        <input
                            type="text"
                            value={word.gundul || ''}
                            onChange={(e) => onWordChange('gundul', e.target.value)}
                            className="w-full px-3 py-2 text-right font-arabic text-sm bg-background border border-border rounded-xl text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                            dir="rtl"
                        />
                    </div>
                </div>

                {/* Terjemahan Kata */}
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold text-muted-foreground">
                            Terjemahan Kata (Arti)
                        </label>
                        {word.gundul && (
                            <button
                                onClick={() => onBatchApplySameWords(word.gundul, 'terjemahan', word.terjemahan)}
                                className="text-[10px] text-primary hover:underline font-semibold cursor-pointer"
                                title="Terapkan terjemahan ini ke seluruh kata yang sama di bab ini"
                            >
                                ⚡ Terapkan ke semua "{word.gundul}"
                            </button>
                        )}
                    </div>
                    <input
                        type="text"
                        value={word.terjemahan || ''}
                        onChange={(e) => onWordChange('terjemahan', e.target.value)}
                        placeholder="Contoh: bermula, bagi, atas..."
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary font-medium"
                    />
                </div>

                {/* Preset Cepat Rumus Logat */}
                <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1.5">
                        Rumus Logat (Nahwu Singkat)
                    </label>
                    <div className="flex flex-wrap gap-1 mb-2">
                        {PRESET_LOGAT.map((p, idx) => (
                            <button
                                key={idx}
                                onClick={() => onWordChange('simbol_logat', p.val)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                    currentLogat.includes(p.val)
                                        ? 'bg-primary text-primary-foreground border-primary'
                                        : 'bg-muted hover:bg-muted/80 text-foreground border-border'
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <input
                        type="text"
                        value={currentLogat}
                        onChange={(e) => onWordChange('simbol_logat', e.target.value)}
                        placeholder="top-right:م, bottom:خ..."
                        className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-mono text-primary font-bold focus:outline-hidden focus:ring-2 focus:ring-primary"
                    />
                </div>

                {/* Makna Pegon */}
                <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                        Makna Pegon (Jawa / Sunda / Indonesia)
                    </label>
                    <input
                        type="text"
                        value={word.pegon_id || word.pegon || ''}
                        onChange={(e) => onWordChange('pegon_id', e.target.value)}
                        placeholder="Contoh: utawi, iku, halna..."
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                    />
                </div>

                {/* I'rab & Nahwu Penjelasan */}
                <div>
                    <label className="block text-[11px] font-bold text-muted-foreground mb-1">
                        Penjelasan I'rab & Kaidah
                    </label>
                    <input
                        type="text"
                        value={word.irab || ''}
                        onChange={(e) => onWordChange('irab', e.target.value)}
                        placeholder="Contoh: Fa'il marfu' dengan tanda dhammah..."
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                    />
                </div>

                {/* Format Khusus (Toggles) */}
                <div className="pt-2 border-t border-border flex flex-wrap gap-2">
                    <button
                        onClick={() => onWordChange('isNewLine', !word.isNewLine)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            word.isNewLine
                                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
                                : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                        }`}
                    >
                        ↵ Baris Baru
                    </button>
                    <button
                        onClick={() => onWordChange('isShatrDivider', !word.isShatrDivider)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            word.isShatrDivider
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                                : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                        }`}
                    >
                        || Pemisah Syathir
                    </button>
                    <button
                        onClick={() => onWordChange('isTitle', !word.isTitle)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            word.isTitle
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                        }`}
                    >
                        🏷️ Judul Pasal
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WordInspector;
