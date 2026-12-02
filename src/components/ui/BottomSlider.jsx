import React, { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flag, X, BookOpen, Bookmark, BookmarkCheck, Lock } from 'lucide-react';
import { appConfig } from '../../config/app-config';
import ReportIssueModal from './ReportIssueModal';
import DictionaryContent from './DictionaryContent';
import { stripArabicMarkup } from '../../services/localDictionaryService';
import { AppContext } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { canUseFlashcardForBook } from '../../utils/flashcardAccess';
import { buildFlashcardId, buildFlashcardPointer } from '../../utils/flashcardService';

const renderKamusContent = (kamus) => {
  if (!kamus) return null;

  let headerTitle = 'Kamus Kata';
  let bodyContent = null;

  if (typeof kamus === 'string') {
    bodyContent = <div className="text-sm font-sans" dangerouslySetInnerHTML={{ __html: kamus }} />;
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
            <span>📖</span>
            {/* <span>Penjelasan Kamus</span> */}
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
  const navigate = useNavigate();
  const { addFlashcard, removeFlashcard, isWordInFlashcards } = useContext(AppContext);
  const { user, isAdmin, isPro, userPurchases, signInWithGoogle } = useAuth();
  const { isOpen, title, content, type } = sliderState || {};
  const [isShowing, setIsShowing] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [showDictionary, setShowDictionary] = useState(false);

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
      handleClose();
      if (!user) {
        signInWithGoogle();
      } else {
        navigate('/katalog');
      }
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

  useEffect(() => {
    if (isOpen) {
      // Pastikan slider selalu terbuka dan terlihat saat isOpen true
      setIsShowing(true);
      setShowDictionary(false);
    } else {
      setIsShowing(false);
      setShowDictionary(false);
    }
  }, [isOpen, sliderState?.title, sliderState?.wordData]);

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
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-[150] flex justify-center items-end transition-opacity duration-300 ease-in-out ${isShowing ? 'opacity-100' : 'opacity-0'}`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-4xl ${type === 'irab' ? 'h-auto max-h-[85vh]' : 'h-[85vh] md:h-auto md:max-h-[85vh]'} overflow-y-auto overscroll-contain bg-card text-card-foreground border-t border-border rounded-t-3xl shadow-2xl p-6 transform transition-transform duration-300 ease-in-out flex flex-col ${isShowing ? 'translate-y-0' : 'translate-y-full'}`}
        >
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-border/60">
            {type === 'irab' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleClose}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  {isReportEnabled && (
                    <button
                      onClick={() => setIsReportModalOpen(true)}
                      className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-amber-500 rounded-xl hover:bg-amber-500/10 transition-colors"
                      title="Laporkan kesalahan pada penjelasan kata / i'rab ini"
                    >
                      <Flag className="w-4 h-4 fill-current" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass} text-right`} style={{ ...sizeStyle, textAlign: 'right' }}>{cleanTitle}</h2>
                  <button
                    onClick={() => setShowDictionary(prev => !prev)}
                    className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all shadow-xs ${
                      showDictionary
                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/20'
                        : 'bg-primary/10 text-primary hover:bg-primary/20'
                    }`}
                    title={showDictionary ? "Kembali ke Penjelasan I'rab" : "Buka Kamus untuk kata ini"}
                  >
                    <BookOpen className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass}`}>{title}</h2>
                  <button
                    onClick={() => setShowDictionary(prev => !prev)}
                    className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all shadow-xs ${
                      showDictionary
                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/20'
                        : 'bg-primary/10 text-primary hover:bg-primary/20'
                    }`}
                    title={showDictionary ? "Kembali ke Penjelasan" : "Buka Kamus untuk kata ini"}
                  >
                    <BookOpen className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  {isReportEnabled && (
                    <button
                      onClick={() => setIsReportModalOpen(true)}
                      className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-amber-500 rounded-xl hover:bg-amber-500/10 transition-colors"
                      title="Laporkan kesalahan pada penjelasan ini"
                    >
                      <Flag className="w-4 h-4 fill-current" />
                    </button>
                  )}
                  <button
                    onClick={handleClose}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition-colors"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {showDictionary ? (
            <div className="flex-grow space-y-4 font-sans">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Kamus Arab-Arab (Leksikon Turats & Modern)
                </span>
                <button
                  onClick={() => setShowDictionary(false)}
                  className="text-xs text-muted-foreground hover:text-foreground font-medium px-2.5 py-1 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                >
                  ← Kembali ke I'rab
                </button>
              </div>
              <DictionaryContent
                arabicWord={title || sliderState?.wordData?.berharakat}
                explicitLexicon={sliderState?.wordData?.lexicon}
                bookFeatures={sliderState?.bookFeatures || sliderState?.bookData?.features}
              />
            </div>
          ) : (
            <div className={`prose dark:prose-invert max-w-none flex-grow ${fontClass}`} style={sizeStyle}>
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
                      dangerouslySetInnerHTML={{ __html: sliderState.link }}
                    />
                  </details>
                </div>
              )}

              {/* Tombol Shortcut Buka Kamus & Simpan Flashcard di Bawah Penjelasan I'rab */}
              {type === 'irab' && (
                <div className="mt-6 pt-3 border-t border-border/40 font-sans space-y-2.5">
                  <button
                    onClick={() => setShowDictionary(true)}
                    className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-primary/5 hover:bg-primary/10 border border-primary/20 text-primary transition-all font-semibold text-xs sm:text-sm group"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                      Buka Kamus Lengkap untuk lafaz "<span className="font-arabic font-bold text-base" dir="rtl">{cleanTitle}</span>"
                    </span>
                    <span className="text-xs bg-primary/15 text-primary px-2.5 py-1 rounded-lg font-medium group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      Lihat Makna →
                    </span>
                  </button>

                  {hasPointerCoords && (
                    <button
                      type="button"
                      onClick={handleToggleFlashcardInSlider}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all font-semibold text-xs sm:text-sm cursor-pointer ${
                        !canUseFlashcard
                          ? 'bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300'
                          : isSavedInFlashcard
                            ? 'bg-primary text-primary-foreground border-primary hover:bg-primary/90'
                            : 'bg-card hover:bg-muted/70 border-border text-foreground'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {!canUseFlashcard ? (
                          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        ) : isSavedInFlashcard ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4 text-primary" />
                        )}
                        <span>
                          {!canUseFlashcard
                            ? 'Simpan ke Flashcard (Eksklusif VIP / Sewa Kitab)'
                            : isSavedInFlashcard
                              ? 'Tersimpan di Flashcard'
                              : 'Simpan Kata ke Flashcard'}
                        </span>
                      </span>
                      <span className={`text-[11px] px-2.5 py-1 rounded-lg font-bold ${
                        !canUseFlashcard
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                          : isSavedInFlashcard
                            ? 'bg-white/20 text-primary-foreground'
                            : 'bg-primary/10 text-primary'
                      }`}>
                        {!canUseFlashcard ? (user ? 'Aktifkan' : 'Masuk') : (isSavedInFlashcard ? 'Hapus' : '+ Simpan')}
                      </span>
                    </button>
                  )}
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
    </>
  );
};

export default BottomSlider;
