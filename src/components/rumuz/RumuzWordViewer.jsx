import React from 'react';
import { toArabicIndicDigits } from '../../lib/utils';
import { appConfig } from '../../config/app-config';

// Helper to get merged typography & layout settings from app-config.js specifically for Guide Table
const getTextSettings = (custom = {}) => {
  return {
    ...appConfig.defaultTextSettings,
    ...appConfig.defaultSettings,
    ...appConfig.guideTableSettings,
    ...custom
  };
};

// Coordinate positioning for floating simbol logat dynamically tied to app-config.js
const getSimbolPositionStyle = (position = 'top-right', settings = {}) => {
  const merged = getTextSettings(settings);
  const offsetYTop = merged.simbolLogatOffsetYTop || merged.simbolLogatOffsetY || '1.3em';
  const offsetYBottom = merged.simbolLogatOffsetYBottom || merged.simbolLogatOffsetY || '0.5em';
  const offsetXTop = merged.simbolLogatOffsetXTop || merged.simbolLogatOffsetX || '-0.5em';
  const offsetXBottom = merged.simbolLogatOffsetXBottom || merged.simbolLogatOffsetX || '-0.5em';
  const transformX = 'translateX(-50%)';

  switch (position) {
    case 'top': return { top: `-${offsetYTop}`, left: '50%', transform: transformX };
    case 'bottom': return { bottom: `-${offsetYBottom}`, left: '50%', transform: transformX };
    case 'top-left': return { top: `-${offsetYTop}`, left: offsetXTop };
    case 'top-right': return { top: `-${offsetYTop}`, right: offsetXTop };
    case 'bottom-left': return { bottom: `-${offsetYBottom}`, left: offsetXBottom };
    case 'bottom-right': return { bottom: `-${offsetYBottom}`, right: offsetXBottom };
    default: return { top: `-${offsetYTop}`, right: offsetXTop };
  }
};

/**
 * RumuzWordUnit
 * Renders an Arabic word unit with relative floating Simbol Logat badges,
 * dynamically formatted according to app-config.js defaultTextSettings.
 */
export const RumuzWordUnit = ({ word }) => {
  const settings = getTextSettings();
  const arabicFontSize = typeof settings.arabicSize === 'number' ? `${settings.arabicSize}rem` : (settings.arabicSize || '1.35rem');
  const wordSpacingValue = typeof settings.wordSpacing === 'number' ? `${settings.wordSpacing}rem` : (settings.wordSpacing || '0.25rem');
  const arabicFontFamily = settings.arabicFontFamily || '"Noto Naskh Arabic", serif';
  const symbolScale = `${settings.simbolLogatSizeScale || 0.6}em`;

  // Normalize symbols list (array of { symbol, position })
  let simbolList = [];
  if (Array.isArray(word.simbol_logat) && word.simbol_logat.length > 0) {
    simbolList = word.simbol_logat;
  } else if (word.simbol) {
    simbolList = [{ symbol: word.simbol, position: word.position || 'top-right' }];
  }

  let text = word.text || '';
  if (settings.arabicTextUseArabicNumerals) {
    text = toArabicIndicDigits(text);
  }

  const isBracketedWord = text.startsWith('[') && text.endsWith(']') && text.length >= 2;

  // 1. If this word is explicitly bracketed like [اهـ], [الخ], [صلعم], render inline bold primary
  if (isBracketedWord) {
    const rawContent = text.slice(1, -1);
    const content = toArabicIndicDigits(rawContent);
    return (
      <span
        className="relative inline-flex items-center justify-center select-text my-2.5"
        style={{
          marginLeft: wordSpacingValue
        }}
      >
        <span
          className="relative z-10 font-arabic font-bold text-primary flex items-center justify-center leading-normal"
          style={{
            fontSize: arabicFontSize,
            fontFamily: arabicFontFamily
          }}
        >
          {content}
        </span>
      </span>
    );
  }

  // Separate floating symbols from inline (hidzaaha / samping) symbols
  const inlineSymbols = simbolList.filter(s => s.position === 'hidzaaha' || s.position === 'samping');
  const floatingSymbols = simbolList.filter(s => s.position !== 'hidzaaha' && s.position !== 'samping');

  return (
    <span
      className="relative inline-flex items-center justify-center select-text my-2.5"
      style={{
        marginLeft: wordSpacingValue
      }}
    >
      {/* Arabic Word with Config-defined Font Size, Family & Line Height */}
      <span
        className="relative z-10 font-arabic text-foreground flex items-center justify-center leading-normal"
        style={{
          fontSize: arabicFontSize,
          fontFamily: arabicFontFamily
        }}
      >
        {text}

        {/* Floating Simbol Logat Badges */}
        {floatingSymbols.map((logat, idx) => {
          const rawSymbol = logat.symbol || '';
          if (!rawSymbol) return null;

          const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']') && rawSymbol.length > 2;
          const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
          const symbolDisplay = toArabicIndicDigits(cleanSymbol);

          if (isBracketed) {
            const isSingleChar = cleanSymbol.length <= 2;
            return (
              <span
                key={idx}
                className="absolute whitespace-nowrap z-20 font-arabic text-primary bg-transparent border border-primary/50"
                style={{
                  width: isSingleChar ? '1.35em' : undefined,
                  minWidth: '1.35em',
                  height: '1.35em',
                  aspectRatio: isSingleChar ? '1 / 1' : undefined,
                  padding: isSingleChar ? '0' : '0 0.25em',
                  fontSize: `calc(${symbolScale} * 0.9)`,
                  borderRadius: '9999px',
                  borderWidth: '0.75px',
                  borderColor: 'hsl(var(--primary) / 0.5)',
                  backgroundColor: 'transparent',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  ...getSimbolPositionStyle(logat.position, settings)
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', lineHeight: 1 }}>
                  {symbolDisplay}
                </span>
              </span>
            );
          }

          return (
            <span
              key={idx}
              className="absolute whitespace-nowrap leading-none z-20 font-arabic text-primary font-normal"
              style={{
                fontSize: symbolScale,
                ...getSimbolPositionStyle(logat.position, settings)
              }}
            >
              {symbolDisplay}
            </span>
          );
        })}
      </span>

      {/* Inline (hidzaaha / samping) Symbols */}
      {inlineSymbols.map((logat, idx) => {
        const rawSymbol = logat.symbol || '';
        if (!rawSymbol) return null;
        const cleanSymbol = rawSymbol.startsWith('[') && rawSymbol.endsWith(']') ? rawSymbol.slice(1, -1) : rawSymbol;
        const symbolDisplay = toArabicIndicDigits(cleanSymbol);
        return (
          <span
            key={`inline-${idx}`}
            className="font-arabic font-bold text-primary mr-1.5 select-text"
            style={{
              fontSize: 'var(--arabic-font-size, 1.35rem)',
              fontFamily: 'var(--arabic-font-family, "Noto Naskh Arabic", serif)'
            }}
          >
            {symbolDisplay}
          </span>
        );
      })}
    </span>
  );
};

/**
 * RumuzWordViewer
 * Renders a full sentence composed of RumuzWordUnits with true right-alignment (RTL).
 */
const RumuzWordViewer = ({
  words = [],
  fallbackText = '',
  defaultSymbol = '',
  defaultPosition = 'top-right',
  className = ''
}) => {
  let wordList = words;
  if (!wordList || wordList.length === 0) {
    if (fallbackText) {
      const cleaned = fallbackText.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
      const parts = cleaned.split(/\s+/);
      wordList = parts.map((w, i) => {
        if (i === 0 && defaultSymbol) {
          return {
            text: w,
            simbol_logat: [{ symbol: defaultSymbol, position: defaultPosition }]
          };
        }
        return { text: w };
      });
    } else {
      return null;
    }
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-start text-right select-text ${className ? className : 'w-full'}`}
      dir="rtl"
      style={{
        direction: 'rtl',
        textAlign: 'right'
      }}
    >
      {wordList.map((word, index) => (
        <RumuzWordUnit
          key={index}
          word={word}
        />
      ))}
    </div>
  );
};

export default RumuzWordViewer;
