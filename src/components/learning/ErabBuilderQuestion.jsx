import React, { useState, useMemo, useEffect } from 'react';
import { CheckCircle2, XCircle, Layers } from 'lucide-react';

const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const ErabBuilderQuestion = ({ question, onComplete }) => {
  const steps = useMemo(() => question?.steps || [], [question]);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedPerStep, setSelectedPerStep] = useState({});
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setSelectedPerStep({});
    setIsCompleted(false);
  }, [question?.id]);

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
    setTimeout(() => {
      if (!isLastStep) {
        setStepIdx((prev) => prev + 1);
      } else {
        setIsCompleted(true);
        const allCorrect = shuffledSteps.every((s, idx) => nextSelected[idx] === s.correctAnswer);
        const selectedSummary = shuffledSteps.map((s, idx) => nextSelected[idx] || '-').join(' → ');
        const correctSummary = shuffledSteps.map((s) => s.correctAnswer).join(' → ');
        onComplete({ isCorrect: allCorrect, selectedSummary, correctSummary });
      }
    }, 650);
  };

  return (
    <div className="space-y-4">
      {/* Step Progress Pills */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {shuffledSteps.map((s, idx) => {
          const picked = selectedPerStep[idx];
          const isCurrent = idx === stepIdx && !isCompleted;
          const isStepCorrect = picked && picked === s.correctAnswer;
          const isStepWrong = picked && picked !== s.correctAnswer;

          return (
            <span
              key={s.id || idx}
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
              <Layers className="w-3 h-3" />
              <span>Langkah {idx + 1}</span>
            </span>
          );
        })}
      </div>

      <div className="text-center text-xs md:text-sm font-bold text-primary">
        {currentStep.title}
      </div>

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
              disabled={Boolean(currentSelection)}
              onClick={() => handlePickStepOption(opt)}
              className={`w-full p-3.5 rounded-xl flex items-center justify-between text-left transition-all ${cls}`}
            >
              <span className="text-xs md:text-sm font-semibold">{opt}</span>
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
