import React, { useState } from 'react';
import { 
    ScrollText, 
    Sparkles, 
    Zap, 
    ChevronLeft, 
    ChevronRight, 
    RotateCcw, 
    Trash2, 
    ChevronDown, 
    ChevronUp, 
    Heading1, 
    BookOpen, 
    Layers, 
    Type, 
    Languages, 
    Scale, 
    FileText, 
    CheckCircle2, 
    Eye 
} from 'lucide-react';

// Helper parse string simbol_logat (e.g. "top-right:U., bottom:Or") ke array objek
const parseLogatSymbols = (simbolLogatProp) => {
    if (!simbolLogatProp) return [];
    if (Array.isArray(simbolLogatProp)) {
        return simbolLogatProp.map(s => {
            if (typeof s === 'object' && s !== null) return s;
            const str = String(s || '').trim();
            const colon = str.indexOf(':');
            if (colon !== -1) {
                return { position: str.substring(0, colon).trim(), symbol: str.substring(colon + 1).trim() };
            }
            return { position: 'top-right', symbol: str };
        });
    }
    const raw = String(simbolLogatProp).trim();
    if (!raw) return [];
    
    return raw.split(',').map(item => {
        const str = item.trim();
        const colon = str.indexOf(':');
        if (colon !== -1) {
            return { position: str.substring(0, colon).trim(), symbol: str.substring(colon + 1).trim() };
        }
        return { position: 'top-right', symbol: str };
    }).filter(s => s.symbol);
};

const getLogatPositionClasses = (position) => {
    const p = (position || 'top-right').toLowerCase().trim();
    switch (p) {
        case 'top-right':
        case 'tr':
            return 'top-0 right-0 translate-x-1/2 -translate-y-1/2';
        case 'top-left':
        case 'tl':
            return 'top-0 left-0 -translate-x-1/2 -translate-y-1/2';
        case 'bottom-right':
        case 'br':
            return 'bottom-0 right-0 translate-x-1/2 translate-y-1/2';
        case 'bottom-left':
        case 'bl':
            return 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2';
        case 'top':
        case 't':
            return 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2';
        case 'bottom':
        case 'b':
            return 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2';
        default:
            return 'top-0 right-0 translate-x-1/2 -translate-y-1/2';
    }
};

const WordInspector = ({
    word,
    selectedWordLoc,
    wordIndexInChapter = 0,
    totalWords = 0,
    onUpdateWord,
    onApplyToAllSimilar,
    onNavigatePrev,
    onNavigateNext,
    onJumpNextEmpty,
    onDeleteWord
}) => {
    // Tab Mode Kerja: 'makna' | 'nahwu' | 'format'
    const [inspectorTab, setInspectorTab] = useState('makna');
    const [pegonTab, setPegonTab] = useState('id'); // 'id' | 'su' | 'jv'
    const [previewShowGundul, setPreviewShowGundul] = useState(false);
    const [isSyairAccordionOpen, setIsSyairAccordionOpen] = useState(false);

    if (!word || !selectedWordLoc) {
        return (
            <div className="bg-card border border-border rounded-3xl p-8 text-center text-muted-foreground space-y-3 sticky top-4 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6" />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-foreground">Pilih Sebuah Kata</h4>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                        Klik kata mana saja di editor naskah untuk membuka panel rincian terjemah, makna gandul, logat, dan format struktur.
                    </p>
                </div>
            </div>
        );
    }

    const { pIndex, wIndex } = selectedWordLoc;
    const gundul = (word.gundul || '').trim();
    const berharakat = (word.berharakat || '').trim();
    const rawArab = (berharakat || gundul).trim();

    // Deteksi Token Khusus
    const isSyairStart = Boolean(word.isSyairStart || gundul === '[SYAIR]' || berharakat === '[SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
    const isSyairEnd = Boolean(word.isSyairEnd || gundul === '[/SYAIR]' || berharakat === '[/SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
    const isDecoratedShatr = Boolean(word.isDecoratedShatr || gundul === '|*|' || berharakat === '|*|' || gundul === '❖' || berharakat === '❖' || gundul === '⁕' || berharakat === '⁕');
    const isPlainShatr = Boolean((word.isShatrDivider || gundul === '||' || berharakat === '||') && !isDecoratedShatr);
    const isBait = Boolean(word.isBaitDivider || gundul === '||||' || berharakat === '||||');
    const isNewLine = Boolean(word.isNewLine);
    
    // Status Judul
    const isTitle = Boolean(word.isTitle);
    const isDecoratedTitle = Boolean(word.isTitle && word.isDecoratedTitle);
    const isPlainTitle = Boolean(word.isTitle && !word.isDecoratedTitle);

    const isSyairToken = isSyairStart || isSyairEnd || isDecoratedShatr || isPlainShatr || isBait;
    const isSpecialToken = isSyairToken || isNewLine || isTitle;

    // Nilai Makna Gandul yang sedang aktif ditampilkan
    const currentPegonText = pegonTab === 'su' 
        ? (word.pegon_su || '') 
        : pegonTab === 'jv' 
            ? (word.pegon_jv || '') 
            : (word.pegon_id || word.pegon || '');

    const currentTrans = typeof word.terjemahan === 'object'
        ? (word.terjemahan?.indonesia || '')
        : (word.terjemahan || '');

    const currentLogat = Array.isArray(word.simbol_logat)
        ? word.simbol_logat.map(s => typeof s === 'object' ? `${s.position || 'top-right'}:${s.symbol || ''}` : s).join(', ')
        : (word.simbol_logat || word.simbolLogat || '');

    const parsedLogatList = parseLogatSymbols(word.simbol_logat || word.simbolLogat);

    // Terapkan Token Standar XLSX & Judul secara atomik
    const applyToken = (type) => {
        const baseReset = {
            isSyairStart: false,
            isSyairEnd: false,
            isShatrDivider: false,
            isDecoratedShatr: false,
            isBaitDivider: false,
            isNewLine: false,
            isTitle: false,
            isDecoratedTitle: false
        };

        if (type === 'startSyair') {
            onUpdateWord({
                ...baseReset,
                isSyairStart: true,
                berharakat: '[SYAIR]',
                gundul: '[SYAIR]',
                terjemahan: ''
            });
        } else if (type === 'middleShatr') {
            onUpdateWord({
                ...baseReset,
                isDecoratedShatr: true,
                isShatrDivider: true,
                berharakat: '❖',
                gundul: '|*|',
                terjemahan: ''
            });
        } else if (type === 'middleShatrPlain') {
            onUpdateWord({
                ...baseReset,
                isShatrDivider: true,
                berharakat: '||',
                gundul: '||',
                terjemahan: ''
            });
        } else if (type === 'endBait') {
            onUpdateWord({
                ...baseReset,
                isBaitDivider: true,
                berharakat: '||||',
                gundul: '||||',
                terjemahan: ''
            });
        } else if (type === 'endSyair') {
            onUpdateWord({
                ...baseReset,
                isSyairEnd: true,
                berharakat: '[/SYAIR]',
                gundul: '[/SYAIR]',
                terjemahan: ''
            });
        } else if (type === 'titlePlain') {
            onUpdateWord({ 
                ...baseReset, 
                isTitle: true,
                isDecoratedTitle: false
            });
        } else if (type === 'titleDecorated') {
            onUpdateWord({ 
                ...baseReset, 
                isTitle: true,
                isDecoratedTitle: true
            });
        } else if (type === 'newLine') {
            onUpdateWord({ ...baseReset, isNewLine: true });
        } else if (type === 'resetNormal') {
            onUpdateWord({
                ...baseReset,
                isSyair: false,
                isTitle: false,
                isDecoratedTitle: false,
                berharakat: ['[SYAIR]', '[/SYAIR]', '||', '|*|', '||||', '❖', '⁕'].includes(berharakat) ? 'كلمة' : berharakat,
                gundul: ['[SYAIR]', '[/SYAIR]', '||', '|*|', '||||', '❖', '⁕'].includes(gundul) ? 'كلمة' : gundul
            });
        }
    };

    // Palet Logat Tematik Terstruktur
    const logatGroups = [
        {
            category: 'Marfu\'at (Rafa\')',
            color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30',
            items: [
                { label: 'U. (Mubtada)', val: 'top-right:U.' },
                { label: 'Or (Khabar)', val: 'top-right:Or' },
                { label: 'U? (Fa\'il)', val: 'top-right:U?' },
                { label: 'U+ (Naibul Fa\'il)', val: 'top-right:U+' }
            ]
        },
        {
            category: 'Manshubat (Nashab)',
            color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30',
            items: [
                { label: 'U.U? (Maf\'ul)', val: 'top-right:U.U?' },
                { label: 'UU? (Hal)', val: 'top-right:UU?' },
                { label: 'O (Tamyiz)', val: 'top-right:O' },
                { label: 'O, (Zharf)', val: 'top-right:O,' }
            ]
        },
        {
            category: 'Majrurat & Tawabi\'',
            color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30',
            items: [
                { label: 'U.O O U? OU,USU (Mudhaf Ilaih)', val: 'top-right:U.O ' },
                { label: 'J. (Jawab)', val: 'top-right:J.' }
            ]
        }
    ];

    const handleAddLogatShortcut = (val) => {
        let existing = currentLogat.trim();
        if (!existing) {
            onUpdateWord('simbol_logat', val);
        } else if (!existing.includes(val)) {
            onUpdateWord('simbol_logat', `${existing}, ${val}`);
        }
    };

    return (
        <div className="bg-card border border-border rounded-3xl shadow-sm sticky top-4 max-h-[calc(100vh-2rem)] flex flex-col overflow-hidden transition-all">
            {/* 1. HEADER INSPECTOR (PINNED / TETAP DI ATAS) */}
            <div className="p-4 border-b border-border bg-card/95 backdrop-blur-xs shrink-0 flex items-center justify-between z-10">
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

            {/* 2. BODY SCROLLABLE DENGAN SCROLLBAR SENDIRI */}
            <div className="p-4 md:p-5 overflow-y-auto overscroll-contain space-y-4 flex-1 [scrollbar-width:thin]">
                {/* MINI HERO PREVIEW LIVE (KATA ARAB + SIMBOL LOGAT + MAKNA GANDUL) */}
                <div className="bg-gradient-to-b from-primary/5 to-muted/30 border border-primary/20 rounded-2xl p-4 text-center space-y-2 relative overflow-hidden">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground border-b border-border/40 pb-1.5">
                        <span className="font-bold flex items-center gap-1 text-foreground">
                            <Eye className="w-3.5 h-3.5 text-primary" />
                            <span>Live Preview Pembelajaran</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => setPreviewShowGundul(prev => !prev)}
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                        >
                            {previewShowGundul ? 'Tampilkan Berharakat' : 'Tampilkan Gundul'}
                        </button>
                    </div>

                    {/* Wadah Kata Arab dengan Simbol Logat Mengambang */}
                    <div className="pt-2 pb-1 flex items-center justify-center">
                        <div className="relative inline-block px-3 py-1">
                            {/* Teks Arab Utama */}
                            <span className="font-arabic text-2xl md:text-3xl font-bold text-foreground leading-relaxed select-none">
                                {previewShowGundul 
                                    ? (word.gundul || word.berharakat || '...') 
                                    : (word.berharakat || word.gundul || '...')}
                            </span>

                            {/* Simbol-simbol Logat Mengambang Live */}
                            {parsedLogatList.map((lg, idx) => (
                                <span
                                    key={idx}
                                    className={`absolute ${getLogatPositionClasses(lg.position)} px-1 py-0.2 bg-primary text-primary-foreground rounded-md text-[10px] font-bold font-mono shadow-2xs pointer-events-none select-none z-10`}
                                    title={`Simbol: ${lg.symbol} (${lg.position})`}
                                >
                                    {lg.symbol}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Tampilan Makna Gandul (Pegon) Live */}
                    {currentPegonText ? (
                        <div className="pt-1">
                            <div className="inline-block px-3 py-1 bg-background/80 border border-border rounded-xl shadow-2xs">
                                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 font-sans">
                                    {currentPegonText}
                                </span>
                                <span className="text-[9px] font-bold text-muted-foreground ml-1.5 uppercase tracking-wider">
                                    ({pegonTab === 'su' ? 'Sunda' : pegonTab === 'jv' ? 'Jawa' : 'Indonesia'})
                                </span>
                            </div>
                        </div>
                    ) : (
                        <span className="text-[10px] text-muted-foreground/60 italic block">
                            (Belum ada makna gandul pegon)
                        </span>
                    )}

                    {/* Terjemahan Kata Singkat */}
                    {currentTrans && (
                        <div className="text-[11px] text-muted-foreground font-medium truncate max-w-xs mx-auto">
                            Arti: <strong className="text-foreground">"{currentTrans}"</strong>
                        </div>
                    )}
                </div>

                {/* Input Cepat Kata Berharakat & Gundul */}
                <div className="grid grid-cols-2 gap-2.5">
                    <div>
                        <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                            Kata Berharakat
                        </label>
                        <input
                            type="text"
                            dir="rtl"
                            value={word.berharakat || word.arab || word.arabic || ''}
                            onChange={(e) => onUpdateWord('berharakat', e.target.value)}
                            placeholder="مُقَدَّمَةٌ"
                            className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-base font-arabic text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                            Kata Gundul
                        </label>
                        <input
                            type="text"
                            dir="rtl"
                            value={word.gundul || ''}
                            onChange={(e) => onUpdateWord('gundul', e.target.value)}
                            placeholder="مقدمة"
                            className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-sm font-arabic text-muted-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>
                </div>

                {/* TAB NAVIGASI MODE KERJA INSPECTOR */}
                <div className="flex items-center p-1 bg-muted/60 rounded-2xl border border-border text-xs font-bold gap-1">
                    <button
                        type="button"
                        onClick={() => setInspectorTab('makna')}
                        className={`flex-1 py-1.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            inspectorTab === 'makna'
                                ? 'bg-background text-foreground shadow-2xs border border-border/50'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Languages className="w-3.5 h-3.5 text-primary" />
                        <span>Makna & Pegon</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setInspectorTab('nahwu')}
                        className={`flex-1 py-1.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            inspectorTab === 'nahwu'
                                ? 'bg-background text-foreground shadow-2xs border border-border/50'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Scale className="w-3.5 h-3.5 text-amber-500" />
                        <span>Nahwu & Logat</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setInspectorTab('format')}
                        className={`flex-1 py-1.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                            inspectorTab === 'format'
                                ? 'bg-background text-foreground shadow-2xs border border-border/50'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Type className="w-3.5 h-3.5 text-purple-500" />
                        <span>Format</span>
                        {isSpecialToken && (
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        )}
                    </button>
                </div>

                {/* TAB 1: MAKNA & PEGON (PENERJEMAHAN) */}
                {inspectorTab === 'makna' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Terjemahan Kata Indonesia */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Terjemahan Kata (Indonesia)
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
                                onChange={(e) => onUpdateWord('terjemahan', e.target.value)}
                                placeholder="Terjemahan kata Indonesia..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>

                        {/* Makna Gandul Pegon dengan Switcher 3 Bahasa */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Makna Gandul (Pegon)
                                </label>
                                <div className="flex items-center p-0.5 bg-muted rounded-xl text-[10px] font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setPegonTab('id')}
                                        className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                                            pegonTab === 'id' ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Indonesia
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPegonTab('su')}
                                        className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                                            pegonTab === 'su' ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Sunda
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPegonTab('jv')}
                                        className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                                            pegonTab === 'jv' ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Jawa
                                    </button>
                                </div>
                            </div>

                            {pegonTab === 'id' && (
                                <input
                                    type="text"
                                    value={word.pegon_id ?? word.pegon ?? ''}
                                    onChange={(e) => {
                                        onUpdateWord('pegon_id', e.target.value);
                                        onUpdateWord('pegon', e.target.value);
                                    }}
                                    placeholder="Makna gandul Indonesia (contoh: utawi iki iku)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}

                            {pegonTab === 'su' && (
                                <input
                                    type="text"
                                    value={word.pegon_su ?? ''}
                                    onChange={(e) => onUpdateWord('pegon_su', e.target.value)}
                                    placeholder="Makna gandul Sunda (contoh: ari ieu eta)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}

                            {pegonTab === 'jv' && (
                                <input
                                    type="text"
                                    value={word.pegon_jv ?? ''}
                                    onChange={(e) => onUpdateWord('pegon_jv', e.target.value)}
                                    placeholder="Makna gandul Jawa (contoh: utawi iki iku)..."
                                    className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            )}
                        </div>

                        {/* Catatan Kamus & Penjelasan Tambahan */}
                        <div>
                            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                Penjelasan Tambahan / Catatan Kamus
                            </label>
                            <textarea
                                rows={2}
                                value={word.kamus || word.catatan || ''}
                                onChange={(e) => {
                                    onUpdateWord('kamus', e.target.value);
                                    onUpdateWord('catatan', e.target.value);
                                }}
                                placeholder="Catatan syarah, faedah lughah, atau keterangan fiqih..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                            />
                        </div>
                    </div>
                )}

                {/* TAB 2: NAHWU & LOGAT (GRAMATIKA PESANTREN) */}
                {inspectorTab === 'nahwu' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Input Rumus Logat */}
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-muted-foreground">
                                    Rumus Logat (Posisi:Simbol)
                                </label>
                                {currentLogat && (
                                    <button
                                        type="button"
                                        onClick={() => onUpdateWord('simbol_logat', '')}
                                        className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                                    >
                                        Bersihkan Logat
                                    </button>
                                )}
                            </div>
                            <input
                                type="text"
                                value={currentLogat}
                                onChange={(e) => onUpdateWord('simbol_logat', e.target.value)}
                                placeholder="posisi:simbol (contoh: top-right:U., bottom:Or)"
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs font-mono text-emerald-600 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>

                        {/* Palet Shortcut Logat Terstruktur */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                Palet Cepat Simbol Logat:
                            </label>
                            <div className="space-y-2">
                                {logatGroups.map((grp, gIdx) => (
                                    <div key={gIdx} className="space-y-1">
                                        <span className="text-[10px] font-bold text-muted-foreground block">
                                            {grp.category}
                                        </span>
                                        <div className="flex flex-wrap gap-1.5">
                                            {grp.items.map((sc, sIdx) => (
                                                <button
                                                    key={sIdx}
                                                    type="button"
                                                    onClick={() => handleAddLogatShortcut(sc.val)}
                                                    className={`px-2 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ${grp.color}`}
                                                    title={`Tambahkan ${sc.label}`}
                                                >
                                                    {sc.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Input I'rab & Kedudukan Nahwu */}
                        <div>
                            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                                I'rab & Kedudukan Nahwu
                            </label>
                            <input
                                type="text"
                                value={word.irab || ''}
                                onChange={(e) => onUpdateWord('irab', e.target.value)}
                                placeholder="Contoh: Mubtada' marfu' bil dhammah..."
                                className="w-full px-3.5 py-2 bg-background border border-border rounded-2xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                    </div>
                )}

                {/* TAB 3: FORMAT & STRUKTUR (JUDUL & SYAIR) */}
                {inspectorTab === 'format' && (
                    <div className="space-y-3.5 animate-in fade-in">
                        {/* Format Judul */}
                        <div className="bg-muted/30 p-3 rounded-2xl border border-border space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                                    <Heading1 className="w-3.5 h-3.5 text-primary" />
                                    <span>Format Judul / Header</span>
                                </label>
                                {isSpecialToken && (
                                    <button
                                        type="button"
                                        onClick={() => applyToken('resetNormal')}
                                        className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1 hover:underline cursor-pointer"
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Reset Kata Biasa</span>
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => applyToken(isPlainTitle ? 'resetNormal' : 'titlePlain')}
                                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                                        isPlainTitle
                                            ? 'bg-amber-500/20 border-amber-500 text-amber-950 dark:text-amber-100 ring-2 ring-amber-500/30'
                                            : 'bg-background hover:bg-muted/60 border-border hover:border-amber-500/40 text-foreground'
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5 font-bold text-xs">
                                        <Heading1 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                        <span>Judul Polos</span>
                                    </div>
                                    <span className="text-[9px] text-muted-foreground block mt-1">
                                        Teks tebal tanpa bingkai hias
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyToken(isDecoratedTitle ? 'resetNormal' : 'titleDecorated')}
                                    className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                                        isDecoratedTitle
                                            ? 'bg-primary/20 border-primary text-foreground ring-2 ring-primary/30'
                                            : 'bg-background hover:bg-muted/60 border-border hover:border-primary/40 text-foreground'
                                    }`}
                                >
                                    <div className="flex items-center gap-1.5 font-bold text-xs">
                                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                                        <span>Judul Hias</span>
                                    </div>
                                    <span className="text-[9px] text-muted-foreground block mt-1">
                                        Dengan ornamen garis & bintang
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Format Bait Syair dalam Accordion */}
                        <div className="border border-border rounded-2xl overflow-hidden bg-muted/20">
                            <button
                                type="button"
                                onClick={() => setIsSyairAccordionOpen(prev => !prev)}
                                className="w-full p-3 flex items-center justify-between text-left hover:bg-muted/40 transition cursor-pointer"
                            >
                                <div className="flex items-center gap-2">
                                    <ScrollText className="w-4 h-4 text-primary" />
                                    <span className="text-xs font-bold text-foreground">Bait Syair (Standar XLSX)</span>
                                    {isSyairToken && (
                                        <span className="text-[9px] font-bold font-mono px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                                            {isSyairStart ? '[SYAIR]' : isSyairEnd ? '[/SYAIR]' : isDecoratedShatr ? '❖ Syathir' : isPlainShatr ? '|| Syathir' : '|||| Bait'}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                    <span className="text-[10px]">
                                        {isSyairAccordionOpen ? 'Tutup' : 'Buka'}
                                    </span>
                                    {isSyairAccordionOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                            </button>

                            {isSyairAccordionOpen && (
                                <div className="p-3.5 pt-1 space-y-3 border-t border-border/60 animate-in fade-in">
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => applyToken(isSyairStart ? 'resetNormal' : 'startSyair')}
                                            className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                                isSyairStart
                                                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-500/30'
                                                    : 'bg-background hover:bg-emerald-500/5 border-border hover:border-emerald-500/40 text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5 font-bold text-xs">
                                                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                                <span>[SYAIR]</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground block mt-0.5">
                                                Awal Blok Syair
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => applyToken(isDecoratedShatr ? 'resetNormal' : 'middleShatr')}
                                            className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                                isDecoratedShatr || isPlainShatr
                                                    ? 'bg-amber-500/20 border-amber-500 text-amber-950 dark:text-amber-100 ring-2 ring-amber-500/30'
                                                    : 'bg-background hover:bg-amber-500/5 border-border hover:border-amber-500/40 text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5 font-bold text-xs">
                                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                                <span>❖ / || (Syathir)</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground block mt-0.5">
                                                Tengah (Shadr ➔ 'Ajuz)
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => applyToken(isBait ? 'resetNormal' : 'endBait')}
                                            className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                                isBait
                                                    ? 'bg-purple-500/20 border-purple-500 text-purple-950 dark:text-purple-100 ring-2 ring-purple-500/30'
                                                    : 'bg-background hover:bg-purple-500/5 border-border hover:border-purple-500/40 text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5 font-bold text-xs">
                                                <span className="w-2 h-2 rounded-full bg-purple-500" />
                                                <span>|||| (Bait Baru)</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground block mt-0.5">
                                                Akhir Bait / Baris Baru
                                            </span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => applyToken(isSyairEnd ? 'resetNormal' : 'endSyair')}
                                            className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                                isSyairEnd
                                                    ? 'bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 ring-2 ring-rose-500/30'
                                                    : 'bg-background hover:bg-rose-500/5 border-border hover:border-rose-500/40 text-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5 font-bold text-xs">
                                                <span className="w-2 h-2 rounded-full bg-rose-500" />
                                                <span>[/SYAIR]</span>
                                            </div>
                                            <span className="text-[10px] text-muted-foreground block mt-0.5">
                                                Akhir Blok Syair
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* 3. FOOTER (PINNED / TETAP DI BAWAH) */}
            <div className="p-3 border-t border-border bg-card/95 backdrop-blur-xs shrink-0 z-10">
                <button
                    type="button"
                    onClick={() => onDeleteWord(pIndex, wIndex)}
                    className="w-full py-2 rounded-2xl border border-destructive/30 hover:bg-destructive/10 text-destructive text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Kata Ini</span>
                </button>
            </div>
        </div>
    );
};

export default WordInspector;
