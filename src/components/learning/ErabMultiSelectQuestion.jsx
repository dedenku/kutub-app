import React, { useState, useMemo } from 'react';
import { Check, CheckCircle2, XCircle } from 'lucide-react';
import { shuffle } from '../../utils/shuffle';

const ErabMultiSelectQuestion = ({ question, onComplete }) => {
  const isArabic = question?.questionLang === 'ar';
  const [selected, setSelected] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  const shuffledOptions = useMemo(
    () => shuffle(question?.options || []),
    [question]
  );

  const correctSet = useMemo(
    () => new Set(question?.correctAnswers || []),
    [question]
  );

  const toggleOption = (opt) => {
    if (submitted) return;
    setSelected((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  };

  const handleSubmit = () => {
    if (submitted || selected.length === 0) return;
    setSubmitted(true);

    const selectedSet = new Set(selected);
    const rightCount = Array.from(selectedSet).filter((ans) => correctSet.has(ans)).length;
    const wrongCount = Array.from(selectedSet).filter((ans) => !correctSet.has(ans)).length;
    const partialScore = correctSet.size > 0
      ? Math.max(0, (rightCount - wrongCount) / correctSet.size)
      : 0;
    const isCorrect =
      selectedSet.size === correctSet.size &&
      Array.from(correctSet).every((ans) => selectedSet.has(ans));

    onComplete({
      isCorrect,
      partialScore,
      selectedSummary: selected.join(' | '),
      correctSummary: Array.from(correctSet).join(' | '),
    });
  };

  return (
    <div className="space-y-3">
      <p
        dir={isArabic ? 'rtl' : undefined}
        className={`text-center font-semibold text-muted-foreground ${isArabic ? 'font-arabic text-sm' : 'text-[11px]'}`}
      >
        {isArabic
          ? 'اخْتَرْ جَمِيعَ الْإِجَابَاتِ الصَّحِيحَةِ ثُمَّ اضْغَطْ تَحَقَّقْ'
          : 'Pilih semua jawaban yang benar lalu tekan Periksa Jawaban'}
      </p>

      <div className="flex flex-col gap-2.5">
        {shuffledOptions.map((opt, idx) => {
          const isChecked = selected.includes(opt);
          const isAnswerCorrect = correctSet.has(opt);

          let cls = isChecked
            ? 'bg-primary/10 border-2 border-primary text-foreground'
            : 'bg-background border-2 border-border text-foreground hover:border-primary/60';

          if (submitted) {
            if (isAnswerCorrect && isChecked) {
              cls = 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
            } else if (isAnswerCorrect && !isChecked) {
              cls = 'bg-amber-500/10 border-2 border-dashed border-amber-500 text-amber-800 dark:text-amber-300 font-semibold';
            } else if (!isAnswerCorrect && isChecked) {
              cls = 'bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-500 text-rose-700 dark:text-rose-300 font-bold';
            } else {
              cls = 'bg-muted/30 border-2 border-border/60 text-muted-foreground opacity-55';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              role="checkbox"
              aria-checked={isChecked}
              dir={isArabic ? 'rtl' : undefined}
              disabled={submitted}
              onClick={() => toggleOption(opt)}
              className={`w-full p-3.5 rounded-xl flex items-center justify-between gap-3 transition-all motion-reduce:transition-none cursor-pointer disabled:cursor-default ${isArabic ? 'text-right' : 'text-left'} ${cls}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                    isChecked ? 'bg-primary border-primary text-primary-foreground' : 'border-border bg-background'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3" />}
                </span>
                <span className={`font-semibold ${isArabic ? 'font-arabic text-lg md:text-xl' : 'text-sm md:text-base'}`}><bdi>{opt}</bdi></span>
              </div>

              {submitted && isAnswerCorrect && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {submitted && !isAnswerCorrect && isChecked && (
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        dir={isArabic ? 'rtl' : undefined}
        disabled={submitted || selected.length === 0}
        onClick={handleSubmit}
        className={`w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer ${isArabic ? 'font-arabic text-sm md:text-base' : 'text-xs md:text-sm'}`}
      >
        {isArabic ? 'تَحَقَّقْ مِنَ الْإِجَابَةِ' : 'Periksa Jawaban'}
      </button>
    </div>
  );
};

export default ErabMultiSelectQuestion;
