import React, { useState, useCallback } from 'react';
import { X, Eye, Maximize2, Minimize2, BookOpen, Hash, AlignJustify } from 'lucide-react';
import LessonContent from '../learning/LessonContent';

/**
 * ImportPreviewModal
 * Menampilkan pratinjau data Excel yang sudah diparsing menggunakan komponen
 * LessonContent yang persis sama dengan yang digunakan di aplikasi utama.
 * Tidak memerlukan upload ke Supabase terlebih dahulu.
 */
const ImportPreviewModal = ({ isOpen, onClose, parsedData }) => {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showTranslation, setShowTranslation] = useState(false);

    // Dummy slider state handler (tidak membuka slider sungguhan dari dalam preview)
    const handleSetSliderState = useCallback(() => {}, []);

    if (!isOpen || !parsedData) return null;

    // Bentuk lessonData agar kompatibel dengan LessonContent
    const lessonData = {
        id: 'preview-import',
        title: parsedData.title || 'Pratinjau Impor',
        titleArabic: parsedData.titleArabic || '',
        fullTranslation: parsedData.fullTranslation || '',
        textData: parsedData.textData || [],
        quizData: [],
        isPremium: parsedData.isPremium || false,
        reference: parsedData.reference || '',
    };

    const bookData = {
        title: parsedData.reference || parsedData.bookSlug || 'Kitab',
        slug: parsedData.bookSlug || '',
    };

    const totalWords = parsedData.totalWords || 0;
    const totalParagraphs = parsedData.totalParagraphs || 0;
    const translationPercent = parsedData.translationPercent || 0;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div
                className={`bg-background border border-border flex flex-col shadow-2xl transition-all duration-300 ${
                    isFullscreen
                        ? 'fixed inset-0 rounded-none'
                        : 'w-full max-w-3xl max-h-[92vh] rounded-3xl'
                }`}
            >
                {/* Header */}
                <div className={`flex items-center justify-between p-4 border-b border-border shrink-0 bg-card ${isFullscreen ? '' : 'rounded-t-3xl'}`}>
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                            <Eye className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-foreground">Pratinjau Naskah</h3>
                            <p className="text-[11px] text-muted-foreground">
                                Tampilan identik dengan halaman baca aplikasi
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setIsFullscreen(f => !f)}
                            className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition cursor-pointer"
                            title={isFullscreen ? 'Perkecil' : 'Layar Penuh'}
                        >
                            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                        </button>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Stats Bar */}
                <div className="flex items-center gap-3 px-4 py-2.5 bg-muted/40 border-b border-border shrink-0 flex-wrap">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                        <Hash className="w-3.5 h-3.5" />
                        <span><strong className="text-foreground">{totalWords}</strong> kata</span>
                    </div>
                    <div className="w-px h-3 bg-border" />
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                        <AlignJustify className="w-3.5 h-3.5" />
                        <span><strong className="text-foreground">{totalParagraphs}</strong> paragraf</span>
                    </div>
                    <div className="w-px h-3 bg-border" />
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                        <span className={translationPercent >= 80 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                            <strong>{translationPercent}%</strong> terjemahan terisi
                        </span>
                    </div>

                    {/* Judul Arab */}
                    {lessonData.titleArabic && (
                        <>
                            <div className="w-px h-3 bg-border hidden sm:block" />
                            <span className="font-arabic text-primary text-sm font-bold hidden sm:block">{lessonData.titleArabic}</span>
                        </>
                    )}

                    {/* Toggle Terjemahan Lengkap */}
                    {lessonData.fullTranslation && (
                        <button
                            onClick={() => setShowTranslation(v => !v)}
                            className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                showTranslation
                                    ? 'bg-primary/15 text-primary border border-primary/30'
                                    : 'bg-muted text-muted-foreground border border-border hover:border-primary/30'
                            }`}
                        >
                            <BookOpen className="w-3 h-3" />
                            Terjemahan Lengkap
                        </button>
                    )}
                </div>

                {/* Judul Latin */}
                <div className="px-5 pt-4 pb-1 shrink-0">
                    <h2 className="text-base font-bold text-foreground">{lessonData.title}</h2>
                    {lessonData.reference && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">{lessonData.reference}</p>
                    )}
                </div>

                {/* Konten — Render LessonContent asli */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-6">
                    <LessonContent
                        lessonData={lessonData}
                        bookData={bookData}
                        setSliderState={handleSetSliderState}
                        fullTranslationContent={lessonData.fullTranslation}
                        globalFocusId={null}
                        setGlobalFocusId={() => {}}
                        showFullTranslation={showTranslation}
                    />
                </div>

                {/* Footer */}
                <div className={`px-5 py-3 border-t border-border bg-muted/30 shrink-0 ${isFullscreen ? '' : 'rounded-b-3xl'}`}>
                    <p className="text-[11px] text-muted-foreground text-center">
                        ✨ Tampilan di atas <strong>100% identik</strong> dengan halaman baca di aplikasi.
                        Klik kata untuk melihat terjemahan &amp; i'rab (sesuai pengaturan harakat aktif).
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ImportPreviewModal;
