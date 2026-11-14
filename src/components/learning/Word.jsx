import React, { useRef, useContext, useState, useLayoutEffect, useMemo } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { appConfig } from '../../config/app-config';
import { convertDigitsToArabic, convertDigitsToLatin, formatArabicNumerals } from '../../lib/utils';

export const normalizeLogatPosition = (rawPos) => {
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
    case 'sup':
    case 'superscript':
    case 'atas':
      return 'sup';
    case 'sub':
    case 'subscript':
    case 'bawah':
      return 'sub';
    default: return p;
  }
};

export const KNOWN_LOGAT_POSITIONS = new Set([
  'top', 'bottom', 'top-right', 'top-left', 'bottom-right', 'bottom-left',
  'top-center', 'bottom-center', 'tr', 'tl', 'br', 'bl', 't', 'b',
  'fawqaha', 'tahtaha', 'hidzaaha', 'samping',
  'sup', 'superscript', 'sub', 'subscript', 'atas', 'bawah'
]);

export const getNgaLogatPositionStyle = (position, settings = {}) => {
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
  const norm = normalizeLogatPosition(position);

  switch (norm) {
    case 'top': return { top: `-${offsetYTop}`, left: '50%', transform: transformX };
    case 'bottom': return { bottom: `-${offsetYBottom}`, left: '50%', transform: transformX };
    case 'top-left': return { top: `-${offsetYTop}`, left: offsetXTopLeft };
    case 'top-right': return { top: `-${offsetYTop}`, right: offsetXTopRight };
    case 'bottom-left': return { bottom: `-${offsetYBottom}`, left: offsetXBottomLeft };
    case 'bottom-right': return { bottom: `-${offsetYBottom}`, right: offsetXBottomRight };
    case 'sup': return { top: `-${offsetYTop}`, right: offsetXTopRight, verticalAlign: 'super' };
    case 'sub': return { bottom: `-${offsetYBottom}`, right: offsetXBottomRight, verticalAlign: 'sub' };
    default: return {};
  }
};

// Mengikat simbol logat mikro ke kata / rumuz terkait dengan SATU Non-Breaking Space (\u00A0):
// 1. Mengunci spasi di dalam kurung siku [...] dengan Non-Breaking Space (\u00A0) agar rumuz multi-kata
//    seperti [ادافون إيني إياله] tidak terbelah di tengah saat line-wrapping kalimat gandul miring
// 2. Memisahkan simbol mikro dengan satu spasi agar huruf Arab tetap berwujud huruf tunggal utuh (misal fa tetap ditulis ف bukan فـ atau ـف)
// 3. Menggunakan Non-Breaking Space (\u00A0) agar simbol menempel erat dengan kata terkait dan TIDAK PERNAH terpisah ke baris baru
// Mendukung [...], {...}, ^...^, ~...~, <sup>...</sup>, <sub>...</sub>
export const attachPegonSymbols = (text) => {
  if (!text) return '';

  // 1. Kunci spasi di dalam kurung siku [...] agar rumuz multi-kata tetap utuh
  let result = text.replace(/\[([^\]]+)\]/g, (match, inner) => {
    return `[${inner.replace(/\s+/g, '\u00A0')}]`;
  });

  // 2. Ikatkan simbol mikro ke kata terkait
  return result.replace(/([^\s\u00A0])\s*(\{[^}]+\}|\^[^\^\s]+?\^|~[^~\s]+?~|<sup[^>]*>[\s\S]*?<\/sup>|<sub[^>]*>[\s\S]*?<\/sub>)/gi, (match, prefix, symbol) => {
    return `${prefix}\u00A0${symbol}`;
  });
};

const parsePegonTokens = (text) => {
  if (!text) return [];

  // Tokenizer pattern: kurung siku [...], kurung kurawal {...}, tag <sup>...</sup>, <sub...>, markdown ^...^ dan ~...~
  const tokenRegex = /(\[[^\]]+\]|\{[^}]+\}|<sup[^>]*>[\s\S]*?<\/sup>|<sub[^>]*>[\s\S]*?<\/sub>|\^[^\^\s]+?\^|~[^~\s]+?~)/gi;
  const rawParts = text.split(tokenRegex);
  const rawTokens = [];

  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    if (part === '' || part === undefined) continue;

    // 1. Tag HTML <sup>...</sup>
    if (/^<sup[^>]*>[\s\S]*?<\/sup>$/i.test(part)) {
      const inner = part.replace(/<sup[^>]*>|<\/sup>/gi, '').trim();
      rawTokens.push({ type: 'sup', content: inner });
      continue;
    }

    // 2. Tag HTML <sub>...</sub>
    if (/^<sub[^>]*>[\s\S]*?<\/sub>$/i.test(part)) {
      const inner = part.replace(/<sub[^>]*>|<\/sub>/gi, '').trim();
      rawTokens.push({ type: 'sub', content: inner });
      continue;
    }

    // 3. Markdown Superscript ^...^ (mendukung ^م^ atau ^{م}^)
    if (/^\^[^\^\s]+?\^$/.test(part)) {
      const inner = part.slice(1, -1).trim().replace(/^\{|\}$/g, '');
      rawTokens.push({ type: 'sup', content: inner });
      continue;
    }

    // 4. Markdown Subscript ~...~ (mendukung ~م~ atau ~{م}~)
    if (/^~[^~\s]+?~$/.test(part)) {
      const inner = part.slice(1, -1).trim().replace(/^\{|\}$/g, '');
      rawTokens.push({ type: 'sub', content: inner });
      continue;
    }

    // 5. Kurung Kurawal Simbol Logat {...} (seperti {م}, {م:sup}, {م:atas}, {م:fawqaha}, {م:sub}, {م:bawah}, dll.)
    if (part.startsWith('{') && part.endsWith('}')) {
      const inner = part.slice(1, -1).trim();
      const items = inner.split(/[,،;؛|]/).map(s => s.trim()).filter(Boolean);
      items.forEach(item => {
        const colonIdx = item.indexOf(':');
        const sym = colonIdx !== -1 ? item.substring(0, colonIdx).trim() : item;
        const pos = colonIdx !== -1 ? item.substring(colonIdx + 1).trim().toLowerCase() : 'sup';
        const isSub = pos === 'sub' || pos === 'subscript' || pos === 'bawah' || pos === 'tahtaha' || pos.startsWith('bottom');
        rawTokens.push({
          type: isSub ? 'sub' : 'sup',
          content: sym
        });
      });
      continue;
    }

    // 6. Kurung Siku Rumuz Pegon [...] (seperti [utawi], [iku])
    if (part.startsWith('[') && part.endsWith(']')) {
      rawTokens.push({ type: 'bracket', content: part });
      continue;
    }

    // 7. Teks Pegon Biasa
    rawTokens.push({ type: 'text', content: part });
  }

  // Grouping kata terkait dengan simbol logat mikro agar:
  // 1. Dipisahkan satu spasi non-breaking (\u00A0) sehingga huruf Arab tetap utuh (misal ف bukan فـ)
  // 2. Menempel rapat dengan kata terkait dalam whiteSpace: nowrap sehingga tidak pernah dipisah garis baru
  const groups = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];

    if (token.type === 'sup' || token.type === 'sub') {
      // Cari elemen kata / bracket sebelumnya (lewati token yang murni spasi jika ada)
      let targetGroup = null;
      let targetIdx = -1;

      for (let j = groups.length - 1; j >= 0; j--) {
        const g = groups[j];
        if (g.type === 'compound-word' || g.type === 'bracket') {
          targetGroup = g;
          targetIdx = j;
          break;
        }
        if (g.type === 'text') {
          if (/\S/.test(g.content)) {
            targetGroup = g;
            targetIdx = j;
            break;
          }
        }
      }

      if (targetGroup) {
        // Hapus token spasi kosong yang mungkin terjepit di antara targetGroup dan simbol ini
        if (targetIdx < groups.length - 1) {
          groups.splice(targetIdx + 1);
        }

        if (targetGroup.type === 'bracket') {
          targetGroup.type = 'compound-word';
          targetGroup.symbols = targetGroup.symbols || [];
          targetGroup.symbols.push(token);
          continue;
        } else if (targetGroup.type === 'compound-word') {
          targetGroup.symbols.push(token);
          continue;
        } else if (targetGroup.type === 'text') {
          const text = targetGroup.content;
          const match = text.match(/^(.*?)(\S+)([\s\u00A0]*)$/);
          if (match) {
            const beforeWord = match[1];
            const targetWord = match[2];
            if (beforeWord) {
              targetGroup.content = beforeWord;
            } else {
              groups.splice(targetIdx, 1);
            }
            groups.push({
              type: 'compound-word',
              isBracket: false,
              wordContent: targetWord,
              symbols: [token]
            });
            continue;
          }
        }
      }

      groups.push({
        type: 'standalone-symbol',
        symbol: token
      });
      continue;
    }

    if (token.type === 'bracket') {
      groups.push({
        type: 'bracket',
        isBracket: true,
        wordContent: token.content,
        symbols: []
      });
    } else {
      groups.push({
        type: 'text',
        content: token.content
      });
    }
  }

  return groups;
};

export const renderPegonFormattedText = (text, settings = {}) => {
  if (!text) return null;
  const hideBrackets = settings.pegonHideBrackets !== undefined ? settings.pegonHideBrackets : true;
  const isBracketBold = settings.pegonBracketBold !== undefined ? settings.pegonBracketBold : true;
  const useBracketColor = settings.pegonBracketUseSymbolColor !== undefined ? settings.pegonBracketUseSymbolColor : true;
  const numeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';

  // Format Superscript / Subscript murni seperti aplikasi Microsoft Word & Google Docs
  const symbolScale = settings.pegonSymbolScale || appConfig.defaultTextSettings?.pegonSymbolScale || 0.72;
  const isSymbolBold = settings.pegonSymbolBold !== undefined ? settings.pegonSymbolBold : (appConfig.defaultTextSettings?.pegonSymbolBold !== false);
  const useSymbolColor = settings.pegonSymbolUseColor !== undefined ? settings.pegonSymbolUseColor : (appConfig.defaultTextSettings?.pegonSymbolUseColor !== false);

  // Pastikan simbol mikro terikat dengan satu spasi non-breaking ke kata terkait
  const processedText = attachPegonSymbols(formatArabicNumerals(text, numeralPreference));
  const groups = parsePegonTokens(processedText);

  return groups.map((item, index) => {
    // 1. Kata terkait bersama simbol-simbol logatnya (TIDAK AKAN DIPISAH GARIS BARU & ADA SPASI NON-BREAKING)
    if (item.type === 'compound-word') {
      const isBracket = item.isBracket;
      const wordText = item.wordContent;
      const rawDisplayWord = isBracket && hideBrackets ? wordText.replace(/^\[|\]$/g, '') : wordText;
      const displayWord = isBracket ? rawDisplayWord.replace(/\u00A0/g, ' ') : rawDisplayWord;

      return (
        <span
          key={index}
          style={{
            display: 'inline',
            whiteSpace: 'nowrap' // Mencegah pemisahan garis baru antara kata dan simbol
          }}
        >
          {/* Teks Kata Terkait */}
          <span
            className={isBracket && useBracketColor ? 'text-primary' : ''}
            style={{
              color: isBracket && useBracketColor ? 'hsl(var(--primary))' : 'currentColor',
              fontWeight: isBracket ? (isBracketBold ? 'bold' : 'normal') : 'inherit'
            }}
          >
            {displayWord}
          </span>

          {/* Simbol Logat Mikro (Dipisahkan satu spasi non-breaking agar huruf Arab tetap utuh ف bukan فـ) */}
          {item.symbols && item.symbols.map((sym, sIdx) => {
            const isSup = sym.type === 'sup';
            const Tag = isSup ? 'sup' : 'sub';

            return (
              <React.Fragment key={sIdx}>
                {/* 1 spasi non-breaking space pemisah agar simbol berdiri utuh */}
                {'\u00A0'}
                <Tag
                  className={useSymbolColor ? 'text-primary' : ''}
                  style={{
                    fontSize: `${symbolScale}em`,
                    fontWeight: isSymbolBold ? 'bold' : 'normal',
                    color: useSymbolColor ? 'hsl(var(--primary))' : 'currentColor',
                    verticalAlign: isSup ? 'super' : 'sub',
                    lineHeight: 0,
                    whiteSpace: 'nowrap',
                    userSelect: 'text'
                  }}
                  title={`Simbol Logat Mikro (${isSup ? 'Superscript' : 'Subscript'}): ${sym.content}`}
                >
                  <bdi>{sym.content}</bdi>
                </Tag>
              </React.Fragment>
            );
          })}
        </span>
      );
    }

    // 2. Rumuz Kurung Siku Tanpa Simbol [...]
    if (item.type === 'bracket') {
      const rawContent = hideBrackets ? item.wordContent.replace(/^\[|\]$/g, '') : item.wordContent;
      // Kembalikan non-breaking space (\u00A0) menjadi spasi normal agar pemotongan baris terjadi di batas kata, bukan di tengah huruf
      const content = rawContent.replace(/\u00A0/g, ' ');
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

    // 3. Simbol Logat Berdiri Sendiri (jika tanpa kata di depannya)
    if (item.type === 'standalone-symbol') {
      const sym = item.symbol;
      const isSup = sym.type === 'sup';
      const Tag = isSup ? 'sup' : 'sub';

      return (
        <Tag
          key={index}
          className={useSymbolColor ? 'text-primary' : ''}
          style={{
            fontSize: `${symbolScale}em`,
            fontWeight: isSymbolBold ? 'bold' : 'normal',
            color: useSymbolColor ? 'hsl(var(--primary))' : 'currentColor',
            verticalAlign: isSup ? 'super' : 'sub',
            lineHeight: 0,
            whiteSpace: 'nowrap',
            userSelect: 'text'
          }}
          title={`Simbol Logat Mikro (${isSup ? 'Superscript' : 'Subscript'}): ${sym.content}`}
        >
          <bdi>{sym.content}</bdi>
        </Tag>
      );
    }

    // 4. Teks Pegon Biasa
    return (
      <span key={index} style={{ color: 'currentColor' }}>
        {item.content}
      </span>
    );
  });
};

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
  // Match [symbol:position] or {symbol:position} or <sup>...</sup> or <sub>...</sub> or ^...^ or ~...~
  const regex = /(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+}|<sup[^>]*>[\s\S]*?<\/sup>|<sub[^>]*>[\s\S]*?<\/sub>|\^[^\^\s]+?\^|~[^~\s]+?~)/gi;
  const rawParts = rawText.split(regex);
  
  const tokens = [];
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    if (!part) continue;

    let symbol = null;
    let position = 'top-right';

    if ((part.startsWith('[') && part.endsWith(']')) || (part.startsWith('{') && part.endsWith('}'))) {
      const inner = part.slice(1, -1);
      const colonIdx = inner.indexOf(':');
      if (colonIdx !== -1) {
        symbol = inner.slice(0, colonIdx).trim();
        position = normalizeLogatPosition(inner.slice(colonIdx + 1).trim());
      }
    } else if (/^<sup[^>]*>[\s\S]*?<\/sup>$/i.test(part)) {
      symbol = part.replace(/<sup[^>]*>|<\/sup>/gi, '').trim();
      position = 'sup';
    } else if (/^<sub[^>]*>[\s\S]*?<\/sub>$/i.test(part)) {
      symbol = part.replace(/<sub[^>]*>|<\/sub>/gi, '').trim();
      position = 'sub';
    } else if (/^\^[^\^\s]+?\^$/.test(part)) {
      symbol = part.slice(1, -1).trim();
      position = 'sup';
    } else if (/^~[^~\s]+?~$/.test(part)) {
      symbol = part.slice(1, -1).trim();
      position = 'sub';
    }

    if (symbol) {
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

export const renderArabicContent = (rawText, isNgaLogatVisible, settings = {}, customLogatOptions = null) => {
  if (!rawText) return null;
  const numeralPreference = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';
  const hasEmbedded = /(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+})/.test(rawText);
  if (!hasEmbedded) {
    return formatArabicNumerals(rawText, numeralPreference);
  }

  const tokens = parseArabicTokensWithSymbols(rawText);
  const logatClass = customLogatOptions?.className || 'text-primary';
  const logatStyle = customLogatOptions?.style || {};

  return (
    <span dir="rtl" style={{ direction: 'rtl', unicodeBidi: 'isolate' }}>
      {tokens.map((token, idx) => {
        if (token.type === 'text') {
          return <span key={idx}>{formatArabicNumerals(token.text, numeralPreference)}</span>;
        }

        if (token.type === 'word-with-symbols') {
          return (
            <span key={idx} className="relative inline-block align-baseline">
              {formatArabicNumerals(token.text, numeralPreference)}
              {isNgaLogatVisible && token.symbols && token.symbols.map((logat, sIdx) => {
                const rawSymbol = String(logat.symbol || '').trim();
                const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
                const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
                const displaySymbol = formatArabicNumerals(cleanSymbol, numeralPreference);
                const isCompact = cleanSymbol.length <= 2;

                return (
                  <span
                    key={sIdx}
                    className={`absolute whitespace-nowrap leading-none z-10 pointer-events-none select-none font-arabic font-bold ${logatClass} ${
                      isBracketed
                        ? 'inline-flex items-center justify-center rounded-full border text-center bg-transparent'
                        : ''
                    }`}
                    style={{
                      fontSize: isBracketed ? `calc(var(--ngalogat-font-size) * 0.85)` : `var(--ngalogat-font-size)`,
                      lineHeight: '1',
                      boxSizing: 'border-box',
                      borderColor: isBracketed ? (customLogatOptions?.borderColor || 'hsl(var(--primary) / 0.5)') : undefined,
                      borderWidth: isBracketed ? '1px' : undefined,
                      borderStyle: isBracketed ? 'solid' : undefined,
                      backgroundColor: isBracketed ? (customLogatOptions?.backgroundColor || 'transparent') : undefined,
                      width: isBracketed && isCompact ? '1.4em' : undefined,
                      height: isBracketed ? '1.4em' : undefined,
                      minWidth: isBracketed ? '1.4em' : undefined,
                      aspectRatio: isBracketed && isCompact ? '1 / 1' : undefined,
                      padding: isBracketed ? (isCompact ? '0' : '0 0.3em') : undefined,
                      ...logatStyle,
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
          );
        }

        if (token.type === 'standalone-symbols') {
          return (
            <span key={idx} className="relative inline-block align-baseline">
              {isNgaLogatVisible && token.symbols && token.symbols.map((logat, sIdx) => {
                const rawSymbol = String(logat.symbol || '').trim();
                const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
                const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
                const displaySymbol = formatArabicNumerals(cleanSymbol, numeralPreference);
                const isCompact = cleanSymbol.length <= 2;

                return (
                  <span
                    key={sIdx}
                    className={`absolute whitespace-nowrap leading-none z-10 pointer-events-none select-none font-arabic font-bold ${logatClass} ${
                      isBracketed
                        ? 'inline-flex items-center justify-center rounded-full border text-center bg-transparent'
                        : ''
                    }`}
                    style={{
                      fontSize: isBracketed ? `calc(var(--ngalogat-font-size) * 0.85)` : `var(--ngalogat-font-size)`,
                      lineHeight: '1',
                      boxSizing: 'border-box',
                      borderColor: isBracketed ? (customLogatOptions?.borderColor || 'hsl(var(--primary) / 0.5)') : undefined,
                      borderWidth: isBracketed ? '1px' : undefined,
                      borderStyle: isBracketed ? 'solid' : undefined,
                      backgroundColor: isBracketed ? (customLogatOptions?.backgroundColor || 'transparent') : undefined,
                      width: isBracketed && isCompact ? '1.4em' : undefined,
                      height: isBracketed ? '1.4em' : undefined,
                      minWidth: isBracketed ? '1.4em' : undefined,
                      aspectRatio: isBracketed && isCompact ? '1 / 1' : undefined,
                      padding: isBracketed ? (isCompact ? '0' : '0 0.3em') : undefined,
                      ...logatStyle,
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
          );
        }

        return null;
      })}
    </span>
  );
};

const renderLatinTranslationTokens = (text, settings = {}) => {
  if (!text) return null;
  const latinSettings = {
    ...settings,
    arabicNumeralPreference: 'latin', // Terjemah Indonesia Latin per kata selalu menggunakan angka latin/barat
    pegonHideBrackets: settings.translationHideBrackets !== undefined ? settings.translationHideBrackets : (appConfig.defaultTextSettings?.translationHideBrackets !== false),
    pegonBracketBold: settings.translationBracketBold !== undefined ? settings.translationBracketBold : (appConfig.defaultTextSettings?.translationBracketBold !== false),
    pegonBracketUseSymbolColor: settings.translationBracketUsePrimaryColor !== undefined ? settings.translationBracketUsePrimaryColor : (appConfig.defaultTextSettings?.translationBracketUsePrimaryColor !== false),
  };
  return renderPegonFormattedText(text, latinSettings);
};

const Word = ({ id, wordData, isHarakatVisible, isTranslationVisible, isNgaLogatVisible, isPegonVisible, onClick, onDoubleClick, settings: propSettings, translationLang: propTranslationLang }) => {
  const { settings: contextSettings } = useContext(AppContext);
  const settings = propSettings ? { ...(contextSettings || {}), ...propSettings } : (contextSettings || {});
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

  const translationLang = propTranslationLang || (propSettings && propSettings.translationLang) || settings.translationLang || 'indonesia';
  const isPegonLang = translationLang.startsWith('pegon_');

  const activePegonText = (() => {
    if (translationLang === 'pegon_id') return wordData.pegon_id || wordData.pegon || '';
    if (translationLang === 'pegon_su') return wordData.pegon_su || '';
    if (translationLang === 'pegon_jv') return wordData.pegon_jv || '';
    return wordData.pegon || '';
  })();

  const hasPegonText = Boolean(activePegonText);
  const allowLatinFallback = settings.pegonFallbackToLatin !== undefined ? settings.pegonFallbackToLatin : true;

  // Logika Eksklusif: Terjemahan Latin dan Terjemahan Pegon tidak boleh aktif bersamaan / bertumpuk
  let shouldShowPegon = false;
  let shouldShowTranslation = false;

  if (isPegonLang) {
    // Mode Pegon aktif:
    if ((isTranslationVisible || isPegonVisible) && hasPegonText) {
      shouldShowPegon = true;
    } else if ((isTranslationVisible || isPegonVisible) && !hasPegonText && allowLatinFallback && Boolean(wordData.terjemahan)) {
      shouldShowTranslation = true;
    }
  } else {
    // Mode Latin (Indonesia): Pegon tidak boleh tampil, hanya Latin yang tampil
    shouldShowPegon = false;
    shouldShowTranslation = Boolean(isTranslationVisible && wordData.terjemahan);
  }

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
      // Pecah berdasarkan whitespace dan bersihkan tanda kurung rumuz agar mengukur kata nyata
      wordData.terjemahan.split(/\s+/).forEach(rawWord => {
        const cleanWord = rawWord.replace(/[\[\]]/g, '').trim();
        if (!cleanWord) return;
        tempMeasurer.textContent = cleanWord;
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

      const pegonNumeralPref = settings.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';
      const bondedPegonText = attachPegonSymbols(formatArabicNumerals(activePegonText, pegonNumeralPref));
      const hideBrackets = settings.pegonHideBrackets !== undefined ? settings.pegonHideBrackets : true;
      const displayableText = (hideBrackets ? bondedPegonText.replace(/\[|\]/g, '') : bondedPegonText)
        .replace(/\{([^}]+)\}/g, (_, inner) => {
          return inner.split(/[,،;؛|]/).map(item => {
            const colonIdx = item.indexOf(':');
            return colonIdx !== -1 ? item.substring(0, colonIdx).trim() : item.trim();
          }).join('\u00A0');
        })
        .replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, '$1')
        .replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, '$1')
        .replace(/\^([^\^\s]+?)\^/g, '$1')
        .replace(/~([^~\s]+?)~/g, '$1');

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
      const originalWords = bondedPegonText.split(' ');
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
      <span ref={wordRef} className="relative z-10" dir="rtl">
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
                    wordBreak: 'normal',
                    overflowWrap: 'break-word',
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
                    wordBreak: 'normal',
                    overflowWrap: 'break-word',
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