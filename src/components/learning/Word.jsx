import React, { useRef, useContext, useState, useLayoutEffect } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { appConfig } from '../../config/app-config';
import { convertDigitsToArabic } from '../../lib/utils';

const getNgaLogatPositionStyle = (position, settings = {}) => {
  const offsetY = settings.simbolLogatOffsetY !== undefined ? settings.simbolLogatOffsetY : (appConfig.defaultTextSettings.simbolLogatOffsetY || '1.3em');
  const offsetX = settings.simbolLogatOffsetX !== undefined ? settings.simbolLogatOffsetX : (appConfig.defaultTextSettings.simbolLogatOffsetX || '-0.5em');
  const transformX = 'translateX(-50%)'; // For centering horizontally

  switch (position) {
    case 'top': return { top: `-${offsetY}`, left: '50%', transform: transformX };
    case 'bottom': return { bottom: `-${offsetY}`, left: '50%', transform: transformX };
    case 'top-left': return { top: `-${offsetY}`, left: offsetX };
    case 'top-right': return { top: `-${offsetY}`, right: offsetX };
    case 'bottom-left': return { bottom: `-${offsetY}`, left: offsetX };
    case 'bottom-right': return { bottom: `-${offsetY}`, right: offsetX };
    default: return {};
  }
};

const parsePegonSymbols = (braceContent) => {
  const raw = braceContent.replace(/^\{|\}$/g, '').trim();
  const items = raw.split(/[,،;؛|]/).map(s => s.trim()).filter(Boolean);
  return items.map(item => {
    const colonIdx = item.indexOf(':');
    const rawSym = colonIdx !== -1 ? item.substring(0, colonIdx).trim() : item;
    let pos = (colonIdx !== -1 ? item.substring(colonIdx + 1).trim() : 'top-right').toLowerCase();
    if (pos === 'tr') pos = 'top-right';
    else if (pos === 'tl') pos = 'top-left';
    else if (pos === 'br') pos = 'bottom-right';
    else if (pos === 'bl') pos = 'bottom-left';
    return { symbol: rawSym, position: pos };
  });
};

const parsePegonTokens = (text) => {
  const rawParts = text.split(/(\[[^\]]+\]|\{[^}]+\})/g).filter(p => p !== '');
  const tokens = [];

  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];

    if (part.startsWith('{') && part.endsWith('}')) {
      const symbols = parsePegonSymbols(part);
      const nextPart = rawParts[i + 1];

      // 1. Cek apakah menempel langsung atau mendahului kata berikutnya
      if (nextPart) {
        if (nextPart.startsWith('[') && nextPart.endsWith(']')) {
          tokens.push({ type: 'word-with-symbols', word: nextPart, isBracket: true, symbols });
          i++;
          continue;
        } else if (!nextPart.startsWith('{')) {
          const match = nextPart.match(/^(\s*)([^\s\[\]{}]+)([\s\S]*)$/);
          if (match && match[2]) {
            if (match[1]) tokens.push({ type: 'text', content: match[1] });
            tokens.push({ type: 'word-with-symbols', word: match[2], isBracket: false, symbols });
            if (match[3]) {
              rawParts[i + 1] = match[3];
            } else {
              i++;
            }
            continue;
          }
        }
      }

      // 2. Cek apakah menempel pada kata sebelumnya (misal: مَرْفُوعٌ{نف:bl})
      const prevToken = tokens[tokens.length - 1];
      if (prevToken && prevToken.type === 'text' && !prevToken.content.endsWith(' ')) {
        const match = prevToken.content.match(/([\s\S]*?)([^\s\[\]{}]+)$/);
        if (match) {
          if (match[1]) prevToken.content = match[1];
          else tokens.pop();
          tokens.push({ type: 'word-with-symbols', word: match[2], isBracket: false, symbols });
          continue;
        }
      } else if (prevToken && prevToken.type === 'bracket') {
        tokens.pop();
        tokens.push({ type: 'word-with-symbols', word: prevToken.content, isBracket: true, symbols });
        continue;
      }

      // 3. Fallback: simbol berdiri sendiri
      tokens.push({ type: 'standalone-symbol', symbols });
    } else if (part.startsWith('[') && part.endsWith(']')) {
      tokens.push({ type: 'bracket', content: part });
    } else {
      tokens.push({ type: 'text', content: part });
    }
  }

  return tokens;
};

const renderPegonFormattedText = (text, settings = {}) => {
  if (!text) return null;
  const hideBrackets = settings.pegonHideBrackets !== undefined ? settings.pegonHideBrackets : true;
  const isBracketBold = settings.pegonBracketBold !== undefined ? settings.pegonBracketBold : true;
  const useBracketColor = settings.pegonBracketUseSymbolColor !== undefined ? settings.pegonBracketUseSymbolColor : true;
  const useArabicNumerals = settings.pegonUseArabicNumerals !== undefined ? settings.pegonUseArabicNumerals : true;

  // Setelan konfigurasi untuk simbol mikro {symbol:position}
  const symbolScale = settings.pegonSymbolScale || 0.65;
  const isSymbolBold = settings.pegonSymbolBold !== undefined ? settings.pegonSymbolBold : true;
  const useSymbolColor = settings.pegonSymbolUseColor !== undefined ? settings.pegonSymbolUseColor : true;
  const offsetY = settings.pegonSymbolOffsetY || '0.65em';

  const processedText = useArabicNumerals ? convertDigitsToArabic(text) : text;
  const tokens = parsePegonTokens(processedText);

  const renderSymbolGroup = (list, position) => {
    if (!list || list.length === 0) return null;

    let posStyle = {};
    switch (position) {
      case 'top-right':
        posStyle = { top: `-${offsetY}`, right: 0 };
        break;
      case 'top-left':
        posStyle = { top: `-${offsetY}`, left: 0 };
        break;
      case 'bottom-right':
        posStyle = { bottom: `-${offsetY}`, right: 0 };
        break;
      case 'bottom-left':
        posStyle = { bottom: `-${offsetY}`, left: 0 };
        break;
      case 'top':
        posStyle = { top: `-${offsetY}`, left: '50%', transform: 'translateX(-50%)' };
        break;
      case 'bottom':
        posStyle = { bottom: `-${offsetY}`, left: '50%', transform: 'translateX(-50%)' };
        break;
      default:
        posStyle = { top: `-${offsetY}`, right: 0 };
    }

    return (
      <span
        style={{
          position: 'absolute',
          ...posStyle,
          display: 'inline-flex',
          gap: '0.1em',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          lineHeight: 1,
          zIndex: 2
        }}
      >
        {list.map((item, idx) => (
          <span
            key={idx}
            className={useSymbolColor ? 'text-primary' : ''}
            style={{
              fontSize: `${symbolScale}em`,
              fontWeight: isSymbolBold ? 'bold' : 'normal',
              color: useSymbolColor ? 'hsl(var(--primary))' : 'currentColor',
              lineHeight: 1,
              userSelect: 'text'
            }}
            title={`Simbol Logat: ${item.symbol} (${item.position})`}
          >
            {item.symbol}
          </span>
        ))}
      </span>
    );
  };

  return tokens.map((token, index) => {
    // 1. Rumuz kurung siku [...]
    if (token.type === 'bracket') {
      const content = hideBrackets ? token.content.slice(1, -1) : token.content;
      return (
        <span
          key={index}
          className={useBracketColor ? 'text-primary' : ''}
          style={{
            color: useBracketColor ? 'hsl(var(--primary))' : 'currentColor',
            fontWeight: isBracketBold ? 'bold' : 'normal',
            display: 'inline'
          }}
        >
          {content}
        </span>
      );
    }

    // 2. Kata dengan simbol logat mikro terikat (top-right, top-left, bottom-right, bottom-left)
    if (token.type === 'word-with-symbols') {
      const { word, isBracket, symbols } = token;
      const grouped = {
        'top-right': [],
        'top-left': [],
        'bottom-right': [],
        'bottom-left': [],
        'top': [],
        'bottom': []
      };

      symbols.forEach(s => {
        if (grouped[s.position]) {
          grouped[s.position].push(s);
        } else {
          grouped['top-right'].push(s);
        }
      });

      const wordContent = isBracket
        ? (hideBrackets ? word.slice(1, -1) : word)
        : word;

      return (
        <span
          key={index}
          style={{
            position: 'relative',
            display: 'inline-block',
            verticalAlign: 'baseline',
            lineHeight: 'inherit'
          }}
        >
          <span
            className={isBracket && useBracketColor ? 'text-primary' : ''}
            style={{
              color: isBracket && useBracketColor ? 'hsl(var(--primary))' : 'currentColor',
              fontWeight: isBracket ? (isBracketBold ? 'bold' : 'normal') : 'inherit',
              display: 'inline'
            }}
          >
            {wordContent}
          </span>

          {renderSymbolGroup(grouped['top-right'], 'top-right')}
          {renderSymbolGroup(grouped['top-left'], 'top-left')}
          {renderSymbolGroup(grouped['bottom-right'], 'bottom-right')}
          {renderSymbolGroup(grouped['bottom-left'], 'bottom-left')}
          {renderSymbolGroup(grouped['top'], 'top')}
          {renderSymbolGroup(grouped['bottom'], 'bottom')}
        </span>
      );
    }

    // 3. Simbol mikro berdiri sendiri (tanpa kata terikat)
    if (token.type === 'standalone-symbol') {
      return (
        <span key={index} style={{ display: 'inline' }}>
          {token.symbols.map((item, idx) => {
            const isTop = item.position === 'top-right' || item.position === 'top-left' || item.position === 'top';
            const isLeft = item.position === 'top-left' || item.position === 'bottom-left';

            return (
              <span
                key={idx}
                className={useSymbolColor ? 'text-primary' : ''}
                style={{
                  fontSize: `${symbolScale}em`,
                  fontWeight: isSymbolBold ? 'bold' : 'normal',
                  color: useSymbolColor ? 'hsl(var(--primary))' : 'currentColor',
                  display: 'inline-block',
                  verticalAlign: isTop ? 'super' : 'sub',
                  lineHeight: 1,
                  transform: isTop ? 'translateY(-0.15em)' : 'translateY(0.15em)',
                  marginLeft: isLeft ? '0.25em' : '0.1em',
                  marginRight: isLeft ? '0.1em' : '0.25em',
                  userSelect: 'text'
                }}
                title={`Simbol Logat: ${item.symbol} (${item.position})`}
              >
                {item.symbol}
              </span>
            );
          })}
        </span>
      );
    }

    // 4. Teks biasa
    return (
      <span key={index} style={{ color: 'currentColor' }}>
        {token.content}
      </span>
    );
  });
};

const Word = ({ id, wordData, isHarakatVisible, isTranslationVisible, isNgaLogatVisible, isPegonVisible, onClick, onDoubleClick }) => {
  const { settings } = useContext(AppContext);
  const isPunctuation = /[.،؟:!()"«»]/.test(wordData.gundul) && wordData.gundul.length < 3;
  const displayText = isHarakatVisible ? wordData.berharakat : wordData.gundul;

  const translationLang = settings.translationLang || 'indonesia';
  const isPegonLang = translationLang.startsWith('pegon_');

  const activePegonText = (() => {
    if (translationLang === 'pegon_id') return wordData.pegon_id || wordData.pegon || '';
    if (translationLang === 'pegon_su') return wordData.pegon_su || '';
    if (translationLang === 'pegon_jv') return wordData.pegon_jv || '';
    return wordData.pegon || '';
  })();

  const hasPegonText = Boolean(activePegonText);
  const allowLatinFallback = settings.pegonFallbackToLatin !== undefined ? settings.pegonFallbackToLatin : true;
  // Jika memilih Pegon tapi teks Pegon kosong, cek opsi fallback ke Terjemahan Latin
  const shouldShowPegon = (isTranslationVisible && isPegonLang && hasPegonText) || (isPegonVisible && hasPegonText);
  const shouldShowTranslation = (isTranslationVisible && (!isPegonLang || (!hasPegonText && allowLatinFallback))) && Boolean(wordData.terjemahan);

  const wordRef = useRef(null);
  const [tooltipStyle, setTooltipStyle] = useState({});
  const [pegonStyle, setPegonStyle] = useState({});

  useLayoutEffect(() => {
    if (!wordRef.current) return;
    const arabicTextWidth = wordRef.current.offsetWidth;

    // Calculate style only when the tooltip is meant to be visible
    if (shouldShowTranslation && wordData.terjemahan) {

      // Use a temporary element to measure the longest word in the translation
      const tempMeasurer = document.createElement('div');
      tempMeasurer.className = 'translation-tooltip'; // Use same class for accurate font styling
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

      const width = Math.max(arabicTextWidth, longestWordWidth) + 16; // Add some padding

      setTooltipStyle({ width: `${width}px` });
    }

    if (shouldShowPegon && activePegonText) {
      const tempMeasurer = document.createElement('div');
      tempMeasurer.style.position = 'absolute';
      tempMeasurer.style.visibility = 'hidden';
      // Batas maksimal yang dipatok oleh pengguna untuk kelurusan kalimat pegon
      let baseMaxWrapWidth = settings.pegonMaxWrapWidth !== undefined ? settings.pegonMaxWrapWidth : 100;
      // Beri skala dinamis berdasarkan perbesaran slider teks arab (arabicSize)
      const arabicScale = settings.arabicSize / appConfig.defaultTextSettings.arabicSize;
      const maxWrapWidth = baseMaxWrapWidth * arabicScale;
      tempMeasurer.style.width = `${maxWrapWidth}px`;
      tempMeasurer.style.whiteSpace = 'pre-wrap';
      tempMeasurer.style.wordBreak = 'break-word';
      tempMeasurer.style.fontSize = 'var(--pegon-font-size)';
      tempMeasurer.style.lineHeight = settings.pegonLineHeight || 1.4;
      tempMeasurer.dir = 'rtl';

      document.body.appendChild(tempMeasurer);

      // Ukur tinggi 1 baris
      tempMeasurer.textContent = 'A';
      const measuredLineHeight = tempMeasurer.offsetHeight;
      tempMeasurer.textContent = '';

      const useArabicNumerals = settings.pegonUseArabicNumerals !== undefined ? settings.pegonUseArabicNumerals : true;
      const normalizedPegonText = useArabicNumerals ? convertDigitsToArabic(activePegonText) : activePegonText;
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

      // Cari lebar baris maksimum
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

      // Petakan kembali teks asli (dengan kurung siku & simbol mikro) ke baris terpisah
      // agar render formatted span tetap mendapatkan token lengkap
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

  return (
    <span
      id={id}
      onClick={() => !isPunctuation && onClick()}
      onDoubleClick={() => !isPunctuation && onDoubleClick()}
      className={`relative inline-flex flex-col justify-start items-center transition-[min-width] duration-300 ease-in-out px-1 group ${isPunctuation ? '' : 'cursor-pointer rounded'}`}
      style={{
        marginLeft: (shouldShowPegon && pegonStyle.leftOverflow) ? `calc(var(--word-spacing) + ${pegonStyle.leftOverflow})` : 'var(--word-spacing)',
        verticalAlign: 'top',
        minWidth: (shouldShowTranslation && tooltipStyle.width) ? tooltipStyle.width : '0px',
        lineHeight: '1'
      }}
    >
      {/* Custom hover background, positioned relative to the word text for visual balance */}
      <span ref={wordRef} className="relative z-10">
        {!isPunctuation && (
          <span
            className="absolute left-[-4px] right-[-4px] bg-primary/10 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none -z-10"
            style={{ top: 'var(--word-hover-pt)', bottom: 'var(--word-hover-pb)' }}
          />
        )}
        {displayText}

        {/* Simbol Logat - Positioned relative to Arabic Word text */}
        {isNgaLogatVisible && wordData.simbol_logat && wordData.simbol_logat.map((logat, index) => {
          const rawSymbol = logat.symbol || '';
          const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
          const displaySymbol = convertDigitsToArabic(isBracketed ? rawSymbol.slice(1, -1) : rawSymbol);

          return (
            <span
              key={index}
              className={`absolute whitespace-nowrap leading-none z-10 text-primary ${
                isBracketed
                  ? 'inline-flex items-center justify-center rounded-full border border-primary/50 font-bold text-center'
                  : ''
              }`}
              style={{
                fontSize: isBracketed ? `calc(var(--ngalogat-font-size) * 0.85)` : `var(--ngalogat-font-size)`,
                borderColor: isBracketed ? 'hsl(var(--primary) / 0.5)' : undefined,
                borderWidth: isBracketed ? '1px' : undefined,
                borderStyle: isBracketed ? 'solid' : undefined,
                minWidth: isBracketed ? '1.25em' : undefined,
                height: isBracketed ? '1.25em' : undefined,
                padding: isBracketed ? '0 0.15em' : undefined,
                lineHeight: '1',
                boxSizing: 'border-box',
                ...getNgaLogatPositionStyle(logat.position, settings), // Function to calculate position
              }}
            >
              <span className={isBracketed ? "inline-block transform translate-y-[0.06em] leading-none" : "leading-none"}>
                {displaySymbol}
              </span>
            </span>
          );
        })}
      </span>

      {/* Animated Pegon Box in Document Flow */}
      {activePegonText && (
        <div
          className={`grid transition-all duration-300 ease-in-out w-full pointer-events-none`}
          style={{
            gridTemplateRows: shouldShowPegon ? '1fr' : '0fr',
            opacity: shouldShowPegon ? 1 : 0,
            marginBottom: shouldShowPegon ? (settings.pegonMarginBottom !== undefined ? settings.pegonMarginBottom : '0.5rem') : '0px'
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
                  transform: `translate(${settings.pegonTranslateX || '0'}, ${settings.pegonTranslateY || '0'}) rotate(${settings.pegonAngle || -35}deg)`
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
                        lineHeight: settings.pegonLineHeight || 1.4,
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
          className={`grid transition-all duration-300 ease-in-out w-full pointer-events-none`}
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
                position: 'relative',  // use relative so ::before triangle anchors here
                top: '0',              // override top: 100% from CSS
                left: '0',             // override left: 50% from CSS
                transform: 'none',     // override transform from CSS
                margin: '0 auto',      // override top margin from CSS
                width: tooltipStyle.width ? tooltipStyle.width : 'max-content'   // ensure wrapping happens properly relative to max-width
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