import React, { useState, useContext, useMemo } from 'react';
import {
    X, Maximize2, Minimize2, ChevronLeft, ChevronRight,
    Hash, AlignJustify, Eye, ArrowLeft, BookOpen, Layers
} from 'lucide-react';
import { AppContext } from '../../../contexts/AppContext';
import LessonContent from '../../learning/LessonContent';
import LearningToolbar from '../../learning/LearningToolbar';
import BottomSlider from '../../ui/BottomSlider';
import TasykilMode from '../../learning/TasykilMode';
import Quiz from '../../learning/Quiz';
import ThemeToggle from '../../ui/ThemeToggle';
import { formatArabicNumerals } from '../../../lib/utils';

/**
 * AdminLivePreviewModal
 * Pratinjau Naskah Kitab Sistem 100% Identik dengan Halaman Baca Perpustakaan Santri.
 * Terintegrasi penuh dengan LearningToolbar di sidebar kanan (collapsible),
 * BottomSlider (I'rab & Kamus), TasykilMode, Quiz, dan variabel CSS tipografi.
 */
export const AdminLivePreviewModal = ({ 
    isOpen, 
    onClose, 
    lessonData, 
    bookData, 
    config, 
    onConfigChange 
}) => {
    const globalContext = useContext(AppContext);

    const [isFullscreen, setIsFullscreen] = useState(true); // Default langsung layar penuh
    const [showFullTranslation, setShowFullTranslation] = useState(false);
    const [isRightSidebarCollapsed, setIsRightSidebarCollapsed] = useState(false);
    const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
    const [isQuizMode, setIsQuizMode] = useState(false);

    // State untuk slider I'rab / Kamus saat kata diklik
    const [sliderState, setSliderState] = useState({ isOpen: false });

    // State lokal sakelar toolbar yang dapat diubah langsung di sidebar
    const [toolbarOverrides, setToolbarOverrides] = useState({});

    // Ekstrak setelan tipografi dari config sistem
    const textSettings = config?.defaultTextSettings || {};
    const syairSettings = config?.syair || {};

    // Context value terisolasi (scoped) yang menggabungkan config admin + toolbar overrides
    const scopedSettings = useMemo(() => {
        return {
            ...(globalContext?.settings || {}),
            ...(config?.defaultFeatures || {}),
            ...(config?.defaultTextSettings || {}),
            syair: syairSettings,
            ...toolbarOverrides
        };
    }, [globalContext?.settings, config, syairSettings, toolbarOverrides]);

    const scopedContextValue = useMemo(() => {
        return {
            ...(globalContext || {}),
            settings: scopedSettings,
            updateSettings: (partial) => {
                setToolbarOverrides(prev => ({ ...prev, ...partial }));
                // Jika ingin perubahan juga diteruskan ke parent config admin
                if (onConfigChange) {
                    onConfigChange(prev => ({
                        ...prev,
                        defaultFeatures: {
                            ...(prev.defaultFeatures || {}),
                            ...partial
                        },
                        defaultTextSettings: {
                            ...(prev.defaultTextSettings || {}),
                            ...partial
                        }
                    }));
                }
            }
        };
    }, [globalContext, scopedSettings, onConfigChange]);

    if (!isOpen || !lessonData) return null;

    // Hitung statistik kata & paragraf
    const totalWords = (lessonData.textData || []).reduce(
        (acc, p) => acc + (Array.isArray(p) ? p.length : 0), 0
    );
    const totalParagraphs = (lessonData.textData || []).length;

    const handleExitTasykil = () => {
        setToolbarOverrides(prev => ({ ...prev, isTasykilMode: false }));
    };

    // Variabel CSS yang diinjeksi ke kanvas naskah
    const canvasCssVars = {
        '--arabic-font-size': `${scopedSettings.arabicSize || 1.35}rem`,
        '--arabic-line-height': scopedSettings.lineHeight || 2.5,
        '--word-spacing': `${scopedSettings.wordSpacing || 0.25}rem`,
        '--arabic-font-family': scopedSettings.arabicFontFamily || '"Noto Naskh Arabic", serif',
        '--ngalogat-font-size': `${(scopedSettings.arabicSize || 1.35) * (scopedSettings.simbolLogatSizeScale !== undefined ? scopedSettings.simbolLogatSizeScale : 0.6)}rem`,
        '--pegon-font-size': `${scopedSettings.pegonSize || 0.9}rem`,
        '--tooltip-font-size': `${scopedSettings.tooltipSize || 0.6}rem`,
        '--translation-line-height': scopedSettings.translationLineHeight || 1.3,
        '--translation-margin-top': scopedSettings.translationMarginTop || '0.75rem',
        '--translation-margin-bottom': scopedSettings.translationMarginBottom || '1rem',
        '--toast-padding-top': config?.layout?.pt_toast || '0.5rem',
        '--toast-margin-bottom': config?.layout?.mb_toast || '1.25rem',
    };

    return (
        <AppContext.Provider value={scopedContextValue}>
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-0 sm:p-2 md:p-3 bg-black/80 backdrop-blur-sm animate-in fade-in">
                <div
                    className={`bg-background text-foreground border border-border flex flex-col shadow-2xl transition-all duration-300 overflow-hidden ${
                        isFullscreen
                            ? 'fixed inset-0 rounded-none w-screen h-screen'
                            : 'w-full max-w-[96vw] xl:max-w-7xl h-[94vh] rounded-2xl sm:rounded-3xl'
                    }`}
                >
                    {/* Header Atas Modal */}
                    <header className="flex items-center justify-between px-4 py-2.5 border-b border-border shrink-0 bg-card/90 backdrop-blur-xs">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <Eye className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xs sm:text-sm font-bold text-foreground truncate">
                                        Pratinjau Naskah Sistem (100% Identik Perpustakaan)
                                    </h3>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hidden sm:inline-block shrink-0">
                                        Mode Baca Santri
                                    </span>
                                </div>
                                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                                    {bookData?.title || 'Kitab'} &bull; {lessonData?.title || 'Bab'}
                                </p>
                            </div>
                        </div>

                        {/* Statistik Ringkas */}
                        <div className="hidden lg:flex items-center gap-2.5 px-3 py-1 bg-muted/50 rounded-xl border border-border/60 text-[11px] shrink-0">
                            <span className="flex items-center gap-1 text-muted-foreground">
                                <Hash className="w-3.5 h-3.5" />
                                <strong className="text-foreground">{totalWords}</strong> kata
                            </span>
                            <div className="w-px h-3 bg-border" />
                            <span className="flex items-center gap-1 text-muted-foreground">
                                <AlignJustify className="w-3.5 h-3.5" />
                                <strong className="text-foreground">{totalParagraphs}</strong> paragraf
                            </span>
                        </div>

                        {/* Kontrol Window */}
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <button
                                type="button"
                                onClick={() => setIsFullscreen(f => !f)}
                                className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition cursor-pointer"
                                title={isFullscreen ? 'Perkecil Modal' : 'Layar Penuh (Fullscreen)'}
                            >
                                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-destructive rounded-lg hover:bg-muted transition cursor-pointer"
                                title="Tutup Pratinjau (Kembali ke Pengaturan)"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </header>

                    {/* Kontainer Utama: 2 Kolom (Naskah Kitab di Kiri/Tengah + LearningToolbar di Kanan) */}
                    <div className="flex-1 flex overflow-hidden relative">
                        {/* AREA UTAMA / KERTAS NASKAH */}
                        <main className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 bg-muted/20">
                            {/* MODE KUIS INTERAKTIF */}
                            {isQuizMode ? (
                                <div className="max-w-3xl mx-auto space-y-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsQuizMode(false)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition cursor-pointer shadow-xs"
                                    >
                                        <ArrowLeft className="w-3.5 h-3.5" />
                                        <span>Kembali ke Naskah Baca</span>
                                    </button>
                                    <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-sm p-4 sm:p-6">
                                        <Quiz
                                            lessonData={lessonData}
                                            onFinishQuiz={() => setIsQuizMode(false)}
                                            lessonId={lessonData.id}
                                        />
                                    </div>
                                </div>
                            ) : scopedSettings.isTasykilMode ? (
                                /* MODE TASYKIL INTERAKTIF */
                                <div className="max-w-4xl mx-auto space-y-4">
                                    <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-sm">
                                        <TasykilMode
                                            lessonData={lessonData}
                                            setSliderState={setSliderState}
                                            onExit={handleExitTasykil}
                                            isEmbedded={true}
                                        />
                                    </div>
                                </div>
                            ) : (
                                /* MODE BACA NASKAH STANDAR */
                                <div className="max-w-4xl mx-auto">
                                    <div 
                                        style={canvasCssVars}
                                        className="bg-card text-card-foreground border border-border shadow-xs rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 min-h-[60vh] space-y-4"
                                    >
                                        {/* Header Bab */}
                                        <div className="text-center mb-6 pb-5 border-b border-border/50">
                                            {lessonData.titleArabic && (
                                                <h2 className="font-arabic text-2xl sm:text-3xl md:text-4xl text-primary font-bold mb-2">
                                                    {formatArabicNumerals(lessonData.titleArabic, scopedSettings?.arabicNumeralPreference || 'arabic')}
                                                </h2>
                                            )}
                                            <h3 className="text-base sm:text-lg md:text-xl font-bold text-foreground">
                                                {lessonData.title}
                                            </h3>
                                            {lessonData.reference && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {lessonData.reference}
                                                </p>
                                            )}
                                            <div className="w-16 h-1 bg-primary mx-auto mt-3 rounded-full opacity-70"></div>
                                        </div>

                                        {/* Render Komponen LessonContent Asli */}
                                        <LessonContent
                                            lessonData={lessonData}
                                            bookData={bookData}
                                            setSliderState={setSliderState}
                                            fullTranslationContent={lessonData.fullTranslation}
                                            globalFocusId={null}
                                            setGlobalFocusId={() => {}}
                                            showFullTranslation={showFullTranslation}
                                        />
                                    </div>
                                </div>
                            )}
                        </main>

                        {/* SISI KANAN: BILAH TOOLBAR PENGATURAN BACA (DESKTOP) */}
                        <aside
                            className={`hidden md:flex flex-col shrink-0 sticky self-start h-full relative overflow-visible z-20 transition-all duration-300 ease-in-out bg-card/60 backdrop-blur-xs ${
                                isRightSidebarCollapsed
                                    ? 'w-0 border-transparent px-0'
                                    : 'w-80 px-4 border-l border-border'
                            }`}
                        >
                            {/* Tombol Collapse / Expand Persis BookPage & ImportPreviewModal */}
                            <button
                                type="button"
                                onClick={() => setIsRightSidebarCollapsed(!isRightSidebarCollapsed)}
                                className={`absolute top-1/2 -translate-y-1/2 z-50 transition-all duration-200 flex items-center justify-center shadow-md group ${
                                    isRightSidebarCollapsed
                                        ? 'right-0 translate-x-0 bg-primary text-primary-foreground hover:bg-primary/90 rounded-l-xl rounded-r-none py-3 px-1.5 border border-r-0 border-primary/30 hover:px-2 shadow-lg ring-2 ring-primary/20 cursor-pointer'
                                        : 'left-0 -translate-x-1/2 bg-background text-muted-foreground hover:text-foreground hover:bg-muted border border-border rounded-full p-2 hover:scale-110 cursor-pointer'
                                }`}
                                title={isRightSidebarCollapsed ? 'Buka Pengaturan Baca' : 'Sembunyikan Pengaturan Baca'}
                                aria-label={isRightSidebarCollapsed ? 'Buka Pengaturan Baca' : 'Sembunyikan Pengaturan Baca'}
                            >
                                {isRightSidebarCollapsed ? (
                                    <div className="flex flex-col items-center gap-1">
                                        <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
                                        <span className="[writing-mode:vertical-lr] text-[10px] font-bold tracking-wider uppercase">Pengaturan</span>
                                    </div>
                                ) : (
                                    <ChevronRight size={16} />
                                )}
                            </button>

                            {/* Konten Toolbar */}
                            <div
                                className={`w-full h-full transition-opacity duration-200 ${
                                    isRightSidebarCollapsed
                                        ? 'opacity-0 invisible overflow-hidden pointer-events-none hidden'
                                        : 'opacity-100 visible'
                                } ${isAdvancedOpen ? 'overflow-y-auto sleek-scrollbar pr-1' : 'overflow-y-auto no-scrollbar'}`}
                            >
                                <div className="flex items-center justify-between my-3 border-b pb-2.5 border-border">
                                    <h2 className="text-sm font-bold text-foreground">Pengaturan Baca</h2>
                                    <ThemeToggle />
                                </div>

                                <div className="pb-6">
                                    <LearningToolbar
                                        settings={scopedSettings}
                                        updateSettings={scopedContextValue.updateSettings}
                                        onReset={() => setToolbarOverrides({})}
                                        lessonData={lessonData}
                                        allChapters={[lessonData]}
                                        showFullTranslation={showFullTranslation}
                                        setShowFullTranslation={setShowFullTranslation}
                                        onStartTasykil={() => setToolbarOverrides(prev => ({ ...prev, isTasykilMode: true }))}
                                        onStartQuiz={() => setIsQuizMode(true)}
                                        isAdvancedOpen={isAdvancedOpen}
                                        setIsAdvancedOpen={setIsAdvancedOpen}
                                    />
                                </div>
                            </div>
                        </aside>
                    </div>

                    {/* Popup I'rab & Kamus saat kata diklik */}
                    <BottomSlider
                        sliderState={sliderState}
                        setSliderState={setSliderState}
                    />
                </div>
            </div>
        </AppContext.Provider>
    );
};

export default AdminLivePreviewModal;
