import React, { useState, useEffect } from 'react';
import { 
    X, 
    Sparkles, 
    Check, 
    Copy, 
    ExternalLink, 
    Settings2, 
    HelpCircle,
    Info,
    ChevronDown,
    ChevronUp,
    Scissors,
    Split,
    Plus
} from 'lucide-react';
import ErabWizardForm from '../erab/ErabWizardForm';
import WujuhTabsHeader from '../erab/WujuhTabsHeader';
import ProfileManagerModal from '../erab/ProfileManagerModal';
import { resolveIrab, resolveSegmentedWord, formatMultiWujuhArab } from '../../lib/erab/engine';
import { getActiveProfile, getErabProfiles, setActiveProfileId } from '../../lib/erab/profileManager';
import { getSuggestionFromLogat, getLogatFromErab, extractGrammarTaxonomy } from '../../lib/erab/rules/logatMapping';
import { suggestSegmentation } from '../../lib/erab/segmenter';
import { getPrimaryPilihan } from '../../lib/erab/wizardHelpers';

const ErabComposerModal = ({
    isOpen,
    onClose,
    word,
    availableTargetWords = [],
    onApply
}) => {
    const [profiles, setProfiles] = useState(getErabProfiles);
    const [activeProfile, setActiveProfile] = useState(getActiveProfile);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [showJejak, setShowJejak] = useState(false);
    const [copied, setCopied] = useState(false);

    // Wujuh State (Tahap 4)
    const [wujuh, setWujuh] = useState([
        {
            id: 'wajh_1',
            label: 'الْوَجْهُ الْأَوَّلُ',
            catatan: '',
            pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'mubtada',
                status: 'rafa',
                kategori: 'mufrad'
            },
            isSegmented: false,
            segments: []
        }
    ]);
    const [activeWajhIndex, setActiveWajhIndex] = useState(0);
    const [includeAllWujuhInIrab, setIncludeAllWujuhInIrab] = useState(false);
    const [activeSegmentIndex, setActiveSegmentIndex] = useState(0);
    const [autoApplyLogat, setAutoApplyLogat] = useState(true);

    const rawArab = (word?.berharakat || word?.gundul || '').trim();
    const suggestion = getSuggestionFromLogat(word?.simbol_logat || word?.simbolLogat, word);

    const currentWajh = wujuh[activeWajhIndex] || wujuh[0] || {};
    const isSegmented = Boolean(currentWajh.isSegmented);
    const segments = currentWajh.segments || [];
    const pilihan = currentWajh.pilihan || {
        jenis: 'isim_murab',
        kedudukan: 'mubtada',
        status: 'rafa',
        kategori: 'mufrad'
    };

    // Hitung simbol logat kandidat secara reaktif dari pilihan kedudukan aktif (atau segmen utama bila bersegmen)
    const primaryPilihan = React.useMemo(() => getPrimaryPilihan(currentWajh), [currentWajh]);
    const suggestedLogat = React.useMemo(() => {
        return getLogatFromErab(primaryPilihan);
    }, [primaryPilihan]);

    const suggestedSegs = (!isSegmented && rawArab) ? suggestSegmentation(rawArab) : null;

    // Reset / Muat state setiap kali modal dibuka atau kata berubah
    useEffect(() => {
        if (!isOpen) return;

        setProfiles(getErabProfiles());
        const currentProf = getActiveProfile();
        setActiveProfile(currentProf);

        const erabData = word?.erab_data;
        if (erabData && typeof erabData === 'object') {
            if (Array.isArray(erabData.wujuh) && erabData.wujuh.length > 0) {
                setWujuh(erabData.wujuh);
                setActiveWajhIndex(erabData.activeWajhIndex || 0);
                setIncludeAllWujuhInIrab(Boolean(erabData.includeAllWujuhInIrab));
            } else if (erabData.isSegmented && Array.isArray(erabData.segments)) {
                setWujuh([{
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: {},
                    isSegmented: true,
                    segments: erabData.segments
                }]);
                setActiveWajhIndex(0);
                setIncludeAllWujuhInIrab(false);
            } else {
                setWujuh([{
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: erabData,
                    isSegmented: false,
                    segments: []
                }]);
                setActiveWajhIndex(0);
                setIncludeAllWujuhInIrab(false);
            }
        } else if (suggestion) {
            setWujuh([{
                id: 'wajh_1',
                label: 'الْوَجْهُ الْأَوَّلُ',
                catatan: `مِنْ رَمْزِ ${suggestion.simbol}`,
                pilihan: {
                    jenis: suggestion.jenisId || 'isim_murab',
                    kedudukan: suggestion.kedudukanId || 'mubtada',
                    status: suggestion.statusId || 'rafa',
                    kategori: 'mufrad'
                },
                isSegmented: false,
                segments: []
            }]);
            setActiveWajhIndex(0);
            setIncludeAllWujuhInIrab(false);
        } else {
            setWujuh([{
                id: 'wajh_1',
                label: 'الْوَجْهُ الْأَوَّلُ',
                catatan: '',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'mubtada',
                    status: 'rafa',
                    kategori: 'mufrad'
                },
                isSegmented: false,
                segments: []
            }]);
            setActiveWajhIndex(0);
            setIncludeAllWujuhInIrab(false);
        }
        setActiveSegmentIndex(0);
    }, [isOpen, word]);

    // Gabungan kata target: surrounding words dari naskah + segmen lain dari kata ini jika di-segment
    const combinedTargetWords = React.useMemo(() => {
        const list = [];
        if (isSegmented && Array.isArray(segments)) {
            segments.forEach((seg, sIdx) => {
                if (sIdx !== activeSegmentIndex && seg.text?.trim()) {
                    list.push({ text: seg.text.trim(), pilihan: seg.pilihan });
                }
            });
        }
        if (Array.isArray(availableTargetWords)) {
            availableTargetWords.forEach(w => {
                const txt = typeof w === 'string' ? w : w?.text;
                if (txt && !list.some(l => l.text === txt.trim())) {
                    list.push({ text: txt.trim(), pilihan: w?.pilihan });
                }
            });
        }
        return list;
    }, [isSegmented, segments, activeSegmentIndex, availableTargetWords]);

    if (!isOpen) return null;

    // Evaluasi seluruh wajah secara real-time
    const wujuhResults = wujuh.map(w => {
        if (w.isSegmented && Array.isArray(w.segments) && w.segments.length > 0) {
            return {
                id: w.id,
                label: w.label,
                catatan: w.catatan,
                ...resolveSegmentedWord(w.segments, rawArab, activeProfile)
            };
        } else {
            return {
                id: w.id,
                label: w.label,
                catatan: w.catatan,
                ...resolveIrab(w.pilihan || {}, rawArab, activeProfile)
            };
        }
    });

    const activeResult = wujuhResults[activeWajhIndex] || wujuhResults[0] || { arabText: '', indoText: '', jejak: [] };
    const finalArabText = (wujuh.length > 1 && includeAllWujuhInIrab)
        ? formatMultiWujuhArab(wujuhResults, rawArab)
        : activeResult.arabText;

    const handleApply = () => {
        const activePrimary = getPrimaryPilihan(currentWajh);
        // Ekstrak taksonomi gramatikal (grammar_type, irab_status, irab_role)
        const taxonomy = extractGrammarTaxonomy({
            wujuh,
            activeWajhIndex,
            pilihan: activePrimary,
            ...activePrimary
        });

        // Simpan data i'rab lengkap
        const dataToSave = {
            wujuh,
            activeWajhIndex,
            includeAllWujuhInIrab,
            isSegmented,
            segments: isSegmented ? segments : null,
            taxonomy,
            ...activePrimary
        };

        // Simbol logat yang diaplikasikan jika autoApplyLogat aktif
        const appliedLogat = (autoApplyLogat && suggestedLogat)
            ? [{ symbol: suggestedLogat.symbol, position: suggestedLogat.position }]
            : null;

        onApply(finalArabText, dataToSave, appliedLogat, taxonomy);
        onClose();
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(finalArabText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleProfileChange = (newProfile) => {
        setActiveProfile(newProfile);
        setProfiles(getErabProfiles());
    };

    // Wujuh handlers (Tahap 4)
    const handleAddWajh = () => {
        const nextNum = wujuh.length + 1;
        const newW = {
            id: `wajh_${Date.now()}`,
            label: nextNum === 2 ? 'الْوَجْهُ الثَّانِي' : `الْوَجْهُ ${nextNum}`,
            catatan: '',
            pilihan: { ...pilihan },
            isSegmented,
            segments: isSegmented ? [...segments] : []
        };
        const updated = [...wujuh, newW];
        setWujuh(updated);
        setActiveWajhIndex(updated.length - 1);
    };

    const handleRemoveWajh = (removeIdx) => {
        if (wujuh.length <= 1) return;
        const updated = wujuh.filter((_, i) => i !== removeIdx);
        setWujuh(updated);
        setActiveWajhIndex(Math.max(0, removeIdx - 1));
    };

    const handleUpdateActiveWajhNote = (catatan) => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = { ...next[activeWajhIndex], catatan };
            }
            return next;
        });
    };

    const handleSetPrimaryWajh = (targetIdx) => {
        if (targetIdx === 0) return;
        setWujuh(prev => {
            const next = [...prev];
            const item = next.splice(targetIdx, 1)[0];
            next.unshift(item);
            return next;
        });
        setActiveWajhIndex(0);
    };

    const handleApplyPresetWujuh = (preset) => {
        if (!preset.wujuh || preset.wujuh.length === 0) return;
        setWujuh(preset.wujuh.map(w => ({
            ...w,
            isSegmented: false,
            segments: []
        })));
        setActiveWajhIndex(0);
    };

    // Handler segmentasi untuk wajah yang aktif
    const handleApplySuggestedSegmentation = () => {
        if (!suggestedSegs) return;
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    isSegmented: true,
                    segments: suggestedSegs
                };
            }
            return next;
        });
        setActiveSegmentIndex(0);
    };

    const handleStartManualSegmentation = () => {
        const half = Math.floor(rawArab.length / 2);
        const seg1Text = rawArab ? rawArab.substring(0, half) : 'الجزء الأول';
        const seg2Text = rawArab ? rawArab.substring(half) : 'الجزء الثاني';

        const initialSegs = [
            { id: 'seg_1', text: seg1Text, pilihan: { ...pilihan } },
            { id: 'seg_2', text: seg2Text, pilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'dhamm', kedudukan: 'fail', status: 'rafa' } }
        ];
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    isSegmented: true,
                    segments: initialSegs
                };
            }
            return next;
        });
        setActiveSegmentIndex(0);
    };

    const handleCancelSegmentation = () => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    isSegmented: false,
                    segments: []
                };
            }
            return next;
        });
        setActiveSegmentIndex(0);
    };

    const handleAddSegment = () => {
        const newSeg = {
            id: `seg_${Date.now()}`,
            text: `جزء_${segments.length + 1}`,
            pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada', status: 'rafa', kategori: 'mufrad' }
        };
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                const currentSegs = next[activeWajhIndex].segments || [];
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    segments: [...currentSegs, newSeg]
                };
            }
            return next;
        });
        setActiveSegmentIndex(segments.length);
    };

    const handleRemoveSegment = (idx) => {
        if (segments.length <= 1) {
            handleCancelSegmentation();
            return;
        }
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    segments: (next[activeWajhIndex].segments || []).filter((_, i) => i !== idx)
                };
            }
            return next;
        });
        setActiveSegmentIndex(Math.max(0, idx - 1));
    };

    const handleUpdateActiveSegmentPilihan = (nextPilihan) => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                if (isSegmented) {
                    const currentSegs = [...(next[activeWajhIndex].segments || [])];
                    if (currentSegs[activeSegmentIndex]) {
                        currentSegs[activeSegmentIndex] = {
                            ...currentSegs[activeSegmentIndex],
                            pilihan: nextPilihan
                        };
                    }
                    next[activeWajhIndex] = {
                        ...next[activeWajhIndex],
                        segments: currentSegs
                    };
                } else {
                    next[activeWajhIndex] = {
                        ...next[activeWajhIndex],
                        pilihan: nextPilihan
                    };
                }
            }
            return next;
        });
    };

    const handleUpdateActiveSegmentText = (newText) => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex] && isSegmented) {
                const currentSegs = [...(next[activeWajhIndex].segments || [])];
                if (currentSegs[activeSegmentIndex]) {
                    currentSegs[activeSegmentIndex] = {
                        ...currentSegs[activeSegmentIndex],
                        text: newText
                    };
                }
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    segments: currentSegs
                };
            }
            return next;
        });
    };

    const currentWizardPilihan = isSegmented 
        ? (segments[activeSegmentIndex]?.pilihan || {}) 
        : pilihan;

    const currentWizardWord = isSegmented
        ? (segments[activeSegmentIndex]?.text || '')
        : rawArab;

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="erab-composer-title"
        >
            <div className="bg-card text-card-foreground border border-border rounded-3xl max-w-5xl w-full h-[92vh] max-h-[820px] shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 sm:p-5 border-b border-border bg-muted/20 shrink-0 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 id="erab-composer-title" className="text-base font-bold text-foreground">Penyusun I'rab Interaktif</h3>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                    Studio Kata
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Susun penjelasan i'rab baku otomatis (tunggal atau multi-segmen klitik)
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Selector Profil Gaya */}
                        <div className="flex items-center gap-1.5 bg-muted/50 border border-border rounded-xl px-2.5 py-1">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">Gaya:</span>
                            <select
                                value={activeProfile.id}
                                onChange={(e) => {
                                    const nextId = e.target.value;
                                    setActiveProfileId(nextId);
                                    const prof = profiles.find(p => p.id === nextId) || profiles[0];
                                    setActiveProfile(prof);
                                }}
                                className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
                            >
                                {profiles.map(p => (
                                    <option key={p.id} value={p.id} className="bg-card text-foreground">
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => setIsProfileModalOpen(true)}
                                className="p-1 hover:text-primary transition cursor-pointer"
                                title="Kelola Profil Gaya"
                            >
                                <Settings2 className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Body: Form Wizard & Live Result (Responsive Split Grid) */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Kolom Kiri: Konfigurasi Wizard, Segmen, Wujuh */}
                        <div className="lg:col-span-7 space-y-4">
                            {/* Hero Preview Kata */}
                            <div className="p-4 bg-gradient-to-r from-emerald-500/10 via-primary/5 to-muted/20 border border-emerald-500/20 rounded-2xl flex items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                        Kata yang Dianalisis
                                    </span>
                                    <div className="text-xs text-muted-foreground">
                                        {word?.terjemahan?.indonesia || word?.terjemahan || '(Tanpa terjemah)'}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    {!isSegmented ? (
                                        <button
                                            type="button"
                                            onClick={handleStartManualSegmentation}
                                            className="px-2.5 py-1 rounded-xl border border-border bg-card/80 hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1 cursor-pointer"
                                            title="Pecah kata menjadi unit segmen terpisah (misal fiil + dhamir)"
                                        >
                                            <Split className="w-3.5 h-3.5" />
                                            <span>Pecah Segmen</span>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleCancelSegmentation}
                                            className="px-2.5 py-1 rounded-xl border border-destructive/30 hover:bg-destructive/10 text-xs font-bold text-destructive transition cursor-pointer"
                                        >
                                            Satukan Kembali
                                        </button>
                                    )}

                                    <span className="font-arabic text-3xl font-bold text-emerald-700 dark:text-emerald-300 select-all" dir="rtl" lang="ar">
                                        {rawArab || '...'}
                                    </span>
                                </div>
                            </div>

                            {/* TAB PENGELOLA WAJAH I'RAB (TAHAP 4) */}
                            <WujuhTabsHeader
                                wujuh={wujuh}
                                activeWajhIndex={activeWajhIndex}
                                onSelectWajh={setActiveWajhIndex}
                                onAddWajh={handleAddWajh}
                                onRemoveWajh={handleRemoveWajh}
                                onUpdateActiveWajhNote={handleUpdateActiveWajhNote}
                                onSetPrimaryWajh={handleSetPrimaryWajh}
                                onApplyPresetWujuh={handleApplyPresetWujuh}
                            />

                            {/* Banner Saran Klitik jika terdeteksi */}
                            {suggestedSegs && (
                                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between gap-3 animate-in fade-in">
                                    <div className="flex items-center gap-2">
                                        <Scissors className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                        <div className="text-xs">
                                            <span className="font-bold text-foreground">Terdeteksi Klitik: </span>
                                            <span className="text-muted-foreground">
                                                «{suggestedSegs[0].text}» + «{suggestedSegs[1].text}»
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleApplySuggestedSegmentation}
                                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
                                    >
                                        Pecah Otomatis
                                    </button>
                                </div>
                            )}

                            {/* Tab Segmen jika mode segmentasi aktif */}
                            {isSegmented && (
                                <div className="p-3 bg-muted/20 border border-border rounded-2xl space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                            Unit Segmen ({segments.length}):
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleAddSegment}
                                            className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                        >
                                            <Plus className="w-3 h-3" />
                                            <span>Tambah Segmen</span>
                                        </button>
                                    </div>

                                    <div className="flex flex-wrap gap-2 items-center">
                                        {segments.map((seg, sIdx) => {
                                            const isSel = sIdx === activeSegmentIndex;
                                            return (
                                                <div
                                                    key={seg.id || sIdx}
                                                    className={`flex items-center rounded-xl border overflow-hidden transition-all ${
                                                        isSel 
                                                            ? 'bg-primary text-primary-foreground border-primary shadow-xs ring-2 ring-primary/20' 
                                                            : 'bg-card border-border text-foreground hover:bg-muted'
                                                    }`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => setActiveSegmentIndex(sIdx)}
                                                        className="px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <span className="font-arabic text-base" dir="rtl" lang="ar">{seg.text || `#${sIdx + 1}`}</span>
                                                        <span className="text-[10px] opacity-75 font-sans">Unit {sIdx + 1}</span>
                                                    </button>
                                                    {segments.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveSegment(sIdx)}
                                                            className="px-1.5 py-1.5 hover:bg-destructive/20 hover:text-destructive transition cursor-pointer text-muted-foreground"
                                                            title="Hapus segmen ini"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Edit Teks Potongan Segmen Aktif */}
                                    {segments[activeSegmentIndex] && (
                                        <div className="pt-2 border-t border-border/40 flex items-center gap-2">
                                            <label className="text-[11px] font-bold text-muted-foreground shrink-0">
                                                Lafadz Unit #{activeSegmentIndex + 1}:
                                            </label>
                                            <input
                                                type="text"
                                                dir="rtl"
                                                lang="ar"
                                                value={segments[activeSegmentIndex].text || ''}
                                                onChange={(e) => handleUpdateActiveSegmentText(e.target.value)}
                                                className="px-3 py-1 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground text-right w-44 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Form Wizard Kaidah */}
                            <ErabWizardForm
                                currentWord={currentWizardWord}
                                pilihan={currentWizardPilihan}
                                onChangePilihan={handleUpdateActiveSegmentPilihan}
                                suggestion={!isSegmented ? suggestion : null}
                                availableTargetWords={combinedTargetWords}
                            />
                        </div>

                        {/* Kolom Kanan: Live Preview Sticky Selalu Terlihat */}
                        <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-4">
                            <div className="p-4 bg-card border-2 border-emerald-500/30 rounded-2xl space-y-3 shadow-xs">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        <span>
                                            {wujuh.length > 1 && includeAllWujuhInIrab
                                                ? `Hasil I'rab Gabungan (${wujuh.length} Wajah):`
                                                : isSegmented
                                                    ? `Hasil I'rab Segmen (Wajah #${activeWajhIndex + 1}):`
                                                    : `Hasil Shighat Arab Baku (Wajah #${activeWajhIndex + 1}):`}
                                        </span>
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleCopy}
                                            className="text-[11px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer transition"
                                        >
                                            <Copy className="w-3 h-3" />
                                            <span>{copied ? 'Tersalin!' : 'Salin'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowJejak(prev => !prev)}
                                            className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                        >
                                            <Info className="w-3 h-3" />
                                            <span>{showJejak ? 'Tutup Jejak' : 'Kenapa begini?'}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Opsi gabungkan semua wajah ke output i'rab */}
                                {wujuh.length > 1 && (
                                    <div className="p-2.5 bg-muted/40 border border-border rounded-xl flex flex-col gap-1.5">
                                        <label className="text-xs font-semibold text-foreground flex items-center gap-2 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={includeAllWujuhInIrab}
                                                onChange={(e) => setIncludeAllWujuhInIrab(e.target.checked)}
                                                className="rounded accent-emerald-600"
                                            />
                                            <span>Sertakan seluruh ({wujuh.length}) wajah alternatif</span>
                                        </label>
                                        <span className="text-[10px] text-muted-foreground">
                                            {includeAllWujuhInIrab ? '✓ Menggabungkan semua wajah' : `Hanya simpan Wajah #${activeWajhIndex + 1}`}
                                        </span>
                                    </div>
                                )}

                                {/* Teks Arab Utama (yang akan disimpan ke word.irab) */}
                                <div className="p-3 bg-muted/30 border border-border rounded-xl text-right" dir="rtl">
                                    <p className="font-arabic text-xl font-bold text-foreground leading-loose selection:bg-emerald-500/20 whitespace-pre-line" lang="ar">
                                        {finalArabText}
                                    </p>
                                </div>

                                {/* Keterangan Bahasa Indonesia */}
                                <div className="text-xs text-muted-foreground leading-relaxed pt-1">
                                    <strong className="text-foreground">Makna Nahwu: </strong>
                                    {activeResult.indoText}
                                </div>

                                {/* Jejak Alasan Kaidah */}
                                {showJejak && (
                                    <div className="mt-3 pt-3 border-t border-border/60 space-y-2 animate-in fade-in">
                                        <span className="text-[11px] font-bold text-foreground uppercase tracking-wider block">
                                            Jejak Penurunan Kaidah (Traceability):
                                        </span>
                                        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                                            {(activeResult?.jejak || []).map((step, idx) => (
                                                <div key={idx} className="p-2 rounded-xl bg-muted/40 border border-border/70 text-xs space-y-0.5">
                                                    <div className="flex items-center justify-between font-bold">
                                                        <span className="text-primary">{step.tahap}</span>
                                                        <span className="font-arabic font-bold text-foreground" dir="rtl" lang="ar">{step.ar}</span>
                                                    </div>
                                                    <p className="text-[11px] text-muted-foreground">{step.keterangan}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 sm:p-5 border-t border-border bg-muted/20 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-col gap-1.5 text-[11px] text-muted-foreground">
                        <div>
                            {isSegmented 
                                ? `${segments.length} unit segmen akan disatukan ke dalam satu shighat i'rab Arab baku.`
                                : 'Teks yang tersimpan hanya teks Arab baku sesuai format Kutub App.'}
                        </div>
                        {suggestedLogat && (
                            <label className="inline-flex items-center gap-2 cursor-pointer text-foreground font-medium select-none pt-0.5">
                                <input
                                    type="checkbox"
                                    checked={autoApplyLogat}
                                    onChange={(e) => setAutoApplyLogat(e.target.checked)}
                                    className="w-4 h-4 rounded text-primary focus:ring-primary/20 cursor-pointer"
                                />
                                <span>Simbol Logat Otomatis:</span>
                                <span className="font-arabic font-bold text-primary px-2 py-0.5 bg-primary/10 rounded-lg border border-primary/20 text-xs inline-flex items-center gap-1">
                                    <span>{suggestedLogat.symbol}</span>
                                    <span className="text-[10px] font-sans font-normal text-muted-foreground">({suggestedLogat.position})</span>
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">
                                    &#123;{suggestedLogat.symbol}:{suggestedLogat.shorthand}&#125;
                                </span>
                            </label>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 border border-border rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={handleApply}
                            className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-98"
                        >
                            <Check className="w-4 h-4" />
                            <span>Gunakan I'rab Ini (Simpan ke Kata)</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal Profil Manager */}
            <ProfileManagerModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
                activeProfile={activeProfile}
                onProfileChange={handleProfileChange}
                onProfilesChanged={() => setProfiles(getErabProfiles())}
            />
        </div>
    );
};

export default ErabComposerModal;
