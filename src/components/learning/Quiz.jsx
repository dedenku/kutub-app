import React, { useState, useEffect, useMemo, useContext, useRef } from 'react';
import { BookmarkPlus, BookmarkCheck, Lightbulb } from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import ConfirmationModal from '../ui/ConfirmationModal';
import useSoundEffect from '../../hooks/useSoundEffect';
import ErabQuizSetup from './ErabQuizSetup';
import QuizContextBanner from './QuizContextBanner';
import ErabBuilderQuestion from './ErabBuilderQuestion';
import ErabMultiSelectQuestion from './ErabMultiSelectQuestion';
import {
  analyzeLesson,
  generateErabQuiz,
  estimateAvailableQuestions,
  gradeAnswer,
  resolveErabQuizLanguage,
  MIN_ERAB_QUIZ_WORDS,
} from '../../utils/erabQuizGenerator';
import { shuffle as shuffleArray } from '../../utils/shuffle';
import { recordQuizAnswers, getWeakWordSet } from '../../utils/quizHistory';
import { buildFlashcardId } from '../../utils/flashcardService';

const INTERACTIVE_RENDERERS = {
  builder: ErabBuilderQuestion,
  multi_wajh: ErabMultiSelectQuestion,
};

const Quiz = ({
  lessonData,
  onFinishQuiz,
  lessonId,
  bookSlug = null,
  chapterSlug = null,
  bookFeatures = null,
}) => {
  const { markLessonComplete, toggleLessonComplete, systemConfig, addFlashcard, isWordInFlashcards } = useContext(AppContext);
  const { playCorrect, playWrong } = useSoundEffect();

  const timerRef = useRef(null);
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const globalQuizConfig = useMemo(() => systemConfig?.quizConfig || {
    enableManualQuiz: true,
    enableErabQuiz: true,
    erabLevels: { basic: true, intermediate: true, advanced: true },
  }, [systemConfig]);

  const allowManualQuiz = globalQuizConfig.enableManualQuiz !== false;
  const allowHints = globalQuizConfig.enableHints !== false;
  const isLevelEnabled = (lvl) => {
    if (globalQuizConfig.erabLevels?.[lvl] === false) return false;
    const subCfg = globalQuizConfig.erabSubModes?.[lvl];
    return !subCfg || Object.values(subCfg).some((v) => v !== false);
  };
  const allowErabQuiz = globalQuizConfig.enableErabQuiz !== false
    && ['basic', 'intermediate', 'advanced', 'jumlah'].some(isLevelEnabled);

  // --- State Management ---
  const [mode, setMode] = useState('in_progress'); // setup, in_progress, finished, review
  const [quizSource, setQuizSource] = useState('manual'); // manual | erab
  const [manualIsRandom, setManualIsRandom] = useState(false);
  const [erabConfig, setErabConfig] = useState({ level: 'basic', subMode: 'mixed', useGundul: true, limit: 10, isRandomOrder: false });
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null); // The option string the user selected
  const [score, setScore] = useState(0);
  const [autoAdvanceCorrect, setAutoAdvanceCorrect] = useState(true);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false); // State for exit confirmation
  const [setupError, setSetupError] = useState('');
  const [quizNotice, setQuizNotice] = useState('');
  const [hintStep, setHintStep] = useState(0);

  // Helper to extract questions from any supported structure
  const getRawQuestions = (data) => {
    if (!data) return [];
    if (Array.isArray(data.quizData) && data.quizData.length > 0) return data.quizData;
    if (Array.isArray(data.quiz) && data.quiz.length > 0) return data.quiz;
    if (Array.isArray(data.content?.quiz) && data.content.quiz.length > 0) return data.content.quiz;
    return [];
  };

  const validManualQuestions = useMemo(() => {
    const raw = getRawQuestions(lessonData);
    const valid = raw.filter(q => q && (q.question || q.context) && Array.isArray(q.options) && q.options.some(opt => opt && String(opt).trim().length > 0));
    return valid.length > 0 ? valid : raw;
  }, [lessonData]);

  const lessonAnalysis = useMemo(
    () => analyzeLesson(lessonData, { useGundul: erabConfig.useGundul }),
    [lessonData, erabConfig.useGundul]
  );
  const erabWordCount = lessonAnalysis.erabWordCount;
  const erabCapabilities = lessonAnalysis.capabilities;
  const advancedCapabilities = lessonAnalysis.advancedCapabilities;
  const jumlahCount = lessonAnalysis.jumlahCount || 0;
  const chapterContextTokens = lessonAnalysis.tokens;
  const canUseErabQuiz = allowErabQuiz && bookFeatures?.irab !== false && erabWordCount >= MIN_ERAB_QUIZ_WORDS;
  const hasManual = allowManualQuiz && validManualQuestions.length > 0;

  // --- Initialization ---
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setScore(0);
    setSetupError('');
    setQuizNotice('');

    if (canUseErabQuiz) {
      setShuffledQuestions([]);
      setMode('setup');
      return;
    }

    if (hasManual) {
      setQuizSource('manual');
      setShuffledQuestions(shuffleArray(validManualQuestions));
      setMode('in_progress');
      return;
    }

    setQuizSource('manual');
    setShuffledQuestions([]);
    setMode('in_progress');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonData, bookFeatures?.irab]);

  const handleStartManualQuiz = (isRandom = true) => {
    setSetupError('');
    setQuizNotice('');
    setQuizSource('manual');
    setManualIsRandom(Boolean(isRandom));
    setShuffledQuestions(isRandom ? shuffleArray(validManualQuestions) : [...validManualQuestions]);
    setUserAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setMode('in_progress');
  };

  const handleStartErabQuiz = (config) => {
    const allowedSubModes = globalQuizConfig?.erabSubModes?.[config.level] || null;
    const effectiveLanguage = resolveErabQuizLanguage(globalQuizConfig, config.level, config.language);
    const generated = generateErabQuiz(lessonData, {
      ...config,
      language: effectiveLanguage,
      allowedSubModes,
      bookFeatures,
      analysis: config.useGundul === erabConfig.useGundul ? lessonAnalysis : null,
    });
    if (generated.length === 0) {
      setSetupError('Belum ada kata yang cocok untuk level/fokus latihan ini. Coba ubah fokus atau level latihan.');
      return;
    }
    setSetupError('');
    if (Number.isFinite(config.limit) && generated.length < config.limit) {
      setQuizNotice(`Tersedia ${generated.length} dari ${config.limit} soal yang diminta.`);
    } else {
      setQuizNotice('');
    }
    setErabConfig(config);
    setQuizSource('erab');
    setShuffledQuestions(generated);
    setUserAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setMode('in_progress');
  };

  const currentQuestion = useMemo(() => {
    if (!shuffledQuestions || shuffledQuestions.length === 0 || !shuffledQuestions[currentIndex]) return null;
    const question = shuffledQuestions[currentIndex];
    const opts = Array.isArray(question.options) ? question.options : [];
    const preShuffled = Array.isArray(question.shuffledOptions) && question.shuffledOptions.length === opts.length
      ? question.shuffledOptions
      : shuffleArray(opts);
    return {
      ...question,
      options: opts,
      shuffledOptions: preShuffled,
    };
  }, [currentIndex, shuffledQuestions]);

  const topicBreakdown = useMemo(() => {
    const labels = {
      jenis: 'Jenis Kata',
      status: 'Status / Bina',
      tanda: 'Tanda I\'rab',
      kedudukan: 'Kedudukan',
      logat: 'Logat',
      segment: 'Segmen',
      relation: 'Relasi',
      builder: 'Builder',
      multi_wajh: 'Multi-Wajh',
      error_spotting: 'Temukan Kesalahan',
      jumlah_mahall: 'Mahall Jumlah',
      jumlah_kedudukan: 'Kedudukan Jumlah',
      jumlah_struktur: 'Struktur Jumlah',
    };
    const map = new Map();
    for (const ans of userAnswers) {
      const key = ans.type || 'manual';
      if (!labels[key]) continue;
      const cur = map.get(key) || { key, label: labels[key], ok: 0, total: 0 };
      cur.total += 1;
      if (ans.isCorrect) cur.ok += 1;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [userAnswers]);

  const advanceToNext = (latestScore = score, latestAnswers = userAnswers) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (currentIndex < shuffledQuestions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
    } else {
      recordQuizAnswers(latestAnswers);
      setMode('finished');
      const total = shuffledQuestions.length || 1;
      const passed = (latestScore / total) >= 0.7;
      if (passed && lessonId) {
        if (markLessonComplete) {
          markLessonComplete(bookSlug || 'matan-taqrib', lessonId);
        } else if (toggleLessonComplete) {
          toggleLessonComplete(bookSlug || 'matan-taqrib', lessonId);
        }
      }
    }
  };

  useEffect(() => {
    setHintStep(0);
  }, [currentIndex, shuffledQuestions]);

  const availableHints = useMemo(() => {
    if (!allowHints || !Array.isArray(currentQuestion?.hints)) return [];
    return currentQuestion.hints;
  }, [allowHints, currentQuestion]);

  // --- Event Handlers ---
  const handleAnswer = (option) => {
    if (selectedAnswer || !currentQuestion) return;

    setSelectedAnswer(option);
    const graded = gradeAnswer(currentQuestion, option);
    const { isCorrect, selectedSummary, correctSummary } = graded;
    const penalty = isCorrect && hintStep > 1 ? Math.min(0.3, (hintStep - 1) * 0.1) : 0;
    const earned = isCorrect ? Math.max(0.5, Math.round((graded.score - penalty) * 100) / 100) : 0;

    const nextScore = isCorrect ? Math.round((score + earned) * 100) / 100 : score;
    if (isCorrect) {
      setScore(nextScore);
      if (playCorrect) playCorrect();
    } else {
      if (playWrong) playWrong();
    }

    const nextAnswers = [...userAnswers, { ...currentQuestion, selectedAnswer: selectedSummary, correctAnswer: correctSummary, isCorrect, earned, hintsUsed: hintStep }];
    setUserAnswers(nextAnswers);

    if (isCorrect && autoAdvanceCorrect) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => advanceToNext(nextScore, nextAnswers), 1200);
    }
  };

  const handleInteractiveComplete = (response) => {
    if (selectedAnswer || !currentQuestion) return;
    const graded = gradeAnswer(currentQuestion, response);
    const { isCorrect, score: rawEarned, selectedSummary, correctSummary } = graded;
    const penalty = rawEarned > 0 && hintStep > 1 ? Math.min(0.3, (hintStep - 1) * 0.1) : 0;
    const earned = rawEarned > 0 ? Math.max(0.5, Math.round((rawEarned - penalty) * 100) / 100) : 0;
    setSelectedAnswer(isCorrect ? '__CORRECT__' : '__WRONG__');

    const nextScore = Math.round((score + earned) * 100) / 100;
    if (earned > 0) {
      setScore(nextScore);
    }
    if (isCorrect) {
      if (playCorrect) playCorrect();
    } else {
      if (playWrong) playWrong();
    }

    const nextAnswers = [
      ...userAnswers,
      {
        ...currentQuestion,
        selectedAnswer: selectedSummary,
        correctAnswer: correctSummary,
        isCorrect,
        earned,
      },
    ];
    setUserAnswers(nextAnswers);

    if (isCorrect && autoAdvanceCorrect) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => advanceToNext(nextScore, nextAnswers), 1200);
    }
  };

  const weakWordSet = useMemo(() => {
    if (mode !== 'setup' && mode !== 'finished') return new Set();
    return getWeakWordSet();
  }, [mode]);

  const weakCountInChapter = useMemo(() => {
    if (!weakWordSet.size) return 0;
    return lessonAnalysis.items.filter((it) => weakWordSet.has(it.normalizedWord)).length;
  }, [lessonAnalysis.items, weakWordSet]);

  const handleStartWeakQuiz = ({ level = erabConfig.level, useGundul = erabConfig.useGundul, language = erabConfig.language, limit = 10 } = {}) => {
    const weakSet = getWeakWordSet();
    const allowedSubModes = globalQuizConfig?.erabSubModes?.[level] || null;
    const effectiveLanguage = resolveErabQuizLanguage(globalQuizConfig, level, language);
    const generated = generateErabQuiz(lessonData, {
      level,
      subMode: 'mixed',
      useGundul,
      language: effectiveLanguage,
      limit,
      isRandomOrder: true,
      allowedSubModes,
      bookFeatures,
      analysis: useGundul === erabConfig.useGundul ? lessonAnalysis : null,
      weakWords: weakSet,
      weakOnly: true,
    });
    if (generated.length === 0) {
      setSetupError('Belum ada soal titik lemah yang cocok pada level ini.');
      return;
    }
    setSetupError('');
    setQuizNotice(`Mode Titik Lemah: memprioritaskan ${generated.length} soal dari kata yang perlu diperkuat.`);
    setQuizSource('erab');
    setShuffledQuestions(generated);
    setUserAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setMode('in_progress');
  };

  const effectiveChapterSlug = chapterSlug || lessonId;
  const getFlashcardIdForItem = (item) => {
    if (!bookSlug || !effectiveChapterSlug || item?.pIndex === undefined || item?.wIndex === undefined) return null;
    return buildFlashcardId(bookSlug, effectiveChapterSlug, item.pIndex, item.wIndex);
  };

  const handleSaveToFlashcard = (item) => {
    if (!addFlashcard || !bookSlug || !effectiveChapterSlug || item?.pIndex === undefined || item?.wIndex === undefined) return;
    addFlashcard({
      bookSlug,
      chapterSlug: effectiveChapterSlug,
      pIndex: item.pIndex,
      wIndex: item.wIndex,
    });
  };

  const handleRetryWrongOnly = () => {
    const wrongQuestions = userAnswers
      .filter((a) => !a.isCorrect)
      .map((a) => ({
        id: a.id,
        type: a.type,
        question: a.question,
        options: a.options,
        steps: a.steps,
        correctAnswer: a.correctAnswer,
        correctAnswers: a.correctAnswers,
        globalTokenIndex: a.globalTokenIndex,
        segmentText: a.segmentText,
        segmentChips: a.segmentChips,
        logatBadge: a.logatBadge,
        context: a.context,
        contextTokens: a.contextTokens,
        explanation: a.explanation,
        explanationAr: a.explanationAr,
      }));
    if (wrongQuestions.length === 0) return;
    setShuffledQuestions(wrongQuestions);
    setUserAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setQuizNotice(`Mengulang ${wrongQuestions.length} soal yang sebelumnya kurang tepat.`);
    setMode('in_progress');
  };

  const handleRestart = () => {
    if (quizSource === 'erab') {
      handleStartErabQuiz(erabConfig);
      return;
    }
    setShuffledQuestions(manualIsRandom ? shuffleArray(validManualQuestions) : [...validManualQuestions]);
    setUserAnswers([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setMode('in_progress');
  };

  // Pintasan papan ketik: 1-4 memilih opsi tunggal, Enter untuk lanjut
  useEffect(() => {
    if (mode !== 'in_progress' || !currentQuestion) return;
    const handleKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!selectedAnswer && currentQuestion.type !== 'builder' && currentQuestion.type !== 'multi_wajh') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < 4 && currentQuestion.shuffledOptions?.[idx]) {
          e.preventDefault();
          handleAnswer(currentQuestion.shuffledOptions[idx]);
        }
      } else if (selectedAnswer && e.key === 'Enter') {
        e.preventDefault();
        advanceToNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, currentQuestion, selectedAnswer]);

  if (mode === 'setup') {
    return (
      <ErabQuizSetup
        lessonData={lessonData}
        estimateAvailableQuestions={estimateAvailableQuestions}
        hasManualQuiz={hasManual}
        manualCount={validManualQuestions.length}
        erabWordCount={erabWordCount}
        capabilities={erabCapabilities}
        advancedCapabilities={advancedCapabilities}
        jumlahCount={jumlahCount}
        globalQuizConfig={globalQuizConfig}
        setupError={setupError}
        weakCount={weakCountInChapter}
        onStartWeakQuiz={handleStartWeakQuiz}
        onStartManualQuiz={handleStartManualQuiz}
        onStartErabQuiz={handleStartErabQuiz}
        onClose={onFinishQuiz}
      />
    );
  }

  if (mode === 'review') {
    const reviewItem = userAnswers[currentIndex];

    if (!reviewItem) {
      return (
        <div className="p-6 bg-card border border-border rounded-xl text-center">
          <p className="text-muted-foreground">Tidak ada riwayat jawaban.</p>
          <button onClick={() => setMode('in_progress')} className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg">Kembali</button>
        </div>
      );
    }

    return (
      <div className="p-4 md:p-6 bg-card text-card-foreground rounded-2xl shadow-xl max-w-3xl mx-auto border border-border">
        <div className="flex flex-col items-center gap-2 mb-4">
          <p className="text-center font-semibold text-sm md:text-base text-muted-foreground">
            Meninjau Pertanyaan {currentIndex + 1} dari {userAnswers.length}
          </p>
          {userAnswers.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {userAnswers.map((ans, idx) => (
                <button
                  key={ans.id || idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Lihat soal ${idx + 1}`}
                  className={`w-7 h-7 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    idx === currentIndex
                      ? 'ring-2 ring-primary ring-offset-1 ring-offset-background '
                      : ''
                  }${
                    ans.isCorrect
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
        <h2
          dir={reviewItem.questionLang === 'ar' ? 'rtl' : undefined}
          className={`font-bold mb-4 text-center min-h-[3.5rem] flex items-center justify-center text-foreground ${
            reviewItem.questionLang === 'ar' ? 'font-arabic text-xl md:text-2xl leading-relaxed' : 'text-xl md:text-2xl'
          }`}
        >
          {reviewItem.question}
        </h2>
        <QuizContextBanner
          questionId={reviewItem.id || `rev-${currentIndex}`}
          context={reviewItem.context}
          contextTokens={reviewItem.contextTokens}
          chapterTokens={chapterContextTokens}
          globalTokenIndex={reviewItem.globalTokenIndex}
          targetRange={reviewItem.targetRange}
          logatBadge={reviewItem.logatBadge}
          segmentChips={reviewItem.segmentChips}
          segmentText={reviewItem.segmentText}
        />
        {reviewItem.type === 'builder' || reviewItem.type === 'multi_wajh' ? (
          <div className="space-y-2.5 text-xs md:text-sm">
            <div className={`p-3.5 rounded-xl border-2 ${reviewItem.isCorrect ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-800 dark:text-emerald-200' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-500 text-rose-800 dark:text-rose-200'}`}>
              <span className="font-bold block mb-1">Jawaban Anda:</span>
              <span>{reviewItem.selectedAnswer}</span>
            </div>
            {!reviewItem.isCorrect && (
              <div className="p-3.5 rounded-xl border-2 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-800 dark:text-emerald-200">
                <span className="font-bold block mb-1">Jawaban Benar:</span>
                <span>{reviewItem.correctAnswer}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 md:gap-4">
            {reviewItem.options.map((option, index) => {
              let buttonClass = 'bg-muted/40 border-2 border-border text-muted-foreground opacity-60 grayscale';
              let icon = '';

              if (option === reviewItem.correctAnswer) {
                buttonClass = 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
                icon = '✓';
              } else if (option === reviewItem.selectedAnswer && !reviewItem.isCorrect) {
                buttonClass = 'bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500 text-rose-700 dark:text-rose-300 font-bold opacity-80';
                icon = '✗';
              }

              return (
                <button
                  key={index}
                  disabled
                  dir={reviewItem.questionLang === 'ar' ? 'rtl' : undefined}
                  className={`w-full p-4 rounded-xl flex items-center justify-between min-h-[3.5rem] transition-all ${
                    reviewItem.questionLang === 'ar' ? 'text-right' : 'text-left'
                  } ${buttonClass}`}
                >
                  <span className={`flex-grow font-semibold ${reviewItem.questionLang === 'ar' ? 'font-arabic text-lg md:text-xl' : 'text-sm md:text-base'}`}>
                    <bdi>{option}</bdi>
                  </span>
                  <span className="text-xl font-bold">{icon}</span>
                </button>
              );
            })}
          </div>
        )}
        {(reviewItem.explanationAr || reviewItem.explanation || reviewItem.manualNote) && (
          <div className="mt-6 p-4 bg-amber-500/10 border-l-4 border-amber-500 rounded-r-xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-sm text-amber-800 dark:text-amber-300">Penjelasan</h4>
              {(() => {
                const fcId = getFlashcardIdForItem(reviewItem);
                if (!fcId || !addFlashcard) return null;
                const saved = isWordInFlashcards?.(fcId);
                return (
                  <button
                    type="button"
                    disabled={saved}
                    onClick={() => handleSaveToFlashcard(reviewItem)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${
                      saved
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-background hover:bg-muted border-border text-foreground'
                    }`}
                  >
                    {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    <span>{saved ? 'Tersimpan di Flashcard' : 'Simpan ke Flashcard'}</span>
                  </button>
                );
              })()}
            </div>
            {reviewItem.explanationAr && (
              <p className="font-arabic text-base md:text-lg text-right text-foreground font-semibold leading-relaxed whitespace-pre-line" dir="rtl">
                {reviewItem.explanationAr}
              </p>
            )}
            {reviewItem.explanation && (
              <p className="text-xs md:text-sm text-amber-900 dark:text-amber-200">{reviewItem.explanation}</p>
            )}
            {reviewItem.manualNote && (
              <p className="font-arabic text-sm text-right text-muted-foreground pt-1 border-t border-amber-500/20 whitespace-pre-line" dir="rtl">
                {reviewItem.manualNote}
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-between items-center mt-6 gap-2">
          <button onClick={() => setCurrentIndex(i => i - 1)} disabled={currentIndex === 0} className="px-4 py-2 bg-muted hover:bg-accent text-foreground text-xs font-bold rounded-xl disabled:opacity-30 cursor-pointer">Sebelumnya</button>
          <div className="flex items-center gap-2">
            {onFinishQuiz && (
              <button onClick={onFinishQuiz} className="px-4 py-2 bg-muted hover:bg-accent text-foreground text-xs font-bold rounded-xl cursor-pointer">Kembali ke Materi</button>
            )}
            <button onClick={() => setMode('finished')} className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl cursor-pointer">Kembali ke Skor</button>
          </div>
          <button onClick={() => setCurrentIndex(i => i + 1)} disabled={currentIndex === userAnswers.length - 1} className="px-4 py-2 bg-muted hover:bg-accent text-foreground text-xs font-bold rounded-xl disabled:opacity-30 cursor-pointer">Berikutnya</button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="p-8 text-center bg-card text-card-foreground border border-border rounded-2xl max-w-md mx-auto space-y-4 shadow-sm animate-in fade-in">
        <div className="w-12 h-12 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
          !
        </div>
        <div>
          <h3 className="font-bold text-base text-foreground">Belum Ada Soal Kuis Valid</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Pastikan telah mengisi teks pertanyaan dan pilihan jawaban pada Tab 3: Soal & Kuis.
          </p>
        </div>
        {onFinishQuiz && (
          <button
            onClick={onFinishQuiz}
            className="px-5 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition shadow-sm"
          >
            Tutup Kuis
          </button>
        )}
      </div>
    );
  }

  const correctIdx = typeof currentQuestion.correctAnswer === 'number' ? currentQuestion.correctAnswer : 0;
  const correctAnswerText = currentQuestion.options[correctIdx];

  // Calculate stats for finished dialog
  const totalQuestions = shuffledQuestions.length;
  const correctAnswerCount = userAnswers.filter((a) => a.isCorrect).length;
  const wrongCount = Math.max(0, userAnswers.length - correctAnswerCount);
  const accuracy = totalQuestions > 0 ? Math.min(100, Math.round((score / totalQuestions) * 100)) : 0;

  const resultTitle = accuracy >= 90 ? 'Luar Biasa!' : accuracy >= 70 ? 'Bagus, Lulus!' : 'Terus Berlatih!';
  const resultDesc = accuracy >= 90
    ? 'Penguasaan i\'rab pada bab ini sangat baik.'
    : accuracy >= 70
      ? 'Pemahaman Anda sudah memenuhi target kelulusan.'
      : 'Tinjau penjelasan pada jawaban yang keliru lalu ulangi kembali.';

  return (
    <>
      <ConfirmationModal
        isOpen={isExitModalOpen}
        message="Apakah Anda yakin ingin keluar dari kuis? Progres akan hilang."
        onConfirm={onFinishQuiz}
        onCancel={() => setIsExitModalOpen(false)}
      />

      {/* Finished Dialog Overlay */}
      {mode === 'finished' && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card text-card-foreground rounded-3xl p-6 sm:p-8 max-w-md w-full text-center shadow-2xl border border-border relative overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
            <h2 className="text-2xl font-bold mb-1 text-foreground">{resultTitle}</h2>
            <p className="text-xs text-muted-foreground mb-5">{resultDesc}</p>

            <div className="flex justify-around items-center mb-5 bg-muted/50 p-4 rounded-2xl border border-border/50">
              <div>
                <div className="text-3xl font-black text-emerald-500">{correctAnswerCount}</div>
                <div className="text-[11px] font-semibold text-muted-foreground uppercase mt-1">Benar</div>
              </div>
              <div className="w-px h-10 bg-border"></div>
              <div>
                <div className="text-3xl font-black text-rose-500">{wrongCount}</div>
                <div className="text-[11px] font-semibold text-muted-foreground uppercase mt-1">Salah</div>
              </div>
            </div>

            <div className="mb-5">
              <div className="text-5xl font-black text-primary drop-shadow-sm">{accuracy}%</div>
              <div className="text-xs text-muted-foreground mt-1 font-medium">Akurasi Keseluruhan</div>
            </div>

            {topicBreakdown.length > 0 && (
              <div className="mb-5 text-left bg-muted/30 border border-border/60 rounded-2xl p-3 space-y-1.5">
                <span className="text-[11px] font-bold text-muted-foreground uppercase block">Ringkasan per Topik</span>
                <div className="flex flex-wrap gap-1.5">
                  {topicBreakdown.map((t) => (
                    <span
                      key={t.key}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                        t.ok === t.total
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : 'bg-background border-border text-foreground'
                      }`}
                    >
                      {t.label}: {t.ok}/{t.total}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {wrongCount > 0 && (
                <button
                  onClick={handleRetryWrongOnly}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  Ulangi Hanya yang Salah ({wrongCount})
                </button>
              )}
              <button onClick={() => { setMode('review'); setCurrentIndex(0); }} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm active:scale-95 cursor-pointer">
                Tinjau Jawaban
              </button>
              <button onClick={handleRestart} className="w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl text-xs transition-all shadow-sm active:scale-95 cursor-pointer">
                Ulangi Kuis
              </button>
              {canUseErabQuiz && (
                <button onClick={() => setMode('setup')} className="w-full py-3 bg-secondary hover:bg-secondary/80 text-foreground font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer">
                  Ubah Pengaturan Kuis
                </button>
              )}
              {onFinishQuiz && (
                <button onClick={onFinishQuiz} className="w-full py-3 bg-muted hover:bg-accent text-foreground font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer">
                  Kembali ke Materi
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 bg-card text-card-foreground rounded-2xl shadow-xl max-w-3xl mx-auto border border-border">
        {quizNotice && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-medium">
            {quizNotice}
          </div>
        )}
        <div className="flex justify-between items-center gap-2 mb-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <p className="font-semibold text-xs md:text-sm text-muted-foreground">
              Pertanyaan {currentIndex + 1} dari {shuffledQuestions.length}
            </p>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-muted border border-border">
              <span className="text-emerald-600 dark:text-emerald-400">✓ {correctAnswerCount}</span>
              {' · '}
              <span className="text-rose-600 dark:text-rose-400">✗ {wrongCount}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoAdvanceCorrect((v) => !v)}
              aria-pressed={autoAdvanceCorrect}
              title="Lanjut otomatis jika jawaban benar"
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                autoAdvanceCorrect
                  ? 'bg-primary/10 border-primary/40 text-primary'
                  : 'bg-muted/50 border-border text-muted-foreground'
              }`}
            >
              Auto {autoAdvanceCorrect ? 'On' : 'Off'}
            </button>
            {onFinishQuiz && (
              <button onClick={() => setIsExitModalOpen(true)} aria-label="Tutup kuis" className="w-8 h-8 flex items-center justify-center text-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-full transition-colors cursor-pointer">&times;</button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${Math.round(((currentIndex + (selectedAnswer ? 1 : 0)) / (shuffledQuestions.length || 1)) * 100)}%` }}
          />
        </div>

        {/* Context Ayat / Potongan Kalimat Arab */}
        <QuizContextBanner
          questionId={currentQuestion.id || `q-${currentIndex}`}
          context={currentQuestion.context}
          contextTokens={currentQuestion.contextTokens}
          chapterTokens={chapterContextTokens}
          globalTokenIndex={currentQuestion.globalTokenIndex}
          targetRange={currentQuestion.targetRange}
          logatBadge={currentQuestion.logatBadge}
          segmentChips={currentQuestion.segmentChips}
          segmentText={currentQuestion.segmentText}
        />

        <h2
          dir={currentQuestion.questionLang === 'ar' ? 'rtl' : undefined}
          className={`font-bold mb-4 text-center min-h-[3rem] flex items-center justify-center text-foreground ${
            currentQuestion.questionLang === 'ar' ? 'font-arabic text-xl md:text-2xl leading-relaxed' : 'text-lg md:text-xl'
          }`}
        >
          {currentQuestion.question}
        </h2>

        {quizSource === 'erab' && !selectedAnswer && availableHints.length > 0 && (
          <div className="mb-4 space-y-2" dir={currentQuestion.questionLang === 'ar' ? 'rtl' : undefined}>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setHintStep((s) => Math.min(availableHints.length, s + 1))}
                disabled={hintStep >= availableHints.length}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span className={currentQuestion.questionLang === 'ar' ? 'font-arabic text-sm' : ''}>
                  {currentQuestion.questionLang === 'ar'
                    ? (hintStep < availableHints.length
                      ? `تَلْمِيحٌ (${hintStep}/${availableHints.length})`
                      : `فُتِحَتْ كُلُّ التَّلْمِيحَاتِ (${availableHints.length}/${availableHints.length})`)
                    : (hintStep < availableHints.length
                      ? `Petunjuk (${hintStep}/${availableHints.length})`
                      : `Semua Petunjuk Dibuka (${availableHints.length}/${availableHints.length})`)}
                </span>
              </button>
              {hintStep > 1 && (
                <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                  -{Math.min(0.3, (hintStep - 1) * 0.1).toFixed(2)} poin
                </span>
              )}
            </div>
            {hintStep > 0 && (
              <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
                {availableHints.slice(0, hintStep).map((h, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background/90 border border-amber-500/30">
                    <span className={`font-bold text-amber-700 dark:text-amber-300 ${currentQuestion.questionLang === 'ar' ? 'font-arabic text-xs' : 'text-[10px] uppercase'}`}>
                      {h.label}:
                    </span>
                    <span className={h.isArabic ? 'font-arabic text-base font-bold text-foreground' : 'font-semibold text-foreground'} dir={h.isArabic ? 'rtl' : undefined}>
                      {h.text}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {(() => {
          const InteractiveQuestion = INTERACTIVE_RENDERERS[currentQuestion.type];
          if (InteractiveQuestion) {
            return (
              <InteractiveQuestion
                key={currentQuestion.id || `q-${currentIndex}`}
                question={currentQuestion}
                onComplete={handleInteractiveComplete}
              />
            );
          }
          return (
            <div className="flex flex-col gap-3" role="radiogroup" aria-label={currentQuestion.question}>
              {currentQuestion.shuffledOptions.map((option, index) => {
                let buttonClass = 'bg-background border-2 border-border text-foreground hover:border-primary hover:bg-primary/5 cursor-pointer active:scale-[0.99] motion-reduce:transform-none';

                if (selectedAnswer) {
                  buttonClass = 'bg-muted/30 border-2 border-border/60 text-muted-foreground opacity-60 grayscale cursor-default';

                  if (option === correctAnswerText) {
                    buttonClass = 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold scale-[1.01] motion-reduce:transform-none shadow-md z-10 cursor-default';
                  } else if (option === selectedAnswer) {
                    buttonClass = 'bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500 text-rose-700 dark:text-rose-300 font-bold opacity-80 cursor-default';
                  }
                }

                return (
                  <button
                    key={index}
                    type="button"
                    role="radio"
                    aria-checked={selectedAnswer === option}
                    dir={currentQuestion.questionLang === 'ar' ? 'rtl' : undefined}
                    onClick={() => handleAnswer(option)}
                    disabled={!!selectedAnswer}
                    className={`w-full p-3.5 rounded-xl flex items-center justify-between min-h-[3.5rem] transition-all duration-200 motion-reduce:transition-none ${
                      currentQuestion.questionLang === 'ar' ? 'text-right' : 'text-left'
                    } ${buttonClass}`}
                  >
                    <span className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-md bg-muted/80 border border-border text-[11px] font-bold text-muted-foreground shrink-0 me-2.5">
                      {index + 1}
                    </span>
                    <span className={`flex-grow font-semibold ${currentQuestion.questionLang === 'ar' ? 'font-arabic text-lg md:text-xl' : 'text-sm md:text-base'}`}>
                      <bdi>{option}</bdi>
                    </span>
                    {selectedAnswer && option === correctAnswerText && <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">✓</span>}
                    {selectedAnswer && option === selectedAnswer && option !== correctAnswerText && <span className="text-xl font-bold text-rose-600 dark:text-rose-400">✗</span>}
                  </button>
                );
              })}
            </div>
          );
        })()}

        {selectedAnswer && (
          <div className="mt-5 space-y-3 animate-in fade-in motion-reduce:animate-none" aria-live="polite">
            <div className="text-center font-bold text-sm md:text-base">
              <span className={(selectedAnswer === '__CORRECT__' || selectedAnswer === correctAnswerText) ? 'text-emerald-500' : 'text-rose-500'}>
                {(selectedAnswer === '__CORRECT__' || selectedAnswer === correctAnswerText) ? 'Jawaban Benar!' : 'Jawaban Kurang Tepat'}
              </span>
            </div>

            {(currentQuestion.explanationAr || currentQuestion.explanation || currentQuestion.manualNote) && (
              <div className="p-4 bg-amber-500/10 border-l-4 border-amber-500 rounded-r-xl space-y-2 text-left">
                <h4 className="font-bold text-xs uppercase tracking-wider text-amber-800 dark:text-amber-300">Penjelasan I'rab</h4>
                {currentQuestion.explanationAr && (
                  <p className="font-arabic text-base md:text-lg text-right text-foreground font-semibold leading-relaxed whitespace-pre-line" dir="rtl">
                    {currentQuestion.explanationAr}
                  </p>
                )}
                {currentQuestion.explanation && (
                  <p className="text-xs md:text-sm text-amber-900 dark:text-amber-200">{currentQuestion.explanation}</p>
                )}
                {currentQuestion.manualNote && (
                  <p className="font-arabic text-sm text-right text-muted-foreground pt-1 border-t border-amber-500/20 whitespace-pre-line" dir="rtl">
                    {currentQuestion.manualNote}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => advanceToNext()}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs md:text-sm transition cursor-pointer"
            >
              {currentIndex < shuffledQuestions.length - 1 ? 'Lanjut ke Soal Berikutnya' : 'Lihat Hasil Kuis'}
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Quiz;
