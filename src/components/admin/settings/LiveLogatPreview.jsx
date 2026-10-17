import React, { useState } from 'react';
import { Eye, ZoomIn, ZoomOut, RotateCcw, Palette, BookOpen } from 'lucide-react';

const SAMPLE_TEXTS = {
  jawa: {
    label: 'Jawa Pegon',
    words: [
      {
        arabic: 'الْحَمْدُ',
        logat: [{ symbol: 'م', position: 'top-right' }],
        pegon: '[utawi] sekabehane puji {م:top-right}',
        latin: '[adapun] segala puji'
      },
      {
        arabic: 'لِلّٰهِ',
        logat: [{ symbol: 'ج', position: 'bottom-left' }],
        pegon: '[iku tetep] kagungane Gusti Allah {ج:bottom-left}',
        latin: '[adalah milik] Allah'
      },
      {
        arabic: 'رَبِّ',
        logat: [{ symbol: 'ن', position: 'top' }],
        pegon: 'kang [ngopeni] {ن:top}',
        latin: 'yang [memelihara]'
      },
      {
        arabic: 'الْعَالَمِينَ',
        logat: [{ symbol: 'م', position: 'bottom' }],
        pegon: 'sekabehane alam {م:bottom}',
        latin: 'semesta alam'
      }
    ]
  },
  sunda: {
    label: 'Sunda Pegon',
    words: [
      {
        arabic: 'الْحَمْدُ',
        logat: [{ symbol: 'م', position: 'top-right' }],
        pegon: '[ari] sakur puji {م:top-right}',
        latin: '[adapun] segala puji'
      },
      {
        arabic: 'لِلّٰهِ',
        logat: [{ symbol: 'ج', position: 'bottom-left' }],
        pegon: '[eta tetep] kagungan Allah {ج:bottom-left}',
        latin: '[adalah milik] Allah'
      },
      {
        arabic: 'رَبِّ',
        logat: [{ symbol: 'ن', position: 'top' }],
        pegon: 'anu [ngurus] {ن:top}',
        latin: 'yang [memelihara]'
      },
      {
        arabic: 'الْعَالَمِينَ',
        logat: [{ symbol: 'م', position: 'bottom' }],
        pegon: 'sadaya alam {م:bottom}',
        latin: 'seluruh alam'
      }
    ]
  },
  indonesia: {
    label: 'Indonesia',
    words: [
      {
        arabic: 'الْحَمْدُ',
        logat: [{ symbol: 'م', position: 'top-right' }],
        pegon: '[bermula] segala puji {م:top-right}',
        latin: '[adapun] segala puji'
      },
      {
        arabic: 'لِلّٰهِ',
        logat: [{ symbol: 'ج', position: 'bottom-left' }],
        pegon: '[adalah tetap] kepunyaan Allah {ج:bottom-left}',
        latin: '[tetap milik] Allah'
      },
      {
        arabic: 'رَبِّ',
        logat: [{ symbol: 'ن', position: 'top' }],
        pegon: 'tuhan yang [memelihara] {ن:top}',
        latin: 'pemelihara'
      },
      {
        arabic: 'الْعَالَمِينَ',
        logat: [{ symbol: 'م', position: 'bottom' }],
        pegon: 'sekalian alam {م:bottom}',
        latin: 'semesta alam'
      }
    ]
  }
};

export const LiveLogatPreview = ({ config }) => {
  const [lang, setLang] = useState('jawa');
  const [zoom, setZoom] = useState(1);
  const [paperTheme, setPaperTheme] = useState('classic'); // 'classic', 'dark', 'light'
  const [showPegon, setShowPegon] = useState(true);
  const [showFloating, setShowFloating] = useState(true);
  const [showLatin, setShowLatin] = useState(false);

  const textSettings = config?.defaultTextSettings || {};

  // Floating Logat Offsets
  const floatingOffsetYTop = textSettings.simbolLogatOffsetYTop || '1.3em';
  const floatingOffsetYBottom = textSettings.simbolLogatOffsetYBottom || '0.55em';
  const floatingOffsetXTopRight = textSettings.simbolLogatOffsetXTopRight || '-0.5em';
  const floatingOffsetXTopLeft = textSettings.simbolLogatOffsetXTopLeft || '-0.5em';
  const floatingOffsetXBottomRight = textSettings.simbolLogatOffsetXBottomRight || '0em';
  const floatingOffsetXBottomLeft = textSettings.simbolLogatOffsetXBottomLeft || '0em';
  const floatingScale = textSettings.simbolLogatSizeScale !== undefined ? textSettings.simbolLogatSizeScale : 0.6;

  // Micro Pegon Logat Offsets
  const pegonOffsetYTop = textSettings.pegonSymbolOffsetYTop || '1.3em';
  const pegonOffsetYBottom = textSettings.pegonSymbolOffsetYBottom || '0.55em';
  const pegonOffsetXTopRight = textSettings.pegonSymbolOffsetXTopRight || '-0.5em';
  const pegonOffsetXTopLeft = textSettings.pegonSymbolOffsetXTopLeft || '-0.5em';
  const pegonOffsetXBottomRight = textSettings.pegonSymbolOffsetXBottomRight || '0em';
  const pegonOffsetXBottomLeft = textSettings.pegonSymbolOffsetXBottomLeft || '0em';
  const pegonSymbolScale = textSettings.pegonSymbolScale !== undefined ? textSettings.pegonSymbolScale : 0.65;
  const pegonSymbolBold = textSettings.pegonSymbolBold !== false;
  const pegonSymbolColor = textSettings.pegonSymbolUseColor !== false;

  // Typography
  const arabicSize = textSettings.arabicSize || 1.35;
  const lineHeight = textSettings.lineHeight || 2.5;
  const wordSpacing = textSettings.wordSpacing || 0.25;
  const arabicFontFamily = textSettings.arabicFontFamily || '"Noto Naskh Arabic", serif';

  const pegonSize = textSettings.pegonSize || 0.9;
  const pegonAngle = textSettings.pegonAngle !== undefined ? textSettings.pegonAngle : -35;
  const pegonLineHeight = textSettings.pegonLineHeight || 1.25;
  const pegonMaxWrapWidth = textSettings.pegonMaxWrapWidth || 70;
  const pegonBracketBold = textSettings.pegonBracketBold !== false;
  const pegonHideBrackets = textSettings.pegonHideBrackets !== false;

  const currentSample = SAMPLE_TEXTS[lang] || SAMPLE_TEXTS.jawa;

  // Helper untuk posisi simbol floating
  const getFloatingStyle = (position) => {
    switch (position) {
      case 'top':
        return { top: `-${floatingOffsetYTop}`, left: '50%', transform: 'translateX(-50%)' };
      case 'top-right':
        return { top: `-${floatingOffsetYTop}`, right: floatingOffsetXTopRight };
      case 'top-left':
        return { top: `-${floatingOffsetYTop}`, left: floatingOffsetXTopLeft };
      case 'bottom':
        return { bottom: `-${floatingOffsetYBottom}`, left: '50%', transform: 'translateX(-50%)' };
      case 'bottom-right':
        return { bottom: `-${floatingOffsetYBottom}`, right: floatingOffsetXBottomRight };
      case 'bottom-left':
        return { bottom: `-${floatingOffsetYBottom}`, left: floatingOffsetXBottomLeft };
      default:
        return { top: `-${floatingOffsetYTop}`, right: floatingOffsetXTopRight };
    }
  };

  // Helper untuk posisi mikro simbol pegon
  const getMicroStyle = (position) => {
    switch (position) {
      case 'top':
        return { top: `-${pegonOffsetYTop}`, left: '50%', transform: 'translateX(-50%)' };
      case 'top-right':
        return { top: `-${pegonOffsetYTop}`, right: pegonOffsetXTopRight };
      case 'top-left':
        return { top: `-${pegonOffsetYTop}`, left: pegonOffsetXTopLeft };
      case 'bottom':
        return { bottom: `-${pegonOffsetYBottom}`, left: '50%', transform: 'translateX(-50%)' };
      case 'bottom-right':
        return { bottom: `-${pegonOffsetYBottom}`, right: pegonOffsetXBottomRight };
      case 'bottom-left':
        return { bottom: `-${pegonOffsetYBottom}`, left: pegonOffsetXBottomLeft };
      default:
        return { top: `-${pegonOffsetYTop}`, right: pegonOffsetXTopRight };
    }
  };

  // Render teks Pegon dengan bracket [...] dan micro symbol {...}
  const renderPegonText = (rawPegon) => {
    // Format simpel: misal "[utawi] sekabehane puji {م:top-right}"
    const parts = rawPegon.split(/(\[[^\]]+\]|\{[^}]+\})/g).filter(Boolean);
    let activeSymbol = null;

    // Temukan simbol mikro jika ada
    parts.forEach(p => {
      if (p.startsWith('{') && p.endsWith('}')) {
        const inner = p.slice(1, -1);
        const [sym, pos] = inner.split(':');
        activeSymbol = { symbol: sym || inner, position: pos || 'top-right' };
      }
    });

    return (
      <span className="relative inline-block" style={{ direction: 'rtl' }}>
        {parts.map((p, idx) => {
          if (p.startsWith('{') && p.endsWith('}')) {
            return null; // dirender terpisah mengapung
          }
          if (p.startsWith('[') && p.endsWith(']')) {
            const inner = p.slice(1, -1);
            return (
              <span
                key={idx}
                className={pegonBracketBold ? 'font-bold' : 'font-normal'}
                style={{ color: 'var(--primary, #059669)' }}
              >
                {pegonHideBrackets ? inner : p}
              </span>
            );
          }
          return <span key={idx}>{p}</span>;
        })}

        {activeSymbol && (
          <span
            style={{
              position: 'absolute',
              ...getMicroStyle(activeSymbol.position),
              fontSize: `${pegonSymbolScale}em`,
              fontWeight: pegonSymbolBold ? 'bold' : 'normal',
              color: pegonSymbolColor ? 'var(--primary, #059669)' : 'inherit',
              lineHeight: 1,
              pointerEvents: 'none',
              zIndex: 3
            }}
          >
            {activeSymbol.symbol}
          </span>
        )}
      </span>
    );
  };

  // Background style
  const paperStyles = {
    classic: 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200/60 dark:border-amber-900/40 text-stone-900 dark:text-stone-100',
    light: 'bg-white border-border text-slate-900',
    dark: 'bg-stone-950 border-stone-800 text-stone-100'
  };

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-xs flex flex-col gap-4">
      {/* Header Kanvas & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-primary/10 text-primary">
            <Eye size={18} />
          </div>
          <div>
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <span>Kanvas Pratinjau Langsung (Live WYSIWYG)</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold">
                Real-Time
              </span>
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Setiap pergeseran slider akan langsung tercermin secara instan di kanvas ini.
            </p>
          </div>
        </div>

        {/* Kontrol Bahasa & Zoom */}
        <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-2xl">
          {Object.entries(SAMPLE_TEXTS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLang(key)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-xl transition ${
                lang === key
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar Layer & Tampilan */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-muted-foreground">Layer:</span>
          <button
            type="button"
            onClick={() => setShowFloating(!showFloating)}
            className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition ${
              showFloating
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showFloating ? '✓ Simbol Mengapung' : '✕ Simbol Mengapung'}
          </button>
          <button
            type="button"
            onClick={() => setShowPegon(!showPegon)}
            className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition ${
              showPegon
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showPegon ? '✓ Makna Pegon' : '✕ Makna Pegon'}
          </button>
          <button
            type="button"
            onClick={() => setShowLatin(!showLatin)}
            className={`px-2 py-0.5 rounded-lg border text-[11px] font-semibold transition ${
              showLatin
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showLatin ? '✓ Latin' : '✕ Latin'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="flex items-center gap-1 bg-muted/40 rounded-xl px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setZoom(z => Math.max(0.8, +(z - 0.1).toFixed(1)))}
              className="p-1 hover:text-primary transition"
              title="Perkecil Kanvas"
            >
              <ZoomOut size={13} />
            </button>
            <span className="text-[10px] font-mono font-bold w-10 text-center text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(z => Math.min(1.4, +(z + 0.1).toFixed(1)))}
              className="p-1 hover:text-primary transition"
              title="Perbesar Kanvas"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          {/* Theme canvas */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPaperTheme('classic')}
              className={`w-5 h-5 rounded-full border bg-amber-100 ${paperTheme === 'classic' ? 'ring-2 ring-primary ring-offset-1' : ''}`}
              title="Kertas Kuning Klasik"
            />
            <button
              type="button"
              onClick={() => setPaperTheme('light')}
              className={`w-5 h-5 rounded-full border bg-white ${paperTheme === 'light' ? 'ring-2 ring-primary ring-offset-1' : ''}`}
              title="Kertas Putih"
            />
            <button
              type="button"
              onClick={() => setPaperTheme('dark')}
              className={`w-5 h-5 rounded-full border bg-stone-900 ${paperTheme === 'dark' ? 'ring-2 ring-primary ring-offset-1' : ''}`}
              title="Mode Gelap"
            />
          </div>
        </div>
      </div>

      {/* Area Kanvas Teks Kitab */}
      <div 
        className={`relative overflow-x-auto p-8 rounded-2xl border transition-all duration-150 min-h-[260px] flex items-center justify-center ${paperStyles[paperTheme]}`}
      >
        <div 
          className="w-full flex flex-wrap items-baseline justify-center gap-x-8 gap-y-12 select-none"
          dir="rtl"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            fontFamily: arabicFontFamily,
            fontSize: `${arabicSize}rem`,
            lineHeight: lineHeight
          }}
        >
          {currentSample.words.map((w, idx) => (
            <div 
              key={idx} 
              className="relative inline-flex flex-col items-center group cursor-default"
              style={{ margin: `0 ${wordSpacing}rem` }}
            >
              {/* Floating Logat (Nga-Logat Kitab) */}
              {showFloating && w.logat?.map((sym, sIdx) => (
                <span
                  key={sIdx}
                  style={{
                    position: 'absolute',
                    ...getFloatingStyle(sym.position),
                    fontSize: `${floatingScale}em`,
                    color: 'var(--primary, #059669)',
                    fontWeight: 'bold',
                    lineHeight: 1,
                    pointerEvents: 'none',
                    zIndex: 2
                  }}
                >
                  {sym.symbol}
                </span>
              ))}

              {/* Teks Arab Utama */}
              <span className="relative z-1 font-arabic transition-colors">
                {w.arabic}
              </span>

              {/* Makna Gandul Pegon Miring */}
              {showPegon && (
                <div
                  className="absolute top-full left-0 right-0 flex justify-center pointer-events-none"
                  style={{
                    marginTop: '-0.25rem',
                    transform: `rotate(${pegonAngle}deg)`,
                    transformOrigin: 'top right'
                  }}
                >
                  <div
                    className="font-arabic transition-all"
                    style={{
                      fontSize: `${pegonSize}rem`,
                      lineHeight: pegonLineHeight,
                      maxWidth: `${pegonMaxWrapWidth}px`,
                      whiteSpace: 'normal',
                      textAlign: 'right'
                    }}
                  >
                    {renderPegonText(w.pegon)}
                  </div>
                </div>
              )}

              {/* Terjemahan Latin Opsional */}
              {showLatin && (
                <div 
                  className="mt-6 text-[10px] font-sans font-medium text-muted-foreground whitespace-nowrap"
                  dir="ltr"
                >
                  {w.latin}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Info Ringkasan Koordinat Aktif */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-mono text-muted-foreground">
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Float Y Atas</span>
          <span className="font-bold text-foreground">{floatingOffsetYTop}</span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Float Y Bawah</span>
          <span className="font-bold text-foreground">{floatingOffsetYBottom}</span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Micro Pegon Y</span>
          <span className="font-bold text-foreground">{pegonOffsetYTop} / {pegonOffsetYBottom}</span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Rotasi Pegon</span>
          <span className="font-bold text-foreground">{pegonAngle}°</span>
        </div>
      </div>
    </div>
  );
};
export default LiveLogatPreview;
