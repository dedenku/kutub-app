import React, { useState, useEffect, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import Word from './Word';
import { AppContext } from '../../contexts/AppContext';

const LessonContent = ({ lessonData, setSliderState }) => {
  const { settings, lastReset } = useContext(AppContext);
  const isSimbolLogatMode = settings.isSimbolLogatMode ?? settings.isNgaLogatMode;
  const showAllSimbolLogat = settings.showAllSimbolLogat ?? settings.showAllNgaLogat;

  const [harakatStates, setHarakatStates] = useState({});
  const [translationStates, setTranslationStates] = useState({});
  const [simbolLogatStates, setSimbolLogatStates] = useState({});
  const [currentFocusParagraph, setCurrentFocusParagraph] = useState(0);
  const [activeBookmarkWordId, setActiveBookmarkWordId] = useState(null);

  // Auto-close bookmark popup when clicking outside any word
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.word-container')) {
        setActiveBookmarkWordId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Reset states when lessonData changes or when settings are reset (lastReset change)
  useEffect(() => {
    setHarakatStates({});
    setTranslationStates({});
    setSimbolLogatStates({});
    setCurrentFocusParagraph(0);
  }, [lessonData, lastReset]);

  // Reset individual states when their corresponding mode is toggled.
  useEffect(() => {
    setHarakatStates({});
  }, [settings.isHarakatMode]);

  useEffect(() => {
    setTranslationStates({});
  }, [settings.isTranslationMode]);

  useEffect(() => {
    setSimbolLogatStates({});
  }, [isSimbolLogatMode]);

  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const focusWordId = params.get('focusWord');
    if (focusWordId) {
      const parts = focusWordId.split('-');
      if (parts.length >= 3) {
        const pIndex = parseInt(parts[parts.length - 2]);
        const wIndex = parseInt(parts[parts.length - 1]);
        const wordId = `${pIndex}-${wIndex}`;

        setCurrentFocusParagraph(pIndex);
        setActiveBookmarkWordId(wordId);

        const timer = setTimeout(() => {
          const el = document.getElementById(`word-${focusWordId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.style.backgroundColor = 'rgba(251, 191, 36, 0.4)';
            el.style.borderRadius = '0.25rem';
            el.style.transition = 'background-color 2s ease-in-out';
            setTimeout(() => {
              el.style.backgroundColor = 'transparent';
            }, 5000);
          }
        }, 300);

        return () => clearTimeout(timer);
      }
    } else if (location.state && location.state.targetParagraphIndex !== undefined) {
      const pIndex = location.state.targetParagraphIndex;
      setCurrentFocusParagraph(pIndex);
      const el = document.getElementById(`paragraph-${pIndex}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [location.search, location.state, lessonData]);

  const handleWordClick = (pIndex, wIndex) => {
    const wordId = `${pIndex}-${wIndex}`;
    setCurrentFocusParagraph(pIndex);
    setActiveBookmarkWordId(wordId);

    if (settings.isHarakatMode) {
      setHarakatStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
    }
    if (settings.isTranslationMode) {
      setTranslationStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
    }
    if (isSimbolLogatMode) {
      setSimbolLogatStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
    }
  };

  const handleWordDoubleClick = (wordData) => {
    if (wordData.irab || wordData.kamus || wordData.link) {
      setSliderState({
        isOpen: true,
        title: wordData.berharakat,
        content: wordData.irab ? <p className="text-right" dir="rtl">{wordData.irab}</p> : null,
        type: 'irab',
        link: wordData.link,
        kamus: wordData.kamus
      });
    }
  };

  const renderWord = (wordData, pIndex, wIndex, paragraph) => {
    const wordId = `${pIndex}-${wIndex}`;

    const isHarakatVisible = settings.showAllHarakat || (settings.isHarakatMode && harakatStates[wordId]);
    const isTranslationVisible = settings.showAllTranslations || (settings.isTranslationMode && translationStates[wordId]);
    const isSimbolLogatVisible = showAllSimbolLogat || (isSimbolLogatMode && simbolLogatStates[wordId]);
    const contextSentence = paragraph.map(w => w.berharakat || w.gundul).join(' ');
    const paragraphWordsBerharakat = paragraph.map(w => w.berharakat || w.gundul);
    const paragraphWordsGundul = paragraph.map(w => w.gundul);

    return (
      <React.Fragment key={wIndex}>
        {wordData.isNewLine && <div className="w-full h-0" aria-hidden="true" />}
        <Word
          id={pIndex === 0 && wIndex === 0 ? "tour-first-word" : undefined}
          wordData={wordData}
          wordId={`${lessonData.id}-${pIndex}-${wIndex}`}
          lessonId={lessonData.id}
          lessonTitle={lessonData.title}
          contextSentence={contextSentence}
          paragraphWordsBerharakat={paragraphWordsBerharakat}
          paragraphWordsGundul={paragraphWordsGundul}
          wordIndex={wIndex}
          isHarakatVisible={isHarakatVisible}
          isTranslationVisible={isTranslationVisible}
          isSimbolLogatVisible={isSimbolLogatVisible}
          onClick={() => handleWordClick(pIndex, wIndex)}
          onDoubleClick={() => handleWordDoubleClick(wordData)}
          isFocused={harakatStates[wordId] || translationStates[wordId] || simbolLogatStates[wordId]}
          showBookmarkPopup={activeBookmarkWordId === wordId}
        />
      </React.Fragment>
    );
  };

  const processParagraphItems = (paragraph) => {
    const items = [];
    let currentProse = [];
    let currentStanzas = [];
    let currentShadr = [];
    let currentAjuz = [];
    let currentSection = 'shadr';
    let currentIsDecorated = false;
    let inSyair = false;

    const flushProse = () => {
      if (currentProse.length > 0) {
        items.push({ type: 'prose', words: currentProse });
        currentProse = [];
      }
    };

    const flushStanza = () => {
      if (currentShadr.length > 0 || currentAjuz.length > 0) {
        currentStanzas.push({
          shadr: currentShadr,
          ajuz: currentAjuz,
          isDecorated: currentIsDecorated
        });
        currentShadr = [];
        currentAjuz = [];
        currentSection = 'shadr';
        currentIsDecorated = false;
      }
    };

    const flushSyair = () => {
      flushStanza();
      if (currentStanzas.length > 0) {
        items.push({ type: 'syair', stanzas: currentStanzas });
        currentStanzas = [];
      }
      inSyair = false;
    };

    paragraph.forEach((word, wIndex) => {
      const wordObj = { ...word, _originalIndex: wIndex };

      if (word.isShatrDivider) {
        inSyair = true;
        flushProse();
        currentSection = 'ajuz';
        if (word.isDecoratedShatr) {
          currentIsDecorated = true;
        }
        return;
      }

      if (word.isBaitDivider) {
        inSyair = true;
        flushProse();
        flushStanza();
        return;
      }

      if (word.isSyair) {
        inSyair = true;
        flushProse();
        if (currentSection === 'shadr') {
          currentShadr.push(wordObj);
        } else {
          currentAjuz.push(wordObj);
        }
      } else {
        if (inSyair) {
          flushSyair();
        }
        currentProse.push(wordObj);
      }
    });

    flushProse();
    flushSyair();

    return items;
  };

  return (
    <div id="text-container" className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm border border-white/20 p-6 pt-12 md:p-8 md:pt-16 rounded-xl shadow-lg text-right leading-loose font-arabic select-none" dir="rtl" style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 'var(--arabic-line-height)' }}>
      {lessonData.textData.map((paragraph, pIndex) => {
        const items = processParagraphItems(paragraph);
        return (
          <div key={pIndex} className={`mb-6 transition-opacity duration-300 ${settings.isFocusMode && pIndex !== currentFocusParagraph ? 'paragraph-unfocused' : ''}`}>
            {items.map((item, iIdx) => {
              if (item.type === 'prose') {
                return (
                  <React.Fragment key={iIdx}>
                    {item.words.map(w => renderWord(w, pIndex, w._originalIndex, paragraph))}
                  </React.Fragment>
                );
              } else if (item.type === 'syair') {
                return (
                  <div key={iIdx} className="w-full max-w-4xl mx-auto my-8 md:my-10 px-4 md:px-12 py-2 flex flex-col gap-4 md:gap-6 border-y border-teal-500/10 dark:border-slate-700/40">
                    {item.stanzas.map((stanza, sIdx) => (
                      <div
                        key={sIdx}
                        className="relative w-full grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-12 lg:gap-16 items-baseline border-b border-gray-100 dark:border-slate-700/30 pb-4 last:border-b-0"
                      >
                        {/* Right Column (RTL): Shadr (Paruh Awal) */}
                        <div className="w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2" dir="rtl">
                          {stanza.shadr.map(w => renderWord(w, pIndex, w._originalIndex, paragraph))}
                        </div>

                        {/* Left Column (RTL): 'Ajuz (Paruh Akhir - Di-indent ke kiri pada layar HP/Mobile) */}
                        <div className="w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2 pr-6 md:pr-0 border-r-2 border-teal-500/20 md:border-r-0" dir="rtl">
                          {stanza.ajuz.map(w => renderWord(w, pIndex, w._originalIndex, paragraph))}
                        </div>

                        {/* Central Ornament Badge when |*| is used */}
                        {stanza.isDecorated && (
                          <div
                            className="hidden md:flex absolute left-1/2 top-[1.25em] -translate-x-1/2 -translate-y-1/2 items-center justify-center text-teal-600 dark:text-teal-400 font-bold pointer-events-none z-10 select-none transition-all duration-200"
                            style={{ fontSize: 'calc(var(--arabic-font-size) * 0.5)' }}
                          >
                            ❖
                          </div>

                        )}
                      </div>
                    ))}
                  </div>
                );
              }
              return null;
            })}
          </div>
        );
      })}
    </div>
  );
};
export default LessonContent;