import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { 
    FileSpreadsheet, Upload, CheckCircle2, AlertTriangle, 
    X, Download, Eye, Sparkles, BookOpen, Layers, Check, ArrowRight
} from 'lucide-react';
import { removeHarakat } from '../../utils/studioUtils';
import { saveChapterToSupabase } from '../../utils/supabaseBookService';

export const ImportExcelModal = ({
    isOpen,
    onClose,
    availableBooks = [],
    selectedBookSlug = 'matan-taqrib',
    onImportSuccess,
    onOpenInEditor
}) => {
    const [file, setFile] = useState(null);
    const [targetBook, setTargetBook] = useState(selectedBookSlug !== 'all' ? selectedBookSlug : (availableBooks[0]?.slug || 'matan-taqrib'));
    const [parsedData, setParsedData] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | success

    if (!isOpen) return null;

    // 1. Unduh Templat Excel Contoh (.xlsx)
    const handleDownloadTemplate = () => {
        try {
            const wb = XLSX.utils.book_new();

            // Sheet 1: Info Bab
            const metaRows = [
                ['Key', 'Value'],
                ['Judul Latin', 'Fardhu-Fardhu Wudhu'],
                ['Judul Arab', 'فَصْلٌ فِي فُرُوضِ الْوُضُوءِ'],
                ['Status Berbayar (Pro)', 'Gratis'],
                ['Terjemahan Lengkap', 'Fardhu wudhu ada enam perkara: pertama niat saat membasuh wajah...'],
                ['Referensi', 'Matan Al-Ghayah wat-Taqrib']
            ];
            const wsMeta = XLSX.utils.aoa_to_sheet(metaRows);
            XLSX.utils.book_append_sheet(wb, wsMeta, 'Info Bab');

            // Sheet 2: Materi Kata
            const materiRows = [
                ['Teks Arab (Harakat)', 'Terjemahan Kata', 'Rumus Logat', 'Makna Pegon', "I'rab & Nahwu", 'Tasykil', 'Kamus'],
                ['فَصْلٌ', 'bermula ini satu pasal', 'top-right:م', 'utawi iki iku sak fasal', "Khabar dari mubtada mahdzuf", '', ''],
                ['فُرُوضُ', 'adapun fardhu-fardhu', 'top-right:م', 'utawi piro-piro fardhune', 'Mubtada marfu bil dhammah', '', ''],
                ['الْوُضُوءِ', 'wudhu', 'bottom:مضاف إليه', 'wudhu', 'Mudhaf ilaih majrur bil kasrah', '', ''],
                ['سِتَّةُ', 'itu ada enam', 'bottom:خ', 'iku enem piro-piro', 'Khabar mubtada', '', ''],
                ['أَشْيَاءَ', 'perkara', 'bottom:مضاف إليه', 'perkoro', 'Tamyiz / Mudhaf ilaih majrur bil fathah', '', '']
            ];
            const wsMateri = XLSX.utils.aoa_to_sheet(materiRows);
            XLSX.utils.book_append_sheet(wb, wsMateri, 'Materi');

            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'templat-materi-kitab.xlsx';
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

                // Cek sheet "Info Bab" / "Metadata" jika ada
                const metaSheetName = wb.SheetNames.find(n => /info|meta/i.test(n));
                if (metaSheetName) {
                    const metaSheet = wb.Sheets[metaSheetName];
                    const metaJson = XLSX.utils.sheet_to_json(metaSheet, { header: 1 });
                    metaJson.forEach(row => {
                        if (!row || !row[0]) return;
                        const key = String(row[0]).toLowerCase();
                        const val = String(row[1] || '').trim();
                        if (key.includes('latin') || key.includes('judul latin') || key === 'title') title = val || title;
                        if (key.includes('arab') || key === 'titlearabic') titleArabic = val;
                        if (key.includes('pro') || key.includes('premium') || key.includes('bayar')) isPremium = /ya|true|pro|1/i.test(val);
                        if (key.includes('terjemahan') || key.includes('fulltranslation')) fullTranslation = val;
                        if (key.includes('referensi') || key.includes('reference')) reference = val;
                    });
                }

                // Cek sheet "Materi" atau sheet pertama
                const materiSheetName = wb.SheetNames.find(n => /materi|data|teks/i.test(n)) || wb.SheetNames[0];
                const materiSheet = wb.Sheets[materiSheetName];
                const rows = XLSX.utils.sheet_to_json(materiSheet, { header: 1 });

                if (rows.length < 2) {
                    throw new Error('Sheet materi tidak memiliki baris data yang cukup.');
                }

                // Deteksi header kolom
                const header = rows[0].map(h => String(h || '').toLowerCase());
                let colArab = header.findIndex(h => h.includes('arab') || h.includes('teks') || h.includes('harakat'));
                let colTrans = header.findIndex(h => h.includes('terjemahan') || h.includes('arti'));
                let colLogat = header.findIndex(h => h.includes('logat') || h.includes('rumus'));
                let colPegon = header.findIndex(h => h.includes('pegon'));
                let colIrab = header.findIndex(h => h.includes('irab') || h.includes('nahwu'));
                let colTasykil = header.findIndex(h => h.includes('tasykil'));
                let colKamus = header.findIndex(h => h.includes('kamus'));

                if (colArab === -1) colArab = 0;
                if (colTrans === -1) colTrans = 1;
                if (colLogat === -1) colLogat = 2;
                if (colPegon === -1) colPegon = 3;
                if (colIrab === -1) colIrab = 4;

                const textData = [[]];
                let totalWords = 0;
                let translatedWords = 0;

                for (let r = 1; r < rows.length; r++) {
                    const row = rows[r];
                    if (!row || row.length === 0 || row.every(cell => !cell || !String(cell).trim())) {
                        // Baris kosong = Pemisah Paragraf
                        if (textData[textData.length - 1].length > 0) {
                            textData.push([]);
                        }
                        continue;
                    }

                    const rawArab = String(row[colArab] || '').trim();
                    if (!rawArab) continue;

                    if (rawArab === '||' || rawArab === '[shatr]') {
                        textData[textData.length - 1].push({ isShatrDivider: true });
                        continue;
                    }

                    const terjemahan = String(row[colTrans] || '').trim();
                    const simbolLogat = String(row[colLogat] || '').trim();
                    const pegon = String(row[colPegon] || '').trim();
                    const irab = String(row[colIrab] || '').trim();
                    const tasykil = colTasykil !== -1 ? String(row[colTasykil] || '').trim() : '';
                    const kamus = colKamus !== -1 ? String(row[colKamus] || '').trim() : '';

                    totalWords++;
                    if (terjemahan) translatedWords++;

                    textData[textData.length - 1].push({
                        berharakat: rawArab,
                        gundul: removeHarakat(rawArab),
                        terjemahan,
                        simbol_logat: simbolLogat,
                        pegon_id: pegon,
                        irab,
                        kamus,
                        tasykil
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
                    reference,
                    textData: cleanTextData,
                    totalParagraphs: cleanTextData.length,
                    totalWords,
                    translatedWords,
                    translationPercent: Math.round((translatedWords / totalWords) * 100)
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
                                Sebanyak <strong>{parsedData.totalWords} kata</strong> dalam <strong>{parsedData.totalParagraphs} paragraf</strong> telah tersimpan langsung di database.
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
                        {/* Target Kitab & Unduh Templat */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                            <div>
                                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                                    Simpan ke Kitab:
                                </label>
                                <select
                                    value={targetBook}
                                    onChange={(e) => setTargetBook(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary cursor-pointer"
                                >
                                    {availableBooks.map(b => (
                                        <option key={b.slug} value={b.slug}>📖 {b.title}</option>
                                    ))}
                                </select>
                            </div>

                            <button
                                onClick={handleDownloadTemplate}
                                className="px-3.5 py-2.5 border border-border hover:bg-muted text-foreground rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                                title="Unduh contoh file Excel berformat standar"
                            >
                                <Download className="w-3.5 h-3.5 text-primary" />
                                <span>Unduh Templat Excel</span>
                            </button>
                        </div>

                        {/* Dropzone Upload */}
                        {!parsedData && (
                            <div className="border-2 border-dashed border-border hover:border-primary/50 rounded-3xl p-8 text-center space-y-3 bg-muted/20 transition-colors">
                                <input
                                    type="file"
                                    id="excel-upload"
                                    accept=".xlsx, .xls"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                                <label
                                    htmlFor="excel-upload"
                                    className="cursor-pointer space-y-2 block"
                                >
                                    <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                                        <Upload className="w-6 h-6" />
                                    </div>
                                    <h4 className="text-sm font-bold text-foreground">
                                        {file ? file.name : 'Pilih Berkas Excel (.xlsx)'}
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

                                    {/* Info Pokok */}
                                    <div className="space-y-1 text-xs text-muted-foreground">
                                        <p>Judul Bab: <strong className="text-foreground">{parsedData.title}</strong></p>
                                        {parsedData.titleArabic && (
                                            <p>Judul Arab: <strong className="font-arabic text-primary">{parsedData.titleArabic}</strong></p>
                                        )}
                                    </div>
                                </div>

                                {/* Tabel Cuplikan Kata (10 Kata Pertama) */}
                                <div className="space-y-1.5">
                                    <span className="text-[11px] font-bold text-muted-foreground">Cuplikan 6 Kata Pertama:</span>
                                    <div className="border border-border rounded-2xl overflow-hidden text-xs">
                                        <table className="w-full text-left">
                                            <thead className="bg-muted/60 text-muted-foreground font-bold text-[11px]">
                                                <tr>
                                                    <th className="p-2.5 text-right">Teks Arab</th>
                                                    <th className="p-2.5">Terjemahan</th>
                                                    <th className="p-2.5">Rumus Logat</th>
                                                    <th className="p-2.5">Pegon</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border/60 font-medium">
                                                {parsedData.textData.flat().slice(0, 6).map((w, idx) => (
                                                    <tr key={idx} className="hover:bg-muted/30">
                                                        <td className="p-2.5 text-right font-arabic font-bold text-primary">{w.berharakat || w.gundul}</td>
                                                        <td className="p-2.5 text-foreground">{w.terjemahan || '-'}</td>
                                                        <td className="p-2.5 font-mono text-emerald-600 text-[11px]">{w.simbol_logat || '-'}</td>
                                                        <td className="p-2.5 text-muted-foreground">{w.pegon_id || '-'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Aksi Simpan */}
                                <div className="grid grid-cols-2 gap-3 pt-2">
                                    <button
                                        onClick={handleOpenInEditor}
                                        className="py-3 px-4 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-2xl transition border border-border flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        <Eye className="w-4 h-4 text-primary" />
                                        <span>Buka & Sunting di Editor</span>
                                    </button>

                                    <button
                                        onClick={handleSaveDirectly}
                                        disabled={saveStatus === 'saving'}
                                        className="py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                    >
                                        <Check className="w-4 h-4" />
                                        <span>{saveStatus === 'saving' ? 'Menyimpan...' : 'Simpan Langsung ke Cloud'}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImportExcelModal;
