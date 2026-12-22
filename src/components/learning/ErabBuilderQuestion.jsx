import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Layers } from 'lucide-react';
import { shuffle } from '../../utils/shuffle';

const ErabBuilderQuestion = ({ question, onComplete }) => {
  const isArabic = question?.questionLang === 'ar';
  const steps = useMemo(() => question?.steps || [], [question]);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedPerStep, setSelectedPerStep] = useState({});
  const [isCompleted, setIsCompleted] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const shuffledSteps = useMemo(
    () => steps.map((s) => ({ ...s, shuffledOptions: shuffle(s.options || []) })),
    [steps]
  );

  const currentStep = shuffledSteps[stepIdx];
  if (!currentStep) return null;

  const currentSelection = selectedPerStep[stepIdx];

  const handlePickStepOption = (opt) => {
    if (currentSelection || isCompleted) return;
    const nextSelected = { ...selectedPerStep, [stepIdx]: opt };
    setSelectedPerStep(nextSelected);

    const isLastStep = stepIdx >= shuffledSteps.length - 1;
    const isStepCorrect = opt === currentStep.correctAnswer;
    const delayMs = isStepCorrect ? 650 : 1400;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (!isLastStep) {
        setStepIdx((prev) => prev + 1);
      } else {
        setIsCompleted(true);
        const correctCount = shuffledSteps.filter((s, idx) => nextSelected[idx] === s.correctAnswer).length;
        const partialScore = shuffledSteps.length > 0 ? correctCount / shuffledSteps.length : 0;
        const allCorrect = correctCount === shuffledSteps.length;
        const selectedSummary = shuffledSteps.map((s, idx) => nextSelected[idx] || '-').join(' → ');
        const correctSummary = shuffledSteps.map((s) => s.correctAnswer).join(' → ');
        onComplete({ isCorrect: allCorrect, partialScore, selectedSummary, correctSummary });
      }
    }, delayMs);
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb Jalur Langkah */}
      <div className="flex flex-wrap items-center justify-center gap-1.5" dir={isArabic ? 'rtl' : undefined}>
        {shuffledSteps.map((s, idx) => {
          const picked = selectedPerStep[idx];
          const isCurrent = idx === stepIdx && !isCompleted;
          const isStepCorrect = picked && picked === s.correctAnswer;
          const isStepWrong = picked && picked !== s.correctAnswer;

          return (
            <React.Fragment key={s.id || idx}>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  isStepCorrect
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : isStepWrong
                      ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                      : isCurrent
                        ? 'bg-primary/15 border-primary text-primary'
                        : 'bg-muted/40 border-border text-muted-foreground'
                }`}
              >
                <Layers className="w-3 h-3 shrink-0" />
                <span className={`truncate max-w-[140px] ${isArabic ? 'font-arabic text-xs' : ''}`}>
                  {picked ? picked : isArabic ? `الْخُطْوَةُ ${idx + 1}` : `Langkah ${idx + 1}`}
                </span>
              </span>
              {idx < shuffledSteps.length - 1 && (
                <span className="text-xs text-muted-foreground">{isArabic ? '‹' : '›'}</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div
        dir={isArabic ? 'rtl' : undefined}
        className={`text-center font-bold text-primary ${isArabic ? 'font-arabic text-lg' : 'text-sm'}`}
      >
        {currentStep.title}
      </div>

      {currentSelection && currentSelection !== currentStep.correctAnswer && (
        <div
          dir={isArabic ? 'rtl' : undefined}
          className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium text-center"
        >
          {isArabic ? (
            <span className="font-arabic text-sm">الصَّوَابُ: <strong>{currentStep.correctAnswer}</strong></span>
          ) : (
            <>Kurang tepat — yang benar: <strong>{currentStep.correctAnswer}</strong></>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {currentStep.shuffledOptions.map((opt, idx) => {
          let cls = 'bg-background border-2 border-border text-foreground hover:border-primary hover:bg-primary/5 cursor-pointer';
          if (currentSelection) {
            if (opt === currentStep.correctAnswer) {
              cls = 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
            } else if (opt === currentSelection) {
              cls = 'bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500 text-rose-700 dark:text-rose-300 font-bold';
            } else {
              cls = 'bg-muted/30 border-2 border-border/60 text-muted-foreground opacity-55';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              dir={isArabic ? 'rtl' : undefined}
              disabled={Boolean(currentSelection)}
              onClick={() => handlePickStepOption(opt)}
              className={`w-full p-3.5 rounded-xl flex items-center justify-between transition-all ${isArabic ? 'text-right' : 'text-left'} ${cls}`}
            >
              <span className={`font-semibold ${isArabic ? 'font-arabic text-lg md:text-xl' : 'text-sm md:text-base'}`}><bdi>{opt}</bdi></span>
              {currentSelection && opt === currentStep.correctAnswer && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {currentSelection && opt === currentSelection && opt !== currentStep.correctAnswer && (
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ErabBuilderQuestion;
