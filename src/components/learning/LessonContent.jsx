import React, { useState, useEffect, useLayoutEffect, useRef, useContext } from 'react';
import Word from './Word';
import { AppContext } from '../../contexts/AppContext';
import MdxRenderer from '../common/MdxRenderer';
import { ChevronDown, BookOpen } from 'lucide-react';

const LessonContent = ({ lessonData, setSliderState, globalFocusId, setGlobalFocusId, fullTranslationContent }) => {
  const { settings, lastReset } = useContext(AppContext);
  const { isNgaLogatMode, showAllNgaLogat, isPegonMode, showAllPegon } = settings; // Destructure new settings

  const [harakatStates, setHarakatStates] = useState({});
  const [translationStates, setTranslationStates] = useState({});
  const [ngaLogatStates, setNgaLogatStates] = useState({}); // New state
  const [pegonStates, setPegonStates] = useState({}); // State for pegon
  const [isMdxExpanded, setIsMdxExpanded] = useState(false);

  // Reset states when lessonData changes or when settings are reset (lastReset change)
  useEffect(() => {
    setHarakatStates({});
    setTranslationStates({});
    setNgaLogatStates({}); // Add this
    setPegonStates({}); // Add this
    setIsMdxExpanded(false);
  }, [lessonData, lastReset]);

  // Reset individual states when their corresponding mode is toggled.
  useEffect(() => {
    setHarakatStates({});
  }, [settings.isHarakatMode]);

  useEffect(() => {
    setTranslationStates({});
  }, [settings.isTranslationMode]);

  useEffect(() => {
    setNgaLogatStates({}); // New useEffect
  }, [isNgaLogatMode]);

  useEffect(() => {
    setPegonStates({}); // Reset pegon mode
  }, [isPegonMode]);

  // Logika Pemeliharaan Scroll (Scroll Anchoring) saat global toggle diaktifkan
  const topParagraphRef = useRef(null);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const paragraphs = document.querySelectorAll('.paragraph-container');
          if (paragraphs.length === 0) return;

          let closest = paragraphs[0];
          let minDistance = Infinity;

          for (let i = 0; i < paragraphs.length; i++) {
            const rect = paragraphs[i].getBoundingClientRect();
            // Temukan paragraf yang paling mendominasi layar atas
            let distance;
            if (rect.top <= 0 && rect.bottom >= 0) {
              distance = 0; // Paragraf sedang memakan viewport
            } else {
              distance = Math.abs(rect.top);
            }

            if (distance < minDistance) {
              minDistance = distance;
              closest = paragraphs[i];
            }
          }
          topParagraphRef.current = { element: closest, scrollOffset: closest.getBoundingClientRect().top };
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    setTimeout(handleScroll, 300); // Initial check after render

    return () => window.removeEventListener('scroll', handleScroll);
  }, [lessonData]);

  const prevToggles = useRef({
    trans: settings.showAllTranslations,
    pegon: settings.showAllPegon,
    ngalogat: settings.showAllNgaLogat
  });

  useLayoutEffect(() => {
    const togglesChanged =
      prevToggles.current.trans !== settings.showAllTranslations ||
      prevToggles.current.pegon !== settings.showAllPegon ||
      prevToggles.current.ngalogat !== settings.showAllNgaLogat;

    if (togglesChanged) {
      // Matikan transisi CSS dengan drastis agar DOM langsung meloncat ke bentuk akhirnya tanpa animasi lambat
      document.body.classList.add('no-global-transitions');

      if (topParagraphRef.current && topParagraphRef.current.element) {
        const targetElement = topParagraphRef.current.element;
        const targetOffset = topParagraphRef.current.scrollOffset;

        // Elemen-elemen di atas sudah memuai secara instan (karena no-global-transitions),
        // mari ukur posisi target kita yang sekarang terdorong ke bawah
        const currentRect = targetElement.getBoundingClientRect();
        const difference = currentRect.top - targetOffset;

        if (Math.abs(difference) > 0) {
          // Tarik layarnya ke bawah sejumlah daya dorong pemuaian tersebut!
          window.scrollBy({ top: difference, left: 0, behavior: 'instant' });
        }
      }

      // Hidupkan lagi transisi animasinya di antrean render selanjutnya
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.classList.remove('no-global-transitions');
        });
      });
    }

    prevToggles.current = {
      trans: settings.showAllTranslations,
      pegon: settings.showAllPegon,
      ngalogat: settings.showAllNgaLogat
    };
  }, [settings.showAllTranslations, settings.showAllPegon, settings.showAllNgaLogat]);

  const handleWordClick = (pIndex, wIndex, wordData) => {
    const wordId = `${pIndex}-${wIndex}`;

    if (setGlobalFocusId) {
      setGlobalFocusId(`${lessonData.id || lessonData.title}-${pIndex}`);
    }

    let hasModeToggle = false;
    if (settings.isHarakatMode) {
      setHarakatStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
      hasModeToggle = true;
    }
    if (settings.isTranslationMode) {
      setTranslationStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
      hasModeToggle = true;
    }
    if (isNgaLogatMode) {
      setNgaLogatStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
      hasModeToggle = true;
    }
    if (isPegonMode) {
      setPegonStates(prev => ({ ...prev, [wordId]: !prev[wordId] }));
      hasModeToggle = true;
    }

    // Jika dalam mode baca biasa (tidak ada toggle interaktif kata yang aktif),
    // klik pada kata yang memiliki data irab atau kamus akan langsung membuka modal/slider:
    if (!hasModeToggle && wordData && (wordData.irab || wordData.kamus)) {
      setSliderState({
        isOpen: true,
        title: wordData.berharakat || wordData.gundul,
        content: wordData.irab ? <p className="text-right" dir="rtl">{wordData.irab}</p> : null,
        type: 'irab',
        kamus: wordData.kamus,
        terjemahan: wordData.terjemahan
      });
    }
  };

  const handleWordDoubleClick = (wordData) => {
    if (wordData && (wordData.irab || wordData.kamus)) {
      setSliderState({
        isOpen: true,
        title: wordData.berharakat || wordData.gundul,
        content: wordData.irab ? <p className="text-right" dir="rtl">{wordData.irab}</p> : null,
        type: 'irab',
        kamus: wordData.kamus,
        terjemahan: wordData.terjemahan
      });
    }
  };

  const isStandaloneMdx = lessonData.MdxComponent && !lessonData.textData;

  return (
    <div className="flex flex-col w-full">
      {lessonData.textData && (
        <div id="text-container" className="text-right leading-loose font-arabic select-none" dir="rtl" style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 'var(--arabic-line-height)' }}>
          {lessonData.textData.map((paragraph, pIndex) => {
            const paragraphId = `${lessonData.id || lessonData.title}-${pIndex}`;
            const isUnfocused = settings.isFocusMode && globalFocusId && globalFocusId !== paragraphId;

            return (
              <div key={pIndex} className={`mb-6 transition-opacity duration-300 paragraph-container ${isUnfocused ? 'paragraph-unfocused' : ''}`}>
                {paragraph.map((wordData, wIndex) => {
                  const wordId = `${pIndex}-${wIndex}`;

                  if (wordData.isNewLine) {
                    return <span key={wIndex} className="block w-full h-3 md:h-5"></span>;
                  }

                  if (wordData.isTitle) {
                    const isHarakatVisible = settings.showAllHarakat || (settings.isHarakatMode && harakatStates[wordId]);
                    const isTranslationVisible = settings.showAllTranslations || (settings.isTranslationMode && translationStates[wordId]);
                    
                    return (
                      <div 
                        key={wIndex} 
                        className={`w-full text-center my-8 ${wordData.isDecoratedTitle ? 'py-6 relative flex flex-col justify-center items-center' : 'flex flex-col justify-center items-center'} ${settings.isHarakatMode || settings.isTranslationMode ? 'cursor-pointer' : ''}`}
                        onClick={() => handleWordClick(pIndex, wIndex, wordData)}
                      >
                         {wordData.isDecoratedTitle && (
                           <>
                             <div className="absolute left-[10%] right-[10%] md:left-[25%] md:right-[25%] top-0 border-t-2 border-primary/20"></div>
                             <div className="absolute left-[10%] right-[10%] md:left-[25%] md:right-[25%] bottom-0 border-b-2 border-primary/20"></div>
                           </>
                         )}
                         <div className="flex items-center gap-4 justify-center">
                            {wordData.isDecoratedTitle && <span className="text-primary/30 text-xs md:text-sm">◆◆◆</span>}
                            <span className="text-3xl md:text-4xl font-bold text-primary px-4 font-arabic transition-all duration-300" style={{ lineHeight: '1.5' }}>
                              {isHarakatVisible ? wordData.berharakat : wordData.gundul}
                            </span>
                            {wordData.isDecoratedTitle && <span className="text-primary/30 text-xs md:text-sm">◆◆◆</span>}
                         </div>
                         {isTranslationVisible && wordData.terjemahan && (
                            <span className="text-sm font-sans text-muted-foreground mt-2 font-medium">{wordData.terjemahan}</span>
                         )}
                      </div>
                    );
                  }

                  const isHarakatVisible = settings.showAllHarakat || (settings.isHarakatMode && harakatStates[wordId]);
                  const isTranslationVisible = settings.showAllTranslations || (settings.isTranslationMode && translationStates[wordId]);
                  const isNgaLogatVisible = showAllNgaLogat || (isNgaLogatMode && ngaLogatStates[wordId]); // New calculation
                  const isPegonVisible = showAllPegon || (isPegonMode && pegonStates[wordId]); // Pegon calculation

                  return (
                    <Word
                      key={wIndex}
                      id={pIndex === 0 && wIndex === 0 ? "tour-first-word" : undefined}
                      wordData={wordData}
                      isHarakatVisible={isHarakatVisible}
                      isTranslationVisible={isTranslationVisible}
                      isNgaLogatVisible={isNgaLogatVisible} // New prop
                      isPegonVisible={isPegonVisible} // Pegon prop
                      onClick={() => handleWordClick(pIndex, wIndex, wordData)}
                      onDoubleClick={() => handleWordDoubleClick(wordData)}
                    />
                  );
                })}
              </div>
            )
          })}
        </div>
      )}
      
      {fullTranslationContent}

      {lessonData.MdxComponent && (
        <div className={`transition-all duration-300 mb-8 ${!isStandaloneMdx ? 'mt-8 border border-border rounded-xl bg-muted/30 overflow-hidden' : ''}`}>
          {!isStandaloneMdx ? (
            <div className="flex flex-col">
              <button 
                onClick={() => setIsMdxExpanded(!isMdxExpanded)}
                className="flex items-center justify-between w-full p-4 text-left font-bold bg-muted/50 hover:bg-muted transition-colors group"
                style={{ fontSize: 'var(--accordion-title-size, 14px)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:bg-primary/20 transition-colors">
                    <BookOpen size={18} />
                  </div>
                  <span>Penjelasan Tambahan</span>
                </div>
                <ChevronDown 
                  className={`text-muted-foreground transition-transform duration-300 ${isMdxExpanded ? 'rotate-180' : ''}`} 
                  size={20} 
                />
              </button>
              
              <div 
                className={`grid transition-all duration-300 ease-in-out ${isMdxExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="overflow-hidden">
                  <div className="p-5 border-t border-border" style={{ fontSize: 'var(--accordion-content-size, 14px)' }}>
                    <MdxRenderer Component={lessonData.MdxComponent} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <MdxRenderer Component={lessonData.MdxComponent} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default LessonContent;