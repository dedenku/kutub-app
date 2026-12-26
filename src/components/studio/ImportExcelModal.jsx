import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
    FileSpreadsheet, Upload, CheckCircle2, AlertTriangle, 
    X, Download, Eye, Sparkles, BookOpen, Check, Info, Scan,
    Trash2, Plus, RefreshCw, Lock, Globe, UserCheck, ShieldCheck, GitMerge
} from 'lucide-react';
import { removeHarakat, HARAKAT_OPTIONS } from '../../utils/studioUtils';
import { parseStructuredErabFromExcel, resolveIrabFromData } from '../../utils/erabExcelUtils';
import { saveChapterToSupabase, fetchChaptersFromSupabase } from '../../utils/supabaseBookService';
import {
    EXCEL_COLUMN_DEFS,
    DEFAULT_MERGE_COLUMNS,
    mergeChapterColumns,
    normalizeChapterSlug
} from '../../utils/excelMergeUtils';
import ImportPreviewModal from './ImportPreviewModal';

// Default keepOptions: tasydid true, sisanya false
const DEFAULT_KEEP = Object.fromEntries(HARAKAT_OPTIONS.map(h => [h.id, h.defaultKeep]));

/**
 * Helper Parser satu berkas Excel
 * Mengembalikan objek parsedData lengkap atau melempar error
 */
const parseSingleExcelFile = (file, keepHarakat, targetBook, activeBookObj, defaultAccessLevel = 'pro') => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });

                let title = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                let titleArabic = '';
                let fullTranslation = '';
                let reference = '';
                let chapterIndex = null;
                let detectedAccessLevel = defaultAccessLevel;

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
                            if (/pro|berbayar|premium|locked|kunci/i.test(v)) detectedAccessLevel = 'pro';
                            else if (/login|daftar|member/i.test(v)) detectedAccessLevel = 'login';
                            else if (/gratis|free|publik|public|bebas/i.test(v)) detectedAccessLevel = 'public';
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
                    throw new Error(`Sheet '${materiSheetName}' tidak memiliki baris data.`);
                }

                // Temukan baris header
                let headerRowIndex = 0;
                let colArab = 0, colTrans = 1, colLogat = 2, colPegon = 3, colIrab = 4, colTasykil = 5, colKamus = 6;
                let colPegonSu = -1, colPegonJv = -1;
                let colErabJson = -1;

                for (let i = 0; i < Math.min(5, materiRows.length); i++) {
                    const row = materiRows[i];
                    if (!Array.isArray(row)) continue;
                    const rStr = row.join(' ').toLowerCase();
                    if (rStr.includes('arab') || rStr.includes('kata') || rStr.includes('teks') || rStr.includes('berharakat')) {
                        headerRowIndex = i;
                        row.forEach((col, cIdx) => {
                            const c = String(col || '').toLowerCase().trim();
                            if (!c) return;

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
                            } else if (c === 'erab_data_json' || c === 'erab_json' || c === 'json_irab' || c.includes('wizard') || (c.includes('json') && (c.includes('erab') || c.includes('irab')))) {
                                colErabJson = cIdx;
                            } else if (c.includes('irab') || c.includes("i'rab") || c.includes('nahwu')) {
                                colIrab = cIdx;
                            } else if (c.includes('kamus') || c.includes('catatan') || c.includes('penjelasan')) {
                                colKamus = cIdx;
                            }
                        });
                        break;
                    }
                }

                // Fallback deteksi kolom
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
                if (colErabJson === -1 && materiRows[headerRowIndex] && materiRows[headerRowIndex].length > 9) {
                    const col9Header = String(materiRows[headerRowIndex][9] || '').toLowerCase();
                    if (col9Header.includes('erab') || col9Header.includes('irab') || col9Header.includes('wizard') || col9Header.includes('json') || !col9Header) {
                        colErabJson = 9;
                    }
                }

                // Ekstraksi data kata dan paragraf
                const textData = [[]];
                let totalWords = 0;
                let translatedWords = 0;
                let totalTasykilWords = 0;
                let hasPegonSuData = false;
                let hasPegonJvData = false;
                let consecutiveEmptyRows = 0;

                for (let r = headerRowIndex + 1; r < materiRows.length; r++) {
                    const row = materiRows[r];
                    const isEmptyRow = !row || row.length === 0 || row.every(c => c === undefined || String(c).trim() === '');

                    if (isEmptyRow) {
                        consecutiveEmptyRows++;
                        continue;
                    }

                    // Evaluasi rentetan baris kosong sebelumnya:
                    // 1 Baris Kosong = Garis Baru (Line Break) dalam paragraf yang sama
                    // >= 2 Baris Kosong = Paragraf Baru
                    if (consecutiveEmptyRows > 0) {
                        const currentP = textData[textData.length - 1];
                        if (currentP && currentP.length > 0) {
                            if (consecutiveEmptyRows === 1) {
                                currentP[currentP.length - 1].isNewLine = true;
                            } else {
                                textData.push([]);
                            }
                        }
                        consecutiveEmptyRows = 0;
                    }

                    const rawArab = String(row[colArab] || '').trim();
                    if (!rawArab) continue;

                    // Dukungan Token Eksplisit Garis Baru: [BR], [NEWLINE], [BARIS], [ENTER], ↵
                    if (/^\[(BR|NEWLINE|ENTER|BARIS|BARIS_BARU)\]$/i.test(rawArab) || rawArab === '↵') {
                        const currentP = textData[textData.length - 1];
                        if (currentP && currentP.length > 0) {
                            currentP[currentP.length - 1].isNewLine = true;
                        }
                        continue;
                    }

                    // Dukungan Token Eksplisit Paragraf Baru: [PARAGRAF], [PARAGRAPH], [P]
                    if (/^\[(PARAGRAF|PARAGRAPH|P)\]$/i.test(rawArab)) {
                        if (textData[textData.length - 1].length > 0) {
                            textData.push([]);
                        }
                        continue;
                    }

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

                    const erabJson = colErabJson !== -1 ? String(row[colErabJson] || '').trim() : '';
                    const parsedErabData = erabJson ? parseStructuredErabFromExcel(erabJson) : null;

                    // Simpan kedua-duanya: pertahankan teks manual Kolom E jika ada;
                    // jika Kolom E kosong namun data terstruktur ada, generate redaksi otomatis sebagai fallback
                    const resolvedIrabText = irab || (parsedErabData ? resolveIrabFromData(parsedErabData, rawArab) : '');

                    let tasykilOptions = [];
                    if (tasykilRaw) {
                        tasykilOptions = tasykilRaw.split(/[,،;]/).map(s => s.trim()).filter(Boolean);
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
                        irab: resolvedIrabText,
                        ...(parsedErabData ? { erab_data: parsedErabData } : {}),
                        kamus,
                        tasykil: tasykilRaw,
                        tasykil_options: tasykilOptions
                    });
                }

                const cleanTextData = textData.filter(p => p.length > 0);
                if (totalWords === 0) {
                    throw new Error('Tidak ditemukan kata Arab yang valid pada berkas Excel ini.');
                }

                resolve({
                    title,
                    titleArabic,
                    bookSlug: targetBook,
                    accessLevel: detectedAccessLevel,
                    isPremium: detectedAccessLevel === 'pro',
                    requiresLogin: detectedAccessLevel === 'pro' || detectedAccessLevel === 'login',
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
                reject(err);
            }
        };
        reader.onerror = (err) => reject(err);
        reader.readAsBinaryString(file);
    });
};

export const ImportExcelModal = ({
    isOpen,
    onClose,
    availableBooks = [],
    selectedBookSlug = 'matan-taqrib',
    onImportSuccess,
    onOpenInEditor
}) => {
    const targetBook = (selectedBookSlug && selectedBookSlug !== 'all') 
        ? selectedBookSlug 
        : (availableBooks[0]?.slug || 'matan-taqrib');
    
    const activeBookObj = availableBooks.find(b => b.slug === targetBook) || {
        title: targetBook.replace(/-/g, ' ').toUpperCase(),
        slug: targetBook
    };

    // State Antrean Berkas Massal (File Queue)
    const [fileQueue, setFileQueue] = useState([]);
    const [isParsingBatch, setIsParsingBatch] = useState(false);
    const [globalAccessLevel, setGlobalAccessLevel] = useState('pro'); // 'pro' | 'login' | 'public'
    const [keepHarakat, setKeepHarakat] = useState(DEFAULT_KEEP);

    // State Simpan Massal & Progress Bar
    const [isBatchSaving, setIsBatchSaving] = useState(false);
    const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0, currentTitle: '' });
    const [saveSummary, setSaveSummary] = useState(null); // { total, successCount, errorCount, errors }

    // State Pratinjau Individual
    const [previewItem, setPreviewItem] = useState(null);

    // State Mode Timpa Kolom Opsional (A-J)
    const [existingChaptersMap, setExistingChaptersMap] = useState({});
    const [isLoadingExisting, setIsLoadingExisting] = useState(false);
    const [importMode, setImportMode] = useState('overwrite_all'); // 'overwrite_all' | 'merge_columns'
    const [selectedColumns, setSelectedColumns] = useState(DEFAULT_MERGE_COLUMNS);
    const [fillEmptyOnly, setFillEmptyOnly] = useState(false);

    // Reset state saat modal dibuka & muat daftar bab eksisting untuk deteksi merge
    useEffect(() => {
        if (isOpen) {
            setFileQueue([]);
            setIsParsingBatch(false);
            setGlobalAccessLevel('pro');
            setKeepHarakat(DEFAULT_KEEP);
            setIsBatchSaving(false);
            setSaveProgress({ current: 0, total: 0, currentTitle: '' });
            setSaveSummary(null);
            setPreviewItem(null);
            setImportMode('overwrite_all');
            setSelectedColumns(DEFAULT_MERGE_COLUMNS);
            setFillEmptyOnly(false);

            let cancelled = false;
            setIsLoadingExisting(true);
            fetchChaptersFromSupabase(targetBook)
                .then((chapters) => {
                    if (cancelled) return;
                    const map = {};
                    (chapters || []).forEach((ch) => {
                        const slug = ch.slug || ch.chapterSlug || normalizeChapterSlug(ch.title);
                        if (slug) map[slug] = ch;
                    });
                    setExistingChaptersMap(map);
                })
                .catch(() => {
                    if (!cancelled) setExistingChaptersMap({});
                })
                .finally(() => {
                    if (!cancelled) setIsLoadingExisting(false);
                });

            return () => {
                cancelled = true;
            };
        }
    }, [isOpen, targetBook]);

    const toggleKeep = (id) => {
        setKeepHarakat(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const toggleMergeColumn = (colId) => {
        setSelectedColumns(prev => ({ ...prev, [colId]: !prev[colId] }));
    };

    const applyColumnPreset = (colsArray) => {
        const next = { ...DEFAULT_MERGE_COLUMNS };
        colsArray.forEach((c) => { next[c] = true; });
        setSelectedColumns(next);
    };

    const getExistingChapterForItem = (item) => {
        const title = item?.parsedData?.title || item?.title || '';
        const slug = normalizeChapterSlug(title);
        return slug ? existingChaptersMap[slug] || null : null;
    };

    const buildEffectivePayload = (item) => {
        const chapterSlug = normalizeChapterSlug(item.parsedData.title) || `bab-${Date.now()}`;
        const existingChapter = getExistingChapterForItem(item);
        const baseData = (importMode === 'merge_columns' && existingChapter)
            ? mergeChapterColumns(existingChapter, item.parsedData, selectedColumns, { fillEmptyOnly })
            : item.parsedData;

        return {
            ...baseData,
            accessLevel: item.accessLevel,
            isPremium: item.accessLevel === 'pro',
            requiresLogin: item.accessLevel === 'pro' || item.accessLevel === 'login',
            isFree: item.accessLevel === 'public',
            chapterSlug,
            bookSlug: targetBook
        };
    };

    if (!isOpen) return null;

    // 1. Unduh Templat Excel Contoh (.xlsx)
    const handleDownloadTemplate = () => {
        try {
            const wb = XLSX.utils.book_new();

            const metaRows = [
                ['Key', 'Value'],
                ['Judul Latin', 'Fardhu-Fardhu Wudhu'],
                ['Judul Arab', 'فَصْلٌ فِي فُرُوْضِ الْوُضُوْءِ'],
                ['Nomor Urut Bab (Opsional)', ''],
                ['Tingkat Akses (Pilihan: PRO / Login / Publik)', 'PRO'],
                ['Terjemahan Lengkap', 'Fardhu wudhu ada enam perkara: pertama niat saat membasuh wajah...'],
                ['Referensi', activeBookObj.title || 'Matan Al-Ghayah wat-Taqrib']
            ];
            const wsMeta = XLSX.utils.aoa_to_sheet(metaRows);
            XLSX.utils.book_append_sheet(wb, wsMeta, 'Info Bab');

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

    // 2. Pemrosesan Berkas Excel Massal (Batch Files Upload)
    const handleFilesSelected = async (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        if (selectedFiles.length === 0) return;

        setIsParsingBatch(true);

        const newItems = [];
        for (let idx = 0; idx < selectedFiles.length; idx++) {
            const file = selectedFiles[idx];
            const queueId = `file_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 7)}`;

            try {
                const parsed = await parseSingleExcelFile(file, keepHarakat, targetBook, activeBookObj, globalAccessLevel);
                newItems.push({
                    id: queueId,
                    file,
                    fileName: file.name,
                    title: parsed.title,
                    titleArabic: parsed.titleArabic,
                    accessLevel: parsed.accessLevel || globalAccessLevel,
                    parsedData: parsed,
                    status: 'ready',
                    errorMessage: ''
                });
            } catch (err) {
                newItems.push({
                    id: queueId,
                    file,
                    fileName: file.name,
                    title: file.name.replace(/\.[^/.]+$/, ''),
                    titleArabic: '',
                    accessLevel: globalAccessLevel,
                    parsedData: null,
                    status: 'error',
                    errorMessage: err.message || 'Gagal memproses berkas Excel'
                });
            }
        }

        setFileQueue(prev => [...prev, ...newItems]);
        setIsParsingBatch(false);
        e.target.value = ''; // Reset input agar bisa pilih file yang sama jika perlu
    };

    // Hapus satu item dari antrean
    const handleRemoveQueueItem = (id) => {
        setFileQueue(prev => prev.filter(item => item.id !== id));
    };

    // Kosongkan seluruh antrean
    const handleClearQueue = () => {
        if (window.confirm('Kosongkan seluruh antrean berkas?')) {
            setFileQueue([]);
            setSaveSummary(null);
        }
    };

    // Terapkan tingkat akses ke SEMUA berkas di antrean
    const handleApplyGlobalAccessLevel = (level) => {
        setGlobalAccessLevel(level);
        setFileQueue(prev => prev.map(item => ({
            ...item,
            accessLevel: level,
            parsedData: item.parsedData ? {
                ...item.parsedData,
                accessLevel: level,
                isPremium: level === 'pro',
                requiresLogin: level === 'pro' || level === 'login'
            } : null
        })));
    };

    // Ubah tingkat akses untuk SATU baris tertentu
    const handleUpdateItemAccessLevel = (id, newLevel) => {
        setFileQueue(prev => prev.map(item => {
            if (item.id !== id) return item;
            return {
                ...item,
                accessLevel: newLevel,
                parsedData: item.parsedData ? {
                    ...item.parsedData,
                    accessLevel: newLevel,
                    isPremium: newLevel === 'pro',
                    requiresLogin: newLevel === 'pro' || newLevel === 'login'
                } : null
            };
        }));
    };

    // Smart Preset: Set Bab Pertama Publik, Sisanya PRO
    const handleApplyPresetFirstFree = () => {
        setFileQueue(prev => prev.map((item, idx) => {
            const level = idx === 0 ? 'public' : 'pro';
            return {
                ...item,
                accessLevel: level,
                parsedData: item.parsedData ? {
                    ...item.parsedData,
                    accessLevel: level,
                    isPremium: level === 'pro',
                    requiresLogin: level === 'pro' || level === 'login'
                } : null
            };
        }));
    };

    // 3. Eksekusi Simpan Massal ke Supabase Cloud (Batch Saver)
    const handleExecuteBatchSave = async () => {
        const readyItems = fileQueue.filter(item => item.status === 'ready' || item.status === 'error');
        if (readyItems.length === 0) return;

        setIsBatchSaving(true);
        setSaveSummary(null);
        let successCount = 0;
        let errorCount = 0;
        const errorsList = [];

        for (let i = 0; i < readyItems.length; i++) {
            const item = readyItems[i];
            setSaveProgress({
                current: i + 1,
                total: readyItems.length,
                currentTitle: item.title
            });

            // Tandai status baris sedang menyimpan
            setFileQueue(prev => prev.map(f => f.id === item.id ? { ...f, status: 'saving' } : f));

            try {
                const payload = buildEffectivePayload(item);

                await saveChapterToSupabase(payload);
                successCount++;

                setFileQueue(prev => prev.map(f => f.id === item.id ? { ...f, status: 'success' } : f));
            } catch (err) {
                errorCount++;
                errorsList.push({ title: item.title, error: err.message || 'Gagal menyimpan ke database' });
                setFileQueue(prev => prev.map(f => f.id === item.id ? { ...f, status: 'error', errorMessage: err.message } : f));
            }
        }

        setIsBatchSaving(false);
        setSaveSummary({
            total: readyItems.length,
            successCount,
            errorCount,
            errors: errorsList
        });

        if (successCount > 0 && onImportSuccess) {
            onImportSuccess(targetBook, { count: successCount });
        }
    };

    const validCount = fileQueue.filter(f => f.status === 'ready').length;
    const errorCount = fileQueue.filter(f => f.status === 'error').length;
    const selectedColumnCount = Object.values(selectedColumns).filter(Boolean).length;
    const progressPercent = saveProgress.total > 0 ? Math.round((saveProgress.current / saveProgress.total) * 100) : 0;

    return (
        <>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
            <div className="bg-card text-card-foreground border border-border max-w-4xl w-full max-h-[92vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold shrink-0">
                            <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-foreground">Batch Import Excel (.xlsx)</h3>
                                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                                    Multi-File
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">Unggah banyak bab sekaligus dengan kontrol tingkat akses pembaca</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isBatchSaving}
                        className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body Scrollable */}
                <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 [scrollbar-width:thin]">
                    {/* Ringkasan Selesai Simpan (Summary Card) */}
                    {saveSummary && (
                        <div className={`p-4 rounded-2xl border animate-in fade-in space-y-2 ${
                            saveSummary.errorCount === 0 
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-100'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-100'
                        }`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {saveSummary.errorCount === 0 ? (
                                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                                    )}
                                    <h4 className="text-sm font-bold">
                                        Batch Simpan Selesai: {saveSummary.successCount} Berhasil, {saveSummary.errorCount} Gagal
                                    </h4>
                                </div>
                                <span className="text-xs font-mono font-bold">Total {saveSummary.total} Berkas</span>
                            </div>
                            {saveSummary.errors.length > 0 && (
                                <div className="text-xs space-y-1 pt-1 text-red-600 dark:text-red-400">
                                    {saveSummary.errors.map((e, idx) => (
                                        <p key={idx}>• Bab "{e.title}": {e.error}</p>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Progress Bar Saat Menyimpan */}
                    {isBatchSaving && (
                        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-2 animate-in fade-in">
                            <div className="flex items-center justify-between text-xs font-bold text-foreground">
                                <span className="flex items-center gap-2">
                                    <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                    <span>Menyimpan Bab {saveProgress.current} dari {saveProgress.total}: {saveProgress.currentTitle}...</span>
                                </span>
                                <span className="text-primary font-mono">{progressPercent}%</span>
                            </div>
                            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-primary transition-all duration-300 rounded-full"
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Baris Target Kitab & Unduh Templat */}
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
                            <span>Unduh Templat Excel (.xlsx)</span>
                        </button>
                    </div>

                    {/* PANEL TINGKAT AKSES PEMBACA (DEFAULT: PRO / PREMIUM) */}
                    <div className="bg-gradient-to-r from-amber-500/10 via-primary/5 to-transparent border border-amber-500/30 rounded-2xl p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                                <div>
                                    <h4 className="text-xs font-bold text-foreground">Tingkat Akses Pembaca (Batch Default: PRO)</h4>
                                    <p className="text-[11px] text-muted-foreground">Tentukan siapa yang dapat membuka isi bab ini setelah tersimpan di cloud</p>
                                </div>
                            </div>
                            {fileQueue.length > 1 && (
                                <button
                                    type="button"
                                    onClick={handleApplyPresetFirstFree}
                                    className="px-2.5 py-1 text-[11px] font-bold bg-card border border-border text-foreground hover:bg-muted rounded-xl transition cursor-pointer self-start sm:self-auto shadow-2xs"
                                    title="Bab 1 dijadikan sampel bacaan bebas (Publik), selebihnya terkunci PRO"
                                >
                                    ✨ Set Bab 1 Publik, Sisanya PRO
                                </button>
                            )}
                        </div>

                        {/* Pilihan Radio / Pill Tingkat Akses Massal */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {/* Opsi 1: PRO / Premium (Default) */}
                            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                                globalAccessLevel === 'pro'
                                    ? 'bg-amber-500/15 border-amber-500/50 text-foreground ring-1 ring-amber-500/30'
                                    : 'bg-card border-border text-muted-foreground hover:bg-muted/50'
                            }`}>
                                <input
                                    type="radio"
                                    name="globalAccessLevel"
                                    value="pro"
                                    checked={globalAccessLevel === 'pro'}
                                    onChange={() => handleApplyGlobalAccessLevel('pro')}
                                    className="mt-0.5 text-amber-600 focus:ring-amber-500"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                                        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                        <span>PRO / Premium</span>
                                        <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-bold rounded">Baku</span>
                                    </span>
                                    <p className="text-[10px] text-muted-foreground leading-tight">
                                        Perlu beli kitab / langganan aktif
                                    </p>
                                </div>
                            </label>

                            {/* Opsi 2: Login Required */}
                            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                                globalAccessLevel === 'login'
                                    ? 'bg-primary/15 border-primary/50 text-foreground ring-1 ring-primary/30'
                                    : 'bg-card border-border text-muted-foreground hover:bg-muted/50'
                            }`}>
                                <input
                                    type="radio"
                                    name="globalAccessLevel"
                                    value="login"
                                    checked={globalAccessLevel === 'login'}
                                    onChange={() => handleApplyGlobalAccessLevel('login')}
                                    className="mt-0.5 text-primary focus:ring-primary"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                                        <UserCheck className="w-3.5 h-3.5 text-primary" />
                                        <span>Perlu Login</span>
                                    </span>
                                    <p className="text-[10px] text-muted-foreground leading-tight">
                                        Gratis bagi pengguna terdaftar
                                    </p>
                                </div>
                            </label>

                            {/* Opsi 3: Publik / Bebas */}
                            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition select-none ${
                                globalAccessLevel === 'public'
                                    ? 'bg-emerald-500/15 border-emerald-500/50 text-foreground ring-1 ring-emerald-500/30'
                                    : 'bg-card border-border text-muted-foreground hover:bg-muted/50'
                            }`}>
                                <input
                                    type="radio"
                                    name="globalAccessLevel"
                                    value="public"
                                    checked={globalAccessLevel === 'public'}
                                    onChange={() => handleApplyGlobalAccessLevel('public')}
                                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                                        <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                        <span>Publik / Bebas</span>
                                    </span>
                                    <p className="text-[10px] text-muted-foreground leading-tight">
                                        Sampel gratis tanpa perlu login
                                    </p>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Panel Mode Pembaruan & Timpa Kolom Opsional (A-J) */}
                    <div className="bg-muted/30 border border-border rounded-2xl p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <GitMerge className="w-4 h-4 text-primary shrink-0" />
                                <div>
                                    <h4 className="text-xs font-bold text-foreground">Mode Pembaruan Bab yang Sudah Ada</h4>
                                    <p className="text-[10px] text-muted-foreground">
                                        {isLoadingExisting
                                            ? 'Memeriksa daftar bab di cloud...'
                                            : `${Object.keys(existingChaptersMap).length} bab sudah ada di kitab ini`}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={() => setImportMode('overwrite_all')}
                                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                                        importMode === 'overwrite_all'
                                            ? 'bg-primary/10 border-primary text-primary'
                                            : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                                    }`}
                                >
                                    Timpa Penuh
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setImportMode('merge_columns')}
                                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                                        importMode === 'merge_columns'
                                            ? 'bg-primary/10 border-primary text-primary'
                                            : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                                    }`}
                                >
                                    Timpa Kolom Terpilih (A–J)
                                </button>
                            </div>
                        </div>

                        {importMode === 'merge_columns' && (
                            <div className="space-y-2.5 pt-2 border-t border-border/60 animate-in fade-in">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-semibold text-foreground">
                                        Pilih kolom yang akan menimpa data lama ({selectedColumnCount}/10 dipilih):
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => applyColumnPreset(['J'])}
                                            className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold hover:bg-emerald-500/20 transition cursor-pointer"
                                        >
                                            Hanya Kolom J (Wizard)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => applyColumnPreset(['B', 'D', 'H', 'I'])}
                                            className="px-2 py-1 rounded-lg bg-card border border-border text-[10px] font-bold text-foreground hover:bg-muted transition cursor-pointer"
                                        >
                                            Terjemah & Pegon
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => applyColumnPreset(EXCEL_COLUMN_DEFS.map(c => c.id))}
                                            className="px-2 py-1 rounded-lg bg-card border border-border text-[10px] font-bold text-foreground hover:bg-muted transition cursor-pointer"
                                        >
                                            Pilih Semua
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => applyColumnPreset([])}
                                            className="px-2 py-1 rounded-lg bg-card border border-border text-[10px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                                        >
                                            Kosongkan
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                    {EXCEL_COLUMN_DEFS.map((col) => {
                                        const isOn = Boolean(selectedColumns[col.id]);
                                        return (
                                            <button
                                                key={col.id}
                                                type="button"
                                                onClick={() => toggleMergeColumn(col.id)}
                                                title={col.desc}
                                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition cursor-pointer ${
                                                    isOn
                                                        ? 'bg-primary/10 border-primary/40 text-foreground ring-1 ring-primary/20'
                                                        : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                                                }`}
                                            >
                                                <span className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                                                    isOn ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                                                }`}>
                                                    {isOn && <Check className="w-2.5 h-2.5" />}
                                                </span>
                                                <span className="text-[11px] font-bold truncate">
                                                    {col.id}: {col.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                    <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-foreground cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={fillEmptyOnly}
                                            onChange={(e) => setFillEmptyOnly(e.target.checked)}
                                            className="w-3.5 h-3.5 accent-primary rounded cursor-pointer"
                                        />
                                        <span>Hanya isi jika data lama masih kosong (tidak menimpa isi yang sudah ada)</span>
                                    </label>
                                    {selectedColumnCount === 0 && (
                                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                            Pilih minimal 1 kolom untuk mode timpa kolom.
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Panel Opsi Harakat */}
                    <div className="bg-muted/30 border border-border rounded-2xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-foreground">Harakat yang dipertahankan di teks gundul:</span>
                            <span className="text-[10px] text-muted-foreground">Tasydid selalu dipertahankan</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {HARAKAT_OPTIONS.map(h => (
                                <button
                                    key={h.id}
                                    type="button"
                                    onClick={() => toggleKeep(h.id)}
                                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                        keepHarakat[h.id]
                                            ? 'bg-primary/10 border-primary/30 text-primary'
                                            : 'bg-card border-border text-muted-foreground hover:border-primary/20'
                                    }`}
                                >
                                    <span className={`w-2.5 h-2.5 rounded-xs border flex items-center justify-center shrink-0 ${
                                        keepHarakat[h.id] ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                                    }`}>
                                        {keepHarakat[h.id] && <Check className="w-2 h-2" />}
                                    </span>
                                    <span>{h.label.replace(/\s*\([^)]*\)/, '')}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* ZONA UNGGAH BANYAK FILE (DROPZONE MULTIPLE) */}
                    <div className="border-2 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl p-6 text-center bg-muted/10">
                        <input
                            type="file"
                            id="batch-excel-upload"
                            accept=".xlsx, .xls"
                            multiple
                            onChange={handleFilesSelected}
                            disabled={isParsingBatch || isBatchSaving}
                            className="hidden"
                        />
                        <label
                            htmlFor="batch-excel-upload"
                            className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                                {isParsingBatch ? (
                                    <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <Upload className="w-6 h-6" />
                                )}
                            </div>
                            <div className="space-y-0.5">
                                <h4 className="text-sm font-bold text-foreground">
                                    {isParsingBatch ? 'Sedang mengekstrak berkas-berkas Excel...' : 'Pilih Berkas-Berkas Excel (Bisa Banyak Sekaligus)'}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                    Tarik & lepas banyak file `.xlsx` ke sini, atau klik untuk memilih file bab-bab kitab Anda
                                </p>
                            </div>
                        </label>
                    </div>

                    {/* TABEL ANTREAN BERKAS (FILE QUEUE) */}
                    {fileQueue.length > 0 && (
                        <div className="space-y-2.5 animate-in fade-in">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-foreground">
                                        Antrean Berkas ({fileQueue.length} Bab)
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                        {validCount} Siap
                                    </span>
                                    {errorCount > 0 && (
                                        <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-600 text-[10px] font-bold">
                                            {errorCount} Error
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-center gap-2">
                                    <label
                                        htmlFor="batch-excel-upload"
                                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Tambah File Lain</span>
                                    </label>
                                    <span className="text-muted-foreground/40">|</span>
                                    <button
                                        type="button"
                                        onClick={handleClearQueue}
                                        disabled={isBatchSaving}
                                        className="text-xs text-destructive hover:underline font-bold cursor-pointer disabled:opacity-50"
                                    >
                                        Kosongkan
                                    </button>
                                </div>
                            </div>

                            {/* Daftar Tabel */}
                            <div className="border border-border rounded-2xl overflow-hidden bg-card text-xs">
                                <div className="max-h-64 overflow-y-auto [scrollbar-width:thin]">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-muted/70 text-muted-foreground font-bold text-[11px] sticky top-0 z-10 border-b border-border">
                                            <tr>
                                                <th className="p-2.5 w-10 text-center">#</th>
                                                <th className="p-2.5">Judul & Nama Berkas</th>
                                                <th className="p-2.5 text-center">Statistik</th>
                                                <th className="p-2.5 w-32">Akses Pembaca</th>
                                                <th className="p-2.5 w-24 text-center">Status</th>
                                                <th className="p-2.5 w-20 text-center">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            {fileQueue.map((item, idx) => {
                                                const isErr = item.status === 'error';
                                                const isSav = item.status === 'saving';
                                                const isSuc = item.status === 'success';
                                                const existingCh = item.parsedData ? getExistingChapterForItem(item) : null;

                                                return (
                                                    <tr key={item.id} className="hover:bg-muted/30 transition">
                                                        <td className="p-2.5 text-center font-mono text-muted-foreground">{idx + 1}</td>
                                                        <td className="p-2.5">
                                                            <div className="space-y-0.5">
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <span className="font-bold text-foreground text-xs">{item.title}</span>
                                                                    {item.titleArabic && (
                                                                        <span className="font-arabic text-primary text-xs font-bold" dir="rtl">
                                                                            ({item.titleArabic})
                                                                        </span>
                                                                    )}
                                                                    {item.parsedData && (
                                                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                                                            existingCh
                                                                                ? 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300'
                                                                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                                                        }`}>
                                                                            {existingCh ? (importMode === 'merge_columns' ? 'Siap Merge' : 'Bab Sudah Ada') : 'Bab Baru'}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="text-[10px] text-muted-foreground font-mono block">
                                                                    {item.fileName}
                                                                </span>
                                                                {isErr && (
                                                                    <span className="text-[10px] text-red-600 block">
                                                                        {item.errorMessage}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="p-2.5 text-center">
                                                            {item.parsedData ? (
                                                                <div className="space-y-0.5">
                                                                    <span className="font-bold text-foreground block">
                                                                        {item.parsedData.totalWords} kata
                                                                    </span>
                                                                    <span className="text-[10px] text-emerald-600 font-semibold block">
                                                                        {item.parsedData.translationPercent}% terjemah
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground">-</span>
                                                            )}
                                                        </td>
                                                        <td className="p-2.5">
                                                            <select
                                                                value={item.accessLevel}
                                                                onChange={(e) => handleUpdateItemAccessLevel(item.id, e.target.value)}
                                                                disabled={isBatchSaving || isSuc}
                                                                className={`w-full px-2 py-1 rounded-lg border text-xs font-bold transition focus:outline-none ${
                                                                    item.accessLevel === 'pro'
                                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                                                                        : item.accessLevel === 'login'
                                                                        ? 'bg-primary/10 border-primary/30 text-primary'
                                                                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                                                }`}
                                                            >
                                                                <option value="pro">🔒 PRO</option>
                                                                <option value="login">👤 Login</option>
                                                                <option value="public">🌐 Publik</option>
                                                            </select>
                                                        </td>
                                                        <td className="p-2.5 text-center font-bold text-[11px]">
                                                            {isSav ? (
                                                                <span className="inline-flex items-center gap-1 text-primary animate-pulse">
                                                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                                                    <span>Simpan</span>
                                                                </span>
                                                            ) : isSuc ? (
                                                                <span className="inline-flex items-center gap-1 text-emerald-600">
                                                                    <Check className="w-3.5 h-3.5" />
                                                                    <span>Sukses</span>
                                                                </span>
                                                            ) : isErr ? (
                                                                <span className="text-red-500">Gagal</span>
                                                            ) : (
                                                                <span className="text-muted-foreground">Siap</span>
                                                            )}
                                                        </td>
                                                        <td className="p-2.5 text-center">
                                                            <div className="flex items-center justify-center gap-1">
                                                                {item.parsedData && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setPreviewItem(buildEffectivePayload(item))}
                                                                        className="p-1 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition cursor-pointer"
                                                                        title="Lihat Pratinjau Naskah"
                                                                    >
                                                                        <Eye className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveQueueItem(item.id)}
                                                                    disabled={isBatchSaving}
                                                                    className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer disabled:opacity-50"
                                                                    title="Hapus dari antrean"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 sm:p-5 border-t border-border bg-muted/20 shrink-0 flex items-center justify-between gap-3">
                    <div className="text-xs text-muted-foreground">
                        {fileQueue.length > 0 
                            ? `${fileQueue.length} bab dalam antrean (${validCount} siap disimpan).`
                            : 'Pilih satu atau banyak berkas Excel untuk memulai.'}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isBatchSaving}
                            className="px-4 py-2.5 border border-border rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted transition cursor-pointer disabled:opacity-50"
                        >
                            {saveSummary && saveSummary.successCount > 0 ? 'Selesai' : 'Batal'}
                        </button>

                        <button
                            type="button"
                            onClick={handleExecuteBatchSave}
                            disabled={isBatchSaving || validCount === 0 || (importMode === 'merge_columns' && selectedColumnCount === 0)}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isBatchSaving ? (
                                <>
                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>Menyimpan ke Cloud ({saveProgress.current}/{saveProgress.total})...</span>
                                </>
                            ) : (
                                <>
                                    <Check className="w-4 h-4" />
                                    <span>Simpan Semua ({validCount} Bab) ke Cloud</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>

        {/* Modal Pratinjau Naskah Bab Terpilih */}
        {previewItem && (
            <ImportPreviewModal
                isOpen={Boolean(previewItem)}
                onClose={() => setPreviewItem(null)}
                parsedData={previewItem}
            />
        )}
        </>
    );
};

export default ImportExcelModal;
