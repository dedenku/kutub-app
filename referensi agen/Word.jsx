import React, { useState, useLayoutEffect, useRef, useContext } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { appConfig } from '../../config/app-config';
import { getInitialCardMetrics } from '../../lib/srs';
import { toArabicIndicDigits } from '../../lib/utils';

const getSimbolLogatPositionStyle = (position, settings = {}) => {
  const baseOffsetY = settings.simbolLogatOffsetY || '1.3em'; // Base vertical offset from the word
  const baseOffsetX = settings.simbolLogatOffsetX || '0em'; // Base horizontal offset from the edge
  const transformX = 'translateX(-50%)'; // For centering horizontally

  switch (position) {
    case 'top': return { top: `-${baseOffsetY}`, left: '50%', transform: transformX };
    case 'bottom': return { bottom: `-${baseOffsetY}`, left: '50%', transform: transformX };
    case 'top-left': return { top: `-${baseOffsetY}`, left: baseOffsetX };
    case 'top-right': return { top: `-${baseOffsetY}`, right: baseOffsetX };
    case 'bottom-left': return { bottom: `-${baseOffsetY}`, left: baseOffsetX };
    case 'bottom-right': return { bottom: `-${baseOffsetY}`, right: baseOffsetX };
    default: return {};
  }
};

const renderPegonFormattedText = (text, settings = {}) => {
  if (!text) return null;
  const hideBrackets = settings.pegonHideBrackets !== undefined ? settings.pegonHideBrackets : true;
  const isBracketBold = settings.pegonBracketBold !== undefined ? settings.pegonBracketBold : true;
  const useBracketColor = settings.pegonBracketUseSymbolColor !== undefined ? settings.pegonBracketUseSymbolColor : true;
  const useArabicNumerals = settings.pegonUseArabicNumerals !== undefined ? settings.pegonUseArabicNumerals : true;

  // New config settings for {symbol:position}
  const symbolScale = settings.pegonSymbolScale || 0.65;
  const isSymbolBold = settings.pegonSymbolBold !== undefined ? settings.pegonSymbolBold : true;
  const useSymbolColor = settings.pegonSymbolUseColor !== undefined ? settings.pegonSymbolUseColor : true;

  const processedText = useArabicNumerals ? toArabicIndicDigits(text) : text;
  // Match either [bracketed] or {symbol:position}
  const parts = processedText.split(/(\[[^\]]+\]|\{[^}]+\})/g);

  return parts.map((part, index) => {
    // 1. Rumuz kurung siku lama [...]
    if (part.startsWith('[') && part.endsWith(']')) {
      const content = hideBrackets ? part.slice(1, -1) : part;
      return (
        <span
          key={index}
          className={useBracketColor ? 'text-teal-600 dark:text-teal-400' : ''}
          style={{
            color: useBracketColor ? 'var(--text-color-simbol-logat-default, var(--text-color-ngalogat-default))' : 'currentColor',
            fontWeight: isBracketBold ? 'bold' : 'normal',
            display: 'inline'
          }}
        >
          {content}
        </span>
      );
    }

    // 2. Simbol logat baru kurung kurawal {simbol:posisi} atau {simbol1:pos1, simbol2:pos2}
    if (part.startsWith('{') && part.endsWith('}')) {
      const rawContent = part.slice(1, -1).trim();
      // Dukung pemisah: koma biasa (,), koma Arab (،), titik koma (;), titik koma Arab (؛), atau garis (|)
      const items = rawContent.split(/[,،;؛|]/).map(s => s.trim()).filter(Boolean);

      return (
        <span key={index} style={{ display: 'inline' }}>
          {items.map((item, itemIdx) => {
            const colonIdx = item.indexOf(':');
            const rawSym = colonIdx !== -1 ? item.substring(0, colonIdx).trim() : item;
            let pos = (colonIdx !== -1 ? item.substring(colonIdx + 1).trim() : 'top-right').toLowerCase();

            // Normalize position aliases
            if (pos === 'tr') pos = 'top-right';
            else if (pos === 'tl') pos = 'top-left';
            else if (pos === 'br') pos = 'bottom-right';
            else if (pos === 'bl') pos = 'bottom-left';

            const isTop = pos === 'top-right' || pos === 'top-left' || pos === 'top';
            const isLeft = pos === 'top-left' || pos === 'bottom-left';

            const style = {
              fontSize: `${symbolScale}em`,
              fontWeight: isSymbolBold ? 'bold' : 'normal',
              color: useSymbolColor ? 'var(--text-color-simbol-logat-default, #0d9488)' : 'currentColor',
              display: 'inline-block',
              verticalAlign: isTop ? 'super' : 'sub',
              lineHeight: 1,
              transform: isTop ? 'translateY(-0.15em)' : 'translateY(0.15em)',
              marginLeft: isLeft ? '0px' : '0.15em',
              marginRight: isLeft ? '0.15em' : '0px',
              userSelect: 'text'
            };

            return (
              <span
                key={itemIdx}
                className={useSymbolColor ? 'text-teal-600 dark:text-teal-400' : ''}
                style={style}
                title={`Simbol Logat: ${rawSym} (${pos})`}
              >
                {rawSym}
              </span>
            );
          })}
        </span>
      );
    }

    return <span key={index}>{part}</span>;
  });
};

const Word = ({
  id,
  wordData,
  wordId,
  lessonId,
  lessonTitle,
  contextSentence,
  paragraphWordsBerharakat,
  paragraphWordsGundul,
  wordIndex,
  isHarakatVisible,
  isTranslationVisible,
  isSimbolLogatVisible,
  isNgaLogatVisible,
  onClick,
  onDoubleClick,
  isFocused,
  showBookmarkPopup
}) => {
  const showSimbolLogat = isSimbolLogatVisible ?? isNgaLogatVisible;
  const simbolLogatList = wordData.simbol_logat || wordData.nga_logat;
  const { settings, flashcards, addFlashcard, removeFlashcard } = useContext(AppContext);
  const isPunctuation = /[.،؟:!()"«»]/.test(wordData.gundul || '') && (wordData.gundul || '').length < 3;
  const rawDisplayText = isHarakatVisible ? wordData.berharakat : wordData.gundul;
  const useArabicTextNumerals = settings.arabicTextUseArabicNumerals !== undefined ? settings.arabicTextUseArabicNumerals : true;
  const displayText = useArabicTextNumerals ? toArabicIndicDigits(rawDisplayText) : rawDisplayText;

  const translationLang = settings.translationLang || 'indonesia';
  const isPegonLang = translationLang === 'pegon';

  const activePegonText = wordData.pegon || '';
  const hasPegonText = Boolean(activePegonText);
  const allowLatinFallback = settings.pegonFallbackToLatin !== undefined ? settings.pegonFallbackToLatin : true;

  const shouldShowPegon = isTranslationVisible && isPegonLang && hasPegonText;
  const shouldShowTranslation = isTranslationVisible && (!isPegonLang || (!hasPegonText && allowLatinFallback)) && Boolean(wordData.terjemahan);

  const wordRef = useRef(null);
  const [tooltipStyle, setTooltipStyle] = useState({});
  const [pegonStyle, setPegonStyle] = useState({});

  useLayoutEffect(() => {
    if (!wordRef.current) return;
    const arabicTextWidth = wordRef.current.offsetWidth;

    // Calculate style only when the tooltip is meant to be visible
    if (shouldShowTranslation && wordData.terjemahan) {
      const tempMeasurer = document.createElement('div');
      tempMeasurer.className = 'translation-tooltip';
      tempMeasurer.style.position = 'absolute';
      tempMeasurer.style.visibility = 'hidden';
      tempMeasurer.style.whiteSpace = 'nowrap';
      document.body.appendChild(tempMeasurer);

      let longestWordWidth = 0;
      wordData.terjemahan.split(' ').forEach(word => {
        tempMeasurer.textContent = word;
        if (tempMeasurer.offsetWidth > longestWordWidth) {
          longestWordWidth = tempMeasurer.offsetWidth;
        }
      });
      document.body.removeChild(tempMeasurer);

      const width = Math.max(arabicTextWidth, longestWordWidth) + 16;
      setTooltipStyle({ width: `${width}px` });
    }

    if (shouldShowPegon && activePegonText) {
      const tempMeasurer = document.createElement('div');
      tempMeasurer.style.position = 'absolute';
      tempMeasurer.style.visibility = 'hidden';

      let baseMaxWrapWidth = settings.pegonMaxWrapWidth !== undefined ? settings.pegonMaxWrapWidth : 70;
      const arabicScale = (settings.arabicSize || 1.35) / (appConfig.defaultTextSettings.arabicSize || 1.35);
      const maxWrapWidth = baseMaxWrapWidth * arabicScale;
      tempMeasurer.style.width = `${maxWrapWidth}px`;
      tempMeasurer.style.whiteSpace = 'pre-wrap';
      tempMeasurer.style.wordBreak = 'break-word';
      tempMeasurer.style.fontSize = 'var(--pegon-font-size)';
      tempMeasurer.style.lineHeight = settings.pegonLineHeight || 1.25;
      tempMeasurer.dir = 'rtl';

      document.body.appendChild(tempMeasurer);

      // Ukur tinggi 1 baris
      tempMeasurer.textContent = 'A';
      const measuredLineHeight = tempMeasurer.offsetHeight;
      tempMeasurer.textContent = '';

      const useArabicNumerals = settings.pegonUseArabicNumerals !== undefined ? settings.pegonUseArabicNumerals : true;
      const normalizedPegonText = useArabicNumerals ? toArabicIndicDigits(activePegonText) : activePegonText;
      const hideBrackets = settings.pegonHideBrackets !== undefined ? settings.pegonHideBrackets : true;
      const displayableText = (hideBrackets ? normalizedPegonText.replace(/\[|\]/g, '') : normalizedPegonText)
        .replace(/\{([^}]+)\}/g, (_, inner) => {
          return inner.split(/[,،;؛|]/).map(item => {
            const colonIdx = item.indexOf(':');
            return colonIdx !== -1 ? item.substring(0, colonIdx).trim() : item.trim();
          }).join('');
        });

      const words = displayableText.split(' ');
      let lines = [];
      let currentLine = "";

      words.forEach(w => {
        const testLine = currentLine ? currentLine + " " + w : w;
        tempMeasurer.textContent = testLine;
        if (tempMeasurer.offsetHeight > measuredLineHeight * 1.5 && currentLine !== "") {
          lines.push(currentLine);
          currentLine = w;
        } else {
          currentLine = testLine;
        }
      });
      if (currentLine) lines.push(currentLine);

      let maxLineWidth = 0;
      lines.forEach(line => {
        tempMeasurer.textContent = line;
        if (tempMeasurer.offsetWidth > maxLineWidth) maxLineWidth = tempMeasurer.offsetWidth;
      });
      document.body.removeChild(tempMeasurer);

      const angleRad = Math.abs(settings.pegonAngle || 35) * Math.PI / 180;
      const h = measuredLineHeight;

      let maxUnrotatedX = 0;
      let maxUnrotatedY = 0;

      const originalWords = normalizedPegonText.split(' ');
      let originalLines = [];
      let wordIndex = 0;

      lines.forEach(line => {
        let lineWordCount = line.split(' ').length;
        let lineOriginalWords = originalWords.slice(wordIndex, wordIndex + lineWordCount);
        wordIndex += lineWordCount;
        originalLines.push(lineOriginalWords.join(' '));
      });

      const linesRenderInfo = originalLines.map((l, i) => {
        const localTop = -i * h;
        const localRight = i * h / Math.tan(angleRad);

        const unrotatedXLeftEdge = localRight * Math.cos(angleRad) - localTop * Math.sin(angleRad) + maxLineWidth * Math.cos(angleRad);
        if (unrotatedXLeftEdge > maxUnrotatedX) maxUnrotatedX = unrotatedXLeftEdge;

        const unrotatedYBottomEdge = maxLineWidth * Math.sin(angleRad) + h * Math.cos(angleRad);
        if (unrotatedYBottomEdge > maxUnrotatedY) maxUnrotatedY = unrotatedYBottomEdge;

        return { text: l, top: localTop, right: localRight };
      });

      const spacingScale = settings.pegonSpacingScale !== undefined ? settings.pegonSpacingScale : 0.5;
      const leftOverflow = Math.max(0, maxUnrotatedX - arabicTextWidth) * spacingScale;

      setPegonStyle({
        width: `${maxLineWidth}px`,
        containerWidth: `${maxUnrotatedX + 5}px`,
        containerHeight: `${maxUnrotatedY + 5}px`,
        lines: linesRenderInfo,
        measuredLineHeight: h,
        leftOverflow: `${leftOverflow}px`
      });
    }
  }, [shouldShowTranslation, shouldShowPegon, wordData.terjemahan, activePegonText, settings]);

  const isBookmarked = flashcards.some(c => c.id === wordId);

  const handleBookmarkToggle = (e) => {
    e.stopPropagation(); // prevent triggering word click again
    if (isBookmarked) {
      removeFlashcard(wordId);
    } else {
      const newCard = {
        id: wordId,
        lessonId,
        lessonTitle,
        contextSentence,
        paragraphWordsBerharakat: paragraphWordsBerharakat || [],
        paragraphWordsGundul: paragraphWordsGundul || [],
        wordIndex: typeof wordIndex === 'number' ? wordIndex : -1,
        gundul: wordData.gundul,
        berharakat: wordData.berharakat,
        terjemahan: wordData.terjemahan,
        kamus: wordData.kamus || "",
        ...getInitialCardMetrics()
      };
      addFlashcard(newCard);
    }
  };

  return (
    <span
      id={id || `word-${wordId}`}
      onClick={() => !isPunctuation && onClick()}
      onDoubleClick={() => !isPunctuation && onDoubleClick()}
      className={`word-container relative inline-flex flex-col justify-start items-center transition-[min-width] duration-300 ease-in-out px-1 group ${isPunctuation ? '' : 'cursor-pointer rounded'}`}
      style={{
        marginLeft: (shouldShowPegon && pegonStyle.leftOverflow) ? `calc(var(--word-spacing) + ${pegonStyle.leftOverflow})` : 'var(--word-spacing)',
        verticalAlign: 'top',
        minWidth: (shouldShowTranslation && tooltipStyle.width) ? tooltipStyle.width : '0px',
        lineHeight: '1'
      }}
    >
      {/* Custom hover background, positioned relative to the word text */}
      <span ref={wordRef} className="relative z-10">
        {!isPunctuation && (
          <span
            className="absolute left-[-4px] right-[-4px] bg-teal-500/10 dark:bg-teal-400/10 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none -z-10"
            style={{ top: 'var(--word-hover-pt, -0.4em)', bottom: 'var(--word-hover-pb, -0.3em)' }}
          />
        )}

        {/* Floating Bookmark Popup when Focused */}
        {(settings.isBookmarkMode !== false) && showBookmarkPopup && !isPunctuation && (
          <button
            onClick={handleBookmarkToggle}
            className="absolute -top-12 left-1/2 -translate-x-1/2 z-50 w-7 h-7 flex items-center justify-center bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-700/50 shadow-md rounded-full text-base hover:scale-110 active:scale-95 transition-transform"
            title={isBookmarked ? "Hapus dari Flashcard" : "Simpan ke Flashcard"}
          >
            {isBookmarked ? (
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                 <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
               </svg>
            ) : (
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 hover:text-amber-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
               </svg>
            )}
          </button>
        )}

        {displayText}

        {/* Permanent Bookmarked Visual Indicator - Dashed Underline */}
        {isBookmarked && !isPunctuation && (
          <span className="absolute bottom-[-1px] left-0 right-0 border-b-[3px] border-dashed border-amber-400 pointer-events-none z-0 opacity-40" />
        )}

        {/* Simbol Logat - Positioned relative to Arabic Word text */}
        {showSimbolLogat && simbolLogatList && simbolLogatList.map((logat, index) => {
          const rawSymbol = logat.symbol || '';
          const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']') && rawSymbol.length > 2;
          const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
          const useArabicNumerals = settings.simbolLogatUseArabicNumerals !== undefined ? settings.simbolLogatUseArabicNumerals : true;
          const symbolText = useArabicNumerals ? toArabicIndicDigits(cleanSymbol) : cleanSymbol;

          if (isBracketed) {
            return (
              <span
                key={index}
                className="absolute whitespace-nowrap leading-none z-10 font-arabic border border-teal-600/50 dark:border-teal-400/50"
                style={{
                  minWidth: '1.25em',
                  height: '1.25em',
                  padding: '0 0.15em',
                  fontSize: 'calc(var(--simbol-logat-font-size, var(--ngalogat-font-size)) * 0.85)',
                  color: 'var(--text-color-simbol-logat-default, var(--text-color-ngalogat-default))',
                  boxSizing: 'border-box',
                  borderRadius: '9999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  ...getSimbolLogatPositionStyle(logat.position, settings),
                }}
              >
                <span style={{ transform: 'translateY(0.06em)', display: 'inline-block', lineHeight: 1 }}>
                  {symbolText}
                </span>
              </span>
            );
          }

          return (
            <span
              key={index}
              className="absolute whitespace-nowrap leading-none z-10 font-arabic"
              style={{
                fontSize: `var(--simbol-logat-font-size, var(--ngalogat-font-size))`,
                color: 'var(--text-color-simbol-logat-default, var(--text-color-ngalogat-default))',
                ...getSimbolLogatPositionStyle(logat.position, settings),
              }}
            >
              {symbolText}
            </span>
          );
        })}
      </span>

      {/* Animated Pegon Box in Document Flow */}
      {activePegonText && (
        <div
          className="grid transition-all duration-300 ease-in-out w-full pointer-events-none"
          style={{
            gridTemplateRows: shouldShowPegon ? '1fr' : '0fr',
            opacity: shouldShowPegon ? 1 : 0,
            marginBottom: shouldShowPegon ? (settings.pegonMarginBottom !== undefined ? settings.pegonMarginBottom : '-0.15rem') : '0px'
          }}
        >
          <div
            className="min-h-0 w-full"
            style={{
              paddingTop: 'var(--toast-padding-top)'
            }}
          >
            <div className="relative w-full">
              {/* Pegon Text - Absolutely positioned to freely overflow horizontally & overlap previous words natively */}
              <div
                dir="rtl"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  transformOrigin: 'top right',
                  transform: `translate(${settings.pegonTranslateX || '-0.65rem'}, ${settings.pegonTranslateY || '-0.25rem'}) rotate(${settings.pegonAngle || -35}deg)`
                }}
              >
                {pegonStyle.lines && pegonStyle.lines.map((item, idx) => {
                  return (
                    <div
                      key={idx}
                      style={{
                        position: 'absolute',
                        top: `${item.top}px`,
                        right: `${item.right}px`,
                        fontSize: 'var(--pegon-font-size)',
                        color: 'currentColor',
                        lineHeight: settings.pegonLineHeight || 1.25,
                        whiteSpace: 'nowrap',
                        textAlign: 'right'
                      }}
                    >
                      {renderPegonFormattedText(item.text, settings)}
                    </div>
                  );
                })}
              </div>
              {/* Vertical spacer to stretch grid height accurately without widening the arabic word container */}
              <div style={{ width: '0px', height: shouldShowPegon && pegonStyle.containerHeight ? pegonStyle.containerHeight : '0px' }} />
            </div>
          </div>
        </div>
      )}

      {/* Animated Translation Box in Document Flow */}
      {wordData.terjemahan && (
        <div
          className="grid transition-all duration-300 ease-in-out w-full pointer-events-none"
          style={{
            gridTemplateRows: shouldShowTranslation ? '1fr' : '0fr',
            opacity: shouldShowTranslation ? 1 : 0,
            marginBottom: shouldShowTranslation ? 'var(--toast-margin-bottom)' : '0px',
            maxWidth: shouldShowTranslation ? '224px' : '0px'
          }}
        >
          <div
            className="overflow-hidden flex justify-center min-h-0 w-full"
            style={{ paddingTop: 'var(--toast-padding-top)' }}
          >
            <div
              className="translation-tooltip"
              dir="ltr"
              style={{
                fontSize: 'var(--tooltip-font-size)',
                position: 'relative',
                top: '0',
                left: '0',
                transform: 'none',
                margin: '0 auto',
                width: tooltipStyle.width ? tooltipStyle.width : 'max-content'
              }}
            >
              {wordData.terjemahan}
            </div>
          </div>
        </div>
      )}
    </span>
  );
};

export default Word;