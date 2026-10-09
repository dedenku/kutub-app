import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
    ScrollText, 
    Sparkles, 
    ArrowLeft, 
    Settings2, 
    Copy, 
    Check, 
    BookOpen, 
    RotateCcw, 
    Layers, 
    Info, 
    ChevronRight,
    CheckCircle2,
    SlidersHorizontal,
    FileText,
    Wand2,
    X,
    Scissors,
    Plus,
    Split
} from 'lucide-react';
import ErabWizardForm from '../../components/erab/ErabWizardForm';
import WujuhTabsHeader from '../../components/erab/WujuhTabsHeader';
import JumlahComposerSection from '../../components/erab/JumlahComposerSection';
import ProfileManagerModal from '../../components/erab/ProfileManagerModal';
import { resolveIrab, resolveSegmentedWord, resolveJumlahIrab, formatMultiWujuhArab } from '../../lib/erab/engine';
import { getActiveProfile, getErabProfiles, setActiveProfileId } from '../../lib/erab/profileManager';
import { CONTOH_KALIMAT_LATIHAN } from '../../lib/erab/rules/grammaticalData';
import { suggestSegmentation } from '../../lib/erab/segmenter';

/**
 * Daftar Preset Cepat Kaidah Nahwu
 */
const PRESET_KAIDAH_CEPAT = [
    {
        label: 'Mubtada Mufrad',
        pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada', status: 'rafa', kategori: 'mufrad' }
    },
    {
        label: 'Fa\'il Mutsanna',
        pilihan: { jenis: 'isim_murab', kedudukan: 'fail', status: 'rafa', kategori: 'mutsanna' }
    },
    {
        label: 'Maf\'ul Bih Jamak Mudzakkar',
        pilihan: { jenis: 'isim_murab', kedudukan: 'maful_bih', status: 'nashab', kategori: 'jamak_mudzakkar_salim' }
    },
    {
        label: 'Mudhaf Ilaih Asma\'ul Khamsah',
        pilihan: { jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', status: 'jar', kategori: 'asmaul_khamsah' }
    },
    {
        label: 'Dhamir Muttashil (Fa\'il)',
        pilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'dhamm', kedudukan: 'fail', status: 'rafa' }
    },
    {
        label: 'Fi\'il Madhi Mabni Fath',
        pilihan: { jenis: 'fiil_madhi', bina: 'fath' }
    },
    {
        label: 'Fi\'il Mudhari\' Marfu\'',
        pilihan: { jenis: 'fiil_mudhari_murab', status: 'rafa', kategori: 'shahih_akhir' }
    },
    {
        label: 'Huruf Jar',
        pilihan: { jenis: 'harf', subJenis: 'harf_jar', bina: 'sukun' }
    }
];

function tokenizeSentence(text) {
    if (!text) return [];
    return text
        .trim()
        .split(/\s+/)
        .map((t, idx) => ({
            id: `tok_${idx}`,
            text: t.trim(),
            pilihan: null,
            wujuh: [
                {
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada', status: 'rafa', kategori: 'mufrad' },
                    isSegmented: false,
                    segments: []
                }
            ],
            activeWajhIndex: 0,
            includeAllWujuhInIrab: false,
            isSegmented: false,
            segments: null,
            hasilAr: '',
            hasilId: ''
        }))
        .filter(t => t.text.length > 0);
}

const ErabPage = () => {
    const [profiles, setProfiles] = useState(getErabProfiles);
    const [activeProfile, setActiveProfile] = useState(getActiveProfile);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

    // Mode Kerja: 'mandiri' (Tanpa teks kalimat) vs 'kalimat' (Analisis kalimat utuh)
    const [composerMode, setComposerMode] = useState('mandiri');

    // State Mode Mandiri: Kata Opsional (bisa dikosongkan total!)
    const [standaloneWord, setStandaloneWord] = useState('');
    const [includeWordPrefix, setIncludeWordPrefix] = useState(true);

    // State Wujuh al-I'rab (Tahap 4)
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

    // State Mode Kalimat Teks
    const [sentenceInput, setSentenceInput] = useState('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ');
    const [tokens, setTokens] = useState(() => tokenizeSentence('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ'));
    const [selectedTokenIndex, setSelectedTokenIndex] = useState(0);
    const [jumlahList, setJumlahList] = useState([]);

    const [copiedActive, setCopiedActive] = useState(false);
    const [copiedAll, setCopiedAll] = useState(false);
    const [showJejak, setShowJejak] = useState(true);

    // Kata aktif yang dievaluasi
    const activeWordText = composerMode === 'mandiri' 
        ? standaloneWord.trim() 
        : (tokens[selectedTokenIndex]?.text || '');

    const currentWajh = wujuh[activeWajhIndex] || wujuh[0] || {};
    const isSegmented = Boolean(currentWajh.isSegmented);
    const segments = currentWajh.segments || [];
    const pilihanKaidah = currentWajh.pilihan || {
        jenis: 'isim_murab',
        kedudukan: 'mubtada',
        status: 'rafa',
        kategori: 'mufrad'
    };

    // Cek apakah ada usulan segmentasi klitik otomatis untuk kata aktif
    const suggestedSegs = (!isSegmented && activeWordText) ? suggestSegmentation(activeWordText) : null;

    // Evaluasi seluruh wajah secara real-time (Tahap 4)
    const wujuhResults = wujuh.map(w => {
        if (w.isSegmented && Array.isArray(w.segments) && w.segments.length > 0) {
            return {
                id: w.id,
                label: w.label,
                catatan: w.catatan,
                ...resolveSegmentedWord(w.segments, activeWordText, activeProfile)
            };
        } else {
            return {
                id: w.id,
                label: w.label,
                catatan: w.catatan,
                ...resolveIrab(w.pilihan || {}, activeWordText, activeProfile)
            };
        }
    });

    const evaluation = wujuhResults[activeWajhIndex] || wujuhResults[0] || { arabText: '', indoText: '', jejak: [] };

    // Format akhir teks i'rab: bisa langsung penjelasan atau diawali [Kata]:
    const rawArabText = (wujuh.length > 1 && includeAllWujuhInIrab)
        ? formatMultiWujuhArab(wujuhResults, activeWordText)
        : evaluation.arabText;

    const finalArabDisplay = (activeWordText && includeWordPrefix && !isSegmented && !(wujuh.length > 1 && includeAllWujuhInIrab))
        ? `${activeWordText}: ${rawArabText}`
        : rawArabText;

    // Aktifkan segmentasi otomatis dari saran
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

    // Aktifkan segmentasi manual (misal potong jadi 2)
    const handleStartManualSegmentation = () => {
        const half = Math.floor(activeWordText.length / 2);
        const seg1Text = activeWordText ? activeWordText.substring(0, half) : 'الجزء الأول';
        const seg2Text = activeWordText ? activeWordText.substring(half) : 'الجزء الثاني';

        const initialSegs = [
            {
                id: 'seg_1',
                text: seg1Text,
                pilihan: { ...pilihanKaidah }
            },
            {
                id: 'seg_2',
                text: seg2Text,
                pilihan: {
                    jenis: 'isim_mabni',
                    subJenis: 'dhamir_muttashil',
                    bina: 'dhamm',
                    kedudukan: 'fail',
                    status: 'rafa'
                }
            }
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

    // Tambah segmen baru
    const handleAddSegment = () => {
        const newSeg = {
            id: `seg_${Date.now()}`,
            text: `جزء_${segments.length + 1}`,
            pilihan: {
                jenis: 'isim_murab',
                kedudukan: 'mubtada',
                status: 'rafa',
                kategori: 'mufrad'
            }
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

    // Hapus satu segmen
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

    // Batalkan segmentasi (kembali ke kata tunggal)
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

    // Update pilihan kaidah untuk segmen yang aktif
    const handleUpdateActiveSegmentPilihan = (nextPilihan) => {
        setWujuh(prev => {
            const next = [...prev];
            const target = next[activeWajhIndex] || next[0];
            if (!target) return prev;
            if (target.isSegmented && Array.isArray(target.segments)) {
                const nextSegs = [...target.segments];
                if (nextSegs[activeSegmentIndex]) {
                    nextSegs[activeSegmentIndex] = {
                        ...nextSegs[activeSegmentIndex],
                        pilihan: nextPilihan
                    };
                }
                next[activeWajhIndex] = { ...target, segments: nextSegs };
            } else {
                next[activeWajhIndex] = { ...target, pilihan: nextPilihan };
            }
            return next;
        });
    };

    // Update teks segmen aktif
    const handleUpdateActiveSegmentText = (newText) => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex] && next[activeWajhIndex].segments) {
                const nextSegs = [...next[activeWajhIndex].segments];
                if (nextSegs[activeSegmentIndex]) {
                    nextSegs[activeSegmentIndex] = {
                        ...nextSegs[activeSegmentIndex],
                        text: newText
                    };
                }
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    segments: nextSegs
                };
            }
            return next;
        });
    };

    // Wujuh handlers (Tahap 4)
    const handleAddWajh = () => {
        const nextNum = wujuh.length + 1;
        const newW = {
            id: `wajh_${Date.now()}`,
            label: nextNum === 2 ? 'الْوَجْهُ الثَّانِي' : `الْوَجْهُ ${nextNum}`,
            catatan: '',
            pilihan: { ...(currentWajh.pilihan || pilihanKaidah) },
            isSegmented,
            segments: isSegmented ? [...segments] : []
        };
        setWujuh(prev => [...prev, newW]);
        setActiveWajhIndex(wujuh.length);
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

    // Sinkronisasi saat input kalimat diubah (mempertahankan i'rab yang sudah ada jika kata cocok)
    const handleUpdateSentence = (newSentence) => {
        setSentenceInput(newSentence);
        const rawNewTokens = tokenizeSentence(newSentence);
        const mergedTokens = rawNewTokens.map((nt, idx) => {
            const existing = tokens.find(t => t.text === nt.text) || tokens[idx];
            if (existing && existing.text === nt.text && (existing.hasilAr || existing.wujuh?.length > 1 || existing.isSegmented)) {
                return {
                    ...nt,
                    wujuh: existing.wujuh,
                    activeWajhIndex: existing.activeWajhIndex,
                    includeAllWujuhInIrab: existing.includeAllWujuhInIrab,
                    isSegmented: existing.isSegmented,
                    segments: existing.segments,
                    pilihan: existing.pilihan,
                    hasilAr: existing.hasilAr,
                    hasilId: existing.hasilId
                };
            }
            return nt;
        });

        setTokens(mergedTokens);
        setSelectedTokenIndex(0);
        if (mergedTokens[0]?.wujuh) {
            setWujuh(mergedTokens[0].wujuh);
            setActiveWajhIndex(mergedTokens[0].activeWajhIndex || 0);
            setIncludeAllWujuhInIrab(Boolean(mergedTokens[0].includeAllWujuhInIrab));
        } else {
            setWujuh([{
                id: 'wajh_1',
                label: 'الْوَجْهُ الْأَوَّلُ',
                catatan: '',
                pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada', status: 'rafa', kategori: 'mufrad' },
                isSegmented: false,
                segments: []
            }]);
            setActiveWajhIndex(0);
            setIncludeAllWujuhInIrab(false);
        }
        setActiveSegmentIndex(0);
    };

    // Muat contoh kalimat
    const handleLoadSampleSentence = (sample) => {
        setSentenceInput(sample.teks);
        const newTokens = sample.kataContoh.map((c, idx) => {
            const resolved = resolveIrab(c, c.teks, activeProfile);
            const tokWujuh = Array.isArray(c.wujuh) ? c.wujuh : [
                {
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: c,
                    isSegmented: false,
                    segments: []
                }
            ];
            return {
                id: `tok_${idx}`,
                text: c.teks,
                pilihan: c,
                wujuh: tokWujuh,
                activeWajhIndex: 0,
                includeAllWujuhInIrab: Boolean(c.includeAllWujuhInIrab),
                isSegmented: false,
                segments: null,
                hasilAr: resolved.arabText,
                hasilId: resolved.indoText
            };
        });
        setTokens(newTokens);
        setSelectedTokenIndex(0);
        if (newTokens[0]?.wujuh) {
            setWujuh(newTokens[0].wujuh);
        } else if (sample.kataContoh[0]) {
            setWujuh([{
                id: 'wajh_1',
                label: 'الْوَجْهُ الْأَوَّلُ',
                catatan: '',
                pilihan: sample.kataContoh[0],
                isSegmented: false,
                segments: []
            }]);
        }
        setActiveWajhIndex(0);
        setIncludeAllWujuhInIrab(false);
        setActiveSegmentIndex(0);

        if (Array.isArray(sample.jumlahContoh)) {
            setJumlahList(sample.jumlahContoh);
        } else {
            setJumlahList([]);
        }
        setComposerMode('kalimat');
    };

    // Terapkan preset kaidah cepat
    const handleApplyPreset = (preset) => {
        setWujuh(prev => {
            const next = [...prev];
            if (next[activeWajhIndex]) {
                next[activeWajhIndex] = {
                    ...next[activeWajhIndex],
                    isSegmented: false,
                    segments: [],
                    pilihan: preset.pilihan
                };
            }
            return next;
        });
    };

    // Pindah token kata di Mode Kalimat (otomatis simpan draf token aktif sebelum pindah)
    const handleSelectToken = (idx) => {
        if (idx === selectedTokenIndex) return;

        // Auto-commit draf token sebelum berpindah
        setTokens(prev => {
            const updated = [...prev];
            if (updated[selectedTokenIndex]) {
                updated[selectedTokenIndex] = {
                    ...updated[selectedTokenIndex],
                    wujuh: [...wujuh],
                    activeWajhIndex,
                    includeAllWujuhInIrab,
                    isSegmented,
                    segments: isSegmented ? [...segments] : null,
                    pilihan: isSegmented ? null : { ...pilihanKaidah },
                    hasilAr: finalArabDisplay,
                    hasilId: evaluation.indoText
                };
            }
            return updated;
        });

        setSelectedTokenIndex(idx);
        const tok = tokens[idx];
        if (tok) {
            if (Array.isArray(tok.wujuh) && tok.wujuh.length > 0) {
                setWujuh(tok.wujuh);
                setActiveWajhIndex(tok.activeWajhIndex || 0);
                setIncludeAllWujuhInIrab(Boolean(tok.includeAllWujuhInIrab));
            } else if (tok.isSegmented && Array.isArray(tok.segments)) {
                setWujuh([{
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: {},
                    isSegmented: true,
                    segments: tok.segments
                }]);
                setActiveWajhIndex(0);
                setIncludeAllWujuhInIrab(false);
            } else if (tok.pilihan) {
                setWujuh([{
                    id: 'wajh_1',
                    label: 'الْوَجْهُ الْأَوَّلُ',
                    catatan: '',
                    pilihan: tok.pilihan,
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
                    pilihan: { jenis: 'isim_murab', kedudukan: 'mubtada', status: 'rafa', kategori: 'mufrad' },
                    isSegmented: false,
                    segments: []
                }]);
                setActiveWajhIndex(0);
                setIncludeAllWujuhInIrab(false);
            }
            setActiveSegmentIndex(0);
        }
    };

    // Simpan i'rab ke token saat di Mode Kalimat
    const handleSaveCurrentTokenIrab = () => {
        setTokens(prev => {
            const updated = [...prev];
            if (updated[selectedTokenIndex]) {
                updated[selectedTokenIndex] = {
                    ...updated[selectedTokenIndex],
                    wujuh: [...wujuh],
                    activeWajhIndex,
                    includeAllWujuhInIrab,
                    isSegmented,
                    segments: isSegmented ? [...segments] : null,
                    pilihan: isSegmented ? null : { ...pilihanKaidah },
                    hasilAr: finalArabDisplay,
                    hasilId: evaluation.indoText
                };
            }
            return updated;
        });

        if (selectedTokenIndex < tokens.length - 1) {
            const nextIdx = selectedTokenIndex + 1;
            handleSelectToken(nextIdx);
        }
    };

    const handleCopySingle = () => {
        navigator.clipboard.writeText(finalArabDisplay);
        setCopiedActive(true);
        setTimeout(() => setCopiedActive(false), 2000);
    };

    const handleCopyAll = () => {
        let fullText = tokens
            .map(t => {
                const ar = t.hasilAr || (t.id === tokens[selectedTokenIndex]?.id ? evaluation.arabText : '');
                return `${t.text}:\n${ar || '(Belum di-i\'rab)'}`;
            })
            .join('\n\n');

        if (jumlahList.length > 0) {
            fullText += '\n\n' + '--- إِعْرَابُ الْجُمَلِ ---\n' +
                jumlahList.map((j, jIdx) => {
                    const jRes = resolveJumlahIrab(j, activeProfile);
                    return `${jIdx + 1}. ${jRes.arabText}`;
                }).join('\n');
        }

        navigator.clipboard.writeText(fullText);
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2000);
    };

    const handleProfileChange = (newProfile) => {
        setActiveProfile(newProfile);
        setProfiles(getErabProfiles());
    };

    // Current pilihan form yang di-pass ke wizard
    const currentWizardPilihan = isSegmented 
        ? (segments[activeSegmentIndex]?.pilihan || {}) 
        : pilihanKaidah;

    const currentWizardWord = isSegmented
        ? (segments[activeSegmentIndex]?.text || '')
        : activeWordText;

    // Daftar kata target yang tersedia untuk hubungan Tabi' (Matbu') atau Ta'alluq
    const availableTargetWords = React.useMemo(() => {
        const list = [];
        if (composerMode === 'kalimat' && Array.isArray(tokens)) {
            tokens.forEach((tok, idx) => {
                if (idx !== selectedTokenIndex && tok.text?.trim()) {
                    list.push({
                        text: tok.text.trim(),
                        pilihan: tok.pilihan || tok.segments?.[0]?.pilihan
                    });
                }
            });
        }
        if (isSegmented && Array.isArray(segments)) {
            segments.forEach((seg, sIdx) => {
                if (sIdx !== activeSegmentIndex && seg.text?.trim()) {
                    list.push({
                        text: seg.text.trim(),
                        pilihan: seg.pilihan
                    });
                }
            });
        }
        return list;
    }, [composerMode, tokens, selectedTokenIndex, isSegmented, segments, activeSegmentIndex]);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            {/* TOP HEADER */}
            <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border px-4 py-3 sm:px-6 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                    <Link
                        to="/studio"
                        className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition flex items-center gap-1.5 text-xs font-bold"
                        title="Kembali ke Studio Redaksi"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span className="hidden sm:inline">Studio</span>
                    </Link>

                    <div className="h-4 w-px bg-border hidden sm:block" />

                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                            <ScrollText className="w-4 h-4" />
                        </div>
                        <div>
                            <h1 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                <span>Penyusun I'rab Terpadu</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                                    مُعْرِبُ الْكَلِمَاتِ
                                </span>
                            </h1>
                            <p className="text-[11px] text-muted-foreground hidden sm:block">
                                Alat susun shighat i'rab baku mandiri, multi-segmen klitik, atau per kalimat
                            </p>
                        </div>
                    </div>
                </div>

                {/* Profil Selector & Settings */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-muted/60 border border-border rounded-xl px-2.5 py-1.5 text-xs">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase hidden sm:inline">Gaya I'rab:</span>
                        <select
                            value={activeProfile.id}
                            onChange={(e) => {
                                const nextId = e.target.value;
                                setActiveProfileId(nextId);
                                const prof = profiles.find(p => p.id === nextId) || profiles[0];
                                setActiveProfile(prof);
                            }}
                            className="bg-transparent font-bold text-foreground focus:outline-none cursor-pointer text-xs"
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
                            title="Kelola & Tambah Profil Gaya I'rab"
                        >
                            <Settings2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                    </div>
                </div>
            </header>

            {/* TAB SELECTOR: SUSUN MANDIRI VS ANALISIS KALIMAT */}
            <div className="bg-muted/30 border-b border-border px-4 sm:px-6 py-2.5">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="inline-flex p-1 bg-card border border-border rounded-2xl shadow-2xs">
                        <button
                            type="button"
                            onClick={() => setComposerMode('mandiri')}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                                composerMode === 'mandiri'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>✨ Susun Kaidah Mandiri (Tanpa Kalimat)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setComposerMode('kalimat')}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                                composerMode === 'kalimat'
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Layers className="w-3.5 h-3.5" />
                            <span>📖 Analisis Kalimat Utuh</span>
                        </button>
                    </div>

                    <div className="text-xs text-muted-foreground">
                        {composerMode === 'mandiri' ? (
                            <span>💡 Susun i'rab langsung dari aturan nahwu tanpa perlu mengetik kalimat.</span>
                        ) : (
                            <span>💡 Tempel kalimat Arab berharakat untuk membedah tiap katanya.</span>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
                {/* JIKA MODE MANDIRI: PRESET CEPAT & KOLOM KATA OPSIONAL */}
                {composerMode === 'mandiri' ? (
                    <div className="space-y-4">
                        <div className="bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                        <Wand2 className="w-4 h-4 text-primary" />
                                        <span>Susun Penjelasan I'rab Berdasarkan Kaidah:</span>
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Pilih kaidah gramatika pada wizard di bawah. Penjelasan i'rab akan langsung tersusun secara instan.
                                    </p>
                                </div>

                                {/* Kolom Teks Kata (Opsional) */}
                                <div className="flex items-center gap-2">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            dir="rtl"
                                            value={standaloneWord}
                                            onChange={(e) => setStandaloneWord(e.target.value)}
                                            placeholder="Lafadz kata (opsional)..."
                                            className="px-3.5 py-2 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground text-right w-52 sm:w-60 focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs"
                                        />
                                        {standaloneWord && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setStandaloneWord('');
                                                    handleCancelSegmentation();
                                                }}
                                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                title="Kosongkan kata"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {standaloneWord && !isSegmented && (
                                        <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={includeWordPrefix}
                                                onChange={(e) => setIncludeWordPrefix(e.target.checked)}
                                                className="rounded accent-primary"
                                            />
                                            <span>Awalan "{standaloneWord}:"</span>
                                        </label>
                                    )}
                                </div>
                            </div>

                            {/* Preset Kaidah Nahwu Cepat */}
                            <div className="pt-3 border-t border-border/60">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                                    Pilih Pola Kasus Nahwu Populer (1-Klik):
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {PRESET_KAIDAH_CEPAT.map((pre, pIdx) => (
                                        <button
                                            key={pIdx}
                                            type="button"
                                            onClick={() => handleApplyPreset(pre)}
                                            className="px-3 py-1.5 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 text-xs font-semibold text-foreground transition cursor-pointer"
                                        >
                                            {pre.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* JIKA MODE KALIMAT TEKS UTUH */
                    <div className="bg-card border border-border rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-primary" />
                                    <span>Teks Kalimat Arab:</span>
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Pecah kalimat menjadi kata-kata yang dapat di-i'rab satu demi satu.
                                </p>
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase shrink-0">Contoh:</span>
                                {CONTOH_KALIMAT_LATIHAN.map((c, cIdx) => (
                                    <button
                                        key={cIdx}
                                        type="button"
                                        onClick={() => handleLoadSampleSentence(c)}
                                        className="px-2.5 py-1 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-foreground whitespace-nowrap transition cursor-pointer"
                                        title={c.judul}
                                    >
                                        {c.judul.split(' ')[0]}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="relative">
                            <textarea
                                rows={2}
                                dir="rtl"
                                value={sentenceInput}
                                onChange={(e) => handleUpdateSentence(e.target.value)}
                                placeholder="Ketik atau tempel kalimat Arab di sini..."
                                className="w-full p-4 bg-background border border-border rounded-2xl font-arabic text-2xl sm:text-3xl font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-right leading-loose resize-none"
                            />
                        </div>

                        {/* Chips Token Kata */}
                        {tokens.length > 0 && (
                            <div className="pt-2 border-t border-border/60">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                        Daftar Kata ({tokens.length}):
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        Kata aktif: <strong className="text-foreground">{activeWordText || '(Pilih kata)'}</strong>
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-2 items-center" dir="rtl">
                                    {tokens.map((tok, idx) => {
                                        const isSelected = idx === selectedTokenIndex;
                                        const isDone = Boolean(tok.hasilAr);

                                        return (
                                            <button
                                                key={tok.id}
                                                type="button"
                                                onClick={() => handleSelectToken(idx)}
                                                className={`px-3.5 py-2 rounded-2xl border transition-all cursor-pointer flex items-center gap-2 ${
                                                    isSelected
                                                        ? 'bg-primary text-primary-foreground border-primary ring-2 ring-primary/20 shadow-xs'
                                                        : isDone
                                                            ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
                                                            : 'bg-card border-border hover:bg-muted text-foreground'
                                                }`}
                                            >
                                                <span className="font-arabic text-lg font-bold">
                                                    {tok.text}
                                                </span>
                                                {tok.isSegmented && (
                                                    <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold font-sans" title="Multi-segmen klitik">
                                                        ✂️ {tok.segments?.length || 2}
                                                    </span>
                                                )}
                                                {tok.pilihan?.isMudhaf && (
                                                    <span className="text-[9px] px-1 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold font-sans" title="Mudhaf (Disandarkan)">
                                                        🔖
                                                    </span>
                                                )}
                                                {tok.pilihan?.taalluq?.ada && (
                                                    <span className="text-[9px] px-1 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold font-sans" title="Ta'alluq">
                                                        ⚓
                                                    </span>
                                                )}
                                                {tok.pilihan?.tabi?.ada && (
                                                    <span className="text-[9px] px-1 py-0.5 rounded-md bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold font-sans" title="Tabi' (Mengikuti)">
                                                        🔗
                                                    </span>
                                                )}
                                                {tok.wujuh && tok.wujuh.length > 1 && (
                                                    <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold font-sans" title={`${tok.wujuh.length} Alternatif Wajah I'rab`}>
                                                        ✨ {tok.wujuh.length} wajh
                                                    </span>
                                                )}
                                                {isDone && (
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                                )}
                                                <span className="text-[10px] opacity-70 font-sans">
                                                    #{idx + 1}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* BANNER SARAN SEGMEN OTOMATIS (JIKA TERDETEKSI KLITIK) */}
                {suggestedSegs && (
                    <div className="p-3.5 bg-gradient-to-r from-amber-500/15 via-primary/10 to-transparent border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center font-bold text-sm shrink-0">
                                ✂️
                            </div>
                            <div>
                                <span className="text-xs font-bold text-foreground">
                                    Terdeteksi Kata Majemuk / Klitik:
                                </span>
                                <p className="text-xs text-muted-foreground">
                                    Kata «{activeWordText}» terdiri dari {suggestedSegs.length} unit: <strong>«{suggestedSegs[0].text}»</strong> + <strong>«{suggestedSegs[1].text}»</strong>.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleApplySuggestedSegmentation}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                        >
                            <Scissors className="w-3.5 h-3.5" />
                            <span>Pecah Segmen Otomatis</span>
                        </button>
                    </div>
                )}

                {/* SPLIT WORKSPACE: WIZARD FORM (KIRI) vs LIVE RESULT & TRACE (KANAN) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* PANEL KIRI: WIZARD FORM PILIHAN KAIDAH / SEGMEN */}
                    <div className="lg:col-span-7 bg-card border border-border rounded-3xl p-5 shadow-xs space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-border gap-2">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-bold text-foreground">
                                        {isSegmented ? 'Penyusun Multi-Segmen Klitik' : 'Pilih Properti Gramatika (Wizard Nahwu)'}
                                    </h3>
                                    {isSegmented && (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                                            {segments.length} Unit Segmen
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {isSegmented 
                                        ? 'Tiap segmen memiliki kedudukan nahwu mandiri dan digabung otomatis' 
                                        : 'Tentukan jenis kata, kedudukan kalimat, dan tanda i\'rab'}
                                </p>
                            </div>

                            <div className="flex items-center gap-2 self-start sm:self-auto">
                                {!isSegmented ? (
                                    <button
                                        type="button"
                                        onClick={handleStartManualSegmentation}
                                        className="px-2.5 py-1 rounded-xl border border-border hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition flex items-center gap-1 cursor-pointer"
                                        title="Pecah kata menjadi 2 segmen terpisah (misal fi'il + dhamir)"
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

                                {activeWordText ? (
                                    <span className="font-arabic text-2xl font-bold text-primary px-3 py-1 bg-primary/10 rounded-xl" dir="rtl">
                                        {activeWordText}
                                    </span>
                                ) : (
                                    <span className="text-xs font-bold text-muted-foreground px-2.5 py-1 bg-muted rounded-xl">
                                        Rumus Umum
                                    </span>
                                )}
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

                        {/* JIKA MODE SEGMEN AKTIF: TAB PILIH SEGMEN */}
                        {isSegmented && (
                            <div className="space-y-3 p-3 bg-muted/20 border border-border rounded-2xl">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                        Pilih Unit Segmen yang Diedit:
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
                                                    <span className="font-arabic text-base" dir="rtl">{seg.text || `#${sIdx + 1}`}</span>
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

                                {/* Edit Lafadz Teks Segmen Aktif */}
                                {segments[activeSegmentIndex] && (
                                    <div className="pt-2 border-t border-border/40 flex items-center gap-2">
                                        <label className="text-[11px] font-bold text-muted-foreground shrink-0">
                                            Teks Unit {activeSegmentIndex + 1}:
                                        </label>
                                        <input
                                            type="text"
                                            dir="rtl"
                                            value={segments[activeSegmentIndex].text || ''}
                                            onChange={(e) => handleUpdateActiveSegmentText(e.target.value)}
                                            className="px-3 py-1 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground text-right w-44 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Form Wizard untuk Segmen Aktif atau Kata Tunggal */}
                        <ErabWizardForm
                            currentWord={currentWizardWord}
                            pilihan={currentWizardPilihan}
                            onChangePilihan={handleUpdateActiveSegmentPilihan}
                            availableTargetWords={availableTargetWords}
                        />

                        {/* Tombol Simpan jika di Mode Kalimat */}
                        {composerMode === 'kalimat' && tokens.length > 0 && (
                            <div className="pt-4 border-t border-border flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">
                                    Simpan analisis kata ini?
                                </span>
                                <button
                                    type="button"
                                    onClick={handleSaveCurrentTokenIrab}
                                    className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-98"
                                >
                                    <Check className="w-4 h-4" />
                                    <span>Simpan & Kata Berikutnya</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {/* PANEL KANAN: LIVE RESULT CARD & JEJAK KAIDAH */}
                    <div className="lg:col-span-5 space-y-4">
                        {/* Live Result Card */}
                        <div className="bg-card border-2 border-emerald-500/30 rounded-3xl p-5 shadow-xs space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>
                                        {wujuh.length > 1 && includeAllWujuhInIrab
                                            ? `Hasil Gabungan Wujūh al-I'rāb (${wujuh.length} Wajah):`
                                            : isSegmented 
                                                ? 'Hasil I\'rab Gabungan Segmen:' 
                                                : `Hasil Shighat I'rab (${activeProfile.name}):`}
                                    </span>
                                </span>

                                <button
                                    type="button"
                                    onClick={handleCopySingle}
                                    className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer transition"
                                >
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>{copiedActive ? 'Tersalin!' : 'Salin Teks'}</span>
                                </button>
                            </div>

                            {/* Opsi Sertakan Seluruh Wajah jika ada > 1 wajah */}
                            {wujuh.length > 1 && (
                                <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-between gap-2 text-xs">
                                    <label className="flex items-center gap-2 cursor-pointer font-bold text-purple-900 dark:text-purple-200 select-none">
                                        <input
                                            type="checkbox"
                                            checked={includeAllWujuhInIrab}
                                            onChange={(e) => setIncludeAllWujuhInIrab(e.target.checked)}
                                            className="rounded accent-purple-600"
                                        />
                                        <span>Sertakan seluruh wajah alternatif dalam teks Arab baku</span>
                                    </label>
                                    <span className="text-[10px] text-purple-700 dark:text-purple-300 font-mono font-bold">
                                        {wujuh.length} Wajah
                                    </span>
                                </div>
                            )}

                            {/* Teks Shighat Arab Baku */}
                            <div className="p-4 bg-muted/20 border border-border rounded-2xl text-right" dir="rtl">
                                <p className="font-arabic text-2xl font-bold text-foreground leading-loose selection:bg-emerald-500/20">
                                    {finalArabDisplay}
                                </p>
                            </div>

                            {/* Keterangan Terjemah / Fungsi Nahwu */}
                            <div className="text-xs text-muted-foreground leading-relaxed pt-1">
                                <strong className="text-foreground">Fungsi Gramatika: </strong>
                                {evaluation.indoText}
                            </div>

                            {/* Jejak Alasan Kaidah ("Kenapa begini?") */}
                            <div className="pt-2 border-t border-border/60">
                                <button
                                    type="button"
                                    onClick={() => setShowJejak(prev => !prev)}
                                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                    <Info className="w-3.5 h-3.5" />
                                    <span>{showJejak ? 'Sembunyikan Jejak Kaidah' : 'Kenapa begini? (Jejak Kaidah)'}</span>
                                </button>

                                {showJejak && (
                                    <div className="mt-2.5 space-y-1.5 animate-in fade-in">
                                        {evaluation.jejak.map((step, sIdx) => (
                                            <div key={sIdx} className="p-2.5 rounded-xl bg-muted/30 border border-border text-xs space-y-0.5">
                                                <div className="flex items-center justify-between font-bold">
                                                    <span className="text-primary text-[11px]">{step.tahap}</span>
                                                    <span className="font-arabic font-bold text-foreground text-xs" dir="rtl">{step.ar}</span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">{step.keterangan}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Jika di Mode Kalimat: Rekap Seluruh Kalimat */}
                        {composerMode === 'kalimat' && tokens.length > 0 && (
                            <div className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-3">
                                <div className="flex items-center justify-between pb-2 border-b border-border">
                                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                        <Layers className="w-3.5 h-3.5 text-primary" />
                                        <span>Rekap I'rab Kalimat:</span>
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={handleCopyAll}
                                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>{copiedAll ? 'Tersalin Semua!' : 'Salin Semua'}</span>
                                    </button>
                                </div>

                                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                                    {tokens.map((tok, tIdx) => {
                                        const textAr = tok.hasilAr || (tIdx === selectedTokenIndex ? evaluation.arabText : '');

                                        return (
                                            <div 
                                                key={tok.id} 
                                                onClick={() => handleSelectToken(tIdx)}
                                                className={`p-3 rounded-2xl border transition cursor-pointer ${
                                                    tIdx === selectedTokenIndex 
                                                        ? 'bg-primary/5 border-primary ring-1 ring-primary/20' 
                                                        : 'bg-muted/10 border-border hover:bg-muted/30'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-arabic text-base font-bold text-primary" dir="rtl">
                                                            {tok.text}
                                                        </span>
                                                        {tok.isSegmented && (
                                                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 font-bold">
                                                                {tok.segments?.length} segmen
                                                            </span>
                                                        )}
                                                        {tok.wujuh && tok.wujuh.length > 1 && (
                                                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 font-bold">
                                                                {tok.wujuh.length} wajah
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[10px] text-muted-foreground font-mono">
                                                        Kata #{tIdx + 1}
                                                    </span>
                                                </div>
                                                <p className="font-arabic text-sm text-foreground text-right leading-relaxed" dir="rtl">
                                                    {textAr || <span className="text-muted-foreground font-sans text-xs italic">Belum di-i'rab</span>}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>

                                {jumlahList.length > 0 && (
                                    <div className="pt-3 border-t border-border/60 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                                                I'rab Klausul / Jumlah ({jumlahList.length}):
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">
                                                Tahap 3
                                            </span>
                                        </div>
                                        {jumlahList.map((j, jIdx) => {
                                            const jRes = resolveJumlahIrab(j, activeProfile);
                                            return (
                                                <div key={j.id || jIdx} className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs space-y-0.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                                                            Klausul #{jIdx + 1}
                                                        </span>
                                                        {j.customText && (
                                                            <span className="font-arabic font-bold text-xs" dir="rtl">
                                                                «{j.customText}»
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="font-arabic text-sm font-bold text-foreground text-right leading-relaxed" dir="rtl">
                                                        {jRes.arabText}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* SEKSI KHUSUS TAHAP 3: I'RAB KLAUSUL / JUMLAH (MAHALL AL-I'RAB) */}
                <JumlahComposerSection
                    tokens={composerMode === 'kalimat' ? tokens : []}
                    jumlahList={jumlahList}
                    onUpdateJumlahList={setJumlahList}
                    activeProfile={activeProfile}
                />
            </main>

            {/* Modal Manajemen Profil Gaya */}
            <ProfileManagerModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
                activeProfile={activeProfile}
                onProfileChange={handleProfileChange}
            />
        </div>
    );
};

export default ErabPage;
