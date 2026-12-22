import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { stripEmbeddedSimbolLogat } from '../../utils/arabicText';

const BADGE_POS_CLASS = {
  'top-right': '-top-2.5 -right-2',
  'bottom-right': '-bottom-2.5 -right-2',
  'top-left': '-top-2.5 -left-2',
  'bottom-left': '-bottom-2.5 -left-2',
};

const DEFAULT_WINDOW = 4;
const CONTEXT_STEP = 3;

const QuizContextBanner = ({
  questionId,
  context,
  contextTokens,
  chapterTokens = null,
  globalTokenIndex = null,
  targetRange = null,
  logatBadge = null,
  segmentChips = null,
  segmentText = '',
}) => {
  const [beforeExtra, setBeforeExtra] = useState(0);
  const [afterExtra, setAfterExtra] = useState(0);

  useEffect(() => {
    setBeforeExtra(0);
    setAfterExtra(0);
  }, [questionId]);

  const hasRangeTarget = Array.isArray(chapterTokens)
    && chapterTokens.length > 0
    && Array.isArray(targetRange)
    && targetRange.length === 2
    && typeof targetRange[0] === 'number'
    && typeof targetRange[1] === 'number';

  const hasSingleTarget = Array.isArray(chapterTokens)
    && chapterTokens.length > 0
    && typeof globalTokenIndex === 'number'
    && globalTokenIndex >= 0
    && globalTokenIndex < chapterTokens.length;

  const hasChapterContext = hasRangeTarget || hasSingleTarget;

  const { visibleTokens, canExpandBefore, canExpandAfter, isModified } = useMemo(() => {
    if (!hasChapterContext) {
      return {
        visibleTokens: Array.isArray(contextTokens) ? contextTokens : [],
        canExpandBefore: false,
        canExpandAfter: false,
        isModified: false,
      };
    }

    const rangeStart = hasRangeTarget
      ? Math.max(0, Math.min(targetRange[0], targetRange[1]))
      : globalTokenIndex;
    const rangeEnd = hasRangeTarget
      ? Math.min(chapterTokens.length - 1, Math.max(targetRange[0], targetRange[1]))
      : globalTokenIndex;

    const startIdx = Math.max(0, rangeStart - (DEFAULT_WINDOW + beforeExtra));
    const endIdx = Math.min(chapterTokens.length - 1, rangeEnd + (DEFAULT_WINDOW + afterExtra));
    const slice = chapterTokens.slice(startIdx, endIdx + 1).map((tok, idx) => {
      const absIdx = startIdx + idx;
      return {
        text: tok.text,
        isTarget: absIdx >= rangeStart && absIdx <= rangeEnd,
      };
    });

    return {
      visibleTokens: slice,
      canExpandBefore: startIdx > 0,
      canExpandAfter: endIdx < chapterTokens.length - 1,
      isModified: beforeExtra > 0 || afterExtra > 0,
    };
  }, [hasChapterContext, hasRangeTarget, chapterTokens, globalTokenIndex, targetRange, beforeExtra, afterExtra, contextTokens]);

  if (visibleTokens.length > 0) {
    const badgePos = BADGE_POS_CLASS[logatBadge?.position] || BADGE_POS_CLASS['top-right'];

    return (
      <div className="bg-primary/5 border border-primary/20 rounded-2xl p-3 sm:p-4 mb-4 text-center space-y-2.5">
        <div className="flex items-center gap-2 sm:gap-3" dir="rtl">
          {/* Sisi Kanan (RTL): Tambah konteks SEBELUM target */}
          {hasChapterContext && (
            <button
              type="button"
              onClick={() => setBeforeExtra((v) => v + CONTEXT_STEP)}
              disabled={!canExpandBefore}
              title="Tambah 3 kata sebelumnya (kanan)"
              aria-label="Tambah 3 kata sebelumnya"
              className="min-w-[44px] min-h-[44px] px-1.5 rounded-xl bg-background/90 hover:bg-primary hover:text-primary-foreground border border-primary/25 text-primary shadow-2xs flex flex-col items-center justify-center shrink-0 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold leading-none mt-0.5">+3</span>
            </button>
          )}

          {/* Teks Arab Konteks */}
          <div className="flex-1 min-w-0 max-h-52 overflow-y-auto sleek-scrollbar px-1 py-1.5">
            <p className="font-arabic text-2xl md:text-3xl leading-loose flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2" dir="rtl">
              {visibleTokens.map((tok, idx) => {
                const cleanTok = stripEmbeddedSimbolLogat(tok.text);
                const cleanSeg = tok.isTarget && segmentText ? stripEmbeddedSimbolLogat(segmentText).replace(/ـ/g, '') : '';
                const segIdx = cleanSeg ? cleanTok.indexOf(cleanSeg) : -1;

                return (
                  <span
                    key={idx}
                    className={
                      tok.isTarget
                        ? 'relative inline-flex items-center px-2.5 py-0.5 rounded-xl bg-primary text-primary-foreground font-bold shadow-xs ring-2 ring-primary/30'
                        : 'text-foreground/85 font-medium'
                    }
                  >
                    {segIdx !== -1 ? (
                      <>
                        <span className="opacity-70">{cleanTok.slice(0, segIdx)}</span>
                        <span className="underline decoration-amber-300 decoration-2 underline-offset-4 text-amber-200">
                          {cleanTok.slice(segIdx, segIdx + cleanSeg.length)}
                        </span>
                        <span className="opacity-70">{cleanTok.slice(segIdx + cleanSeg.length)}</span>
                      </>
                    ) : (
                      cleanTok
                    )}
                    {tok.isTarget && logatBadge?.symbol && (
                      <span
                        className={`absolute ${badgePos} px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 font-arabic text-xs font-extrabold leading-none shadow-sm border border-amber-500`}
                      >
                        {logatBadge.symbol}
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
          </div>

          {/* Sisi Kiri (RTL): Tambah konteks SESUDAH target */}
          {hasChapterContext && (
            <button
              type="button"
              onClick={() => setAfterExtra((v) => v + CONTEXT_STEP)}
              disabled={!canExpandAfter}
              title="Tambah 3 kata sesudahnya (kiri)"
              aria-label="Tambah 3 kata sesudahnya"
              className="min-w-[44px] min-h-[44px] px-1.5 rounded-xl bg-background/90 hover:bg-primary hover:text-primary-foreground border border-primary/25 text-primary shadow-2xs flex flex-col items-center justify-center shrink-0 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold leading-none mt-0.5">+3</span>
            </button>
          )}
        </div>

        {Array.isArray(segmentChips) && segmentChips.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-primary/15" dir="rtl">
            {segmentChips.map((chip, idx) => (
              <React.Fragment key={idx}>
                <span className="px-2.5 py-0.5 rounded-lg bg-background border border-primary/30 font-arabic text-base md:text-lg font-bold text-primary">
                  {chip}
                </span>
                {idx < segmentChips.length - 1 && (
                  <span className="text-xs font-bold text-muted-foreground">+</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {isModified && (
          <div className="flex items-center justify-center pt-1.5 border-t border-primary/10">
            <button
              type="button"
              onClick={() => {
                setBeforeExtra(0);
                setAfterExtra(0);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 hover:bg-muted text-muted-foreground hover:text-foreground border border-border text-[11px] font-semibold transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Konteks</span>
            </button>
          </div>
        )}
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
