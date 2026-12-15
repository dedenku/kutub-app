import React, { useState, useEffect, useMemo, useContext } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import ConfirmationModal from '../ui/ConfirmationModal';
import useSoundEffect from '../../hooks/useSoundEffect';
import ErabQuizSetup from './ErabQuizSetup';
import QuizContextBanner from './QuizContextBanner';
import ErabBuilderQuestion from './ErabBuilderQuestion';
import ErabMultiSelectQuestion from './ErabMultiSelectQuestion';
import {
  countErabWordsInLesson,
  countIntermediateCapabilities,
  countAdvancedCapabilities,
  extractChapterTokens,
  generateErabQuiz,
  MIN_ERAB_QUIZ_WORDS,
} from '../../utils/erabQuizGenerator';

// Helper function to shuffle an array
const shuffleArray = (array) => {
  if (!Array.isArray(array)) return [];
  return [...array].sort(() => Math.random() - 0.5);
};

const Quiz = ({ lessonData, onFinishQuiz, lessonId, bookFeatures = null }) => {
  const { toggleLessonComplete, systemConfig } = useContext(AppContext);
  const { playCorrect, playWrong } = useSoundEffect();

  const globalQuizConfig = useMemo(() => systemConfig?.quizConfig || {
    enableManualQuiz: true,
    enableErabQuiz: true,
    erabLevels: { basic: true, intermediate: true, advanced: true },
  }, [systemConfig]);

  const allowManualQuiz = globalQuizConfig.enableManualQuiz !== false;
  const isLevelEnabled = (lvl) => {
    if (globalQuizConfig.erabLevels?.[lvl] === false) return false;
    const subCfg = globalQuizConfig.erabSubModes?.[lvl];
    return !subCfg || Object.values(subCfg).some((v) => v !== false);
  };
  const allowErabQuiz = globalQuizConfig.enableErabQuiz !== false
    && ['basic', 'intermediate', 'advanced'].some(isLevelEnabled);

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
  const [isExitModalOpen, setIsExitModalOpen] = useState(false); // State for exit confirmation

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

  const erabWordCount = useMemo(() => countErabWordsInLesson(lessonData), [lessonData]);
  const erabCapabilities = useMemo(() => countIntermediateCapabilities(lessonData), [lessonData]);
  const advancedCapabilities = useMemo(() => countAdvancedCapabilities(lessonData), [lessonData]);
  const chapterContextTokens = useMemo(
    () => extractChapterTokens(lessonData, erabConfig.useGundul).tokens,
    [lessonData, erabConfig.useGundul]
  );
  const canUseErabQuiz = allowErabQuiz && bookFeatures?.irab !== false && erabWordCount >= MIN_ERAB_QUIZ_WORDS;
  const hasManual = allowManualQuiz && validManualQuestions.length > 0;

  // --- Initialization ---
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setScore(0);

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
  }, [lessonData, canUseErabQuiz, hasManual, validManualQuestions]);

  const handleStartManualQuiz = (isRandom = true) => {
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
    const generated = generateErabQuiz(lessonData, {
      ...config,
      bookFeatures,
    });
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
    return {
      ...question,
      options: opts,
      shuffledOptions: shuffleArray(opts)
    };
  }, [currentIndex, shuffledQuestions]);

  // --- Event Handlers ---
  const handleAnswer = (option) => {
    if (selectedAnswer || !currentQuestion) return;

    setSelectedAnswer(option);
    const correctIdx = typeof currentQuestion.correctAnswer === 'number' ? currentQuestion.correctAnswer : 0;
    const correctAnswer = currentQuestion.options[correctIdx];
    const isCorrect = option === correctAnswer;

    if (isCorrect) {
      setScore(prev => prev + 1);
      if (playCorrect) playCorrect();
    } else {
      if (playWrong) playWrong();
    }

    setUserAnswers(prev => [...prev, { ...currentQuestion, selectedAnswer: option, correctAnswer, isCorrect }]);

    setTimeout(() => {
      if (currentIndex < shuffledQuestions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
      } else {
        setMode('finished');
        if (toggleLessonComplete && lessonId) {
          toggleLessonComplete(lessonId);
        }
      }
    }, 2000);
  };

  const handleInteractiveComplete = ({ isCorrect, selectedSummary, correctSummary }) => {
    if (selectedAnswer || !currentQuestion) return;
    setSelectedAnswer(isCorrect ? '__CORRECT__' : '__WRONG__');

    if (isCorrect) {
      setScore(prev => prev + 1);
      if (playCorrect) playCorrect();
    } else {
      if (playWrong) playWrong();
    }

    setUserAnswers(prev => [
      ...prev,
      {
        ...currentQuestion,
        selectedAnswer: selectedSummary,
        correctAnswer: correctSummary,
        isCorrect,
      },
    ]);

    setTimeout(() => {
      if (currentIndex < shuffledQuestions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
      } else {
        setMode('finished');
        if (toggleLessonComplete && lessonId) {
          toggleLessonComplete(lessonId);
        }
      }
    }, 2000);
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

  if (mode === 'setup') {
    return (
      <ErabQuizSetup
        hasManualQuiz={hasManual}
        manualCount={validManualQuestions.length}
        erabWordCount={erabWordCount}
        capabilities={erabCapabilities}
        advancedCapabilities={advancedCapabilities}
        globalQuizConfig={globalQuizConfig}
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
        <p className="text-center font-semibold mb-4 text-base text-muted-foreground">Meninjau Pertanyaan {currentIndex + 1} dari {userAnswers.length}</p>
        <h2 className="text-xl md:text-2xl font-bold mb-4 text-center min-h-[4rem] flex items-center justify-center text-foreground">{reviewItem.question}</h2>
        <QuizContextBanner
          questionId={reviewItem.id || `rev-${currentIndex}`}
          context={reviewItem.context}
          contextTokens={reviewItem.contextTokens}
          chapterTokens={chapterContextTokens}
          globalTokenIndex={reviewItem.globalTokenIndex}
          logatBadge={reviewItem.logatBadge}
          segmentChips={reviewItem.segmentChips}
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
                <button key={index} disabled className={`w-full p-4 rounded-xl flex items-center justify-between text-left min-h-[3.5rem] transition-all ${buttonClass}`}>
                  <span className="flex-grow text-sm md:text-base font-semibold">{option}</span>
                  <span className="text-xl font-bold">{icon}</span>
                </button>
              );
            })}
          </div>
        )}
        {(reviewItem.explanationAr || reviewItem.explanation) && (
          <div className="mt-6 p-4 bg-amber-500/10 border-l-4 border-amber-500 rounded-r-xl space-y-2">
            <h4 className="font-bold text-sm text-amber-800 dark:text-amber-300">Penjelasan</h4>
            {reviewItem.explanationAr && (
              <p className="font-arabic text-base md:text-lg text-right text-foreground font-semibold leading-relaxed" dir="rtl">
                {reviewItem.explanationAr}
              </p>
            )}
            {reviewItem.explanation && (
              <p className="text-xs md:text-sm text-amber-900 dark:text-amber-200">{reviewItem.explanation}</p>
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
  const wrongCount = totalQuestions - score;
  const accuracy = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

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
          <div className="bg-card text-card-foreground rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border border-border relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-primary"></div>
            <h2 className="text-2xl font-bold mb-1 text-foreground">Kuis Selesai!</h2>
            <p className="text-xs text-muted-foreground mb-6">Berikut adalah hasil kuis Anda:</p>

            <div className="flex justify-around items-center mb-6 bg-muted/50 p-4 rounded-2xl border border-border/50">
              <div>
                <div className="text-3xl font-black text-emerald-500">{score}</div>
                <div className="text-[11px] font-semibold text-muted-foreground uppercase mt-1">Benar</div>
              </div>
              <div className="w-px h-10 bg-border"></div>
              <div>
                <div className="text-3xl font-black text-rose-500">{wrongCount}</div>
                <div className="text-[11px] font-semibold text-muted-foreground uppercase mt-1">Salah</div>
              </div>
            </div>

            <div className="mb-6">
              <div className="text-5xl font-black text-primary drop-shadow-sm">{accuracy}%</div>
              <div className="text-xs text-muted-foreground mt-1 font-medium">Akurasi Keseluruhan</div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button onClick={() => { setMode('review'); setCurrentIndex(0); }} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm active:scale-95">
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
        <div className="flex justify-between items-center gap-2 mb-4">
          <div className="flex items-center gap-2">
            {/* {(canUseErabQuiz || onFinishQuiz) && (
              <button
                type="button"
                onClick={() => {
                  if (canUseErabQuiz && userAnswers.length === 0) {
                    setMode('setup');
                  } else if (userAnswers.length === 0 && onFinishQuiz) {
                    onFinishQuiz();
                  } else {
                    setIsExitModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            )} */}
            <p className="font-semibold text-xs md:text-sm text-muted-foreground">Pertanyaan {currentIndex + 1} dari {shuffledQuestions.length}</p>
          </div>
          {onFinishQuiz && (
            <button onClick={() => setIsExitModalOpen(true)} aria-label="Tutup kuis" className="w-8 h-8 flex items-center justify-center text-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-full transition-colors cursor-pointer">&times;</button>
          )}
        </div>

        {/* Context Ayat / Potongan Kalimat Arab */}
        <QuizContextBanner
          questionId={currentQuestion.id || `q-${currentIndex}`}
          context={currentQuestion.context}
          contextTokens={currentQuestion.contextTokens}
          chapterTokens={chapterContextTokens}
          globalTokenIndex={currentQuestion.globalTokenIndex}
          logatBadge={currentQuestion.logatBadge}
          segmentChips={currentQuestion.segmentChips}
        />

        <h2 className="text-lg md:text-xl font-bold mb-5 text-center min-h-[3rem] flex items-center justify-center text-foreground">
          {currentQuestion.question}
        </h2>

        {currentQuestion.type === 'builder' ? (
          <ErabBuilderQuestion question={currentQuestion} onComplete={handleInteractiveComplete} />
        ) : currentQuestion.type === 'multi_wajh' ? (
          <ErabMultiSelectQuestion question={currentQuestion} onComplete={handleInteractiveComplete} />
        ) : (
          <div className="flex flex-col gap-3">
            {currentQuestion.shuffledOptions.map((option, index) => {
              let buttonClass = 'bg-background border-2 border-border text-foreground hover:border-primary hover:bg-primary/5 cursor-pointer active:scale-[0.99]';

              if (selectedAnswer) {
                buttonClass = 'bg-muted/30 border-2 border-border/60 text-muted-foreground opacity-60 grayscale cursor-default';

                if (option === correctAnswerText) {
                  buttonClass = 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold scale-[1.01] shadow-md z-10 cursor-default';
                } else if (option === selectedAnswer) {
                  buttonClass = 'bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500 text-rose-700 dark:text-rose-300 font-bold opacity-80 cursor-default';
                }
              }

              return (
                <button
                  key={index}
                  onClick={() => handleAnswer(option)}
                  disabled={!!selectedAnswer}
                  className={`w-full p-3.5 rounded-xl flex items-center justify-between text-left min-h-[3.5rem] transition-all duration-200 ${buttonClass}`}
                >
                  <span className="flex-grow text-xs md:text-sm font-semibold">{option}</span>
                  {selectedAnswer && option === correctAnswerText && <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">✓</span>}
                  {selectedAnswer && option === selectedAnswer && option !== correctAnswerText && <span className="text-xl font-bold text-rose-600 dark:text-rose-400">✗</span>}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 text-center font-bold h-6 text-sm md:text-base transition-all duration-300">
          {selectedAnswer && (
            <span className={(selectedAnswer === '__CORRECT__' || selectedAnswer === correctAnswerText) ? 'text-emerald-500' : 'text-rose-500'}>
              {(selectedAnswer === '__CORRECT__' || selectedAnswer === correctAnswerText) ? 'Jawaban Benar!' : 'Jawaban Kurang Tepat'}
            </span>
          )}
        </div>
      </div>
    </>
  );
};

export default Quiz;
