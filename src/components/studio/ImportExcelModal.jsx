import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
    FileSpreadsheet, Upload, CheckCircle2, AlertTriangle, 
    X, Download, Eye, Sparkles, BookOpen, Check, Info, Scan
} from 'lucide-react';
import { removeHarakat, HARAKAT_OPTIONS } from '../../utils/studioUtils';
import { saveChapterToSupabase } from '../../utils/supabaseBookService';
import ImportPreviewModal from './ImportPreviewModal';

// Default keepOptions: tasydid true, sisanya false
const DEFAULT_KEEP = Object.fromEntries(HARAKAT_OPTIONS.map(h => [h.id, h.defaultKeep]));

export const ImportExcelModal = ({
    isOpen,
    onClose,
    availableBooks = [],
    selectedBookSlug = 'matan-taqrib',
    onImportSuccess,
    onOpenInEditor
}) => {
    const [file, setFile] = useState(null);
    const targetBook = (selectedBookSlug && selectedBookSlug !== 'all') 
        ? selectedBookSlug 
        : (availableBooks[0]?.slug || 'matan-taqrib');
    
    const activeBookObj = availableBooks.find(b => b.slug === targetBook) || {
        title: targetBook.replace(/-/g, ' ').toUpperCase(),
        slug: targetBook
    };

    const [parsedData, setParsedData] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | success
    const [keepHarakat, setKeepHarakat] = useState(DEFAULT_KEEP);
    const [showPreview, setShowPreview] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setFile(null);
            setParsedData(null);
            setErrorMsg('');
            setSaveStatus('idle');
            setKeepHarakat(DEFAULT_KEEP);
        }
    }, [isOpen, targetBook]);

    const toggleKeep = (id) => {
        setKeepHarakat(prev => ({ ...prev, [id]: !prev[id] }));
    };

    if (!isOpen) return null;

    // 1. Unduh Templat Excel Contoh (.xlsx)
    const handleDownloadTemplate = () => {
        try {
            const wb = XLSX.utils.book_new();

            // Sheet 1: Info Bab
            const metaRows = [
                ['Key', 'Value'],
                ['Judul Latin', 'Fardhu-Fardhu Wudhu'],
                ['Judul Arab', 'فَصْلٌ فِي فُرُوْضِ الْوُضُوْءِ'],
                ['Nomor Urut Bab (Opsional)', ''],
                ['Status Berbayar (Pro)', 'Gratis'],
                ['Terjemahan Lengkap', 'Fardhu wudhu ada enam perkara: pertama niat saat membasuh wajah...'],
                ['Referensi', activeBookObj.title || 'Matan Al-Ghayah wat-Taqrib']
            ];
            const wsMeta = XLSX.utils.aoa_to_sheet(metaRows);
            XLSX.utils.book_append_sheet(wb, wsMeta, 'Info Bab');

            // Sheet 2: Materi Kata
            const materiRows = [
                ['Teks Arab (Harakat)', 'Terjemahan Kata', 'Rumus Logat', 'Makna Pegon', "I'rab & Nahwu", 'Tasykil', 'Kamus', 'Pegon Sunda', 'Pegon Jawa'],
                ['فَصْلٌ', 'bermula ini satu pasal', 'top-right:U.', 'utawi iki iku sak fasal', "Khabar dari mubtada mahdzuf", '', '', 'ari ieu eta sahiji fasal', 'utawi iki iku sak fasal'],
                ['فُرُوْضُ', 'adapun fardhu-fardhu', 'top-right:U.', 'utawi piro-piro fardhune', 'Mubtada marfu bil dhammah', '', '', 'piro-piro fardhuna', 'piro-piro fardhune'],
                ['الْوُضُوْءِ', 'wudhu', 'bottom:U.O O U? OU,USU', 'wudhu', 'Mudhaf ilaih majrur bil kasrah', '', '', 'wudhu', 'wudhu'],
                ['سِتَّةُ', 'itu ada enam', 'bottom:Or', 'iku enem piro-piro', 'Khabar mubtada', '', '', 'eta aya genep', 'iku enem piro-piro'],
                ['أَشْيَاءَ', 'perkara', 'bottom:U.O O U? OU,USU', 'perkoro', 'Tamyiz / Mudhaf ilaih majrur bil fathah', '', '', 'pirang-pirang perkawis', 'perkoro']
            ];
            const wsMateri = XLSX.utils.aoa_to_sheet(materiRows);
            XLSX.utils.book_append_sheet(wb, wsMateri, 'Materi');

            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `templat-materi-${targetBook}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            alert('Gagal mengunduh templat: ' + err.message);
        }
    };

    // 2. Parse Berkas Excel yang diunggah
    const handleFileChange = (e) => {
        const uploadedFile = e.target.files?.[0];
        if (!uploadedFile) return;

        setFile(uploadedFile);
        setErrorMsg('');
        setIsProcessing(true);

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });

                let title = uploadedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                let titleArabic = '';
                let isPremium = false;
                let fullTranslation = '';
                let reference = '';
                let chapterIndex = null;

                // A. Baca Sheet "Info Bab" jika tersedia
                const infoSheetName = wb.SheetNames.find(n => /info|meta|bab/i.test(n));
                if (infoSheetName) {
                    const infoSheet = wb.Sheets[infoSheetName];
                    const infoJson = XLSX.utils.sheet_to_json(infoSheet, { header: 1 });
                    infoJson.forEach(row => {
                        if (!row || row.length < 2) return;
                        const k = String(row[0] || '').toLowerCase().trim();
                        const v = String(row[1] || '').trim();
                        if (k.includes('judul latin') || k === 'judul' || k === 'title') title = v || title;
                        if (k.includes('judul arab') || k.includes('arabic') || k === 'title_ar') titleArabic = v;
                        if (k.includes('status') || k.includes('berbayar') || k.includes('premium') || k.includes('akses')) {
                            isPremium = /pro|berbayar|premium|locked|kunci/i.test(v);
                        }
                        if (k.includes('terjemahan') || k.includes('arti') || k.includes('translation')) fullTranslation = v;
                        if (k.includes('referensi') || k.includes('kitab') || k.includes('sumber')) reference = v;
                        if (k.includes('nomor') || k.includes('urutan') || k.includes('index') || k.includes('order')) {
                            const parsedNum = parseInt(v, 10);
                            if (!isNaN(parsedNum)) chapterIndex = parsedNum;
                        }
                    });
                }

                // B. Baca Sheet "Materi" / Kata
                const materiSheetName = wb.SheetNames.find(n => /materi|kata|text|naskah|content/i.test(n)) || wb.SheetNames[0];
                const materiSheet = wb.Sheets[materiSheetName];
                const materiRows = XLSX.utils.sheet_to_json(materiSheet, { header: 1 });

                if (!materiRows || materiRows.length === 0) {
                    throw new Error('Sheet materi tidak memiliki baris data.');
                }

                // Temukan baris header
                // Temukan baris header
                let headerRowIndex = 0;
                let colArab = 0, colTrans = 1, colLogat = 2, colPegon = 3, colIrab = 4, colTasykil = 5, colKamus = 6;
                let colPegonSu = -1, colPegonJv = -1;

                for (let i = 0; i < Math.min(5, materiRows.length); i++) {
                    const row = materiRows[i];
                    if (!Array.isArray(row)) continue;
                    const rStr = row.join(' ').toLowerCase();
                    if (rStr.includes('arab') || rStr.includes('kata') || rStr.includes('teks') || rStr.includes('berharakat')) {
                        headerRowIndex = i;
                        row.forEach((col, cIdx) => {
                            const c = String(col || '').toLowerCase().trim();
                            if (!c) return;

                            // Prioritaskan tasykil sebelum teks arab agar kolom seperti opsi_harakat atau harakat_options tidak tertukar
                            if (c.includes('tasykil') || c.includes('tashkil') || c.includes('opsi_harakat') || c.includes('pilihan_harakat') || c.includes('harakat_opsi') || c.includes('harakat_option')) {
                                colTasykil = cIdx;
                            } else if (c.includes('arab') || c.includes('teks') || c.includes('berharakat') || (c.includes('harakat') && !c.includes('opsi') && !c.includes('pilihan') && !c.includes('option'))) {
                                colArab = cIdx;
                            } else if (c.includes('terjemah') || c.includes('arti') || c.includes('makna latin') || c === 'translation') {
                                colTrans = cIdx;
                            } else if (c.includes('logat') || c.includes('rumus') || c.includes('gandul') || c.includes('simbol')) {
                                colLogat = cIdx;
                            } else if (c.includes('sunda') || c === 'pegon_su' || c.includes('pegon su')) {
                                colPegonSu = cIdx;
                            } else if (c.includes('jawa') || c === 'pegon_jv' || c.includes('pegon jv')) {
                                colPegonJv = cIdx;
                            } else if (c.includes('pegon') || c.includes('makna')) {
                                colPegon = cIdx;
                            } else if (c.includes('irab') || c.includes("i'rab") || c.includes('nahwu')) {
                                colIrab = cIdx;
                            } else if (c.includes('kamus') || c.includes('catatan') || c.includes('penjelasan')) {
                                colKamus = cIdx;
                            }
                        });
                        break;
                    }
                }

                // Fallback jika tidak terdeteksi via nama header tetapi kolom ke-5, ke-7 dan ke-8 ada
                if (colTasykil === -1 && materiRows[headerRowIndex] && materiRows[headerRowIndex].length > 5) {
                    colTasykil = 5;
                }
                if (colPegonSu === -1 && materiRows[headerRowIndex] && materiRows[headerRowIndex].length > 7) {
                    const col7Header = String(materiRows[headerRowIndex][7] || '').toLowerCase();
                    if (col7Header.includes('sunda') || col7Header.includes('su') || !col7Header) {
                        colPegonSu = 7;
                    }
                }
                if (colPegonJv === -1 && materiRows[headerRowIndex] && materiRows[headerRowIndex].length > 8) {
                    const col8Header = String(materiRows[headerRowIndex][8] || '').toLowerCase();
                    if (col8Header.includes('jawa') || col8Header.includes('jv') || !col8Header) {
                        colPegonJv = 8;
                    }
                }

                // Ekstraksi data kata dan paragraf
                const textData = [[]];
                let totalWords = 0;
                let translatedWords = 0;
                let totalTasykilWords = 0;
                let hasPegonSuData = false;
                let hasPegonJvData = false;

                for (let r = headerRowIndex + 1; r < materiRows.length; r++) {
                    const row = materiRows[r];
                    if (!row || row.length === 0 || row.every(c => c === undefined || c === '')) {
                        // Baris kosong = Pemisah Paragraf
                        if (textData[textData.length - 1].length > 0) {
                            textData.push([]);
                        }
                        continue;
                    }

                    const rawArab = String(row[colArab] || '').trim();
                    if (!rawArab) continue;

                    if (rawArab === '||' || rawArab === '[shatr]' || rawArab === '❖' || rawArab === '|*|') {
                        textData[textData.length - 1].push({ 
                            isShatrDivider: true,
                            isDecoratedShatr: rawArab === '❖' || rawArab === '|*|',
                            berharakat: rawArab,
                            gundul: rawArab
                        });
                        continue;
                    }

                    if (rawArab === '||||' || rawArab === '[bayt]' || rawArab === '[bait]') {
                        textData[textData.length - 1].push({
                            isBaitDivider: true,
                            berharakat: '||||',
                            gundul: '||||'
                        });
                        continue;
                    }

                    if (rawArab === '[SYAIR]' || rawArab === '[syair]') {
                        textData[textData.length - 1].push({
                            isSyairStart: true,
                            berharakat: '[SYAIR]',
                            gundul: '[SYAIR]'
                        });
                        continue;
                    }

                    if (rawArab === '[/SYAIR]' || rawArab === '[/syair]' || rawArab === '[SYAIR/]') {
                        textData[textData.length - 1].push({
                            isSyairEnd: true,
                            berharakat: '[/SYAIR]',
                            gundul: '[/SYAIR]'
                        });
                        continue;
                    }

                    if (/^\[(TASYKIL_BREAK|BREAK)/i.test(rawArab)) {
                        let breakTitle = '';
                        const match = rawArab.match(/^\[(?:TASYKIL_BREAK|BREAK)\s*:\s*([^\]]+)\]/i);
                        if (match && match[1]) {
                            breakTitle = match[1].trim();
                        }
                        const tokenStr = breakTitle ? `[TASYKIL_BREAK: ${breakTitle}]` : '[TASYKIL_BREAK]';
                        textData[textData.length - 1].push({
                            isTasykilBreak: true,
                            tasykilBreakTitle: breakTitle,
                            berharakat: tokenStr,
                            gundul: tokenStr
                        });
                        continue;
                    }

                    const terjemahan = colTrans !== -1 ? String(row[colTrans] || '').trim() : '';
                    const simbolLogat = colLogat !== -1 ? String(row[colLogat] || '').trim() : '';
                    const pegon = colPegon !== -1 ? String(row[colPegon] || '').trim() : '';
                    const pegonSu = colPegonSu !== -1 ? String(row[colPegonSu] || '').trim() : '';
                    const pegonJv = colPegonJv !== -1 ? String(row[colPegonJv] || '').trim() : '';
                    const irab = colIrab !== -1 ? String(row[colIrab] || '').trim() : '';
                    const tasykilRaw = colTasykil !== -1 ? String(row[colTasykil] || '').trim() : '';
                    const kamus = colKamus !== -1 ? String(row[colKamus] || '').trim() : '';

                    // Normalisasi opsi tasykil menjadi array string (dipisahkan koma latin, koma arab ،, atau titik koma ;)
                    let tasykilOptions = [];
                    if (tasykilRaw) {
                        tasykilOptions = tasykilRaw
                            .split(/[,،;]/)
                            .map(s => s.trim())
                            .filter(Boolean);
                    }

                    totalWords++;
                    if (terjemahan) translatedWords++;
                    if (pegonSu) hasPegonSuData = true;
                    if (pegonJv) hasPegonJvData = true;
                    if (tasykilOptions.length > 0) totalTasykilWords++;

                    textData[textData.length - 1].push({
                        berharakat: rawArab,
                        gundul: removeHarakat(rawArab, keepHarakat),
                        terjemahan,
                        simbol_logat: simbolLogat,
                        pegon_id: pegon,
                        pegon: pegon,
                        pegon_su: pegonSu,
                        pegon_jv: pegonJv,
                        irab,
                        kamus,
                        tasykil: tasykilRaw,
                        tasykil_options: tasykilOptions
                    });
                }

                // Hapus paragraf kosong di akhir
                const cleanTextData = textData.filter(p => p.length > 0);

                if (totalWords === 0) {
                    throw new Error('Tidak ditemukan kata Arab yang valid pada file Excel.');
                }

                setParsedData({
                    title,
                    titleArabic,
                    bookSlug: targetBook,
                    isPremium,
                    fullTranslation,
                    reference: reference || activeBookObj.title,
                    chapterIndex: chapterIndex,
                    textData: cleanTextData,
                    totalParagraphs: cleanTextData.length,
                    totalWords,
                    translatedWords,
                    translationPercent: Math.round((translatedWords / totalWords) * 100),
                    hasPegonSu: hasPegonSuData,
                    hasPegonJv: hasPegonJvData,
                    hasTasykil: totalTasykilWords > 0,
                    totalTasykilWords
                });
            } catch (err) {
                console.error('Excel parse error:', err);
                setErrorMsg(err.message || 'Format file Excel tidak dapat diparse.');
            } finally {
                setIsProcessing(false);
            }
        };

        reader.readAsBinaryString(uploadedFile);
    };

    // 3. Aksi Simpan Langsung ke Supabase
    const handleSaveDirectly = async () => {
        if (!parsedData) return;

        try {
            setSaveStatus('saving');
            const chapterSlug = parsedData.title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || `bab-${Date.now()}`;
            
            await saveChapterToSupabase({
                ...parsedData,
                chapterSlug,
                bookSlug: targetBook
            });

            setSaveStatus('success');
            if (onImportSuccess) onImportSuccess(targetBook, parsedData);
        } catch (err) {
            setSaveStatus('idle');
            setErrorMsg('Gagal menyimpan ke Supabase: ' + err.message);
        }
    };

    // 4. Aksi Buka di Studio Editor untuk ditinjau
    const handleOpenInEditor = () => {
        if (!parsedData) return;
        onClose();
        if (onOpenInEditor) {
            onOpenInEditor({
                ...parsedData,
                bookSlug: targetBook
            });
        }
    };

    return (
        <>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
            <div className="bg-card text-card-foreground border border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 rounded-3xl shadow-2xl space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                            <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">Import Naskah dari Excel (.xlsx)</h3>
                            <p className="text-xs text-muted-foreground">Parsing otomatis kata, makna gandul, dan nahwu</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl transition cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {saveStatus === 'success' ? (
                    <div className="py-6 text-center space-y-4">
                        <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-600 mx-auto flex items-center justify-center">
                            <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                            <h4 className="text-base font-bold text-foreground">Bab Berhasil Di-import ke Supabase!</h4>
                            <p className="text-xs text-muted-foreground">
                                Sebanyak <strong>{parsedData.totalWords} kata</strong> dalam <strong>{parsedData.totalParagraphs} paragraf</strong> telah tersimpan langsung di database pada kitab <strong>{activeBookObj.title}</strong>.
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-full py-2.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl hover:bg-primary/90 transition cursor-pointer"
                        >
                            Tutup
                        </button>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {/* Target Kitab Aktif (Otomatis Sesuai Kitab yang Dibuka) & Unduh Templat */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-3 flex items-center justify-between">
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                    <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <BookOpen className="w-4 h-4" />
                                    </div>
                                    <div className="overflow-hidden">
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Target Kitab Terpilih</span>
                                        <h4 className="text-xs font-bold text-foreground truncate" title={activeBookObj.title}>
                                            {activeBookObj.title}
                                        </h4>
                                    </div>
                                </div>
                                <span className="text-[10px] font-mono px-2 py-0.5 bg-primary/10 text-primary font-bold rounded-lg shrink-0">
                                    {targetBook}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                className="w-full py-2.5 px-3 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                            >
                                <Download className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                                <span>Unduh Format Excel (.xlsx)</span>
                            </button>
                        </div>

                        {/* Panel Opsi Harakat yang Dipertahankan di Teks Gundul */}
                        <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-3.5 space-y-2.5">
                            <div className="flex items-start gap-2">
                                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs font-bold text-foreground">Harakat yang dipertahankan di teks gundul</p>
                                    <p className="text-[11px] text-muted-foreground">Pilih tanda harakat yang tetap muncul di teks Arab gundul hasil impor. Tasydid selalu dipertahankan.</p>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {HARAKAT_OPTIONS.map(h => (
                                    <button
                                        key={h.id}
                                        type="button"
                                        onClick={() => toggleKeep(h.id)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                                            keepHarakat[h.id]
                                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                                                : 'bg-muted/50 border-border text-muted-foreground hover:border-amber-500/30'
                                        }`}
                                    >
                                        <span className={`w-3 h-3 rounded-sm border flex items-center justify-center shrink-0 ${
                                            keepHarakat[h.id] ? 'bg-amber-500 border-amber-500' : 'border-border bg-background'
                                        }`}>
                                            {keepHarakat[h.id] && <Check className="w-2 h-2 text-white" />}
                                        </span>
                                        <span className="font-arabic text-base leading-none">{h.label.match(/\(([^)]+)\)/)?.[1] || ''}</span>
                                        <span>{h.label.replace(/\s*\([^)]*\)/, '')}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Drag & Drop Upload Zone */}
                        {!parsedData && (
                            <div className="border-2 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl p-8 text-center bg-muted/20">
                                <input
                                    type="file"
                                    id="excel-file-upload"
                                    accept=".xlsx, .xls"
                                    onChange={handleFileChange}
                                    disabled={isProcessing}
                                    className="hidden"
                                />
                                <label
                                    htmlFor="excel-file-upload"
                                    className="cursor-pointer flex flex-col items-center justify-center space-y-2.5"
                                >
                                    <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                                        {isProcessing ? (
                                            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <Upload className="w-6 h-6" />
                                        )}
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground">
                                        {isProcessing ? 'Memproses berkas Excel...' : (file ? file.name : 'Pilih Berkas Excel')}
                                    </h4>
                                    <p className="text-xs text-muted-foreground">
                                        Klik di sini untuk mengunggah berkas materi bab Excel Anda
                                    </p>
                                </label>
                            </div>
                        )}

                        {errorMsg && (
                            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* PRATINJAU CERDAS HASIL PARSING */}
                        {parsedData && (
                            <div className="space-y-4 animate-in fade-in">
                                <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                            <Sparkles className="w-4 h-4 text-primary" />
                                            <span>Hasil Pratinjau Cerdas</span>
                                        </span>
                                        <button
                                            onClick={() => { setParsedData(null); setFile(null); }}
                                            className="text-[11px] text-primary hover:underline font-bold cursor-pointer"
                                        >
                                            Ganti File
                                        </button>
                                    </div>

                                    {/* Stats Grid */}
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="p-2.5 rounded-xl bg-card border border-border text-center">
                                            <span className="text-[10px] text-muted-foreground block">Total Naskah</span>
                                            <strong className="text-xs text-foreground block">{parsedData.totalWords} Kata</strong>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-card border border-border text-center">
                                            <span className="text-[10px] text-muted-foreground block">Paragraf</span>
                                            <strong className="text-xs text-foreground block">{parsedData.totalParagraphs} Alinea</strong>
                                        </div>
                                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                                            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block">Terjemahan</span>
                                            <strong className="text-xs font-black text-emerald-600 dark:text-emerald-400 block">
                                                {parsedData.translationPercent}% Terisi
                                            </strong>
                                        </div>
                                    </div>

                                    {/* Info Pokok & Bahasa Terdeteksi */}
                                    <div className="space-y-1 text-xs text-muted-foreground">
                                        <p>Judul Bab: <strong className="text-foreground">{parsedData.title}</strong></p>
                                        {parsedData.titleArabic && (
                                            <p>Judul Arab: <strong className="font-arabic text-primary">{parsedData.titleArabic}</strong></p>
                                        )}
                                        <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                                            <span className="text-[10px] text-muted-foreground font-semibold">Bahasa Pegon Terdeteksi:</span>
                                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-muted text-foreground border border-border">
                                                Indonesia (ID)
                                            </span>
                                            {parsedData.hasPegonSu ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25">
                                                    ✓ Sunda (SU)
                                                </span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-normal bg-muted/40 text-muted-foreground line-through">
                                                    Sunda
                                                </span>
                                            )}
                                            {parsedData.hasPegonJv ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                                                    ✓ Jawa (JV)
                                                </span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-normal bg-muted/40 text-muted-foreground line-through">
                                                    Jawa
                                                </span>
                                            )}
                                            {parsedData.hasTasykil ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                                    ✓ Kuis Tasykil ({parsedData.totalTasykilWords} kata)
                                                </span>
                                            ) : (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full font-normal bg-muted/40 text-muted-foreground line-through">
                                                    Kuis Tasykil
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Tabel Cuplikan Kata (6 Kata Pertama) */}
                                <div className="space-y-1.5">
                                    <span className="text-[11px] font-bold text-muted-foreground">Cuplikan 6 Kata Pertama:</span>
                                    <div className="border border-border rounded-2xl overflow-x-auto text-xs">
                                        <table className="w-full text-left whitespace-nowrap">
                                            <thead className="bg-muted/60 text-muted-foreground font-bold text-[11px]">
                                                <tr>
                                                    <th className="p-2.5 text-right">Teks Arab</th>
                                                    <th className="p-2.5">Terjemahan</th>
                                                    <th className="p-2.5">Rumus Logat</th>
                                                    <th className="p-2.5">Pegon (ID)</th>
                                                    {parsedData.hasPegonSu && <th className="p-2.5 text-purple-600 dark:text-purple-400">Pegon Sunda</th>}
                                                    {parsedData.hasPegonJv && <th className="p-2.5 text-blue-600 dark:text-blue-400">Pegon Jawa</th>}
                                                    {parsedData.hasTasykil && <th className="p-2.5 text-amber-600 dark:text-amber-400">Opsi Tasykil</th>}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/60 font-medium">
                                                {parsedData.textData.flat().slice(0, 6).map((w, idx) => (
                                                    <tr key={idx} className="hover:bg-muted/30">
                                                        <td className="p-2.5 text-right font-arabic font-bold text-primary">{w.berharakat || w.gundul}</td>
                                                        <td className="p-2.5 text-foreground">{w.terjemahan || '-'}</td>
                                                        <td className="p-2.5 font-mono text-emerald-600 text-[11px]">{w.simbol_logat || '-'}</td>
                                                        <td className="p-2.5 text-muted-foreground font-arabic text-sm">{w.pegon_id || w.pegon || '-'}</td>
                                                        {parsedData.hasPegonSu && (
                                                            <td className="p-2.5 text-purple-700 dark:text-purple-300 font-arabic text-sm">{w.pegon_su || '-'}</td>
                                                        )}
                                                        {parsedData.hasPegonJv && (
                                                            <td className="p-2.5 text-blue-700 dark:text-blue-300 font-arabic text-sm">{w.pegon_jv || '-'}</td>
                                                        )}
                                                        {parsedData.hasTasykil && (
                                                            <td className="p-2.5 text-amber-700 dark:text-amber-300 font-arabic text-sm">
                                                                {Array.isArray(w.tasykil_options) && w.tasykil_options.length > 0 
                                                                    ? w.tasykil_options.join(' ، ') 
                                                                    : (w.tasykil || '-')}
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Aksi Simpan */}
                                <div className="grid grid-cols-3 gap-2 pt-2">
                                    <button
                                        onClick={() => setShowPreview(true)}
                                        className="py-3 px-3 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-2xl transition border border-indigo-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
                                        title="Lihat tampilan persis seperti di aplikasi"
                                    >
                                        <Scan className="w-4 h-4" />
                                        <span>Pratinjau</span>
                                    </button>

                                    <button
                                        onClick={handleOpenInEditor}
                                        className="py-3 px-3 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-2xl transition border border-border flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <Eye className="w-4 h-4 text-primary" />
                                        <span>Buka Editor</span>
                                    </button>

                                    <button
                                        onClick={handleSaveDirectly}
                                        disabled={saveStatus === 'saving'}
                                        className="py-3 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        <Check className="w-4 h-4" />
                                        <span>{saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan ke Cloud'}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
        {/* Preview Modal — tampilan 100% identik aplikasi */}
        <ImportPreviewModal
            isOpen={showPreview}
            onClose={() => setShowPreview(false)}
            parsedData={parsedData}
        />
        </>
    );
};

export default ImportExcelModal;
