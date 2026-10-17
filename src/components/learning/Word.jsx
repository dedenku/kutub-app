import React, { useRef, useContext, useState, useLayoutEffect, useMemo } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { appConfig } from '../../config/app-config';
import { convertDigitsToArabic, convertDigitsToLatin, formatArabicNumerals } from '../../lib/utils';

const getNgaLogatPositionStyle = (position, settings = {}) => {
  const cfg = appConfig.defaultTextSettings || {};

  // Jarak Vertikal (Atas & Bawah)
  const offsetYTop = settings.simbolLogatOffsetYTop !== undefined 
    ? settings.simbolLogatOffsetYTop 
    : (cfg.simbolLogatOffsetYTop || settings.simbolLogatOffsetY || cfg.simbolLogatOffsetY || '1.3em');

  const offsetYBottom = settings.simbolLogatOffsetYBottom !== undefined 
    ? settings.simbolLogatOffsetYBottom 
    : (cfg.simbolLogatOffsetYBottom || settings.simbolLogatOffsetY || cfg.simbolLogatOffsetY || '0.65em');

  // Jarak Horizontal Bagian Atas (Top-Right & Top-Left)
  const offsetXTopRight = settings.simbolLogatOffsetXTopRight !== undefined
    ? settings.simbolLogatOffsetXTopRight
    : (cfg.simbolLogatOffsetXTopRight || settings.simbolLogatOffsetXTop || cfg.simbolLogatOffsetXTop || settings.simbolLogatOffsetX || cfg.simbolLogatOffsetX || '-0.5em');

  const offsetXTopLeft = settings.simbolLogatOffsetXTopLeft !== undefined
    ? settings.simbolLogatOffsetXTopLeft
    : (cfg.simbolLogatOffsetXTopLeft || settings.simbolLogatOffsetXTop || cfg.simbolLogatOffsetXTop || settings.simbolLogatOffsetX || cfg.simbolLogatOffsetX || '-0.5em');

  // Jarak Horizontal Bagian Bawah (Bottom-Right & Bottom-Left)
  const offsetXBottomRight = settings.simbolLogatOffsetXBottomRight !== undefined
    ? settings.simbolLogatOffsetXBottomRight
    : (cfg.simbolLogatOffsetXBottomRight || settings.simbolLogatOffsetXBottom || cfg.simbolLogatOffsetXBottom || settings.simbolLogatOffsetX || cfg.simbolLogatOffsetX || '-0.25em');

  const offsetXBottomLeft = settings.simbolLogatOffsetXBottomLeft !== undefined
    ? settings.simbolLogatOffsetXBottomLeft
    : (cfg.simbolLogatOffsetXBottomLeft || settings.simbolLogatOffsetXBottom || cfg.simbolLogatOffsetXBottom || settings.simbolLogatOffsetX || cfg.simbolLogatOffsetX || '-0.25em');

  const transformX = 'translateX(-50%)'; // Untuk posisi tengah (top / bottom)

  switch (position) {
    case 'top': return { top: `-${offsetYTop}`, left: '50%', transform: transformX };
    case 'bottom': return { bottom: `-${offsetYBottom}`, left: '50%', transform: transformX };
    case 'top-left': return { top: `-${offsetYTop}`, left: offsetXTopLeft };
    case 'top-right': return { top: `-${offsetYTop}`, right: offsetXTopRight };
    case 'bottom-left': return { bottom: `-${offsetYBottom}`, left: offsetXBottomLeft };
    case 'bottom-right': return { bottom: `-${offsetYBottom}`, right: offsetXBottomRight };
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
  const numeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';

  // Setelan konfigurasi untuk simbol mikro {symbol:position}
  const symbolScale = settings.pegonSymbolScale || appConfig.defaultTextSettings?.pegonSymbolScale || 0.65;
  const isSymbolBold = settings.pegonSymbolBold !== undefined ? settings.pegonSymbolBold : (appConfig.defaultTextSettings?.pegonSymbolBold !== false);
  const useSymbolColor = settings.pegonSymbolUseColor !== undefined ? settings.pegonSymbolUseColor : (appConfig.defaultTextSettings?.pegonSymbolUseColor !== false);

  const cfg = appConfig.defaultTextSettings || {};

  // Jarak Vertikal Simbol Logat Mikro (Atas & Bawah)
  const offsetYTop = settings.pegonSymbolOffsetYTop !== undefined
    ? settings.pegonSymbolOffsetYTop
    : (cfg.pegonSymbolOffsetYTop || settings.pegonSymbolOffsetY || cfg.pegonSymbolOffsetY || '0.65em');

  const offsetYBottom = settings.pegonSymbolOffsetYBottom !== undefined
    ? settings.pegonSymbolOffsetYBottom
    : (cfg.pegonSymbolOffsetYBottom || settings.pegonSymbolOffsetY || cfg.pegonSymbolOffsetY || '0.65em');

  // Jarak Horizontal Bagian Atas (Top-Right & Top-Left)
  const offsetXTopRight = settings.pegonSymbolOffsetXTopRight !== undefined
    ? settings.pegonSymbolOffsetXTopRight
    : (cfg.pegonSymbolOffsetXTopRight || '0em');

  const offsetXTopLeft = settings.pegonSymbolOffsetXTopLeft !== undefined
    ? settings.pegonSymbolOffsetXTopLeft
    : (cfg.pegonSymbolOffsetXTopLeft || '0em');

  // Jarak Horizontal Bagian Bawah (Bottom-Right & Bottom-Left)
  const offsetXBottomRight = settings.pegonSymbolOffsetXBottomRight !== undefined
    ? settings.pegonSymbolOffsetXBottomRight
    : (cfg.pegonSymbolOffsetXBottomRight || '0em');

  const offsetXBottomLeft = settings.pegonSymbolOffsetXBottomLeft !== undefined
    ? settings.pegonSymbolOffsetXBottomLeft
    : (cfg.pegonSymbolOffsetXBottomLeft || '0em');

  const transformX = 'translateX(-50%)';

  const processedText = formatArabicNumerals(text, numeralPreference);
  const tokens = parsePegonTokens(processedText);

  const renderSymbolGroup = (list, position) => {
    if (!list || list.length === 0) return null;

    let posStyle = {};
    switch (position) {
      case 'top':
        posStyle = { top: `-${offsetYTop}`, left: '50%', transform: transformX };
        break;
      case 'bottom':
        posStyle = { bottom: `-${offsetYBottom}`, left: '50%', transform: transformX };
        break;
      case 'top-right':
        posStyle = { top: `-${offsetYTop}`, right: offsetXTopRight };
        break;
      case 'top-left':
        posStyle = { top: `-${offsetYTop}`, left: offsetXTopLeft };
        break;
      case 'bottom-right':
        posStyle = { bottom: `-${offsetYBottom}`, right: offsetXBottomRight };
        break;
      case 'bottom-left':
        posStyle = { bottom: `-${offsetYBottom}`, left: offsetXBottomLeft };
        break;
      default:
        posStyle = { top: `-${offsetYTop}`, right: offsetXTopRight };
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

const normalizeLogatPosition = (rawPos) => {
  const p = (rawPos || 'top-right').trim().toLowerCase();
  switch (p) {
    case 'tr': return 'top-right';
    case 'tl': return 'top-left';
    case 'br': return 'bottom-right';
    case 'bl': return 'bottom-left';
    case 't': return 'top';
    case 'b': return 'bottom';
    case 'fawqaha': return 'top-right';
    case 'tahtaha': return 'bottom-right';
    default: return p;
  }
};

const KNOWN_LOGAT_POSITIONS = new Set([
  'top', 'bottom', 'top-right', 'top-left', 'bottom-right', 'bottom-left',
  'top-center', 'bottom-center', 'tr', 'tl', 'br', 'bl', 't', 'b',
  'fawqaha', 'tahtaha', 'hidzaaha', 'samping'
]);

export const parseWordSimbolLogat = (rawLogat) => {
  if (!rawLogat) return [];

  // Jika berupa array
  if (Array.isArray(rawLogat)) {
    return rawLogat.flatMap(item => {
      if (!item) return [];
      if (typeof item === 'object') {
        const rawSym = String(item.symbol ?? '').trim();
        const rawPos = String(item.position ?? '').trim();
        if (!rawSym && !rawPos) return [];

        // Deteksi jika field symbol & position terbalik (misal { symbol: 'top-right', position: '[م]' })
        if (KNOWN_LOGAT_POSITIONS.has(rawSym.toLowerCase()) && !KNOWN_LOGAT_POSITIONS.has(rawPos.toLowerCase())) {
          return [{
            symbol: rawPos,
            position: normalizeLogatPosition(rawSym)
          }];
        }

        return [{
          symbol: rawSym || rawPos,
          position: normalizeLogatPosition(rawPos || 'top-right')
        }];
      }
      return parseWordSimbolLogat(String(item));
    });
  }

  // Jika berupa string (misal: "top-right:[م]" atau "[م]:top-right" atau "top-right:م, bottom:مت")
  const rawStr = String(rawLogat).trim();
  if (!rawStr) return [];

  const entries = rawStr.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
  const result = [];

  for (const entry of entries) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx === -1) {
      result.push({
        symbol: entry,
        position: 'top-right'
      });
      continue;
    }

    const partA = entry.substring(0, colonIdx).trim();
    const partB = entry.substring(colonIdx + 1).trim();

    if (KNOWN_LOGAT_POSITIONS.has(partA.toLowerCase())) {
      // Format posisi:simbol (misal: "top-right:[م]")
      result.push({
        position: normalizeLogatPosition(partA),
        symbol: partB
      });
    } else if (KNOWN_LOGAT_POSITIONS.has(partB.toLowerCase())) {
      // Format simbol:posisi (misal: "[م]:top-right")
      result.push({
        position: normalizeLogatPosition(partB),
        symbol: partA
      });
    } else {
      // Fallback
      result.push({
        position: normalizeLogatPosition(partA),
        symbol: partB
      });
    }
  }

  return result.filter(r => r.symbol);
};

const parseArabicTokensWithSymbols = (rawText) => {
  if (!rawText) return [];
  // Match [symbol:position] or {symbol:position}
  const regex = /(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+})/g;
  const rawParts = rawText.split(regex);
  
  const tokens = [];
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    if (!part) continue;

    if ((part.startsWith('[') && part.endsWith(']')) || (part.startsWith('{') && part.endsWith('}'))) {
      const inner = part.slice(1, -1);
      const colonIdx = inner.indexOf(':');
      if (colonIdx !== -1) {
        const symbol = inner.slice(0, colonIdx).trim();
        const posRaw = inner.slice(colonIdx + 1).trim();
        const position = normalizeLogatPosition(posRaw);
        
        // Lookahead: check if next part starts with a non-whitespace word
        const nextPart = rawParts[i + 1];
        const nextHasWord = nextPart && /^\S/.test(nextPart);

        if (nextHasWord) {
          tokens.push({ type: 'pending-prefix-symbol', symbol, position });
        } else {
          // Attach as suffix to previous word
          const prevToken = tokens[tokens.length - 1];
          if (prevToken && prevToken.type === 'text') {
            const match = prevToken.text.match(/^([\s\S]*?)(\S+)$/);
            if (match) {
              if (match[1]) {
                prevToken.text = match[1];
                tokens.push({
                  type: 'word-with-symbols',
                  text: match[2],
                  symbols: [{ symbol, position }]
                });
              } else {
                tokens.pop();
                tokens.push({
                  type: 'word-with-symbols',
                  text: match[2],
                  symbols: [{ symbol, position }]
                });
              }
              continue;
            }
          } else if (prevToken && prevToken.type === 'word-with-symbols') {
            prevToken.symbols.push({ symbol, position });
            continue;
          }
          tokens.push({ type: 'pending-prefix-symbol', symbol, position });
        }
        continue;
      }
    }
    
    // Regular text part
    const pendingSymbols = [];
    while (tokens.length > 0 && tokens[tokens.length - 1].type === 'pending-prefix-symbol') {
      pendingSymbols.unshift(tokens.pop());
    }

    if (pendingSymbols.length > 0) {
      const match = part.match(/^(\s*)(\S+)([\s\S]*)$/);
      if (match) {
        if (match[1]) {
          tokens.push({ type: 'text', text: match[1] });
        }
        tokens.push({
          type: 'word-with-symbols',
          text: match[2],
          symbols: pendingSymbols.map(s => ({ symbol: s.symbol, position: s.position }))
        });
        if (match[3]) {
          tokens.push({ type: 'text', text: match[3] });
        }
        continue;
      }
    }

    tokens.push({ type: 'text', text: part });
  }

  // If trailing pending symbols remain
  const trailingSymbols = [];
  while (tokens.length > 0 && tokens[tokens.length - 1].type === 'pending-prefix-symbol') {
    trailingSymbols.unshift(tokens.pop());
  }
  if (trailingSymbols.length > 0) {
    if (tokens.length > 0) {
      const last = tokens[tokens.length - 1];
      if (last.type === 'word-with-symbols') {
        last.symbols.push(...trailingSymbols);
      } else if (last.type === 'text') {
        const match = last.text.match(/^([\s\S]*?)(\S+)$/);
        if (match) {
          if (match[1]) last.text = match[1];
          else tokens.pop();
          tokens.push({
            type: 'word-with-symbols',
            text: match[2],
            symbols: trailingSymbols
          });
        }
      }
    } else {
      tokens.push({ type: 'standalone-symbols', symbols: trailingSymbols });
    }
  }

  return tokens;
};

const renderArabicContent = (rawText, isNgaLogatVisible, settings = {}) => {
  if (!rawText) return null;
  const numeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';
  const hasEmbedded = /(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+})/.test(rawText);
  if (!hasEmbedded) {
    return formatArabicNumerals(rawText, numeralPreference);
  }

  const tokens = parseArabicTokensWithSymbols(rawText);

  return tokens.map((token, idx) => {
    if (token.type === 'text') {
      return <span key={idx}>{formatArabicNumerals(token.text, numeralPreference)}</span>;
    }

    if (token.type === 'word-with-symbols') {
      return (
        <span key={idx} className="relative inline-block align-baseline">
          {formatArabicNumerals(token.text, numeralPreference)}
          {isNgaLogatVisible && token.symbols && token.symbols.map((logat, sIdx) => {
            const displaySymbol = formatArabicNumerals(logat.symbol || '', numeralPreference);

            return (
              <span
                key={sIdx}
                className="absolute whitespace-nowrap leading-none z-10 text-primary pointer-events-none select-none"
                style={{
                  fontSize: `var(--ngalogat-font-size)`,
                  lineHeight: '1',
                  boxSizing: 'border-box',
                  ...getNgaLogatPositionStyle(logat.position, settings),
                }}
              >
                <span className="leading-none">
                  {displaySymbol}
                </span>
              </span>
            );
          })}
        </span>
      );
    }

    if (token.type === 'standalone-symbols') {
      return (
        <span key={idx} className="relative inline-block align-baseline">
          {isNgaLogatVisible && token.symbols && token.symbols.map((logat, sIdx) => {
            const displaySymbol = formatArabicNumerals(logat.symbol || '', numeralPreference);

            return (
              <span
                key={sIdx}
                className="absolute whitespace-nowrap leading-none z-10 text-primary pointer-events-none select-none"
                style={{
                  fontSize: `var(--ngalogat-font-size)`,
                  ...getNgaLogatPositionStyle(logat.position, settings),
                }}
              >
                <span className="leading-none">
                  {displaySymbol}
                </span>
              </span>
            );
          })}
        </span>
      );
    }

    return null;
  });
};

const renderLatinTranslationTokens = (text, settings = {}) => {
  if (!text) return null;
  const hideBrackets = settings.translationHideBrackets !== undefined 
    ? settings.translationHideBrackets 
    : (appConfig.defaultTextSettings?.translationHideBrackets !== false);

  const isBracketBold = settings.translationBracketBold !== undefined 
    ? settings.translationBracketBold 
    : Boolean(appConfig.defaultTextSettings?.translationBracketBold);

  const usePrimaryColor = settings.translationBracketUsePrimaryColor !== undefined 
    ? settings.translationBracketUsePrimaryColor 
    : (appConfig.defaultTextSettings?.translationBracketUsePrimaryColor !== false);

  // Split by all bracketed sections [...]
  const parts = text.split(/(\[[^\]]+\])/g);
  return parts.map((part, index) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      const innerContent = part.slice(1, -1);
      const displayContent = hideBrackets ? innerContent : part;
      return (
        <span
          key={index}
          className={`${usePrimaryColor ? 'text-primary' : ''} ${isBracketBold ? 'font-bold' : 'font-normal'}`}
          style={{
            color: usePrimaryColor ? 'hsl(var(--primary))' : 'inherit',
            fontWeight: isBracketBold ? 'bold' : 'normal',
            display: 'inline'
          }}
        >
          {displayContent}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });
};

const Word = ({ id, wordData, isHarakatVisible, isTranslationVisible, isNgaLogatVisible, isPegonVisible, onClick, onDoubleClick }) => {
  const { settings } = useContext(AppContext);
  const isPunctuation = /[.،؟:!()"«»]/.test(wordData.gundul) && wordData.gundul.length < 3;
  const lastTapRef = useRef(0);
  const handleWordTap = (e) => {
    if (isPunctuation) return;
    const now = Date.now();
    const DOUBLE_TAP_THRESHOLD = 320;
    if (now - lastTapRef.current < DOUBLE_TAP_THRESHOLD) {
      lastTapRef.current = 0;
      if (onDoubleClick) onDoubleClick();
    } else {
      lastTapRef.current = now;
      if (onClick) onClick();
    }
  };
  const displayText = isHarakatVisible ? wordData.berharakat : wordData.gundul;
  const parsedLogatList = useMemo(() => {
    return parseWordSimbolLogat(wordData?.simbol_logat || wordData?.simbolLogat);
  }, [wordData?.simbol_logat, wordData?.simbolLogat]);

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
    const translationDisplayMode = settings.translationDisplayMode || appConfig.defaultTextSettings?.translationDisplayMode || 'inline';
  const isToastMode = translationDisplayMode === 'toast';
  const isAnimated = settings.translationAnimation !== undefined ? settings.translationAnimation : (appConfig.defaultTextSettings?.translationAnimation !== false);

  const [tooltipStyle, setTooltipStyle] = useState({});
  const [pegonStyle, setPegonStyle] = useState({});

  useLayoutEffect(() => {
    if (!wordRef.current) return;
    const arabicTextWidth = wordRef.current.offsetWidth;

    // Calculate style only when the translation is meant to be visible
    if (shouldShowTranslation && wordData.terjemahan) {
      const tempMeasurer = document.createElement('div');
      if (isToastMode) {
        tempMeasurer.className = 'translation-tooltip';
      } else {
        tempMeasurer.className = 'font-sans text-xs';
        tempMeasurer.style.fontSize = 'var(--tooltip-font-size)';
      }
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

      const padding = isToastMode ? 16 : 6;
      const width = Math.max(arabicTextWidth, longestWordWidth) + padding;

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
      onClick={handleWordTap}
      onDoubleClick={() => !isPunctuation && onDoubleClick && onDoubleClick()}
      className={`relative inline-flex flex-col justify-start items-center ${id === 'tour-first-word' ? 'scroll-mt-48' : ''} ${isAnimated ? 'transition-[min-width] duration-300 ease-in-out' : ''} px-1 group ${isPunctuation ? '' : 'cursor-pointer rounded'}`}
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
        {renderArabicContent(displayText, isNgaLogatVisible, settings)}

        {/* Simbol Logat - Positioned relative to Arabic Word text */}
        {isNgaLogatVisible && parsedLogatList.length > 0 && parsedLogatList.map((logat, index) => {
          const rawSymbol = String(logat.symbol || '').trim();
          const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
          const numeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';
          const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
          const displaySymbol = formatArabicNumerals(cleanSymbol, numeralPreference);
          const isCompact = cleanSymbol.length <= 2;

          return (
            <span
              key={index}
              className={`absolute whitespace-nowrap z-10 text-primary pointer-events-none select-none ${
                isBracketed
                  ? 'inline-flex items-center justify-center rounded-full border border-primary/50 font-bold text-center bg-transparent'
                  : 'leading-none'
              }`}
              style={{
                fontSize: isBracketed ? `calc(var(--ngalogat-font-size) * 0.85)` : `var(--ngalogat-font-size)`,
                borderColor: isBracketed ? 'hsl(var(--primary) / 0.5)' : undefined,
                borderWidth: isBracketed ? '1px' : undefined,
                borderStyle: isBracketed ? 'solid' : undefined,
                backgroundColor: isBracketed ? 'transparent' : undefined,
                width: isBracketed && isCompact ? '1.4em' : undefined,
                height: isBracketed ? '1.4em' : undefined,
                minWidth: isBracketed ? '1.4em' : undefined,
                aspectRatio: isBracketed && isCompact ? '1 / 1' : undefined,
                padding: isBracketed ? (isCompact ? '0' : '0 0.3em') : undefined,
                lineHeight: 1,
                boxSizing: 'border-box',
                ...getNgaLogatPositionStyle(logat.position, settings),
              }}
            >
              <span className={isBracketed ? "flex items-center justify-center w-full h-full text-center leading-none" : "leading-none"}>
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

      {/* Translation Box in Document Flow (Toast Mode vs Inline Text Mode) */}
      {wordData.terjemahan && (
        isAnimated ? (
          <div
            className={`grid transition-all duration-300 ease-in-out w-full pointer-events-none`}
            style={{
              gridTemplateRows: shouldShowTranslation ? '1fr' : '0fr',
              opacity: shouldShowTranslation ? 1 : 0,
              marginBottom: shouldShowTranslation 
                ? (isToastMode ? 'var(--toast-margin-bottom)' : (settings.translationMarginBottom || 'var(--translation-margin-bottom, 0.75rem)')) 
                : '0px',
              maxWidth: shouldShowTranslation ? (isToastMode ? '224px' : '260px') : '0px'
            }}
          >
            <div
              className="overflow-hidden flex justify-center items-center min-h-0 w-full text-center"
              style={{ 
                paddingTop: isToastMode 
                  ? 'var(--toast-padding-top)' 
                  : (settings.translationMarginTop || 'var(--translation-margin-top, 0.75rem)') 
              }}
            >
              {isToastMode ? (
                <div
                  className="translation-tooltip text-center"
                  dir="ltr"
                  style={{
                    fontSize: 'var(--tooltip-font-size)',
                    position: 'relative',
                    top: '0',
                    left: '0',
                    transform: 'none',
                    margin: '0 auto',
                    textAlign: 'center',
                    textAlignLast: 'center',
                    width: tooltipStyle.width ? tooltipStyle.width : 'max-content'
                  }}
                >
                  {renderLatinTranslationTokens(wordData.terjemahan, settings)}
                </div>
              ) : (
                <div
                  className="text-center font-sans tracking-normal transition-colors text-foreground/85 dark:text-foreground/80 select-text"
                  dir="ltr"
                  style={{
                    fontSize: 'var(--tooltip-font-size)',
                    lineHeight: settings.translationLineHeight || (appConfig.defaultTextSettings?.translationLineHeight || 1.3),
                    width: tooltipStyle.width ? tooltipStyle.width : 'max-content',
                    maxWidth: '240px',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    margin: '0 auto',
                    textAlign: 'center',
                    textAlignLast: 'center'
                  }}
                >
                  {renderLatinTranslationTokens(wordData.terjemahan, settings)}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Instant Lightweight Mode (Tanpa Animasi CSS - Super Ringan) */
          shouldShowTranslation ? (
            <div
              className="w-full flex justify-center items-center pointer-events-none text-center"
              style={{
                marginTop: isToastMode 
                  ? 'var(--toast-padding-top)' 
                  : (settings.translationMarginTop || 'var(--translation-margin-top, 0.75rem)'),
                marginBottom: isToastMode 
                  ? 'var(--toast-margin-bottom)' 
                  : (settings.translationMarginBottom || 'var(--translation-margin-bottom, 0.75rem)'),
                maxWidth: isToastMode ? '224px' : '260px'
              }}
            >
              {isToastMode ? (
                <div
                  className="translation-tooltip text-center"
                  dir="ltr"
                  style={{
                    fontSize: 'var(--tooltip-font-size)',
                    position: 'relative',
                    top: '0',
                    left: '0',
                    transform: 'none',
                    margin: '0 auto',
                    textAlign: 'center',
                    textAlignLast: 'center',
                    width: tooltipStyle.width ? tooltipStyle.width : 'max-content'
                  }}
                >
                  {renderLatinTranslationTokens(wordData.terjemahan, settings)}
                </div>
              ) : (
                <div
                  className="text-center font-sans tracking-normal text-foreground/85 dark:text-foreground/80 select-text"
                  dir="ltr"
                  style={{
                    fontSize: 'var(--tooltip-font-size)',
                    lineHeight: settings.translationLineHeight || (appConfig.defaultTextSettings?.translationLineHeight || 1.3),
                    width: tooltipStyle.width ? tooltipStyle.width : 'max-content',
                    maxWidth: '240px',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    margin: '0 auto',
                    textAlign: 'center',
                    textAlignLast: 'center'
                  }}
                >
                  {renderLatinTranslationTokens(wordData.terjemahan, settings)}
                </div>
              )}
            </div>
          ) : null
        )
      )}
    </span>
  );
};

export default Word;