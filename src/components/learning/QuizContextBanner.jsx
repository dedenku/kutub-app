import React from 'react';
import { stripEmbeddedSimbolLogat } from '../../utils/erabQuizGenerator';

const QuizContextBanner = ({ context, contextTokens }) => {
  if (Array.isArray(contextTokens) && contextTokens.length > 0) {
    return (
      <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-4 text-center">
        <p className="font-arabic text-2xl md:text-3xl leading-loose flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5" dir="rtl">
          {contextTokens.map((tok, idx) => (
            <span
              key={idx}
              className={
                tok.isTarget
                  ? 'px-2.5 py-0.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs ring-2 ring-primary/30'
                  : 'text-foreground/85 font-medium'
              }
            >
              {stripEmbeddedSimbolLogat(tok.text)}
            </span>
          ))}
        </p>
      </div>
    );
  }

  const cleanContext = stripEmbeddedSimbolLogat(context);
  if (!cleanContext) return null;

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-4 text-center">
      <p className="font-arabic text-2xl md:text-3xl text-primary font-bold leading-relaxed" dir="rtl">
        {cleanContext}
      </p>
    </div>
  );
};

export default QuizContextBanner;
