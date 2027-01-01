import { appConfig } from '../../config/app-config';
import React, { useState, useMemo, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, FileText, Sparkles, Sliders, ChevronDown, ChevronUp, RotateCcw,
  Volume2, VolumeX, Eye, Check, PlayCircle, Layers, CheckCircle2, Minus,
  Bookmark, Lock, Gamepad2
} from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { canUseFlashcardForBook } from '../../utils/flashcardAccess';
import { countErabWordsInLesson, MIN_ERAB_QUIZ_WORDS } from '../../utils/erabQuizGenerator';
import { countTasykilQuizWordsInLesson } from '../../utils/tasykilArcadeAdapter';

const ARABIC_FONTS = [
  { id: '"Noto Naskh Arabic", serif', name: 'Naskh', label: 'Standar' },
  { id: '"Amiri", serif', name: 'Amiri', label: 'Klasik' },
  { id: '"Lateef", serif', name: 'Lateef', label: 'Lugas' },
  { id: '"Scheherazade New", serif', name: 'Schehe', label: 'Tebal' },
];

const TRANSLATION_LANGUAGES = [
  { id: 'indonesia', name: 'Indonesia', label: 'Latin' },
  { id: 'pegon_id', name: 'Pegon ID', label: 'إندونيسيا' },
  { id: 'pegon_su', name: 'Sunda', label: 'سوندا' },
  { id: 'pegon_jv', name: 'Jawa', label: 'جاوا' },
];

const LearningToolbar = ({
  settings,
  updateSettings,
  onReset,
  lessonData,
  allChapters = [],
  bookData,
  showFullTranslation,
  setShowFullTranslation,
  onStartTasykil,
  onStartQuiz,
  onStartArcade,
  isAdvancedOpen: controlledAdvancedOpen,
  setIsAdvancedOpen: setControlledAdvancedOpen
}) => {
  const navigate = useNavigate();
  const { flashcards = [], systemConfig } = useContext(AppContext);
  const { user, isAdmin, isPro, userPurchases } = useAuth();
  const [activeTab, setActiveTab] = useState('display'); // 'display' | 'practice'
  const [internalAdvancedOpen, setInternalAdvancedOpen] = useState(false);
  const [arcadeScope, setArcadeScope] = useState('chapter'); // 'chapter' | 'book'
  const [arcadeTypes, setArcadeTypes] = useState([1, 2, 3]); // fokus 1, 2, atau 3 tipe soal
  const [tasykilArcadeScope, setTasykilArcadeScope] = useState('chapter'); // 'chapter' | 'from_chapter' | 'book'

  const activeBookSlug = bookData?.slug || lessonData?.bookSlug || '';
  const canUseFlashcard = canUseFlashcardForBook(activeBookSlug, { user, isAdmin, isPro, userPurchases });
  const bookFlashcards = useMemo(() => {
    if (!activeBookSlug) return [];
    return flashcards.filter((c) => c.bookSlug === activeBookSlug);
  }, [flashcards, activeBookSlug]);
  const bookDueCount = useMemo(() => {
    const now = new Date();
    return bookFlashcards.filter((c) => new Date(c.nextReviewDate) <= now).length;
  }, [bookFlashcards]);

  const isAdvancedOpen = controlledAdvancedOpen !== undefined ? controlledAdvancedOpen : internalAdvancedOpen;
  const setIsAdvancedOpen = setControlledAdvancedOpen !== undefined ? setControlledAdvancedOpen : setInternalAdvancedOpen;

  // Metadata fitur kitab (default true jika belum diset)
  const features = bookData?.features || {};
  const isLatinEnabled = features.latin_translation !== false;
  const isPegonIdEnabled = features.pegon_id !== false;
  const isPegonSuEnabled = features.pegon_su !== false;
  const isPegonJvEnabled = features.pegon_jv !== false;
  const isTasykilEnabled = features.tasykil !== false;
  const isQuizEnabled = features.quiz !== false;

  // Bahasa terjemahan yang diaktifkan di tingkat kitab
  const availableLanguages = useMemo(() => {
    return TRANSLATION_LANGUAGES.filter(lang => {
      if (lang.id === 'indonesia') return isLatinEnabled;
      if (lang.id === 'pegon_id') return isPegonIdEnabled;
      if (lang.id === 'pegon_su') return isPegonSuEnabled;
      if (lang.id === 'pegon_jv') return isPegonJvEnabled;
      return true;
    });
  }, [isLatinEnabled, isPegonIdEnabled, isPegonSuEnabled, isPegonJvEnabled]);

  // Jika bahasa yang sedang aktif dinonaktifkan di metadata kitab, alihkan otomatis ke bahasa pertama yang tersedia
  useEffect(() => {
    if (availableLanguages.length > 0) {
      const currentLang = settings.translationLang || 'indonesia';
      const isCurrentAvailable = availableLanguages.some(l => l.id === currentLang);
      if (!isCurrentAvailable) {
        const nextLang = availableLanguages[0].id;
        const isPegon = nextLang.startsWith('pegon_');
        updateSettings({
          translationLang: nextLang,
          isPegonMode: isPegon ? settings.isTranslationMode : false,
          showAllPegon: isPegon ? settings.showAllTranslations : false
        });
      }
    }
  }, [availableLanguages, settings.translationLang, settings.isTranslationMode, settings.showAllTranslations, updateSettings]);

  // Check data availability
  const hasNgaLogatData = useMemo(() => {
    return lessonData?.textData?.some(paragraph =>
      Array.isArray(paragraph) && paragraph.some(wordData => {
        const sl = wordData?.simbol_logat || wordData?.simbolLogat;
        if (!sl) return false;
        if (Array.isArray(sl)) return sl.length > 0;
        if (typeof sl === 'string') return sl.trim().length > 0;
        return false;
      })
    );
  }, [lessonData]);

  const hasTasykilData = useMemo(() => {
    if (!isTasykilEnabled) return false;
    return lessonData?.textData?.some(paragraph =>
      paragraph.some(wordData => {
        if (!wordData?.tasykil_options) return false;
        if (Array.isArray(wordData.tasykil_options)) return wordData.tasykil_options.length > 0;
        if (typeof wordData.tasykil_options === 'string') return wordData.tasykil_options.trim().length > 0;
        return false;
      })
    );
  }, [lessonData, isTasykilEnabled]);

  const globalQuizConfig = systemConfig?.quizConfig || {};
  const allowManualQuiz = globalQuizConfig.enableManualQuiz !== false;
  const isLevelEnabled = (lvl) => {
    if (globalQuizConfig.erabLevels?.[lvl] === false) return false;
    const subCfg = globalQuizConfig.erabSubModes?.[lvl];
    return !subCfg || Object.values(subCfg).some((v) => v !== false);
  };
  const allowErabQuiz = globalQuizConfig.enableErabQuiz !== false
    && ['basic', 'intermediate', 'advanced'].some(isLevelEnabled);
  const allowArcadeQuiz = globalQuizConfig.enableArcadeQuiz !== false;

  const manualQuizCount = allowManualQuiz ? (lessonData?.quizData?.length || 0) : 0;
  const rawErabWordCount = useMemo(() => {
    if (features.irab === false) return 0;
    return countErabWordsInLesson(lessonData);
  }, [lessonData, features.irab]);

  const erabQuizWordCount = useMemo(() => {
    if (!isQuizEnabled || !allowErabQuiz || features.irab === false) return 0;
    return rawErabWordCount;
  }, [isQuizEnabled, allowErabQuiz, features.irab, rawErabWordCount]);

  const hasFullBookArcade = Array.isArray(allChapters) && allChapters.length > 1;
  const canUseArcade = useMemo(() => {
    if (!isQuizEnabled || !allowArcadeQuiz || features.irab === false || !onStartArcade) return false;
    if (rawErabWordCount >= MIN_ERAB_QUIZ_WORDS) return true;
    return Array.isArray(allChapters) && allChapters.some((ch) => countErabWordsInLesson(ch) >= MIN_ERAB_QUIZ_WORDS);
  }, [isQuizEnabled, allowArcadeQuiz, features.irab, onStartArcade, rawErabWordCount, allChapters]);

  const canUseTasykilArcade = useMemo(() => {
    if (!isTasykilEnabled || !allowArcadeQuiz || !onStartArcade) return false;
    if (countTasykilQuizWordsInLesson(lessonData) > 0) return true;
    return Array.isArray(allChapters) && allChapters.some((ch) => countTasykilQuizWordsInLesson(ch) > 0);
  }, [isTasykilEnabled, allowArcadeQuiz, onStartArcade, lessonData, allChapters]);

  const handleToggleArcadeType = (lvl) => {
    setArcadeTypes((prev) => {
      if (prev.includes(lvl)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== lvl);
      }
      return [...prev, lvl].sort((a, b) => a - b);
    });
  };

  const hasQuizData = useMemo(() => {
    if (!isQuizEnabled) return false;
    return manualQuizCount > 0 || erabQuizWordCount >= MIN_ERAB_QUIZ_WORDS;
  }, [isQuizEnabled, manualQuizCount, erabQuizWordCount]);

  const hasFullTranslation = isLatinEnabled && (Boolean(lessonData?.fullTranslation) || allChapters?.some(c => Boolean(c.fullTranslation)));

  const translationAvailability = useMemo(() => {
    if (!lessonData?.textData) {
      return {
        indonesia: isLatinEnabled,
        pegon_id: isPegonIdEnabled,
        pegon_su: false,
        pegon_jv: false
      };
    }
    let hasLatin = false;
    let hasPegonId = false;
    let hasPegonSu = false;
    let hasPegonJv = false;

    for (const paragraph of lessonData.textData) {
      for (const word of paragraph) {
        if (word.terjemahan && String(word.terjemahan).trim()) hasLatin = true;
        if ((word.pegon_id && String(word.pegon_id).trim()) || (word.pegon && String(word.pegon).trim())) hasPegonId = true;
        if (word.pegon_su && String(word.pegon_su).trim()) hasPegonSu = true;
        if (word.pegon_jv && String(word.pegon_jv).trim()) hasPegonJv = true;
      }
    }

    return {
      indonesia: isLatinEnabled && hasLatin,
      pegon_id: isPegonIdEnabled && hasPegonId,
      pegon_su: isPegonSuEnabled && hasPegonSu,
      pegon_jv: isPegonJvEnabled && hasPegonJv
    };
  }, [lessonData, isLatinEnabled, isPegonIdEnabled, isPegonSuEnabled, isPegonJvEnabled]);

  // Font size stepper helpers (independen untuk Mode Arab & Mode Terjemahan Lengkap)
  const arabicSize = settings.arabicSize || (appConfig.defaultTextSettings?.arabicSize || 1.35);
  const fullTranslationSize = settings.fullTranslationSize || (appConfig.defaultTextSettings?.fullTranslationSize || 1.05);

  const currentSize = showFullTranslation ? fullTranslationSize : arabicSize;
  const defaultBaseSize = showFullTranslation ? (appConfig.defaultTextSettings?.fullTranslationSize || 1.05) : (appConfig.defaultTextSettings?.arabicSize || 1.35);
  const minSize = showFullTranslation ? 0.75 : 1.25;
  const maxSize = showFullTranslation ? 2.25 : 3.0;
  const step = showFullTranslation ? 0.05 : 0.125;

  const handleIncreaseFontSize = () => {
    if (showFullTranslation) {
      const nextSize = Math.min(maxSize, Math.round((fullTranslationSize + step) * 1000) / 1000);
      updateSettings({ fullTranslationSize: nextSize });
    } else {
      const nextSize = Math.min(maxSize, Math.round((arabicSize + step) * 1000) / 1000);
      updateSettings({ arabicSize: nextSize });
    }
  };

  const handleDecreaseFontSize = () => {
    if (showFullTranslation) {
      const nextSize = Math.max(minSize, Math.round((fullTranslationSize - step) * 1000) / 1000);
      updateSettings({ fullTranslationSize: nextSize });
    } else {
      const nextSize = Math.max(minSize, Math.round((arabicSize - step) * 1000) / 1000);
      updateSettings({ arabicSize: nextSize });
    }
  };

  const hasPractice = hasTasykilData || hasQuizData || canUseArcade || canUseTasykilArcade;

  return (
    <div className="flex flex-col gap-3 w-full text-foreground select-none no-scrollbar">
      {/* 1. Minimalist Top Tabs */}
      <div id="tour-toolbar-tabs" className="grid grid-cols-2 p-1 bg-muted/60 rounded-xl border border-border/60">
        <button
          type="button"
          onClick={() => setActiveTab('display')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-semibold text-xs transition-all duration-200 ${activeTab === 'display'
              ? 'bg-background text-foreground shadow-sm border border-border/70'
              : 'text-muted-foreground hover:text-foreground'
            }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-primary" />
          <span>Tampilan</span>
        </button>
        <button
          type="button"
          id="tour-practice-tab" onClick={() => setActiveTab('practice')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg font-semibold text-xs transition-all duration-200 relative ${activeTab === 'practice'
              ? 'bg-background text-foreground shadow-sm border border-border/70'
              : 'text-muted-foreground hover:text-foreground'
            }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Latihan</span>
          {hasPractice && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* 2. TAB CONTENT */}
      {activeTab === 'display' ? (
        <div className="flex flex-col gap-4 animate-in fade-in duration-200">
          {/* Mode Interaksi Kata (Quick Chips) */}
          <div>
            <span id="tour-word-modes" className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
              Mode Interaksi Kata
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* Harakat */}
              <button
                type="button"
                onClick={() => {
                  const newIsHarakat = !settings.isHarakatMode;
                  updateSettings({
                    isHarakatMode: newIsHarakat,
                    showAllHarakat: newIsHarakat ? settings.showAllHarakat : false
                  });
                }}
                className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${settings.isHarakatMode
                    ? 'bg-primary/10 border-primary text-primary shadow-xs'
                    : 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-background border border-border flex items-center justify-center font-arabic text-sm">
                    {settings.isHarakatMode ? 'حَ' : 'ح'}
                  </span>
                  <span>Harakat</span>
                </div>
                {settings.isHarakatMode && <Check className="w-3.5 h-3.5" />}
              </button>

              {/* Terjemah (Hanya jika setidaknya salah satu bahasa terjemahan / pegon aktif di metadata) */}
              {availableLanguages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const newIsTrans = !settings.isTranslationMode;
                    const isPegon = (settings.translationLang || 'indonesia').startsWith('pegon_');
                    updateSettings({
                      isTranslationMode: newIsTrans,
                      showAllTranslations: newIsTrans ? settings.showAllTranslations : false,
                      isPegonMode: isPegon ? newIsTrans : false,
                      showAllPegon: isPegon ? (newIsTrans ? settings.showAllTranslations : false) : false
                    });
                  }}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${settings.isTranslationMode
                      ? 'bg-primary/10 border-primary text-primary shadow-xs'
                      : 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-background border border-border flex items-center justify-center font-bold text-xs">
                      T
                    </span>
                    <span>Terjemah</span>
                  </div>
                  {settings.isTranslationMode && <Check className="w-3.5 h-3.5" />}
                </button>
              )}

              {/* Simbol Logat (Jika ada data) */}
              {hasNgaLogatData && (
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({
                      isNgaLogatMode: !settings.isNgaLogatMode,
                      showAllNgaLogat: settings.isNgaLogatMode ? false : settings.showAllNgaLogat
                    });
                  }}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${settings.isNgaLogatMode
                      ? 'bg-primary/10 border-primary text-primary shadow-xs'
                      : 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-background border border-border flex items-center justify-center font-arabic text-sm">
                      ع
                    </span>
                    <span>Logat</span>
                  </div>
                  {settings.isNgaLogatMode && <Check className="w-3.5 h-3.5" />}
                </button>
              )}

              {/* Terjemah Lengkap / Teks Utuh */}
              {hasFullTranslation && (
                <button
                  type="button"
                  onClick={() => setShowFullTranslation(prev => !prev)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${showFullTranslation
                      ? 'bg-primary/10 border-primary text-primary shadow-xs'
                      : 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-background border border-border flex items-center justify-center font-bold text-xs text-primary">
                      <FileText className="w-3.5 h-3.5" />
                    </span>
                    <span>Terjemah Lengkap</span>
                  </div>
                  {showFullTranslation && <Check className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>

          {/* Stepper Ukuran Teks Arab */}
          <div id="tour-size-stepper" className="bg-card p-3 rounded-2xl border border-border/70 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                {showFullTranslation ? 'Ukuran Teks Terjemah' : 'Ukuran Teks Arab'}
              </span>
              <span className="text-xs font-extrabold text-primary">
                {Math.round((currentSize / defaultBaseSize) * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDecreaseFontSize}
                disabled={currentSize <= minSize}
                className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                title="Perkecil Ukuran Teks"
              >
                <span>A -</span>
              </button>
              <div className="px-3 py-1.5 rounded-xl bg-muted/30 border border-border/40 text-xs font-mono font-bold text-foreground">
                {currentSize.toFixed(2)}rem
              </div>
              <button
                type="button"
                onClick={handleIncreaseFontSize}
                disabled={currentSize >= maxSize}
                className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                title="Perbesar Ukuran Teks"
              >
                <span>A +</span>
              </button>
            </div>
          </div>

          {/* Gaya Huruf Arab (Segmented) */}
          <div>
            <span className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
              Gaya Huruf Arab
            </span>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/60">
              {ARABIC_FONTS.map((font) => {
                const isSelected = (settings.arabicFontFamily || '"Noto Naskh Arabic", serif') === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => updateSettings({ arabicFontFamily: font.id })}
                    className={`py-2 px-1 rounded-lg text-xs font-semibold transition-all duration-200 text-center truncate ${isSelected
                        ? 'bg-background text-primary shadow-xs font-bold border border-border'
                        : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
                      }`}
                    title={font.name + ' (' + font.label + ')'}
                  >
                    {font.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stepper Ukuran Terjemahan Dinamis (Latin vs Pegon sesuai bahasa aktif) */}
          {(settings.isTranslationMode || settings.showAllTranslations || settings.isPegonMode || settings.showAllPegon) && (
            (settings.translationLang || 'indonesia').startsWith('pegon_') ? (
              <div className="bg-card p-3 rounded-2xl border border-border/70 shadow-xs animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Ukuran Huruf Pegon
                  </span>
                  <span className="text-xs font-extrabold text-primary">
                    {Math.round(((settings.pegonSize !== undefined ? settings.pegonSize : 0.9) / 0.9) * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = settings.pegonSize !== undefined ? settings.pegonSize : 0.9;
                      const nextSize = Math.max(0.6, Math.round((cur - 0.05) * 100) / 100);
                      updateSettings({ pegonSize: nextSize });
                    }}
                    disabled={(settings.pegonSize !== undefined ? settings.pegonSize : 0.9) <= 0.6}
                    className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                    title="Perkecil Ukuran Pegon"
                  >
                    <span>P -</span>
                  </button>
                  <div className="px-3 py-1.5 rounded-xl bg-muted/30 border border-border/40 text-xs font-mono font-bold text-foreground">
                    {(settings.pegonSize !== undefined ? settings.pegonSize : 0.9).toFixed(2)}rem
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = settings.pegonSize !== undefined ? settings.pegonSize : 0.9;
                      const nextSize = Math.min(1.5, Math.round((cur + 0.05) * 100) / 100);
                      updateSettings({ pegonSize: nextSize });
                    }}
                    disabled={(settings.pegonSize !== undefined ? settings.pegonSize : 0.9) >= 1.5}
                    className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                    title="Perbesar Ukuran Pegon"
                  >
                    <span>P +</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-card p-3 rounded-2xl border border-border/70 shadow-xs animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Ukuran Terjemah Latin
                  </span>
                  <span className="text-xs font-extrabold text-primary">
                    {Math.round(((settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65) / 0.65) * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65;
                      const nextSize = Math.max(0.5, Math.round((cur - 0.05) * 100) / 100);
                      updateSettings({ tooltipSize: nextSize });
                    }}
                    disabled={(settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65) <= 0.5}
                    className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                    title="Perkecil Ukuran Terjemah Latin"
                  >
                    <span>T -</span>
                  </button>
                  <div className="px-3 py-1.5 rounded-xl bg-muted/30 border border-border/40 text-xs font-mono font-bold text-foreground">
                    {(settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65).toFixed(2)}rem
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65;
                      const nextSize = Math.min(1.2, Math.round((cur + 0.05) * 100) / 100);
                      updateSettings({ tooltipSize: nextSize });
                    }}
                    disabled={(settings.tooltipSize !== undefined ? settings.tooltipSize : 0.65) >= 1.2}
                    className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                    title="Perbesar Ukuran Terjemah Latin"
                  >
                    <span>T +</span>
                  </button>
                </div>
              </div>
            )
          )}

          {/* Stepper Ukuran Simbol Logat (jika mode logat aktif) */}
          {(settings.isNgaLogatMode || settings.showAllNgaLogat) && (
            <div className="bg-card p-3 rounded-2xl border border-border/70 shadow-xs animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Ukuran Simbol Logat
                </span>
                <span className="text-xs font-extrabold text-primary">
                  {Math.round((settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6) * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const cur = settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6;
                    const nextSize = Math.max(0.3, Math.round((cur - 0.05) * 100) / 100);
                    updateSettings({ simbolLogatSizeScale: nextSize });
                  }}
                  disabled={(settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6) <= 0.3}
                  className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                  title="Perkecil Ukuran Simbol Logat"
                >
                  <span>L -</span>
                </button>
                <div className="px-3 py-1.5 rounded-xl bg-muted/30 border border-border/40 text-xs font-mono font-bold text-foreground">
                  {Math.round((settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6) * 100)}%
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cur = settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6;
                    const nextSize = Math.min(1.0, Math.round((cur + 0.05) * 100) / 100);
                    updateSettings({ simbolLogatSizeScale: nextSize });
                  }}
                  disabled={(settings.simbolLogatSizeScale !== undefined ? settings.simbolLogatSizeScale : 0.6) >= 1.0}
                  className="flex-1 py-2 rounded-xl bg-muted/80 hover:bg-muted text-foreground font-bold text-xs border border-border/60 disabled:opacity-40 transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95"
                  title="Perbesar Ukuran Simbol Logat"
                >
                  <span>L +</span>
                </button>
              </div>
            </div>
          )}

          {/* Bahasa Terjemahan Per Kata */}
          {availableLanguages.length > 0 && (
            <div>
              <span id="tour-translation-lang" className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                Bahasa Terjemahan Kata
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {availableLanguages.map((lang) => {
                  const isAvailable = translationAvailability[lang.id];
                  const isSelected = (settings.translationLang || 'indonesia') === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        const isPegon = lang.id.startsWith('pegon_');
                        updateSettings({
                          translationLang: lang.id,
                          isPegonMode: isPegon ? settings.isTranslationMode : false,
                          showAllPegon: isPegon ? settings.showAllTranslations : false
                        });
                      }}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all duration-200 cursor-pointer ${isSelected
                          ? 'bg-primary/10 border-primary text-primary font-bold shadow-xs'
                          : isAvailable
                            ? 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/40 font-medium'
                            : 'bg-muted/20 border-border/40 text-muted-foreground/60 hover:bg-muted/30 font-medium'
                        }`}
                    >
                      <span className="truncate">{lang.name}</span>
                      <span className="text-[10px] opacity-70 font-mono">
                        {isAvailable ? lang.label : 'Belum'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Accordion Pengaturan Lanjutan */}
          <div className="border-t border-border/80 pt-3">
            <button
              type="button"
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
              className="w-full flex items-center justify-between py-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-primary group-hover:rotate-45 transition-transform" />
                <span>Opsi Lanjutan & Preferensi</span>
              </div>
              {isAdvancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {isAdvancedOpen && (
              <div className="mt-3 p-3.5 bg-muted/40 rounded-2xl border border-border/60 space-y-3.5 animate-in fade-in duration-200">
                {/* Mode Fokus */}
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Mode Fokus</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.isFocusMode)}
                    onChange={(e) => updateSettings({ isFocusMode: e.target.checked })}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Efek Suara */}
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    {settings.isSoundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                    <span>Efek Suara</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.isSoundEnabled)}
                    onChange={(e) => updateSettings({ isSoundEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Garis Hairline Antar-Baris (Buku Bergaris Santri) */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex flex-col pr-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Minus className="w-3.5 h-3.5 text-primary" />
                      <span>Garis Hairline Antar-Baris</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground ml-5.5">Ala buku bergaris santri</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showRowDivider)}
                    onChange={(e) => updateSettings({ showRowDivider: e.target.checked })}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Pop-up Ikon Flashcard di Atas Kata */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex flex-col pr-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                      <Bookmark className="w-3.5 h-3.5 text-primary" />
                      <span>Ikon Flashcard di Atas Kata</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground ml-5.5">Tombol cepat simpan kata saat diketuk</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.enableFlashcardPopup !== false}
                    onChange={(e) => updateSettings({ enableFlashcardPopup: e.target.checked })}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Tampilkan Semua Harakat */}
                <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-border/60">
                  <span className="text-xs text-foreground">Buka Semua Harakat</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showAllHarakat)}
                    onChange={(e) => updateSettings({ showAllHarakat: e.target.checked })}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Tampilkan Terjemah Lengkap */}
                {/* {hasFullTranslation && (
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs text-foreground">Buka Terjemah Lengkap</span>
                    <input
                      type="checkbox"
                      checked={Boolean(showFullTranslation)}
                      onChange={(e) => setShowFullTranslation(e.target.checked)}
                      className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                    />
                  </label>
                )} */}

                {/* Tampilkan Semua Terjemah */}
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs text-foreground">Buka Semua Terjemah</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showAllTranslations)}
                    onChange={(e) => {
                      const isChecked = e.target.checked;
                      const isPegon = (settings.translationLang || 'indonesia').startsWith('pegon_');
                      updateSettings({
                        showAllTranslations: isChecked,
                        showAllPegon: isPegon ? isChecked : false
                      });
                    }}
                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                  />
                </label>

                {/* Tampilkan Semua Logat */}
                {hasNgaLogatData && (
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs text-foreground">Buka Semua Simbol Logat</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.showAllNgaLogat)}
                      onChange={(e) => updateSettings({ showAllNgaLogat: e.target.checked })}
                      className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                    />
                  </label>
                )}

                {/* Reset Button */}
                <button
                  type="button"
                  onClick={onReset}
                  className="w-full mt-2 py-2 px-3 rounded-xl bg-background hover:bg-muted border border-border/80 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-all flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Setelan ke Default</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: LATIHAN & UJIAN */
        <div className="flex flex-col gap-3 animate-in fade-in duration-200">
          {(hasTasykilData || canUseTasykilArcade) && (
            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 shadow-xs flex flex-col gap-3 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-arabic text-lg font-bold shadow-sm">
                  شَ
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground">Mode Latihan Tasykil</h4>
                  <p className="text-[11px] text-muted-foreground">Tebak harakat akhir kata gundul</p>
                </div>
              </div>
              {hasTasykilData && (
                <button
                  type="button"
                  onClick={() => onStartTasykil && onStartTasykil()}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                >
                  <span>Mulai Latihan Tasykil</span>
                </button>
              )}

              {canUseTasykilArcade && (
                <div className="pt-2.5 border-t border-primary/15 space-y-2">
                  {hasFullBookArcade && (
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-background border border-border text-[10px] font-bold">
                      {[
                        { id: 'chapter', label: 'Bab Ini' },
                        { id: 'from_chapter', label: 'Bab → Akhir' },
                        { id: 'book', label: 'Semua Bab' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTasykilArcadeScope(opt.id)}
                          className={`py-1.5 px-1 rounded-lg transition cursor-pointer truncate ${
                            tasykilArcadeScope === opt.id
                              ? 'bg-primary text-primary-foreground shadow-2xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onStartArcade({ mode: 'tasykil', scope: tasykilArcadeScope })}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>
                      Mode Arcade 3D ({
                        tasykilArcadeScope === 'book'
                          ? 'Seluruh Kitab'
                          : tasykilArcadeScope === 'from_chapter'
                            ? 'Bab Ini → Akhir'
                            : 'Bab Ini'
                      })
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {hasQuizData && (
            <div className="p-4 rounded-2xl bg-secondary/50 border border-border shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-secondary text-foreground border border-border flex items-center justify-center shadow-sm">
                  <PlayCircle className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground">Kuis Ujian Bab</h4>
                  <p className="text-[11px] text-muted-foreground">
                    {manualQuizCount > 0 && erabQuizWordCount >= MIN_ERAB_QUIZ_WORDS
                      ? `${manualQuizCount} Soal • Latihan I'rab Dasar`
                      : manualQuizCount > 0
                        ? `${manualQuizCount} Soal Pemahaman`
                        : `Latihan I'rab Dasar (${erabQuizWordCount} kata)`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartQuiz}
                className="w-full py-2.5 px-4 rounded-xl bg-foreground text-background font-bold text-xs hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>Mulai Ujian Pemahaman</span>
              </button>
            </div>
          )}

          {canUseArcade && (
            <div className="p-4 rounded-2xl bg-teal-500/5 border border-teal-500/25 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                    <Gamepad2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-foreground truncate">Arcade 3D (Gerbang I&apos;rab)</h4>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Fokus: {arcadeTypes.length} tipe soal
                    </p>
                  </div>
                </div>
              </div>

              {hasFullBookArcade && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-background border border-border text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setArcadeScope('chapter')}
                    className={`py-1.5 px-2 rounded-lg transition cursor-pointer ${
                      arcadeScope === 'chapter'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Bab Ini Saja
                  </button>
                  <button
                    type="button"
                    onClick={() => setArcadeScope('book')}
                    className={`py-1.5 px-2 rounded-lg transition cursor-pointer ${
                      arcadeScope === 'book'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Seluruh Kitab
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Pilih Fokus Tipe Soal (1–3)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 1, label: 'Jenis Kata' },
                    { id: 2, label: 'Kedudukan' },
                    { id: 3, label: "I'rab" },
                  ].map((item) => {
                    const isSelected = arcadeTypes.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleToggleArcadeType(item.id)}
                        className={`py-1.5 px-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                          isSelected
                            ? 'bg-teal-600/15 border-teal-600 text-teal-700 dark:text-teal-300'
                            : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartArcade({ mode: 'erab', scope: arcadeScope, enabledLevels: arcadeTypes })}
                className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>
                  Mainkan Arcade ({arcadeScope === 'book' ? 'Seluruh Kitab' : 'Bab Ini'})
                </span>
              </button>
            </div>
          )}

          {!hasPractice && (
            <div className="p-6 text-center rounded-2xl border border-dashed border-border/80 bg-muted/20">
              <Sparkles className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
              <h4 className="font-bold text-xs text-foreground mb-1">
                {!isTasykilEnabled && !isQuizEnabled ? 'Fitur Latihan Dinonaktifkan' : 'Belum Ada Latihan'}
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {!isTasykilEnabled && !isQuizEnabled
                  ? 'Mode Latihan Tasykil dan Kuis dinonaktifkan dalam pengaturan fitur kitab ini.'
                  : 'Materi latihan tasykil dan kuis untuk bab ini akan segera ditambahkan.'}
              </p>
            </div>
          )}

          {/* Kartu Akses Flashcard Muroja'ah */}
          <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                  canUseFlashcard
                    ? 'bg-primary/15 text-primary border border-primary/25'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25'
                }`}>
                  {canUseFlashcard ? <Bookmark className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-foreground truncate">Flashcard Muroja'ah</h4>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {canUseFlashcard
                      ? `${bookFlashcards.length} kartu · ${bookDueCount} jatuh tempo`
                      : 'Eksklusif VIP & Sewa/Beli Kitab'}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(canUseFlashcard ? '/flashcard' : '/katalog')}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 active:scale-95 cursor-pointer ${
                canUseFlashcard
                  ? 'bg-primary text-primary-foreground hover:opacity-90'
                  : 'bg-amber-500 text-white hover:bg-amber-600'
              }`}
            >
              <span>{canUseFlashcard ? 'Buka Pusat Menghafal' : 'Aktifkan VIP / Sewa Kitab'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningToolbar;
