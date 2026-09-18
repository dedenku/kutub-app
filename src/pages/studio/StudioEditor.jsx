import React, { useState, useEffect, useContext } from 'react';
import { removeHarakat, copyToClipboard, downloadJSON, exportLessonToXLSX } from '../../utils/studioUtils';
import { convertDigitsToArabic } from '../../lib/utils';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import { 
  Lock, CheckCircle2, BookOpen, Save, Copy, Download, FileSpreadsheet, 
  ArrowLeft, Eye, X, BookMarked, Sparkles, HelpCircle, ChevronDown, ChevronUp,
  FileText, Layers, Check
} from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import LessonContent from '../../components/learning/LessonContent';
import FullTranslation from '../../components/learning/FullTranslation';
import BottomSlider from '../../components/ui/BottomSlider';
import Quiz from '../../components/learning/Quiz';
import TasykilMode from '../../components/learning/TasykilMode';

const PRESET_LOGAT = [
  { label: 'م (Mubtada)', val: 'top-right:م' },
  { label: 'خ (Khabar)', val: 'bottom:خ' },
  { label: "ف (Fa'il)", val: 'top-left:ف' },
  { label: "ن (Naibul Fa'il)", val: 'top-left:ن' },
  { label: "مـ (Maf'ul)", val: 'bottom:مـ' },
  { label: 'حـ (Hal)', val: 'bottom:حـ' },
  { label: 'مضاف إليه', val: 'bottom:مضاف إليه' }
];

const StudioEditor = ({ initialData, lessonId, availableBooks = [], onBack, onSave }) => {
    const { settings, updateSettings } = useContext(AppContext);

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
                    return {
                        berharakat: cleanWord.berharakat || '',
                        gundul: cleanWord.gundul || removeHarakat(cleanWord.berharakat || ''),
                        terjemahan: cleanWord.terjemahan || '',
                        simbol_logat: cleanWord.simbol_logat || '',
                        pegon_id: cleanWord.pegon_id || cleanWord.pegon || '',
                        pegon_su: cleanWord.pegon_su || '',
                        pegon_jv: cleanWord.pegon_jv || '',
                        irab: cleanWord.irab || '',
                        kamus: cleanWord.kamus || '',
                        tasykil_options: cleanWord.tasykil_options || '',
                        isDecoratedTitle: Boolean(cleanWord.isDecoratedTitle),
                        isTitle: Boolean(cleanWord.isTitle),
                        isNewLine: Boolean(cleanWord.isNewLine)
                    };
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
    const [pegonDisplayTab, setPegonDisplayTab] = useState('id'); // 'id' | 'su' | 'jv'
    const [expandedWords, setExpandedWords] = useState({}); // Key: `${pIndex}-${wIndex}`
    const [toastMessage, setToastMessage] = useState('');

    const [modal, setModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: null,
        type: 'danger'
    });

    // Preview States
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewSliderState, setPreviewSliderState] = useState({ isOpen: false, content: null, title: '' });
    const [showFullTransPreview, setShowFullTransPreview] = useState(true);
    const [previewQuizMode, setPreviewQuizMode] = useState(false);
    const [previewTasykilMode, setPreviewTasykilMode] = useState(false);

    useEffect(() => {
        if (initialData) {
            setLessonData(normalizeLessonData(initialData));
        }
    }, [initialData, lessonId]);

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 2500);
    };

    const closeModal = () => setModal({ ...modal, isOpen: false });

    const handleChange = (field, value) => {
        setLessonData(prev => ({ ...prev, [field]: value }));
    };

    const toggleWordExpand = (pIndex, wIndex) => {
        const key = `${pIndex}-${wIndex}`;
        setExpandedWords(prev => ({ ...prev, [key]: !prev[key] }));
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
                simbol_logat: '',
                pegon_id: '',
                pegon_su: '',
                pegon_jv: '',
                tasykil_options: '',
                isDecoratedTitle: false,
                isTitle: false,
                isNewLine: false
            }));
        });

        setLessonData(prev => ({
            ...prev,
            textData: [...(prev.textData || []), ...newTextData]
        }));
        setFullTextRaw('');
        showToast('Teks Arab berhasil diproses ke paragraf!');
    };

    const handleWordChange = (pIndex, wIndex, field, value) => {
        const newData = [...lessonData.textData];
        if (!newData[pIndex]) return;

        const updatedWord = { ...newData[pIndex][wIndex], [field]: value };
        if (field === 'berharakat' && (!updatedWord.gundul || updatedWord.gundul === removeHarakat(newData[pIndex][wIndex].berharakat))) {
            updatedWord.gundul = removeHarakat(value);
        }

        newData[pIndex][wIndex] = updatedWord;
        setLessonData(prev => ({ ...prev, textData: newData }));
    };

    const addWord = (pIndex, wIndex) => {
        const newData = [...lessonData.textData];
        if (!newData[pIndex]) return;

        newData[pIndex].splice(wIndex + 1, 0, {
            berharakat: "", gundul: "", terjemahan: "", irab: "", kamus: "",
            simbol_logat: "", pegon_id: "", pegon_su: "", pegon_jv: "",
            tasykil_options: "", isDecoratedTitle: false, isTitle: false, isNewLine: false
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
            message: `Apakah Anda yakin ingin menghapus Paragraf #${pIndex + 1}?`,
            confirmText: 'Hapus Paragraf',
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
            quizData: [
                ...(prev.quizData || []),
                {
                    question: "",
                    context: "",
                    options: ["", "", "", ""],
                    correctAnswer: 0,
                    explanation: ""
                }
            ]
        }));
    };

    const removeQuiz = (qIndex) => {
        setModal({
            isOpen: true,
            title: 'Hapus Soal Kuis',
            message: `Apakah Anda yakin ingin menghapus Soal #${qIndex + 1}?`,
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
        showToast("JSON bab berhasil disalin!");
    };

    const getFilename = () => {
        const sanitizedTitle = (lessonData.title || 'bab').toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-');
        if (lessonData.fileNumber) {
            return `${lessonData.fileNumber}-${sanitizedTitle}.json`;
        }
        return `${sanitizedTitle}.json`;
    };

    const handleCopyFilenameOnly = async () => {
        const fileName = getFilename();
        await copyToClipboard(fileName);
        showToast(`Nama file disalin: ${fileName}`);
    };

    const handleCopyFullPath = async () => {
        const path = `src/data/books/${lessonData.bookSlug || 'matan-taqrib'}/${getFilename()}`;
        await copyToClipboard(path);
        showToast(`Path file disalin: ${path}`);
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
            showToast(`Materi berhasil diunduh: ${xlsxName}`);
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
            showToast("Materi berhasil disimpan!");
        }
    };

    // Helper data format for BookPage preview
    const previewDataForBookPage = {
        title: lessonData.title || 'Pratinjau Bab',
        titleArabic: lessonData.titleArabic || '',
        description: lessonData.description || '',
        fullTranslation: lessonData.fullTranslation || '',
        textData: lessonData.textData || [],
        quiz: lessonData.quizData || []
    };

    return (
        <div className="max-w-7xl mx-auto pb-16">
            {/* Toast Notification */}
            {toastMessage && (
                <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl shadow-2xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>{toastMessage}</span>
                </div>
            )}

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
                    {/* Tombol Preview BookPage */}
                    <button
                        onClick={() => setIsPreviewOpen(true)}
                        className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-3.5 py-2 rounded-lg font-bold text-xs shadow-md transition active:scale-95"
                        title="Tampilkan Pratinjau Pembaca BookPage"
                    >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview BookPage</span>
                    </button>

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
                        className={`pb-3 px-4 text-sm font-bold border-b-2 transition whitespace-nowrap ${
                            activeTab === tab.id
                                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* TAB 1: METADATA & ACCESS */}
            {activeTab === 'metadata' && (
                <div className="space-y-6 max-w-4xl mx-auto">
                    {/* Status Akses Freemium Card */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between cursor-pointer" onClick={() => handleChange('isPremium', !lessonData.isPremium)}>
                            <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-xl ${lessonData.isPremium ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'}`}>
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

                        {/* File Name & Path Preview with Separate Copy Options */}
                        <div className="space-y-3">
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Berkas & Lokasi Simpan
                            </label>
                            
                            {/* Baris 1: Nama File Saja */}
                            <div>
                                <span className="text-[11px] text-slate-400 font-semibold block mb-1">Nama File:</span>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        className="w-full border rounded-xl p-2.5 bg-slate-50 text-slate-700 font-mono text-xs dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200"
                                        value={getFilename()}
                                    />
                                    <button
                                        onClick={handleCopyFilenameOnly}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5"
                                        title="Salin Nama File Saja"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Salin Nama File</span>
                                    </button>
                                </div>
                            </div>

                            {/* Baris 2: Full Path File */}
                            <div>
                                <span className="text-[11px] text-slate-400 font-semibold block mb-1">Full Path:</span>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        className="w-full border rounded-xl p-2.5 bg-slate-50 text-slate-500 font-mono text-xs dark:bg-slate-900 dark:border-slate-700 dark:text-slate-400"
                                        value={`src/data/books/${lessonData.bookSlug || 'matan-taqrib'}/${getFilename()}`}
                                    />
                                    <button
                                        onClick={handleCopyFullPath}
                                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3.5 rounded-xl text-xs font-bold dark:bg-slate-700 dark:text-slate-200 transition shrink-0 flex items-center gap-1.5"
                                        title="Salin Full Path"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Salin Path</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Terjemahan Utuh */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Terjemahan Lengkap (Paragraf)
                            </label>
                            <textarea
                                rows={4}
                                className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                value={lessonData.fullTranslation || ''}
                                onChange={(e) => handleChange('fullTranslation', e.target.value)}
                                placeholder="Terjemahan lengkap teks bab dalam satu atau beberapa paragraf..."
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: TEXT & LOGAT */}
            {activeTab === 'text' && (
                <div className="space-y-6">
                    {/* Raw Text Input Card */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
                            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-emerald-600" />
                                <span>Input Teks Arab Mentah (Auto-Split Paragraf & Kata)</span>
                            </h3>

                            {/* Tab Pegon Language Selector */}
                            <div className="flex items-center bg-slate-100 dark:bg-slate-700 p-1 rounded-xl text-xs font-semibold">
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 px-2">Pegon:</span>
                                <button
                                    onClick={() => setPegonDisplayTab('id')}
                                    className={`px-2.5 py-0.5 rounded-lg transition ${
                                        pegonDisplayTab === 'id' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white font-bold shadow-sm' : 'text-slate-500 dark:text-slate-300'
                                    }`}
                                >
                                    Indonesia
                                </button>
                                <button
                                    onClick={() => setPegonDisplayTab('su')}
                                    className={`px-2.5 py-0.5 rounded-lg transition ${
                                        pegonDisplayTab === 'su' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white font-bold shadow-sm' : 'text-slate-500 dark:text-slate-300'
                                    }`}
                                >
                                    Sunda
                                </button>
                                <button
                                    onClick={() => setPegonDisplayTab('jv')}
                                    className={`px-2.5 py-0.5 rounded-lg transition ${
                                        pegonDisplayTab === 'jv' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white font-bold shadow-sm' : 'text-slate-500 dark:text-slate-300'
                                    }`}
                                >
                                    Jawa
                                </button>
                            </div>
                        </div>

                        <textarea
                            rows={3}
                            className="w-full border rounded-xl p-3 font-arabic text-lg text-right dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                            placeholder="Tempel teks Arab berharakat di sini... (Pisahkan dengan baris kosong untuk paragraf baru)"
                            value={fullTextRaw}
                            onChange={(e) => setFullTextRaw(e.target.value)}
                            dir="rtl"
                        />

                        <div className="flex justify-end">
                            <button
                                onClick={handleProcessText}
                                disabled={!fullTextRaw.trim()}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs transition disabled:opacity-50"
                            >
                                Proses Menjadi Kata & Paragraf
                            </button>
                        </div>
                    </div>

                    {/* Word Editor by Paragraph */}
                    {lessonData.textData && lessonData.textData.map((paragraph, pIndex) => (
                        <div key={pIndex} className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-2">
                                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Paragraf #{pIndex + 1} ({paragraph.length} Kata)
                                </h4>
                                <button
                                    onClick={() => removeParagraph(pIndex)}
                                    className="text-red-500 hover:text-red-700 text-xs font-semibold"
                                >
                                    Hapus Paragraf
                                </button>
                            </div>

                            {/* Header Kolom */}
                            <div className="grid grid-cols-12 gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
                                <span className="col-span-2 text-right">Berharakat</span>
                                <span className="col-span-2 text-right">Gundul</span>
                                <span className="col-span-2">Terjemahan</span>
                                <span className="col-span-2 font-mono text-emerald-600">Simbol Logat</span>
                                <span className="col-span-2">
                                    Pegon ({pegonDisplayTab === 'id' ? 'ID' : pegonDisplayTab === 'su' ? 'SU' : 'JV'})
                                </span>
                                <span className="col-span-1 text-center">Format</span>
                                <span className="col-span-1 text-center">Aksi</span>
                            </div>

                            <div className="space-y-2">
                                {paragraph.map((word, wIndex) => {
                                    const isExpanded = expandedWords[`${pIndex}-${wIndex}`];

                                    return (
                                        <div key={wIndex} className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/50 hover:border-slate-300 dark:hover:border-slate-600 transition space-y-2">
                                            {/* Baris Utama */}
                                            <div className="grid grid-cols-12 gap-2 items-center">
                                                {/* 1. Berharakat */}
                                                <div className="col-span-2">
                                                    <input
                                                        className="w-full border rounded-lg p-2 text-right font-arabic font-bold text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                        value={word.berharakat || ''}
                                                        onChange={(e) => handleWordChange(pIndex, wIndex, 'berharakat', e.target.value)}
                                                        dir="rtl"
                                                    />
                                                </div>

                                                {/* 2. Gundul */}
                                                <div className="col-span-2">
                                                    <input
                                                        className="w-full border rounded-lg p-2 text-right font-arabic text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-500 dark:text-slate-400"
                                                        value={word.gundul || ''}
                                                        onChange={(e) => handleWordChange(pIndex, wIndex, 'gundul', e.target.value)}
                                                        dir="rtl"
                                                    />
                                                </div>

                                                {/* 3. Terjemahan */}
                                                <div className="col-span-2">
                                                    <input
                                                        className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                        placeholder="Arti kata..."
                                                        value={word.terjemahan || ''}
                                                        onChange={(e) => handleWordChange(pIndex, wIndex, 'terjemahan', e.target.value)}
                                                    />
                                                </div>

                                                {/* 4. Simbol Logat */}
                                                <div className="col-span-2">
                                                    <input
                                                        className="w-full border rounded-lg p-2 text-xs font-mono dark:bg-slate-700 dark:border-slate-600 text-emerald-600 dark:text-emerald-400 font-bold"
                                                        placeholder="top-right:م, [bottom:خ]"
                                                        value={
                                                            Array.isArray(word.simbol_logat)
                                                                ? word.simbol_logat.map(s => typeof s === 'object' ? `${s.position}:${s.symbol}` : s).join(', ')
                                                                : (word.simbol_logat || '')
                                                        }
                                                        onChange={(e) => handleWordChange(pIndex, wIndex, 'simbol_logat', e.target.value)}
                                                    />
                                                </div>

                                                {/* 5. Pegon Sesuai Tab Aktif */}
                                                <div className="col-span-2">
                                                    {pegonDisplayTab === 'id' && (
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="Pegon ID..."
                                                            value={word.pegon_id || ''}
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'pegon_id', e.target.value)}
                                                        />
                                                    )}
                                                    {pegonDisplayTab === 'su' && (
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="Pegon Sunda..."
                                                            value={word.pegon_su || ''}
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'pegon_su', e.target.value)}
                                                        />
                                                    )}
                                                    {pegonDisplayTab === 'jv' && (
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="Pegon Jawa..."
                                                            value={word.pegon_jv || ''}
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'pegon_jv', e.target.value)}
                                                        />
                                                    )}
                                                </div>

                                                {/* 6. Tombol Expand Detail & Format Tag */}
                                                <div className="col-span-1 flex items-center justify-center gap-1">
                                                    <button
                                                        onClick={() => toggleWordExpand(pIndex, wIndex)}
                                                        className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-0.5 transition ${
                                                            isExpanded || word.irab || word.kamus || word.tasykil_options || word.isDecoratedTitle || word.isTitle || word.isNewLine
                                                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-bold'
                                                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                                        }`}
                                                        title="Buka I'rab, Kamus, Tasykil Distraktor, dan Format Baris"
                                                    >
                                                        <span>Detail</span>
                                                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                                    </button>
                                                </div>

                                                {/* 7. Actions */}
                                                <div className="col-span-1 flex items-center justify-center gap-1">
                                                    <button
                                                        onClick={() => addWord(pIndex, wIndex)}
                                                        className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded text-xs font-bold"
                                                        title="Sisipkan Kata Setelah Ini"
                                                    >
                                                        +
                                                    </button>
                                                    <button
                                                        onClick={() => removeWord(pIndex, wIndex)}
                                                        className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded text-xs"
                                                        title="Hapus Kata"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Baris Ekstra Detail (Expandable) */}
                                            {isExpanded && (
                                                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs animate-in fade-in">
                                                    {/* I'rab */}
                                                    <div className="md:col-span-4">
                                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                                            I'rab Nahwu
                                                        </label>
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-right font-arabic text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="مبتدأ مرفوع بالضمة..."
                                                            value={word.irab || ''}
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'irab', e.target.value)}
                                                            dir="rtl"
                                                        />
                                                    </div>

                                                    {/* Kamus */}
                                                    <div className="md:col-span-3">
                                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                                            Kamus / Mu'jam
                                                        </label>
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-xs dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="Akar kata / makna..."
                                                            value={word.kamus || ''}
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'kamus', e.target.value)}
                                                        />
                                                    </div>

                                                    {/* Tasykil Options */}
                                                    <div className="md:col-span-3">
                                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                                            Opsi Distraktor Tasykil
                                                        </label>
                                                        <input
                                                            className="w-full border rounded-lg p-2 text-xs font-arabic dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100"
                                                            placeholder="بِسْمِ, بِسْمَ, بِسْمُ"
                                                            value={
                                                                Array.isArray(word.tasykil_options)
                                                                    ? word.tasykil_options.join(', ')
                                                                    : (word.tasykil_options || '')
                                                            }
                                                            onChange={(e) => handleWordChange(pIndex, wIndex, 'tasykil_options', e.target.value)}
                                                        />
                                                    </div>

                                                    {/* Format Baris Tags */}
                                                    <div className="md:col-span-2">
                                                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                                            Tag Format
                                                        </label>
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleWordChange(pIndex, wIndex, 'isNewLine', !word.isNewLine)}
                                                                className={`px-2 py-1 rounded text-[11px] font-bold transition ${
                                                                    word.isNewLine ? 'bg-amber-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                                }`}
                                                                title="↵ Baris Baru"
                                                            >
                                                                ↵
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleWordChange(pIndex, wIndex, 'isTitle', !word.isTitle)}
                                                                className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                                                                    word.isTitle ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                                }`}
                                                                title="--- Judul Subbab ---"
                                                            >
                                                                Judul
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleWordChange(pIndex, wIndex, 'isDecoratedTitle', !word.isDecoratedTitle)}
                                                                className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                                                                    word.isDecoratedTitle ? 'bg-purple-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                                }`}
                                                                title="=== Judul Berdekorasi ==="
                                                            >
                                                                🌟
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    <div className="text-center pt-4">
                        <button
                            onClick={() => {
                                setLessonData(prev => ({
                                    ...prev,
                                    textData: [...(prev.textData || []), [{ berharakat: "", gundul: "", terjemahan: "", irab: "", kamus: "", simbol_logat: "", pegon_id: "", pegon_su: "", pegon_jv: "", tasykil_options: "", isDecoratedTitle: false, isTitle: false, isNewLine: false }]]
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

                            {/* Teks Konteks / Potongan Ayat Arab (Context) */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 flex items-center justify-between">
                                    <span>Konteks / Ayat / Potongan Teks Arab (Opsional)</span>
                                    <span className="text-[10px] text-slate-400 font-normal">Ditampilkan besar di atas pertanyaan</span>
                                </label>
                                <input
                                    type="text"
                                    dir="rtl"
                                    className="w-full border rounded-xl p-3 text-base font-arabic font-bold text-right dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={quiz.context || ''}
                                    onChange={(e) => updateQuiz(qIndex, 'context', e.target.value)}
                                    placeholder="مثال: يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ..."
                                />
                            </div>

                            {/* Pertanyaan */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    Pertanyaan
                                </label>
                                <input
                                    type="text"
                                    className="w-full border rounded-xl p-3 text-sm dark:bg-slate-700 dark:border-slate-600 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    value={quiz.question || ''}
                                    onChange={(e) => updateQuiz(qIndex, 'question', e.target.value)}
                                    placeholder="Contoh: Apa kedudukan i'rab kata yang bergaris bawah di atas?"
                                />
                            </div>

                            {/* Pilihan Ganda */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    Pilihan Jawaban (Pilih radio untuk Kunci Jawaban Benar)
                                </label>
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
                            </div>

                            {/* Pembahasan */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    Penjelasan / Pembahasan
                                </label>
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

            {/* ========================================================================= */}
            {/* PRATINJAU BOOKPAGE MODAL (KOMPONEN ASLI BOOKPAGE DI ATAS LAYAR STUDIO)     */}
            {/* ========================================================================= */}
            {isPreviewOpen && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex flex-col items-center justify-start p-2 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200">
                    <div className="w-full max-w-5xl bg-background text-foreground border border-border shadow-2xl rounded-2xl sm:rounded-3xl flex flex-col overflow-hidden my-auto max-h-[95vh]">
                        
                        {/* Header Toolbar Pratinjau */}
                        <div className="sticky top-0 z-30 bg-card border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-2">
                                <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-full text-xs font-bold">
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Pratinjau BookPage</span>
                                </span>
                                <h3 className="text-sm font-bold text-foreground truncate max-w-xs hidden sm:block">
                                    {lessonData.title || 'Materi'}
                                </h3>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setShowFullTransPreview(!showFullTransPreview)}
                                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                                        showFullTransPreview ? 'bg-primary/10 text-primary border-primary/30' : 'bg-muted text-muted-foreground border-border'
                                    }`}
                                >
                                    <BookMarked className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Terjemahan Utuh</span>
                                </button>

                                {lessonData.quizData?.length > 0 && (
                                    <button
                                        onClick={() => setPreviewQuizMode(!previewQuizMode)}
                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                                            previewQuizMode ? 'bg-blue-600 text-white' : 'bg-blue-500/10 text-blue-600 border-blue-500/30'
                                        }`}
                                    >
                                        <HelpCircle className="w-3.5 h-3.5" />
                                        <span>Tes Kuis</span>
                                    </button>
                                )}

                                <button
                                    onClick={() => {
                                        setIsPreviewOpen(false);
                                        setPreviewQuizMode(false);
                                        setPreviewTasykilMode(false);
                                    }}
                                    className="p-2 rounded-xl bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition ml-1"
                                    title="Tutup Pratinjau"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Quick Settings Bar */}
                        <div className="bg-muted/40 border-b border-border px-4 sm:px-6 py-2 flex items-center justify-between gap-2 overflow-x-auto text-xs shrink-0">
                            <div className="flex items-center gap-2 min-w-max">
                                <span className="text-[11px] font-bold text-muted-foreground mr-1">Pengaturan Baca:</span>
                                
                                <button
                                    onClick={() => updateSettings({ isHarakatMode: !settings.isHarakatMode })}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                        settings.isHarakatMode ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-muted-foreground border-border'
                                    }`}
                                >
                                    Harakat ({settings.isHarakatMode ? 'Tampil' : 'Sembunyi'})
                                </button>

                                <button
                                    onClick={() => updateSettings({ isNgaLogatMode: !settings.isNgaLogatMode, showAllNgaLogat: !settings.isNgaLogatMode })}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                        settings.isNgaLogatMode ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-muted-foreground border-border'
                                    }`}
                                >
                                    Simbol Logat ({settings.isNgaLogatMode ? 'Tampil' : 'Sembunyi'})
                                </button>

                                <button
                                    onClick={() => updateSettings({ isPegonMode: !settings.isPegonMode, showAllPegon: !settings.isPegonMode })}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                        settings.isPegonMode ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-muted-foreground border-border'
                                    }`}
                                >
                                    Pegon ({settings.isPegonMode ? 'Tampil' : 'Sembunyi'})
                                </button>

                                <select
                                    value={settings.translationLang || 'indonesia'}
                                    onChange={(e) => updateSettings({ translationLang: e.target.value })}
                                    className="px-2.5 py-1 rounded-lg bg-background border border-border text-xs font-semibold text-foreground focus:outline-none"
                                >
                                    <option value="indonesia">Bahasa Indonesia</option>
                                    <option value="pegon_id">Pegon Indonesia</option>
                                    <option value="pegon_su">Pegon Sunda</option>
                                    <option value="pegon_jv">Pegon Jawa</option>
                                </select>
                            </div>
                        </div>

                        {/* Kontainer Pembaca BookPage Asli */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-muted/10">
                            {previewQuizMode ? (
                                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm max-w-3xl mx-auto">
                                    <Quiz
                                        lessonData={previewDataForBookPage}
                                        onFinishQuiz={() => setPreviewQuizMode(false)}
                                        lessonId="preview"
                                    />
                                </div>
                            ) : (
                                <div className="bg-card text-card-foreground border border-border shadow-sm rounded-xl sm:rounded-2xl p-6 sm:p-10 max-w-3xl mx-auto space-y-4">
                                    {/* Judul Bab BookPage */}
                                    <div className="text-center mb-8 border-b border-border/50 pb-6">
                                        {lessonData.titleArabic && (
                                            <h2 className="font-arabic text-3xl md:text-4xl text-primary font-bold mb-2 tracking-wide">
                                                {lessonData.titleArabic}
                                            </h2>
                                        )}
                                        <h3 className="text-xl md:text-2xl font-bold text-foreground">
                                            {lessonData.title || 'Judul Bab'}
                                        </h3>
                                        <div className="w-20 h-1 bg-primary mx-auto mt-4 rounded-full opacity-70"></div>
                                    </div>

                                    {/* Konten Pelajaran BookPage (LessonContent) */}
                                    <div className="mt-4 leading-relaxed">
                                        <LessonContent
                                            lessonData={previewDataForBookPage}
                                            setSliderState={setPreviewSliderState}
                                            globalFocusId={null}
                                            setGlobalFocusId={() => {}}
                                            fullTranslationContent={
                                                lessonData.fullTranslation ? (
                                                    <div className="mt-6">
                                                        <FullTranslation
                                                            text={lessonData.fullTranslation}
                                                            isVisible={showFullTransPreview}
                                                        />
                                                    </div>
                                                ) : null
                                            }
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Word detail slider in preview */}
                        <BottomSlider
                            isOpen={previewSliderState.isOpen}
                            onClose={() => setPreviewSliderState(s => ({ ...s, isOpen: false }))}
                        >
                            {previewSliderState.content}
                        </BottomSlider>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioEditor;
