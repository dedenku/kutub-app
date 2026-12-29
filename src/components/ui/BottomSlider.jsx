import React, { useEffect, useState, useContext } from 'react';
import { Flag, X, BookOpen, Bookmark, BookmarkCheck, Lock, Sparkles } from 'lucide-react';
import { appConfig } from '../../config/app-config';
import ReportIssueModal from './ReportIssueModal';
import DictionaryContent from './DictionaryContent';
import FlashcardPaywallModal from './FlashcardPaywallModal';
import { stripArabicMarkup } from '../../services/localDictionaryService';
import { AppContext } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { canUseFlashcardForBook } from '../../utils/flashcardAccess';
import { buildFlashcardId, buildFlashcardPointer } from '../../utils/flashcardService';
import { sanitizeHtml } from '../../utils/sanitizeHtml';

const renderKamusContent = (kamus) => {
  if (!kamus) return null;

  let headerTitle = 'Kamus Kata';
  let bodyContent = null;

  if (typeof kamus === 'string') {
    bodyContent = <div className="text-sm font-sans" dangerouslySetInnerHTML={{ __html: sanitizeHtml(kamus) }} />;
  } else if (typeof kamus === 'object') {
    const { arab, latin, arti, makna, wazan, asal_kata, jenis_kata, contoh } = kamus;

    headerTitle = [arab, latin].filter(Boolean).join(' - ') || 'Kamus Kata';

    bodyContent = (
      <div className="space-y-3 font-sans text-sm">
        {arab && (
          <div className="flex items-baseline justify-between border-b border-border/40 pb-2">
            <span className="text-xs text-muted-foreground font-medium">Lafadz</span>
            <span className="text-xl font-arabic font-bold text-primary" dir="rtl">{arab}</span>
          </div>
        )}
        {latin && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Transliterasi</span>
            <span className="font-semibold italic text-foreground">{latin}</span>
          </div>
        )}
        {(arti || makna) && (
          <div className="bg-primary/5 p-3 rounded-xl border border-primary/15">
            <span className="text-[11px] font-bold text-primary uppercase tracking-wider block mb-1">Makna / Arti</span>
            <p className="text-foreground leading-relaxed font-medium">{arti || makna}</p>
          </div>
        )}
        {jenis_kata && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Jenis Kata</span>
            <span className="bg-muted px-2 py-0.5 rounded-md font-semibold text-foreground">{jenis_kata}</span>
          </div>
        )}
        {wazan && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Wazan</span>
            <span className="font-arabic text-base font-bold text-foreground" dir="rtl">{wazan}</span>
          </div>
        )}
        {asal_kata && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Akar Kata (Fi'il Madhi)</span>
            <span className="font-arabic text-base font-bold text-foreground" dir="rtl">{asal_kata}</span>
          </div>
        )}
        {contoh && (
          <div className="text-xs pt-2 border-t border-border/40">
            <span className="text-muted-foreground block mb-1">Contoh Penggunaan:</span>
            <p className="font-arabic text-sm text-right text-primary mb-1" dir="rtl">{contoh.arab || contoh}</p>
            {contoh.arti && <p className="text-muted-foreground italic">{contoh.arti}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 mb-2 font-sans">
      <details className="group bg-primary/5 rounded-2xl overflow-hidden shadow-xs border border-primary/20 hover:border-primary/30 transition-all duration-300">
        <summary
          className="flex items-center justify-between cursor-pointer px-4 py-3 font-semibold text-primary bg-primary/10 hover:bg-primary/15 transition-colors select-none"
          style={{ fontSize: 'var(--accordion-title-size, 16px)' }}
        >
          <span className="flex items-center gap-2 text-xs sm:text-sm">
            <span aria-hidden="true">📖</span>
            <span className="sr-only">Penjelasan Kamus</span>
          </span>
          <svg className="w-4 h-4 text-primary transform transition-transform duration-200 group-open:-rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div
          className="px-4 py-3.5 border-t border-primary/20 bg-card/60 leading-relaxed"
          style={{ fontSize: 'var(--accordion-content-size, 14px)' }}
        >
          {bodyContent}
        </div>
      </details>
    </div>
  );
};

const BottomSlider = ({ sliderState, onClose }) => {
  const { addFlashcard, removeFlashcard, isWordInFlashcards } = useContext(AppContext);
  const { user, isAdmin, isPro, userPurchases } = useAuth();
  const { isOpen, title, content, type } = sliderState || {};
  const [isShowing, setIsShowing] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [showDictionary, setShowDictionary] = useState(false);
  const [isFlashcardPaywallOpen, setIsFlashcardPaywallOpen] = useState(false);

  const hasPointerCoords = Boolean(
    type === 'irab' &&
    sliderState?.bookSlug &&
    sliderState?.chapterSlug &&
    sliderState?.pIndex !== undefined &&
    sliderState?.wIndex !== undefined
  );
  const flashcardId = hasPointerCoords
    ? buildFlashcardId(sliderState.bookSlug, sliderState.chapterSlug, sliderState.pIndex, sliderState.wIndex)
    : '';
  const isSavedInFlashcard = flashcardId ? isWordInFlashcards(flashcardId) : false;
  const canUseFlashcard = canUseFlashcardForBook(sliderState?.bookSlug, { user, isAdmin, isPro, userPurchases });

  const handleToggleFlashcardInSlider = () => {
    if (!canUseFlashcard) {
      setIsFlashcardPaywallOpen(true);
      return;
    }
    if (!hasPointerCoords) return;
    if (isSavedInFlashcard) {
      removeFlashcard(flashcardId);
    } else {
      addFlashcard(buildFlashcardPointer({
        bookSlug: sliderState.bookSlug,
        chapterSlug: sliderState.chapterSlug,
        pIndex: sliderState.pIndex,
        wIndex: sliderState.wIndex,
      }));
    }
  };

  const hasIrabBody = Boolean(content) || Boolean(type === 'irab' && (sliderState?.kamus || sliderState?.link));

  useEffect(() => {
    if (isOpen) {
      // Jika penjelasan i'rab kosong, langsung arahkan ke tab Kamus (القاموس)
      setShowDictionary(!hasIrabBody);
      // Pastikan frame awal (translate-y-full) ter-commit lebih dulu agar animasi slide-up mulus
      const rafId = requestAnimationFrame(() => {
        setIsShowing(true);
      });
      return () => cancelAnimationFrame(rafId);
    } else {
      setIsShowing(false);
      setShowDictionary(false);
    }
  }, [isOpen, hasIrabBody, sliderState?.title, sliderState?.wordData]);

  const handleClose = () => {
    setIsShowing(false);
    setTimeout(() => {
      onClose();
    }, 250);
  };

  if (!isOpen) {
    return null;
  }

  const direction = type === 'irab' ? 'rtl' : 'ltr';
  const fontClass = type === 'irab' ? 'font-arabic' : 'font-sans';
  const sizeStyle = type === 'irab' ? { fontSize: 'var(--irab-font-size)' } : {};
  const cleanTitle = type === 'irab' ? stripArabicMarkup(title || '') : title;

  const isReportEnabled = appConfig?.reportIssue?.enabled !== false;

  return (
    <>
      <div
        onClick={handleClose}
        role="dialog"
        aria-modal="true"
        aria-label={cleanTitle || 'Detail Kata'}
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-[150] flex justify-center items-end transition-opacity duration-300 ease-in-out ${isShowing ? 'opacity-100' : 'opacity-0'}`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-4xl ${type === 'irab' ? 'h-auto max-h-[85vh]' : 'h-[85vh] md:h-auto md:max-h-[85vh]'} overflow-y-auto overscroll-contain bg-card text-card-foreground border-t border-border rounded-t-3xl shadow-2xl p-6 transform will-change-transform transition-transform duration-300 ease-out flex flex-col ${isShowing ? 'translate-y-0' : 'translate-y-full'}`}
        >
          <div className="flex justify-between items-center mb-3 pb-2.5 border-b border-border/60 gap-2">
            {type === 'irab' ? (
              <>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors cursor-pointer"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  {isReportEnabled && (
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(true)}
                      className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-amber-500 rounded-xl hover:bg-amber-500/10 transition-colors cursor-pointer"
                      title="Laporkan kesalahan pada penjelasan kata / i'rab ini"
                    >
                      <Flag className="w-4 h-4 fill-current" />
                    </button>
                  )}
                  {hasPointerCoords && (
                    <button
                      type="button"
                      onClick={handleToggleFlashcardInSlider}
                      className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${!canUseFlashcard
                        ? 'bg-amber-500/15 hover:bg-amber-500/20 border-amber-500/30 text-amber-700 dark:text-amber-300'
                        : isSavedInFlashcard
                          ? 'bg-primary text-primary-foreground border-primary hover:bg-primary/90'
                          : 'bg-muted/60 hover:bg-muted border-border text-foreground hover:text-primary'
                        }`}
                      title={
                        !canUseFlashcard
                          ? 'Flashcard Eksklusif VIP / Sewa Kitab'
                          : isSavedInFlashcard
                            ? 'Tersimpan di Flashcard (Klik untuk hapus)'
                            : 'Simpan Kata ke Flashcard'
                      }
                    >
                      {!canUseFlashcard ? (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          {/* <span>VIP</span> */}
                        </>
                      ) : isSavedInFlashcard ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          {/* <span>Tersimpan</span> */}
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          {/* <span>Simpan</span> */}
                        </>
                      )}
                    </button>
                  )}
                </div>
                <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass} text-right`} style={{ ...sizeStyle, textAlign: 'right' }}>
                  {cleanTitle}
                </h2>
              </>
            ) : (
              <>
                <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass}`}>{title}</h2>
                <div className="flex items-center gap-1.5">
                  {isReportEnabled && (
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(true)}
                      className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-amber-500 rounded-xl hover:bg-amber-500/10 transition-colors cursor-pointer"
                      title="Laporkan kesalahan pada penjelasan ini"
                    >
                      <Flag className="w-4 h-4 fill-current" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors cursor-pointer"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Segmented Tab Navigasi Bahasa Arab: I'rab (Default) & Kamus */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-muted/60 rounded-xl border border-border/60 mb-4 font-arabic" dir="rtl">
            <button
              type="button"
              onClick={() => setShowDictionary(false)}
              className={`py-2 px-3 rounded-lg text-base sm:text-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${!showDictionary
                ? 'bg-card text-primary shadow-xs border border-border/70'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>الإعراب</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDictionary(true)}
              className={`py-2 px-3 rounded-lg text-base sm:text-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${showDictionary
                ? 'bg-card text-primary shadow-xs border border-border/70'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>القاموس</span>
            </button>
          </div>

          {showDictionary ? (
            <div className="flex-grow space-y-4 font-sans">
              <DictionaryContent
                arabicWord={title || sliderState?.wordData?.berharakat}
                explicitLexicon={sliderState?.wordData?.lexicon}
                bookFeatures={sliderState?.bookFeatures || sliderState?.bookData?.features}
              />
            </div>
          ) : (
            <div className={`prose dark:prose-invert max-w-none flex-grow ${fontClass}`} style={sizeStyle}>
              {hasIrabBody ? (
                <>
                  {content}
                  {type === 'irab' && sliderState?.kamus && renderKamusContent(sliderState.kamus)}
                  {type === 'irab' && sliderState?.link && (
                    <div className="mt-5 mb-2 font-sans">
                      <details className="group bg-primary/5 rounded-2xl overflow-hidden shadow-xs border border-primary/20 hover:border-primary/30 transition-all duration-300">
                        <summary
                          className="flex items-center justify-between cursor-pointer px-4 py-3 font-semibold text-primary bg-primary/10 hover:bg-primary/15 transition-colors select-none"
                          style={{ fontSize: 'var(--accordion-title-size, 16px)' }}
                        >
                          <span className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Penjelasan Tambahan
                          </span>
                          <svg className="w-4 h-4 text-primary transform transition-transform duration-200 group-open:-rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                          </svg>
                        </summary>
                        <div
                          className="px-4 py-3.5 text-muted-foreground border-t border-primary/20 bg-card/60 leading-relaxed"
                          style={{ fontSize: 'var(--accordion-content-size, 14px)' }}
                          dangerouslySetInnerHTML={{ __html: sanitizeHtml(sliderState.link) }}
                        />
                      </details>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-8 px-4 text-center font-sans bg-muted/40 border border-border/60 rounded-2xl">
                  <p className="text-sm text-muted-foreground mb-3">
                    Belum ada penjelasan i&apos;rab untuk kata ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowDictionary(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Buka Kamus (القاموس)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Report Modal */}
      <ReportIssueModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        wordTitle={title}
        wordData={sliderState?.wordData || { berharakat: title, terjemahan: sliderState?.terjemahan }}
        sliderState={sliderState}
      />

      {/* Flashcard VIP / Sewa Kitab Paywall Modal */}
      <FlashcardPaywallModal
        isOpen={isFlashcardPaywallOpen}
        onClose={() => setIsFlashcardPaywallOpen(false)}
        bookTitle={sliderState?.bookTitle || sliderState?.bookSlug}
        onNavigateAway={handleClose}
      />
    </>
  );
};

export default BottomSlider;
