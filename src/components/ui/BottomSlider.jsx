import React, { useState, useEffect } from 'react';
import { appConfig } from '../../config/app-config';

const parseLinksInText = (text) => {
  if (!text) return null;

  // Clean double quotes from Excel CSV/JSON imports like href=""http..."" or href="""http..."""
  const cleanedText = text.replace(/href=["'\s]*([^"'>\s]+)["'\s]*/gi, 'href="$1"');

  // Tokenizer regex matching HTML <a> tags, Markdown [label](URL), and plain URLs
  const tokenRegex = /(<a\s+[^>]*href=["']?([^"'>\s]+)["']?[^>]*>(.*?)<\/a>|\[([^\]]+)\]\((https?:\/\/[^\)]+)\)|https?:\/\/[^\s<]+)/gi;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(cleanedText)) !== null) {
    if (match.index > lastIndex) {
      parts.push(cleanedText.substring(lastIndex, match.index));
    }

    const fullMatch = match[0];

    if (fullMatch.toLowerCase().startsWith('<a')) {
      const href = match[2];
      const label = match[3] || href;
      parts.push(
        <a
          key={`html-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline font-semibold hover:opacity-80 transition-opacity inline-flex items-center gap-1 mx-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span>{label}</span>
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      );
    } else if (fullMatch.startsWith('[')) {
      const label = match[4];
      const href = match[5];
      parts.push(
        <a
          key={`md-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline font-semibold hover:opacity-80 transition-opacity inline-flex items-center gap-1 mx-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span>{label}</span>
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      );
    } else {
      const href = fullMatch;
      parts.push(
        <a
          key={`url-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline font-semibold hover:opacity-80 transition-opacity inline-flex items-center gap-1 mx-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span>{href}</span>
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < cleanedText.length) {
    parts.push(cleanedText.substring(lastIndex));
  }

  return parts;
};

const renderKamusContent = (kamusText) => {
  if (!kamusText || !kamusText.trim()) return null;
  const str = kamusText.trim();

  let bodyContent = null;

  // Fitur pemisah hanya menggunakan tanda titik koma (;)
  if (str.includes(';')) {
    const separatorIndex = str.indexOf(';');
    const arabicPart = str.substring(0, separatorIndex).trim();
    const latinPart = str.substring(separatorIndex + 1).trim();

    bodyContent = (
      <>
        {arabicPart && (
          <div className="font-arabic text-2xl text-right text-primary mb-2 leading-relaxed font-bold" dir="rtl">
            {parseLinksInText(arabicPart)}
          </div>
        )}
        {latinPart && (
          <div className="font-sans text-sm text-left text-muted-foreground leading-relaxed" dir="ltr">
            {parseLinksInText(latinPart)}
          </div>
        )}
      </>
    );
  } else {
    const hasLatin = /[a-zA-Z]/.test(str);
    const hasArabic = /[\u0600-\u06FF]/.test(str);

    if (hasLatin) {
      bodyContent = (
        <div className="font-sans text-sm text-left text-muted-foreground leading-relaxed" dir="ltr">
          {parseLinksInText(str)}
        </div>
      );
    } else if (hasArabic) {
      bodyContent = (
        <div className="font-arabic text-2xl text-right text-primary leading-relaxed font-bold" dir="rtl">
          {parseLinksInText(str)}
        </div>
      );
    } else {
      bodyContent = (
        <div className="font-sans text-sm text-left text-muted-foreground leading-relaxed" dir="ltr">
          {parseLinksInText(str)}
        </div>
      );
    }
  }

  return (
    <div className="mt-5 mb-2 font-sans">
      <details className="group bg-primary/5 rounded-2xl overflow-hidden shadow-xs border border-primary/20 hover:border-primary/30 transition-all duration-300">
        <summary
          className="flex items-center justify-between cursor-pointer px-4 py-3 font-semibold text-primary bg-primary/10 hover:bg-primary/15 transition-colors select-none"
          style={{ fontSize: 'var(--accordion-title-size, 16px)' }}
        >
          <span className="flex items-center gap-2">
            <span>📖</span>
            {/* <span>Kamus / Penjelasan Kata</span> */}
          </span>
          <svg className="w-4 h-4 text-primary transform transition-transform duration-200 group-open:-rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div
          className="px-4 py-3.5 border-t border-primary/20 bg-card/60 leading-relaxed"
          style={{ fontSize: 'var(--accordion-content-size, 14px)' }}
        >
          {bodyContent}
        </div>
      </details>
    </div>
  );
};

const BottomSlider = ({ sliderState, onClose }) => {
  const { isOpen, title, content, type } = sliderState || {};
  const [isShowing, setIsShowing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setIsShowing(true), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsShowing(false);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  if (!isOpen) {
    return null;
  }

  const direction = type === 'irab' ? 'rtl' : 'ltr';
  const fontClass = type === 'irab' ? 'font-arabic' : 'font-sans';
  const sizeStyle = type === 'irab' ? { fontSize: 'var(--irab-font-size)' } : {};

  const isReportEnabled = appConfig?.reportIssue?.enabled !== false;

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-[150] flex justify-center items-end transition-opacity duration-300 ease-in-out ${isShowing ? 'opacity-100' : 'opacity-0'}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl ${type === 'irab' ? 'h-auto max-h-[85vh]' : 'h-[85vh] md:h-auto md:max-h-[85vh]'} overflow-y-auto overscroll-contain bg-card text-card-foreground border-t border-border rounded-t-3xl shadow-2xl p-6 transform transition-transform duration-300 ease-in-out flex flex-col ${isShowing ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-border/60">
          {type === 'irab' ? (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleClose}
                  className="text-2xl text-muted-foreground hover:text-foreground leading-none p-1.5 rounded-xl hover:bg-muted transition-colors"
                  title="Tutup"
                >
                  &times;
                </button>
                {sliderState?.onReport && isReportEnabled && (
                  <button
                    onClick={() => {
                      sliderState.onReport(sliderState.wordData || { berharakat: title });
                      handleClose();
                    }}
                    className="text-muted-foreground hover:text-amber-500 p-1.5 rounded-xl hover:bg-amber-500/10 transition-colors flex items-center justify-center"
                    title="Laporkan kesalahan pada penjelasan kata/i'rab ini"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                      <path d="M14.778.085A.5.5 0 0 1 15 .5V8a.5.5 0 0 1-.314.464L14.5 8l.186.464-.003.001-.006.003-.023.009a12 12 0 0 1-.397.15c-.264.095-.631.223-1.047.35-.816.252-1.879.523-2.71.523-.847 0-1.548-.28-2.158-.525l-.028-.01C7.68 8.71 7.14 8.5 6.5 8.5c-.7 0-1.638.23-2.437.477A20 20 0 0 0 3 9.342V15.5a.5.5 0 0 1-1 0V.5a.5.5 0 0 1 1 0v.282c.226-.079.496-.17.79-.26C4.606.272 5.67 0 6.5 0c.84 0 1.524.277 2.121.519l.043.018C9.286.788 9.828 1 10.5 1c.7 0 1.638-.23 2.437-.477a20 20 0 0 0 1.349-.476l.019-.007.004-.002h.001" />
                    </svg>
                  </button>
                )}
              </div>
              <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass} ${type === 'irab' ? 'text-right' : ''} flex-grow`} style={type === 'irab' ? { ...sizeStyle, textAlign: 'right' } : {}}>{title}</h2>
            </>
          ) : (
            <>
              <h2 dir={direction} className={`text-3xl font-bold text-primary ${fontClass}`}>{title}</h2>
              <div className="flex items-center gap-1.5">
                {sliderState?.onReport && isReportEnabled && (
                  <button
                    onClick={() => {
                      sliderState.onReport(sliderState.wordData || { berharakat: title });
                      handleClose();
                    }}
                    className="text-muted-foreground hover:text-amber-500 p-1.5 rounded-xl hover:bg-amber-500/10 transition-colors flex items-center justify-center"
                    title="Laporkan kesalahan pada penjelasan ini"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                      <path d="M14.778.085A.5.5 0 0 1 15 .5V8a.5.5 0 0 1-.314.464L14.5 8l.186.464-.003.001-.006.003-.023.009a12 12 0 0 1-.397.15c-.264.095-.631.223-1.047.35-.816.252-1.879.523-2.71.523-.847 0-1.548-.28-2.158-.525l-.028-.01C7.68 8.71 7.14 8.5 6.5 8.5c-.7 0-1.638.23-2.437.477A20 20 0 0 0 3 9.342V15.5a.5.5 0 0 1-1 0V.5a.5.5 0 0 1 1 0v.282c.226-.079.496-.17.79-.26C4.606.272 5.67 0 6.5 0c.84 0 1.524.277 2.121.519l.043.018C9.286.788 9.828 1 10.5 1c.7 0 1.638-.23 2.437-.477a20 20 0 0 0 1.349-.476l.019-.007.004-.002h.001" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={handleClose}
                  className="text-2xl text-muted-foreground hover:text-foreground leading-none p-1.5 rounded-xl hover:bg-muted transition-colors"
                  title="Tutup"
                >
                  &times;
                </button>
              </div>
            </>
          )}
        </div>
        <div className={`prose dark:prose-invert max-w-none flex-grow ${fontClass}`} style={sizeStyle}>
          {content}
          {type === 'irab' && sliderState?.kamus && renderKamusContent(sliderState.kamus)}
          {type === 'irab' && sliderState?.link && (
            <div className="mt-5 mb-2 font-sans">
              <details className="group bg-primary/5 rounded-2xl overflow-hidden shadow-xs border border-primary/20 hover:border-primary/30 transition-all duration-300">
                <summary
                  className="flex items-center justify-between cursor-pointer px-4 py-3 font-semibold text-primary bg-primary/10 hover:bg-primary/15 transition-colors select-none"
                  style={{ fontSize: 'var(--accordion-title-size, 16px)' }}
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Penjelasan Tambahan
                  </span>
                  <svg className="w-4 h-4 text-primary transform transition-transform duration-200 group-open:-rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <div
                  className="px-4 py-3.5 text-muted-foreground border-t border-primary/20 bg-card/60 leading-relaxed"
                  style={{ fontSize: 'var(--accordion-content-size, 14px)' }}
                  dangerouslySetInnerHTML={{ __html: sliderState.link }}
                />
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BottomSlider;
