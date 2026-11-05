import React from 'react';
import { 
    JENIS_KATA, 
    KEDUDUKAN_LIST, 
    KATEGORI_BENTUK, 
    STATUS_IRAB, 
    HARAKAT_BINA,
    SUB_ISIM_MABNI,
    SUB_HARF
} from '../../lib/erab/rules/grammaticalData';
import { TAALLUQ_TYPES, TABI_TYPES } from '../../lib/erab/rules/relationships';
import { detectMorphologicalHints, validateGrammar } from '../../lib/erab/validator';
import { Sparkles, Check, Link2, Anchor, Bookmark, UserCheck, AlertTriangle, Info } from 'lucide-react';

const ErabWizardForm = ({ 
    currentWord = '', 
    pilihan = {}, 
    onChangePilihan, 
    suggestion = null,
    availableTargetWords = [] 
}) => {
    const {
        jenis = 'isim_murab',
        kedudukan = 'mubtada',
        status,
        kategori = 'mufrad',
        subJenis,
        bina = 'fath',
        sababMudhari = '',
        amilMudhari = '',
        sababBinaMudhari = 'نُونِ النِّسْوَةِ',
        isMudhaf = false,
        mustatir = { ada: false, tipe: 'fail', hukum: 'jawaz', dhamir: 'هُوَ' },
        taalluq = { ada: false, tipe: 'mutaalliq_bil_fiil', targetText: '' },
        tabi = { ada: false, tipe: 'naat', targetText: '' }
    } = pilihan;

    const DEFAULTS_BY_JENIS = {
        isim_murab: {
            jenis: 'isim_murab',
            kedudukan: 'mubtada',
            status: 'rafa',
            kategori: 'mufrad',
            bina: 'fath',
            isMudhaf: false
        },
        isim_mabni: {
            jenis: 'isim_mabni',
            subJenis: 'dhamir_muttashil',
            bina: 'dhamm',
            kedudukan: 'mubtada',
            status: 'rafa',
            isMudhaf: false
        },
        fiil_madhi: {
            jenis: 'fiil_madhi',
            bina: 'fath'
        },
        fiil_mudhari_murab: {
            jenis: 'fiil_mudhari_murab',
            kedudukan: 'mudhari_tajarrud',
            status: 'rafa',
            kategori: 'shahih_akhir'
        },
        fiil_mudhari_mabni: {
            jenis: 'fiil_mudhari_mabni',
            bina: 'sukun',
            sababBinaMudhari: 'نُونِ النِّسْوَةِ',
            status: 'rafa'
        },
        fiil_amr: {
            jenis: 'fiil_amr',
            bina: 'sukun'
        },
        harf: {
            jenis: 'harf',
            subJenis: 'harf_jar',
            bina: 'sukun'
        }
    };

    const patchPilihan = (partial) => {
        onChangePilihan({ ...pilihan, ...partial });
    };

    const handleJenisChange = (newJenis) => {
        const defaults = DEFAULTS_BY_JENIS[newJenis] || { jenis: newJenis };
        onChangePilihan({
            ...defaults,
            tabi: { ada: false, tipe: 'naat', targetText: '' },
            taalluq: { ada: false, tipe: 'mutaalliq_bil_fiil', targetText: '' }
        });
    };

    const handleFieldChange = (key, val) => {
        const next = { ...pilihan, [key]: val };

        // Otomatis sinkronisasi status jika kedudukan berubah
        if (key === 'kedudukan') {
            const foundKed = KEDUDUKAN_LIST.find(k => k.id === val);
            if (foundKed && foundKed.defaultStatus) {
                next.status = foundKed.defaultStatus;
            }

            // Otomatis aktifkan mode Tabi' jika kedudukan yang dipilih adalah tabi
            if (val.startsWith('tabi_')) {
                const subType = val.includes('naat') ? 'naat' : val.includes('athaf') ? 'athaf' : val.includes('taukid') ? 'taukid' : 'badal';
                next.tabi = {
                    ada: true,
                    tipe: subType,
                    targetText: next.tabi?.targetText || (availableTargetWords[0]?.text || '')
                };
            }
        }

        // Otomatis sinkronisasi kedudukan jika status berubah pada Tabi' atau Fi'il Mudhari'
        if (key === 'status') {
            const currentKed = pilihan.kedudukan || '';
            if (currentKed.startsWith('tabi_')) {
                const subType = currentKed.includes('naat') ? 'naat' : 
                               currentKed.includes('athaf') ? 'athaf' : 
                               currentKed.includes('taukid') ? 'taukid' : 'badal';
                next.kedudukan = `tabi_${val}_${subType}`;
            } else if (currentKed.startsWith('mudhari_')) {
                if (val === 'rafa') next.kedudukan = 'mudhari_tajarrud';
                else if (val === 'nashab') next.kedudukan = 'mudhari_manshub';
                else if (val === 'jazm') next.kedudukan = 'mudhari_majzum';
            }
        }

        // Default subJenis jika ganti ke isim_mabni atau harf
        if (key === 'jenis') {
            if (val === 'isim_mabni' && !next.subJenis) {
                next.subJenis = 'dhamir_muttashil';
            } else if (val === 'harf' && !next.subJenis) {
                next.subJenis = 'harf_jar';
            } else if (val === 'fiil_mudhari_murab') {
                next.kategori = 'shahih_akhir';
                next.status = 'rafa';
            }
        }

        onChangePilihan(next);
    };

    const handleApplySuggestion = () => {
        if (!suggestion) return;
        const next = {
            ...pilihan,
            jenis: suggestion.jenisId || 'isim_murab',
            kedudukan: suggestion.kedudukanId || 'mubtada',
            status: suggestion.statusId || 'rafa'
        };

        if (suggestion.kedudukanId?.startsWith('tabi_')) {
            const subType = suggestion.baseRole || (
                suggestion.kedudukanId.includes('naat') ? 'naat' :
                suggestion.kedudukanId.includes('athaf') ? 'athaf' :
                suggestion.kedudukanId.includes('taukid') ? 'taukid' : 'badal'
            );
            next.tabi = {
                ada: true,
                tipe: subType,
                targetText: next.tabi?.targetText || (availableTargetWords[0]?.text || '')
            };
        }

        onChangePilihan(next);
    };

    // Filter daftar kedudukan yang valid untuk jenis kata yang dipilih
    const filteredKedudukan = KEDUDUKAN_LIST.filter(k => {
        return k.bolehJenis ? k.bolehJenis.includes(jenis) : true;
    });

    // Filter kategori bentuk (isim vs fiil)
    const isFiil = jenis.startsWith('fiil');
    const filteredKategori = KATEGORI_BENTUK.filter(k => {
        return isFiil ? k.untuk === 'fiil' : k.untuk === 'isim';
    });

    const currentKedudukanObj = KEDUDUKAN_LIST.find(k => k.id === kedudukan) || KEDUDUKAN_LIST[0];
    const effectiveStatus = status || currentKedudukanObj.defaultStatus || 'rafa';

    // Cek apakah kata ini berpotensi memiliki Ta'alluq (jar majrur atau zharf)
    const canHaveTaalluq = kedudukan === 'majrur_bil_harf' || 
        (jenis === 'harf' && subJenis === 'harf_jar') || 
        kedudukan === 'zharf_zaman' || 
        kedudukan === 'zharf_makan';

    // Cek apakah kedudukan adalah Tabi'
    const isTabiKedudukan = kedudukan.startsWith('tabi_') || tabi.ada;

    // Deteksi morfologi otomatis dari teks kata
    const morphologyHint = React.useMemo(() => {
        return detectMorphologicalHints(currentWord);
    }, [currentWord]);

    // Validasi aturan nahwu
    const grammarWarnings = React.useMemo(() => {
        return validateGrammar(pilihan, currentWord);
    }, [pilihan, currentWord]);

    return (
        <div className="space-y-4">
            {/* Rekomendasi Pintar dari Simbol Logat */}
            {suggestion && (
                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary shrink-0" />
                        <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-foreground">
                                    Terdeteksi Simbol Logat "{suggestion.simbol}":
                                </span>
                                {suggestion.isMultiIrab && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded-sm bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20">
                                        Multi-I'rab
                                    </span>
                                )}
                            </div>
                            <span className="text-xs text-muted-foreground font-medium">
                                Rekomendasi {suggestion.label} {suggestion.statusId ? `(${suggestion.statusId.toUpperCase()})` : ''}
                            </span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleApplySuggestion}
                        className="px-2.5 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition shadow-2xs cursor-pointer shrink-0"
                    >
                        Terapkan
                    </button>
                </div>
            )}

            {/* Rekomendasi Sifat Bentuk dari Teks Arab */}
            {morphologyHint && jenis === 'isim_murab' && kategori !== morphologyHint.kategori && (
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <div>
                            <span className="text-xs font-bold text-foreground">
                                Terdeteksi Ciri Morfologi: {morphologyHint.label}
                            </span>
                            <span className="text-xs text-muted-foreground ml-1.5 font-medium">
                                ({morphologyHint.alasan})
                            </span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleFieldChange('kategori', morphologyHint.kategori)}
                        className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-2xs cursor-pointer shrink-0"
                    >
                        Terapkan Bentuk
                    </button>
                </div>
            )}

            {/* Peringatan Kaidah Nahwu / Konsistensi */}
            {grammarWarnings.length > 0 && (
                <div className="space-y-1.5 animate-in fade-in">
                    {grammarWarnings.map((w, wIdx) => (
                        <div 
                            key={wIdx} 
                            className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                                w.level === 'warning'
                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                                    : 'bg-blue-500/10 border-blue-500/20 text-blue-900 dark:text-blue-200'
                            }`}
                        >
                            {w.level === 'warning' ? (
                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            ) : (
                                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                            )}
                            <span className="font-medium leading-relaxed">{w.pesan}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* LANGKAH 1: PILIH JENIS KATA */}
            <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                    1. Jenis Kata (Kategori Utama)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {JENIS_KATA.map((j) => {
                        const isSelected = j.id === jenis;
                        return (
                            <button
                                key={j.id}
                                type="button"
                                onClick={() => handleJenisChange(j.id)}
                                className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                                    isSelected
                                        ? 'bg-primary text-primary-foreground border-primary shadow-xs ring-2 ring-primary/20'
                                        : 'bg-card border-border hover:bg-muted text-foreground'
                                }`}
                            >
                                <span className="font-arabic text-sm font-bold block mb-0.5" dir="rtl">
                                    {j.labelAr}
                                </span>
                                <span className={`text-[11px] leading-tight font-medium ${isSelected ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                                    {j.labelId}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* LANGKAH 2: SUB-PILIHAN SESUAI JENIS KATA */}

            {/* KASUS A: ISIM MU'RAB */}
            {jenis === 'isim_murab' && (
                <div className="space-y-4 pt-2 border-t border-border">
                    {/* Kedudukan */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground block">
                            2. Kedudukan / Posisi Nahwu:
                        </label>
                        <select
                            value={kedudukan}
                            onChange={(e) => handleFieldChange('kedudukan', e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                        >
                            <optgroup label="Marfu'at (Rafa')">
                                {filteredKedudukan.filter(k => k.kategori === 'marfuat').map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </optgroup>
                            <optgroup label="Manshubat (Nashab)">
                                {filteredKedudukan.filter(k => k.kategori === 'manshubat').map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </optgroup>
                            <optgroup label="Majrurat (Jar)">
                                {filteredKedudukan.filter(k => k.kategori === 'majrurat').map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </optgroup>
                        </select>
                    </div>

                    {/* Status I'rab & Kategori Bentuk */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground block">
                                    Status I'rab:
                                </label>
                                {currentKedudukanObj.defaultStatus && (
                                    <span className="text-[10px] text-muted-foreground font-medium">
                                        Asal: {STATUS_IRAB[currentKedudukanObj.defaultStatus]?.namaId.split(' ')[0]}
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                                {['rafa', 'nashab', 'jar'].map((stKey) => {
                                    const st = STATUS_IRAB[stKey];
                                    const isSelected = effectiveStatus === stKey;
                                    const isCanonical = currentKedudukanObj.defaultStatus === stKey;
                                    return (
                                        <button
                                            key={stKey}
                                            type="button"
                                            onClick={() => handleFieldChange('status', stKey)}
                                            className={`p-2 rounded-xl border text-center text-xs font-bold transition cursor-pointer relative ${
                                                isSelected 
                                                    ? 'bg-card border-primary text-primary shadow-xs ring-1 ring-primary' 
                                                    : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <span className="font-arabic block text-xs" dir="rtl">{st.namaAr}</span>
                                            <span className="text-[10px] block font-normal">{st.namaId.split(' ')[0]}</span>
                                            {isCanonical && (
                                                <span className={`text-[8px] font-bold block ${isSelected ? 'text-primary' : 'text-muted-foreground/80'}`}>
                                                    (Asal)
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Peringatan jika status bertentangan dengan kedudukan */}
                            {!isTabiKedudukan && currentKedudukanObj.defaultStatus && effectiveStatus !== currentKedudukanObj.defaultStatus && (
                                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-800 dark:text-amber-300 font-medium animate-in fade-in">
                                    ⚠️ <strong>Catatan:</strong> Kedudukan «{currentKedudukanObj.namaId}» umumnya berstatus <strong>{STATUS_IRAB[currentKedudukanObj.defaultStatus]?.namaId.split(' ')[0]}</strong>.
                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Kategori Bentuk Kata:
                            </label>
                            <select
                                value={kategori}
                                onChange={(e) => handleFieldChange('kategori', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {filteredKategori.map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* KASUS B: ISIM MABNI */}
            {jenis === 'isim_mabni' && (
                <div className="space-y-4 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Subjenis Isim Mabni:
                            </label>
                            <select
                                value={subJenis || 'dhamir_muttashil'}
                                onChange={(e) => handleFieldChange('subJenis', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {SUB_ISIM_MABNI.map(s => (
                                    <option key={s.id} value={s.id}>
                                        {s.namaId}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Mabni Atas Harakat:
                            </label>
                            <select
                                value={bina}
                                onChange={(e) => handleFieldChange('bina', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {HARAKAT_BINA.slice(0, 4).map(b => (
                                    <option key={b.id} value={b.id}>
                                        {b.labelAr} ({b.namaId})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Kedudukan Mahall:
                            </label>
                            <select
                                value={kedudukan}
                                onChange={(e) => handleFieldChange('kedudukan', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {filteredKedudukan.map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Status Mahall:
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {['rafa', 'nashab', 'jar'].map((stKey) => {
                                    const st = STATUS_IRAB[stKey];
                                    const isSelected = effectiveStatus === stKey;
                                    return (
                                        <button
                                            key={stKey}
                                            type="button"
                                            onClick={() => handleFieldChange('status', stKey)}
                                            className={`p-2 rounded-xl border text-center text-xs font-bold transition cursor-pointer ${
                                                isSelected 
                                                    ? 'bg-card border-primary text-primary shadow-xs ring-1 ring-primary' 
                                                    : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                                            }`}
                                        >
                                            <span className="font-arabic block text-xs" dir="rtl">{st.namaAr}</span>
                                            <span className="text-[10px] block font-normal">{st.namaId.split(' ')[0]}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* KASUS C: FI'IL MADHI */}
            {jenis === 'fiil_madhi' && (
                <div className="space-y-3 pt-2 border-t border-border">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground block">
                            Mabni Atas:
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                                { id: 'fath', ar: 'الْفَتْح', idDesc: 'Biasa / Tanpa Dhomir (ضَرَبَ)' },
                                { id: 'dhamm', ar: 'الضَّمّ', idDesc: 'Bertemu Wawu Jama\'ah (ضَرَبُوا)' },
                                { id: 'sukun', ar: 'السُّكُون', idDesc: 'Bertemu Dhomir Rafa\' (ضَرَبْتُ)' },
                                { id: 'fath_muqaddar', ar: 'الْفَتْح الْمُقَدَّر', idDesc: 'Mu\'tal Akhir (دَعَا، سَعَى)' }
                            ].map((b) => (
                                <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => handleFieldChange('bina', b.id)}
                                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                                        bina === b.id 
                                            ? 'bg-card border-primary text-primary ring-2 ring-primary/20 shadow-xs' 
                                            : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                                    }`}
                                >
                                    <span className="font-arabic text-sm font-bold block mb-0.5" dir="rtl">{b.ar}</span>
                                    <span className="text-[10px] leading-tight block">{b.idDesc}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* KASUS D: FI'IL MUDHARI' MU'RAB */}
            {jenis === 'fiil_mudhari_murab' && (
                <div className="space-y-4 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Status I'rab Mudhari':
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                                {[
                                    { key: 'rafa', label: 'Rafa\'', desc: 'Sepi amil' },
                                    { key: 'nashab', label: 'Nashab', desc: 'Ada amil' },
                                    { key: 'jazm', label: 'Jazm', desc: 'Ada amil' }
                                ].map((st) => (
                                    <button
                                        key={st.key}
                                        type="button"
                                        onClick={() => handleFieldChange('status', st.key)}
                                        className={`p-2 rounded-xl border text-center text-xs font-bold transition cursor-pointer ${
                                            effectiveStatus === st.key 
                                                ? 'bg-card border-primary text-primary shadow-xs ring-1 ring-primary' 
                                                : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        <span className="block">{st.label}</span>
                                        <span className="text-[9px] text-muted-foreground block font-normal">{st.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Bentuk Fi'il Mudhari':
                            </label>
                            <select
                                value={kategori}
                                onChange={(e) => handleFieldChange('kategori', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {filteredKategori.map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.namaId} ({k.namaAr})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Amil Penashab / Penjazm */}
                    {(effectiveStatus === 'nashab' || effectiveStatus === 'jazm') && (
                        <div className="p-3 bg-muted/40 border border-border rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground">
                                    {effectiveStatus === 'nashab' ? "Huruf Amil Nashab (النَّوَاصِب):" : "Huruf Amil Jazm (الْجَوَازِم):"}
                                </label>
                                <span className="text-[10px] text-muted-foreground font-medium">Opsional (masuk ke teks Arab)</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5" dir="rtl">
                                {(effectiveStatus === 'nashab' 
                                    ? ['أَنْ', 'لَنْ', 'إِذَنْ', 'كَيْ', 'لَامُ التَّعْلِيلِ', 'حَتَّى'] 
                                    : ['لَمْ', 'لَمَّا', 'لَامُ الْأَمْرِ', 'لَا النَّاهِيَةُ', 'إِنْ']
                                ).map((aml) => (
                                    <button
                                        key={aml}
                                        type="button"
                                        onClick={() => handleFieldChange('amilMudhari', amilMudhari === aml ? '' : aml)}
                                        className={`px-2.5 py-1 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                            amilMudhari === aml 
                                                ? 'bg-primary text-primary-foreground border-primary shadow-2xs' 
                                                : 'bg-card border-border text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {aml}
                                    </button>
                                ))}
                            </div>

                            <input
                                type="text"
                                dir="rtl"
                                value={amilMudhari || ''}
                                onChange={(e) => handleFieldChange('amilMudhari', e.target.value)}
                                placeholder="Atau ketik lafadz amil kustom..."
                                className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs font-arabic font-bold text-foreground text-right focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            />
                        </div>
                    )}
                </div>
            )}

            {/* KASUS E: FI'IL MUDHARI' MABNI */}
            {jenis === 'fiil_mudhari_mabni' && (
                <div className="space-y-3 pt-2 border-t border-border">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Sebab Mabni:
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    patchPilihan({ bina: 'fath', sababBinaMudhari: 'نُونِ التَّوْكِيدِ' });
                                }}
                                className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                                    bina === 'fath' ? 'bg-card border-primary text-primary' : 'bg-muted/40 border-border'
                                }`}
                            >
                                <span className="font-arabic block text-xs" dir="rtl">نُون التَّوْكِيد (مَبْنِيٌّ عَلَى الْفَتْح)</span>
                                <span className="text-[10px] text-muted-foreground block font-normal">Contoh: لَيَكْتُبَنَّ</span>
                            </button>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Atau:
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    patchPilihan({ bina: 'sukun', sababBinaMudhari: 'نُونِ النِّسْوَةِ' });
                                }}
                                className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                                    bina === 'sukun' ? 'bg-card border-primary text-primary' : 'bg-muted/40 border-border'
                                }`}
                            >
                                <span className="font-arabic block text-xs" dir="rtl">نُون النِّسْوَة (مَبْنِيٌّ عَلَى السُّكُون)</span>
                                <span className="text-[10px] text-muted-foreground block font-normal">Contoh: يَرْتَضِعْنَ</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* KASUS F: FI'IL AMR */}
            {jenis === 'fiil_amr' && (
                <div className="space-y-3 pt-2 border-t border-border">
                    <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground block">
                            Mabni Atas:
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                                { id: 'sukun', ar: 'السُّكُون', idDesc: 'Shahih Akhir (اضْرِبْ)' },
                                { id: 'hadzf_harf', ar: 'حَذْف حَرْفِ الْعِلَّة', idDesc: 'Mu\'tal Akhir (اُدْعُ، ارْمِ)' },
                                { id: 'hadzf_nun', ar: 'حَذْف النُّون', idDesc: 'Alif Itsnain / Wawu / Ya (اضْرِبُوا)' },
                                { id: 'fath', ar: 'الْفَتْح', idDesc: 'Nun Taukid (اضْرِبَنَّ)' }
                            ].map((b) => (
                                <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => handleFieldChange('bina', b.id)}
                                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                                        bina === b.id 
                                            ? 'bg-card border-primary text-primary ring-2 ring-primary/20 shadow-xs' 
                                            : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted'
                                    }`}
                                >
                                    <span className="font-arabic text-sm font-bold block mb-0.5" dir="rtl">{b.ar}</span>
                                    <span className="text-[10px] leading-tight block">{b.idDesc}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* KASUS G: HURUF */}
            {jenis === 'harf' && (
                <div className="space-y-4 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Subjenis Huruf:
                            </label>
                            <select
                                value={subJenis || 'harf_jar'}
                                onChange={(e) => handleFieldChange('subJenis', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {SUB_HARF.map(h => (
                                    <option key={h.id} value={h.id}>
                                        {h.namaId} ({h.namaAr})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-foreground block">
                                Mabni Atas Harakat:
                            </label>
                            <select
                                value={bina}
                                onChange={(e) => handleFieldChange('bina', e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                            >
                                {HARAKAT_BINA.slice(0, 4).map(b => (
                                    <option key={b.id} value={b.id}>
                                        {b.labelAr} ({b.namaId})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* OPSI IDHAFAH (MUDHAF) UNTUK ISIM */}
            {(jenis === 'isim_murab' || jenis === 'isim_mabni') && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-between animate-in fade-in">
                    <div className="flex items-center gap-2">
                        <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <div>
                            <span className="text-xs font-bold text-foreground">
                                Sebagai Mudhaf (Disandarkan)?
                            </span>
                            <p className="text-[10px] text-muted-foreground">
                                Menambahkan keterangan «وَهُوَ مُضَافٌ» di akhir i'rab kata ini
                            </p>
                        </div>
                    </div>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-amber-700 dark:text-amber-300">
                        <input
                            type="checkbox"
                            checked={Boolean(isMudhaf)}
                            onChange={(e) => handleFieldChange('isMudhaf', e.target.checked)}
                            className="rounded accent-amber-600"
                        />
                        <span>Mudhaf</span>
                    </label>
                </div>
            )}

            {/* OPSI DHAMIR MUSTATIR UNTUK FI'IL */}
            {isFiil && (
                <div className="p-3.5 bg-sky-500/10 border border-sky-500/20 rounded-2xl space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                            <div>
                                <span className="text-xs font-bold text-foreground">
                                    Dhamir Mustatir (Subjek Tersimpan)
                                </span>
                                <p className="text-[10px] text-muted-foreground">
                                    Menambahkan i'rab fa'il / na'ibul fa'il mustatir (contoh: «وَفَاعِلُهُ ضَمِيرٌ مُسْتَتِرٌ...»)
                                </p>
                            </div>
                        </div>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-sky-700 dark:text-sky-300">
                            <input
                                type="checkbox"
                                checked={Boolean(mustatir?.ada)}
                                onChange={(e) => {
                                    handleFieldChange('mustatir', {
                                        ada: e.target.checked,
                                        tipe: mustatir?.tipe || 'fail',
                                        hukum: mustatir?.hukum || (jenis === 'fiil_amr' ? 'wujub' : 'jawaz'),
                                        dhamir: mustatir?.dhamir || (jenis === 'fiil_amr' ? 'أَنْتَ' : 'هُوَ')
                                    });
                                }}
                                className="rounded accent-sky-600"
                            />
                            <span>Aktif</span>
                        </label>
                    </div>

                    {mustatir?.ada && (
                        <div className="space-y-3 pt-2 border-t border-sky-500/20">
                            {/* Pilihan Pelaku: Fa'il vs Na'ibul Fa'il */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Peran Subjek:
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleFieldChange('mustatir', { ...mustatir, tipe: 'fail' })}
                                            className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                                mustatir?.tipe !== 'naibul_fail'
                                                    ? 'bg-card border-sky-600 text-sky-600 dark:text-sky-400 shadow-2xs'
                                                    : 'bg-muted/40 border-border text-muted-foreground'
                                            }`}
                                        >
                                            Fa'il (فَاعِل)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleFieldChange('mustatir', { ...mustatir, tipe: 'naibul_fail' })}
                                            className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                                mustatir?.tipe === 'naibul_fail'
                                                    ? 'bg-card border-sky-600 text-sky-600 dark:text-sky-400 shadow-2xs'
                                                    : 'bg-muted/40 border-border text-muted-foreground'
                                            }`}
                                        >
                                            Na'ibul Fa'il (نَائِب الْفَاعِل)
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Hukum Ketetapan:
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleFieldChange('mustatir', { ...mustatir, hukum: 'jawaz' })}
                                            className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                                mustatir?.hukum !== 'wujub'
                                                    ? 'bg-card border-sky-600 text-sky-600 dark:text-sky-400 shadow-2xs'
                                                    : 'bg-muted/40 border-border text-muted-foreground'
                                            }`}
                                        >
                                            Jawaz (جَوَازًا)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleFieldChange('mustatir', { ...mustatir, hukum: 'wujub' })}
                                            className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                                mustatir?.hukum === 'wujub'
                                                    ? 'bg-card border-sky-600 text-sky-600 dark:text-sky-400 shadow-2xs'
                                                    : 'bg-muted/40 border-border text-muted-foreground'
                                            }`}
                                        >
                                            Wujub (وُجُوبًا)
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Pilihan Cepat Dhamir (Taqdir) */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-muted-foreground block">
                                    Taqdir Kata Ganti (Dhamir):
                                </label>
                                <div className="flex flex-wrap gap-1.5" dir="rtl">
                                    {[
                                        { d: 'هُوَ', hk: 'jawaz' },
                                        { d: 'هِيَ', hk: 'jawaz' },
                                        { d: 'أَنْتَ', hk: 'wujub' },
                                        { d: 'أَنَا', hk: 'wujub' },
                                        { d: 'نَحْنُ', hk: 'wujub' }
                                    ].map((item) => {
                                        const isSel = (mustatir?.dhamir || 'هُوَ') === item.d;
                                        return (
                                            <button
                                                key={item.d}
                                                type="button"
                                                onClick={() => {
                                                    handleFieldChange('mustatir', {
                                                        ...mustatir,
                                                        dhamir: item.d,
                                                        hukum: item.hk
                                                    });
                                                }}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                                    isSel
                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                                                        : 'bg-card border-border text-foreground hover:bg-muted'
                                                }`}
                                            >
                                                «{item.d}» ({item.hk === 'jawaz' ? 'جوازاً' : 'وجوباً'})
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================= */}
            {/* FITUR TAHAP 2: HUBUNGAN TABI' (NA'AT, 'ATHAF, TAUKID, BADAL) */}
            {/* ========================================================= */}
            {isTabiKedudukan && (
                <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Link2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span className="text-xs font-bold text-foreground">
                                Hubungan Tabi' (Mengikuti Kata Matbu')
                            </span>
                        </div>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            <input
                                type="checkbox"
                                checked={tabi.ada}
                                onChange={(e) => {
                                    handleFieldChange('tabi', {
                                        ...tabi,
                                        ada: e.target.checked,
                                        tipe: tabi.tipe || 'naat',
                                        targetText: tabi.targetText || (availableTargetWords[0]?.text || '')
                                    });
                                }}
                                className="rounded accent-indigo-600"
                            />
                            <span>Tautkan ke Matbu'</span>
                        </label>
                    </div>

                    {tabi.ada && (
                        <div className="space-y-3 pt-2 border-t border-indigo-500/20">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Jenis Tabi':
                                    </label>
                                    <select
                                        value={tabi.tipe || 'naat'}
                                        onChange={(e) => handleFieldChange('tabi', { ...tabi, tipe: e.target.value })}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    >
                                        {TABI_TYPES.map(t => (
                                            <option key={t.id} value={t.id}>{t.labelId} ({t.labelAr})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Lafadz Kata yang Diikuti (Matbu'):
                                    </label>
                                    <input
                                        type="text"
                                        dir="rtl"
                                        value={tabi.targetText || ''}
                                        onChange={(e) => handleFieldChange('tabi', { ...tabi, targetText: e.target.value })}
                                        placeholder="Pilih atau ketik matbu'..."
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-arabic font-bold text-foreground text-right focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    />
                                </div>
                            </div>

                            {/* Chips Kata dalam Kalimat untuk Pilihan Cepat */}
                            {availableTargetWords.length > 0 && (
                                <div className="pt-1 flex flex-wrap gap-1.5 items-center" dir="rtl">
                                    <span className="text-[10px] text-muted-foreground ml-1">Pilih cepat matbu':</span>
                                    {availableTargetWords.map((tw, twIdx) => {
                                        const isSelected = tabi.targetText === tw.text;
                                        return (
                                            <button
                                                key={twIdx}
                                                type="button"
                                                onClick={() => {
                                                    const nextTab = { ...tabi, targetText: tw.text };
                                                    const nextAll = { ...pilihan, tabi: nextTab };
                                                    if (tw.pilihan?.status) {
                                                        nextAll.status = tw.pilihan.status;
                                                    }
                                                    onChangePilihan(nextAll);
                                                }}
                                                className={`px-2.5 py-1 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                                    isSelected 
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs' 
                                                        : 'bg-card border-border text-foreground hover:bg-muted'
                                                }`}
                                            >
                                                {tw.text} {tw.pilihan?.status ? `(${tw.pilihan.status})` : ''}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================= */}
            {/* FITUR TAHAP 2: TA'ALLUQ JAR-MAJRUR & ZHARF (SYIBHUL JUMLAH) */}
            {/* ========================================================= */}
            {canHaveTaalluq && (
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Anchor className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <div>
                                <span className="text-xs font-bold text-foreground">
                                    Ta'alluq (Gantungan Syibhul Jumlah)
                                </span>
                                <p className="text-[10px] text-muted-foreground">
                                    Tentukan kemana makna jar-majrur / zharf ini digantungkan
                                </p>
                            </div>
                        </div>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <input
                                type="checkbox"
                                checked={taalluq.ada}
                                onChange={(e) => {
                                    handleFieldChange('taalluq', {
                                        ...taalluq,
                                        ada: e.target.checked,
                                        tipe: taalluq.tipe || 'mutaalliq_bil_fiil',
                                        targetText: taalluq.targetText || (availableTargetWords[0]?.text || '')
                                    });
                                }}
                                className="rounded accent-emerald-600"
                            />
                            <span>Tentukan Ta'alluq</span>
                        </label>
                    </div>

                    {taalluq.ada && (
                        <div className="space-y-3 pt-2 border-t border-emerald-500/20">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Peran / Tujuan Ta'alluq:
                                    </label>
                                    <select
                                        value={taalluq.tipe || 'mutaalliq_bil_fiil'}
                                        onChange={(e) => handleFieldChange('taalluq', { ...taalluq, tipe: e.target.value })}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                    >
                                        {TAALLUQ_TYPES.map(tt => (
                                            <option key={tt.id} value={tt.id}>{tt.labelId}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[11px] font-bold text-muted-foreground block">
                                        Kata yang Dituju:
                                    </label>
                                    <input
                                        type="text"
                                        dir="rtl"
                                        value={taalluq.targetText || ''}
                                        onChange={(e) => handleFieldChange('taalluq', { ...taalluq, targetText: e.target.value })}
                                        placeholder="Ketik kata yang dituju..."
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-arabic font-bold text-foreground text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                </div>
                            </div>

                            {/* Chips Kata dalam Kalimat & Preset untuk Ta'alluq */}
                            <div className="pt-1 flex flex-wrap gap-1.5 items-center" dir="rtl">
                                <span className="text-[10px] text-muted-foreground ml-1">Pilih cepat:</span>
                                {availableTargetWords.map((tw, twIdx) => {
                                    const isSelected = taalluq.targetText === tw.text;
                                    return (
                                        <button
                                            key={twIdx}
                                            type="button"
                                            onClick={() => handleFieldChange('taalluq', { ...taalluq, targetText: tw.text })}
                                            className={`px-2.5 py-1 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                                isSelected 
                                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' 
                                                    : 'bg-card border-border text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {tw.text}
                                        </button>
                                    );
                                })}
                                {['مَحْذُوفٍ', 'الْفِعْلِ'].map((presetTarget, pIdx) => {
                                    const isSelected = taalluq.targetText === presetTarget;
                                    return (
                                        <button
                                            key={`pt_${pIdx}`}
                                            type="button"
                                            onClick={() => handleFieldChange('taalluq', { ...taalluq, targetText: presetTarget })}
                                            className={`px-2.5 py-1 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                                isSelected 
                                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' 
                                                    : 'bg-muted/40 border-dashed border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {presetTarget}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ErabWizardForm;
