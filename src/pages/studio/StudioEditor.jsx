import React, { useState, useEffect } from 'react';
import { removeHarakat, copyToClipboard, downloadJSON, exportLessonToXLSX } from '../../utils/studioUtils';
import { convertDigitsToArabic } from '../../lib/utils';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import { Lock, CheckCircle2, BookOpen, Save, Copy, Download, FileSpreadsheet, ArrowLeft } from 'lucide-react';

const StudioEditor = ({ initialData, lessonId, availableBooks = [], onBack, onSave }) => {
    const extractFileNumberFromPath = (path) => {
        if (!path) return '';
        const filename = path.split('/').pop().replace(/\.(json|xlsx|mdx)$/i, '');
        const match = filename.match(/^((?:\d+-)*\d+)/);
        return match ? match[1] : '';
    };

    const normalizeLessonData = (raw) => {
        const data = raw ? { ...raw } : {
            title: "",
            titleArabic: "",
            bookSlug: availableBooks[0]?.slug || "matan-taqrib",
            level: "Ibtida'i",
            isPremium: false,
            textData: [],
            quizData: [],
            fullTranslation: "",
            reference: "",
            path: ""
        };

        if (!data.bookSlug) {
            data.bookSlug = availableBooks[0]?.slug || "matan-taqrib";
        }

        data.isPremium = Boolean(data.isPremium);

        if (!Array.isArray(data.textData) && Array.isArray(data.content?.text)) {
            data.textData = data.content.text;
        } else if (!Array.isArray(data.textData)) {
            data.textData = [];
        }

        if (Array.isArray(data.textData)) {
            data.textData = data.textData.map(paragraph => {
                if (!Array.isArray(paragraph)) return paragraph;
                return paragraph.map(word => {
                    if (!word) return word;
                    const { nga_logat, ...cleanWord } = word;
                    if (!cleanWord.simbol_logat && Array.isArray(nga_logat)) {
                        cleanWord.simbol_logat = nga_logat;
                    }
                    return cleanWord;
                });
            });
        }

        if (!Array.isArray(data.quizData)) {
            if (Array.isArray(data.content?.quiz)) {
                data.quizData = data.content.quiz;
            } else if (Array.isArray(data.quiz)) {
                data.quizData = data.quiz;
            } else {
                data.quizData = [];
            }
        }

        delete data.content;

        const currentPath = data.path || lessonId || '';
        if (!data.fileNumber && currentPath) {
            data.fileNumber = extractFileNumberFromPath(currentPath);
        }

        return data;
    };

    const [lessonData, setLessonData] = useState(() => normalizeLessonData(initialData));
    const [fullTextRaw, setFullTextRaw] = useState('');
    const [activeTab, setActiveTab] = useState('metadata');
    const [modal, setModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: null,
        type: 'danger'
    });

    useEffect(() => {
        if (initialData) {
            setLessonData(normalizeLessonData(initialData));
        }
    }, [initialData, lessonId]);

    const closeModal = () => setModal({ ...modal, isOpen: false });

    const handleChange = (field, value) => {
        setLessonData(prev => ({ ...prev, [field]: value }));
    };

    const handleProcessText = () => {
        if (!fullTextRaw.trim()) return;

        const paragraphs = fullTextRaw.split(/\n\s*\n/).filter(p => p.trim());
        const newTextData = paragraphs.map(p => {
            return p.trim().split(/\s+/).map(word => ({
                berharakat: word,
                gundul: removeHarakat(word),
                terjemahan: '',
                irab: '',
                kamus: '',
                simbol_logat: [],
                tasykil_options: []
            }));
        });

        setLessonData(prev => ({
            ...prev,
            textData: [...(prev.textData || []), ...newTextData]
        }));
        setFullTextRaw('');
    };

    const handleWordChange = (pIndex, wIndex, field, value) => {
        const newData = [...lessonData.textData];
        if (!newData[pIndex]) return;

        if (field === 'tasykil_options') {
            newData[pIndex][wIndex][field] = value;
        } else {
            newData[pIndex][wIndex][field] = value;
            if (field === 'berharakat') {
                newData[pIndex][wIndex].gundul = removeHarakat(value);
            }
        }
        setLessonData(prev => ({ ...prev, textData: newData }));
    };

    const addWord = (pIndex, wIndex) => {
        const newData = [...lessonData.textData];
        if (!newData[pIndex]) return;

        newData[pIndex].splice(wIndex + 1, 0, {
            berharakat: "", gundul: "", terjemahan: "", irab: "", kamus: "", simbol_logat: [], tasykil_options: []
        });
        setLessonData(prev => ({ ...prev, textData: newData }));
    };

    const removeWord = (pIndex, wIndex) => {
        setModal({
            isOpen: true,
            title: 'Hapus Kata',
            message: 'Apakah Anda yakin ingin menghapus kata ini?',
            confirmText: 'Hapus',
            type: 'danger',
            onConfirm: () => {
                const newData = [...lessonData.textData];
                if (newData[pIndex]) {
                    newData[pIndex].splice(wIndex, 1);
                    if (newData[pIndex].length === 0) {
                        newData.splice(pIndex, 1);
                    }
                    setLessonData(prev => ({ ...prev, textData: newData }));
                }
                closeModal();
            }
        });
    };

    const removeParagraph = (pIndex) => {
        setModal({
            isOpen: true,
            title: 'Hapus Paragraf',
            message: 'Apakah Anda yakin ingin menghapus seluruh paragraf ini?',
            confirmText: 'Hapus',
            type: 'danger',
            onConfirm: () => {
                const newData = [...lessonData.textData];
                newData.splice(pIndex, 1);
                setLessonData(prev => ({ ...prev, textData: newData }));
                closeModal();
            }
        });
    };

    const addQuiz = () => {
        setLessonData(prev => ({
            ...prev,
            quizData: [...(prev.quizData || []), {
                question: "",
                context: "",
                options: ["", "", "", ""],
                correctAnswer: 0,
                explanation: ""
            }]
        }));
    };

    const removeQuiz = (qIndex) => {
        setModal({
            isOpen: true,
            title: 'Hapus Pertanyaan',
            message: 'Apakah Anda yakin ingin menghapus pertanyaan ini?',
            confirmText: 'Hapus',
            type: 'danger',
            onConfirm: () => {
                const newQuizData = [...(lessonData.quizData || [])];
                newQuizData.splice(qIndex, 1);
                setLessonData(prev => ({ ...prev, quizData: newQuizData }));
                closeModal();
            }
        });
    };

    const updateQuiz = (qIndex, field, value) => {
        const newQuizData = [...(lessonData.quizData || [])];
        newQuizData[qIndex][field] = value;
        setLessonData(prev => ({ ...prev, quizData: newQuizData }));
    };

    const updateQuizOption = (qIndex, oIndex, value) => {
        const newQuizData = [...(lessonData.quizData || [])];
        const newOptions = [...newQuizData[qIndex].options];
        newOptions[oIndex] = value;
        newQuizData[qIndex].options = newOptions;
        setLessonData(prev => ({ ...prev, quizData: newQuizData }));
    };

    const handleCopyJSON = async () => {
        const { fileNumber, content, ...cleanData } = lessonData;
        await copyToClipboard(JSON.stringify(cleanData, null, 2));
        alert("JSON bab berhasil disalin ke clipboard!");
    };

    const getFilename = () => {
        const sanitizedTitle = (lessonData.title || 'bab').toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-');
        if (lessonData.fileNumber) {
            return `${lessonData.fileNumber}-${sanitizedTitle}.json`;
        }
        return `${sanitizedTitle}.json`;
    };

    const handleDownloadJSON = () => {
        const fileName = getFilename();
        const { fileNumber, content, ...cleanData } = lessonData;
        downloadJSON(cleanData, fileName);
    };

    const handleDownloadXLSX = () => {
        const jsonName = getFilename();
        const xlsxName = jsonName.replace(/\.json$/i, '') + '.xlsx';
        const { fileNumber, content, ...cleanData } = lessonData;
        const success = exportLessonToXLSX(cleanData, xlsxName);
        if (success) {
            alert(`Materi berhasil diunduh dalam format Excel: ${xlsxName}`);
        } else {
            alert("Gagal mengunduh file Excel.");
        }
    };

    const handleSave = () => {
        const filename = getFilename();
        const { fileNumber, content, ...cleanData } = lessonData;

        let previewText = "";
        if (lessonData.textData && lessonData.textData.length > 0) {
            const allWords = lessonData.textData.flatMap(paragraph => (Array.isArray(paragraph) ? paragraph.map(word => word?.gundul || '') : []));
            const fullText = allWords.join(' ').trim();
            previewText = fullText.length > 150 ? fullText.substring(0, 150) + "..." : fullText;
        }

        const bookSlug = lessonData.bookSlug || 'matan-taqrib';
        const updatedLesson = {
            ...cleanData,
            preview: previewText,
            path: lessonData.path || `data/books/${bookSlug}/${filename}`
        };

        if (onSave) {
            onSave(lessonId, updatedLesson);
        }
    };

    return (
        <div className="max-w-7xl mx-auto pb-16">
            <ConfirmationModal
                isOpen={modal.isOpen}
                onClose={closeModal}
                onConfirm={modal.onConfirm}
                title={modal.title}
                message={modal.message}
                confirmText={modal.confirmText}
                confirmVariant={modal.type}
            />

            {/* Header & Actions */}
            <header className="flex flex-wrap justify-between items-center gap-4 mb-6 sticky top-0 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur z-20 py-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-3">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-lg transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali</span>
                    </button>
                    <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-100 truncate max-w-md">
                        {lessonId ? (lessonData.title || 'Edit Bab') : 'Tambah Bab Baru'}
                    </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg font-bold text-xs shadow-sm transition active:scale-95"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan</span>
                    </button>
                    <button
                        onClick={handleCopyJSON}
                        className="flex items-center gap-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 px-3 py-2 rounded-lg font-semibold text-xs shadow-sm transition"
                    >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                    </button>
                    <button
                        onClick={handleDownloadJSON}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg font-bold text-xs shadow-sm transition active:scale-95"
                        title="Unduh berkas JSON bab ini"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download JSON</span>
                    </button>
                    <button
                        onClick={handleDownloadXLSX}
                        className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2 rounded-lg font-bold text-xs shadow-sm transition active:scale-95"
                        title="Unduh berkas Excel (.xlsx)"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Download XLSX</span>
                    </button>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-700 mb-6 overflow-x-auto gap-2">
                {[
                    { id: 'metadata', label: '1. Informasi & Status Akses' },
                    { id: 'text', label: '2. Editor Teks & Logat' },
                    { id: 'quiz', label: '3. Soal & Kuis' }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-5 py-2.5 font-bold text-sm whitespace-nowrap transition-colors rounded-t-lg border-b-2 ${
                            activeTab === tab.id
                                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* TAB 1: METADATA */}
            {activeTab === 'metadata' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                    {/* Access Status Card (isPremium toggle) */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                            Status Akses Bab (Freemium Monetisasi)
                        </label>
                        <div
                            onClick={() => handleChange('isPremium', !lessonData.isPremium)}
                            className={`p-4 rounded-xl border-2 transition cursor-pointer flex items-center justify-between ${
                                lessonData.isPremium
                                    ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/30'
                                    : 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/30'
                            }`}
                        >
                            <div className="flex items-center gap-3.5">
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shadow-sm ${
                                    lessonData.isPremium ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'
                                }`}>
                                    {lessonData.isPremium ? <Lock className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm md:text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                        <span>{lessonData.isPremium ? 'Bab Premium / Berbayar (Kutub Pro)' : 'Bab Gratis (Pratinjau Bebas)'}</span>
                                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                                            lessonData.isPremium ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
                                        }`}>
                                            {lessonData.isPremium ? '"isPremium": true' : '"isPremium": false'}
                                        </span>
                                    </h4>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                        {lessonData.isPremium
                                            ? 'Bab ini akan terkunci (LockedChapterCard). Pembaca harus login dan memiliki akses kitab ini.'
                                            : 'Bab ini bebas dibaca oleh semua pengunjung tanpa perlu membeli atau login.'}
                                    </p>
                                </div>
                            </div>

                            {/* Switch Pill */}
                            <div className={`w-12 h-6 flex items-center rounded-full p-1 duration-300 ${
                                lessonData.isPremium ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'
                            }`}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-300 ${
                                    lessonData.isPremium ? 'translate-x-6' : 'translate-x-0'
                                }`} />
                            </div>
                        </div>
                    </div>

                    {/* Book & Basic Info */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Book Selector */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    Pilih Kitab
                                </label>
                                <select
                                    className="w-full border rounded-xl p-3 text-sm bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 font-semibold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={lessonData.bookSlug}
                                    onChange={(e) => handleChange('bookSlug', e.target.value)}
                                >
                                    {availableBooks.length > 0 ? (
                                        availableBooks.map(b => (
                                            <option key={b.slug} value={b.slug}>{b.title} ({b.slug})</option>
                                        ))
                                    ) : (
                                        <option value="matan-taqrib">Matan Al-Ghayah wat Taqrib (matan-taqrib)</option>
                                    )}
                                </select>
                            </div>

                            {/* Nomor Urut */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    Nomor Urut File (Prefix)
                                </label>
                                <input
                                    type="text"
                                    className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={lessonData.fileNumber || ''}
                                    onChange={(e) => handleChange('fileNumber', e.target.value)}
                                    placeholder="Contoh: 1, 2-1, 2-6 (Opsional)"
                                />
                            </div>

                            {/* Judul Latin */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    Judul Bab (Latin / Indonesia)
                                </label>
                                <input
                                    type="text"
                                    className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={lessonData.title}
                                    onChange={(e) => handleChange('title', e.target.value)}
                                    placeholder="Contoh: Pembatal Wudhu"
                                />
                            </div>

                            {/* Judul Arab */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 text-right">
                                    Judul Bab (Arab)
                                </label>
                                <input
                                    type="text"
                                    className="w-full border rounded-xl p-3 text-right font-arabic text-lg dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={lessonData.titleArabic}
                                    onChange={(e) => handleChange('titleArabic', e.target.value)}
                                    placeholder="فصل في نواقض الوضوء"
                                    dir="rtl"
                                />
                            </div>
                        </div>

                        {/* File Name & Path Preview */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Nama Berkas & Lokasi Simpan
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    readOnly
                                    className="w-full border rounded-xl p-3 bg-slate-50 text-slate-600 text-xs font-mono dark:bg-slate-900 dark:border-slate-700"
                                    value={`src/data/books/${lessonData.bookSlug || 'matan-taqrib'}/${getFilename()}`}
                                />
                                <button
                                    onClick={() => copyToClipboard(`src/data/books/${lessonData.bookSlug || 'matan-taqrib'}/${getFilename()}`)}
                                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3.5 rounded-xl text-xs font-bold dark:bg-slate-700 dark:text-slate-200 transition"
                                    title="Salin Path"
                                >
                                    Copy
                                </button>
                            </div>
                        </div>

                        {/* Terjemahan Lengkap */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Terjemahan Lengkap Bab (Paragraf Bebas)
                            </label>
                            <textarea
                                rows={4}
                                className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none leading-relaxed"
                                value={lessonData.fullTranslation || ''}
                                onChange={(e) => handleChange('fullTranslation', e.target.value)}
                                placeholder="Masukkan terjemahan bahasa Indonesia lengkap untuk bab ini..."
                            />
                        </div>

                        {/* Referensi / Kitab Asli */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Referensi / Catatan Kaki
                            </label>
                            <input
                                type="text"
                                className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                value={lessonData.reference || ''}
                                onChange={(e) => handleChange('reference', e.target.value)}
                                placeholder="Contoh: Matan Al-Ghayah wat Taqrib, Pasal Thaharah hal. 4"
                            />
                        </div>
                    </div>

                    {/* Raw Arab Text Processor */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-1">Konversi Cepat Teks Arab Mentah</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                            Tempelkan teks Arab berharakat di bawah ini untuk otomatis dipecah menjadi kata per kata di Tab Editor Teks.
                        </p>
                        <textarea
                            className="w-full border rounded-xl p-4 h-40 font-arabic text-right text-xl leading-loose dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            value={fullTextRaw}
                            onChange={(e) => setFullTextRaw(e.target.value)}
                            placeholder="والذي ينقض الوضوء ستة أشياء..."
                            dir="rtl"
                        />
                        <button
                            onClick={handleProcessText}
                            className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl font-bold text-xs shadow-sm transition"
                        >
                            Proses Jadi Kata Per Kata →
                        </button>
                    </div>
                </div>
            )}

            {/* TAB 2: TEXT & LOGAT EDITOR */}
            {activeTab === 'text' && (
                <div className="space-y-6 max-w-6xl mx-auto">
                    {lessonData.textData && lessonData.textData.map((paragraph, pIndex) => (
                        <div key={pIndex} className="border border-slate-200 dark:border-slate-700 p-5 rounded-2xl bg-white dark:bg-slate-800 shadow-sm">
                            <div className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-700 pb-2">
                                <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                                    Paragraf {pIndex + 1} ({paragraph.length} Kata)
                                </h3>
                                <button onClick={() => removeParagraph(pIndex)} className="text-red-500 text-xs font-semibold hover:underline">
                                    Hapus Paragraf
                                </button>
                            </div>

                            <div className="space-y-3">
                                <div className="hidden md:grid grid-cols-12 gap-3 text-[11px] font-bold uppercase text-slate-400 tracking-wider mb-1">
                                    <div className="col-span-3 text-right">Teks Arab</div>
                                    <div className="col-span-3">Terjemahan</div>
                                    <div className="col-span-3 text-right">I'rab</div>
                                    <div className="col-span-2">Kamus / Makna</div>
                                    <div className="col-span-1 text-center">Aksi</div>
                                </div>

                                {paragraph.map((word, wIndex) => (
                                    <div key={wIndex} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start py-3 border-b last:border-0 border-slate-100 dark:border-slate-700/60 rounded px-1 transition-colors">
                                        {/* Arab */}
                                        <div className="col-span-3">
                                            <input
                                                className="w-full border rounded-lg p-2 text-right font-arabic text-lg dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                value={word.berharakat || ''}
                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'berharakat', e.target.value)}
                                                dir="rtl"
                                            />
                                        </div>

                                        {/* Terjemahan */}
                                        <div className="col-span-3">
                                            <input
                                                className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                value={word.terjemahan || ''}
                                                placeholder="Arti kata..."
                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'terjemahan', e.target.value)}
                                            />
                                        </div>

                                        {/* Irab */}
                                        <div className="col-span-3">
                                            <input
                                                className="w-full border rounded-lg p-2 text-right font-arabic text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                value={word.irab || ''}
                                                placeholder="فاعل مرفوع..."
                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'irab', e.target.value)}
                                                dir="rtl"
                                            />
                                        </div>

                                        {/* Kamus */}
                                        <div className="col-span-2">
                                            <input
                                                className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                placeholder="Kamus/Penjelasan..."
                                                value={word.kamus || ''}
                                                onChange={(e) => handleWordChange(pIndex, wIndex, 'kamus', e.target.value)}
                                            />
                                        </div>

                                        {/* Actions */}
                                        <div className="col-span-1 flex items-center justify-center gap-1">
                                            <button
                                                onClick={() => addWord(pIndex, wIndex)}
                                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded text-xs font-bold"
                                                title="Sisipkan Kata Setelah Ini"
                                            >
                                                +
                                            </button>
                                            <button
                                                onClick={() => removeWord(pIndex, wIndex)}
                                                className="p-1 text-red-500 hover:bg-red-50 rounded text-xs"
                                                title="Hapus Kata"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}

                    <div className="text-center pt-4">
                        <button
                            onClick={() => {
                                setLessonData(prev => ({
                                    ...prev,
                                    textData: [...(prev.textData || []), [{ berharakat: "", gundul: "", terjemahan: "", irab: "", kamus: "", simbol_logat: [], tasykil_options: [] }]]
                                }));
                            }}
                            className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 px-5 py-2.5 rounded-xl font-bold text-xs transition"
                        >
                            + Tambah Paragraf Baru
                        </button>
                    </div>
                </div>
            )}

            {/* TAB 3: QUIZ */}
            {activeTab === 'quiz' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                    {lessonData.quizData && lessonData.quizData.map((quiz, qIndex) => (
                        <div key={qIndex} className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-2">
                                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Soal Evaluasi #{qIndex + 1}</h3>
                                <button onClick={() => removeQuiz(qIndex)} className="text-red-500 text-xs font-semibold hover:underline">
                                    Hapus Soal
                                </button>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Pertanyaan</label>
                                <input
                                    type="text"
                                    className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                    value={quiz.question || ''}
                                    onChange={(e) => updateQuiz(qIndex, 'question', e.target.value)}
                                    placeholder="Contoh: Apa hukum menyentuh mushaf tanpa wudhu?"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {quiz.options?.map((opt, oIndex) => (
                                    <div key={oIndex} className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            name={`correct-${qIndex}`}
                                            checked={quiz.correctAnswer === oIndex}
                                            onChange={() => updateQuiz(qIndex, 'correctAnswer', oIndex)}
                                            className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                                        />
                                        <input
                                            type="text"
                                            className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                            value={opt || ''}
                                            onChange={(e) => updateQuizOption(qIndex, oIndex, e.target.value)}
                                            placeholder={`Pilihan ${String.fromCharCode(65 + oIndex)}`}
                                        />
                                    </div>
                                ))}
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Penjelasan / Pembahasan</label>
                                <textarea
                                    rows={2}
                                    className="w-full border rounded-xl p-2.5 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                    value={quiz.explanation || ''}
                                    onChange={(e) => updateQuiz(qIndex, 'explanation', e.target.value)}
                                    placeholder="Penjelasan mengapa jawaban tersebut benar..."
                                />
                            </div>
                        </div>
                    ))}

                    <div className="text-center pt-2">
                        <button
                            onClick={addQuiz}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-sm transition"
                        >
                            + Tambah Soal Kuis
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioEditor;
