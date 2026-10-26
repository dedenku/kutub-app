import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import FullTranslation from './FullTranslation';
import React, { useState, useEffect, useContext, useMemo } from 'react';
import Word from './Word';
import { appConfig } from '../../config/app-config';
import { AppContext } from '../../contexts/AppContext';
import { formatArabicNumerals } from '../../lib/utils';
import { BookOpen, ChevronDown } from 'lucide-react';
import MdxRenderer from '../common/MdxRenderer';

const LessonContent = ({ 
  lessonData, 
  bookData,
  setSliderState, 
  fullTranslationContent, 
  globalFocusId, 
  setGlobalFocusId,
  showFullTranslation = false,
  isTutorialTarget = false
}) => {
  const { settings } = useContext(AppContext);
  const isNgaLogatMode = Boolean(settings.isNgaLogatMode);
  const showAllNgaLogat = Boolean(settings.showAllNgaLogat);
  const isPegonMode = Boolean(settings.isPegonMode);
  const showAllPegon = Boolean(settings.showAllPegon);
  const [harakatStates, setHarakatStates] = useState({});
  const [translationStates, setTranslationStates] = useState({});
  const [ngaLogatStates, setNgaLogatStates] = useState({});
  const [pegonStates, setPegonStates] = useState({});
  const [isMdxExpanded, setIsMdxExpanded] = useState(false);

  // Clear focus states when lesson changes
  useEffect(() => {
    setHarakatStates({});
    setTranslationStates({});
    setNgaLogatStates({});
    setPegonStates({});
  }, [lessonData?.id, lessonData?._path, lessonData?.title]);

  // Auto-Reset cerdas: Bersihkan status klik kata individual saat switch 'Tampilkan Semua' atau 'Mode Interaktif' diubah/dimatikan
  useEffect(() => {
    setHarakatStates({});
  }, [settings.showAllHarakat, settings.isHarakatMode]);

  useEffect(() => {
    setTranslationStates({});
  }, [settings.showAllTranslations, settings.isTranslationMode, settings.translationLang]);

  useEffect(() => {
    setNgaLogatStates({});
  }, [settings.showAllNgaLogat, settings.isNgaLogatMode]);

  useEffect(() => {
    setPegonStates({});
  }, [settings.showAllPegon, settings.isPegonMode]);

    const handleWordClick = (pIndex, wIndex, wordData) => {
    const wordId = `${pIndex}-${wIndex}`;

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

        // Hanya buka bottom slider jika kata memiliki penjelasan i'rab dan bukan tanda baca / pemisah
    if (!hasModeToggle && wordData) {
      const rawText = (wordData.berharakat || wordData.gundul || '').trim();
      const isPunctuationOrSymbol = /^[s.,;:!?؟؛،«»()[\]{}—\-_/\\*❖⁕|]+$/.test(rawText) || rawText === '[SYAIR]' || rawText === '[/SYAIR]' || wordData.isNewLine || wordData.isShatrDivider || wordData.isBaitDivider;
      const hasIrab = Boolean(wordData.irab && wordData.irab.trim());
      
      if (!isPunctuationOrSymbol && hasIrab) {
        handleWordDoubleClick(wordData);
      }
    }
  };

  const handleWordDoubleClick = (wordData) => {
    if (!wordData) return;
    const rawText = (wordData.berharakat || wordData.gundul || '').trim();
    const isPunctuationOrSymbol = /^[s.,;:!?؟؛،«»()[\]{}—\-_/\\*❖⁕|]+$/.test(rawText) || rawText === '[SYAIR]' || rawText === '[/SYAIR]' || wordData.isNewLine || wordData.isShatrDivider || wordData.isBaitDivider;
    const hasIrab = Boolean(wordData.irab && wordData.irab.trim());

    // Jangan buka bottom slider jika tidak memiliki penjelasan i'rab atau merupakan tanda baca / token
    if (isPunctuationOrSymbol || !hasIrab) {
      return;
    }

    const irabContent = <p className="text-right" dir="rtl">{wordData.irab}</p>;

    setSliderState({
      isOpen: true,
      title: wordData.berharakat || wordData.gundul || '',
      content: irabContent,
      type: 'irab',
      kamus: wordData.kamus,
      terjemahan: wordData.terjemahan,
      wordData: wordData,
      bookTitle: bookData?.title || 'Kitab',
      bookSlug: bookData?.slug || '',
      chapterTitle: lessonData?.title || '',
      chapterArabic: lessonData?.titleArabic || '',
      chapterId: lessonData?.id || (lessonData?.title ? 'chapter-' + lessonData.title.toLowerCase().replace(/[^a-z0-9]/g, '-') : '')
    });
  };

  // Pemrosesan teks paragraf menjadi prosa & kelompok syair
    const processParagraphItems = (paragraph) => {
    if (!paragraph || !Array.isArray(paragraph)) return [];

    const items = [];
    let currentProse = [];
    let currentStanzas = [];
    let currentShadr = [];
    let currentAjuz = [];
    let currentSection = 'shadr'; // 'shadr' | 'ajuz'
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
      const gundul = (word.gundul || '').trim();
      const berharakat = (word.berharakat || '').trim();
      const rawArab = (berharakat || gundul).trim();

      // 1. Penanda Awal Syair [SYAIR]
      const isAwalSyair = Boolean(word.isSyairStart || gundul === '[SYAIR]' || berharakat === '[SYAIR]');
      if (isAwalSyair) {
        flushProse();
        inSyair = true;
        currentSection = 'shadr';
        return;
      }

      // 2. Penanda Akhir Syair [/SYAIR]
      const isAkhirSyair = Boolean(word.isSyairEnd || gundul === '[/SYAIR]' || berharakat === '[/SYAIR]' || gundul === '[SYAIR/]' || berharakat === '[SYAIR/]');
      if (isAkhirSyair) {
        flushSyair();
        inSyair = false;
        return;
      }

      // 3. Shatr Divider (Pemisah Tengah Bait: Shadr ke 'Ajuz)
      const isShatr = Boolean(word.isShatrDivider || word.isHemistichBreak || gundul === '||' || berharakat === '||' || gundul === '|*|' || berharakat === '|*|' || gundul === '❖' || berharakat === '❖' || gundul === '⁕' || berharakat === '⁕');
      if (isShatr) {
        // Jika belum masuk blok syair atau Shadr masih kosong tapi ada kata di currentProse, jadikan kata-kata tersebut sebagai Shadr!
        if (!inSyair || currentShadr.length === 0) {
          if (currentProse.length > 0) {
            currentShadr = [...currentProse];
            currentProse = [];
          }
        }
        inSyair = true;
        currentSection = 'ajuz';
        if (word.isDecoratedShatr || gundul === '|*|' || berharakat === '|*|' || gundul === '❖' || berharakat === '❖' || gundul === '⁕' || berharakat === '⁕') {
          currentIsDecorated = true;
        }
        return;
      }

      // 4. Bayt Divider (Pemisah Akhir Bait: Bait 1 selesai, lanjut Shadr Bait 2)
      const isBayt = Boolean(word.isBaitDivider || word.isBaytBreak || gundul === '||||' || berharakat === '||||');
      if (isBayt) {
        inSyair = true;
        flushStanza();
        currentSection = 'shadr';
        return;
      }

      // 5. Kata Konten
      if (inSyair || word.isSyair) {
        if (currentSection === 'shadr') {
          currentShadr.push(wordObj);
        } else {
          currentAjuz.push(wordObj);
        }
      } else {
        currentProse.push(wordObj);
      }
    });

    flushProse();
    flushSyair();

    return items;
  };

  const renderSingleWord = (wordData, pIndex, wIndex) => {
    const wordId = `${pIndex}-${wIndex}`;

    if (wordData.isTasykilBreak || (typeof wordData.gundul === 'string' && wordData.gundul.startsWith('[TASYKIL_BREAK')) || (typeof wordData.berharakat === 'string' && wordData.berharakat.startsWith('[TASYKIL_BREAK'))) {
      return null;
    }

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
                {formatArabicNumerals((isHarakatVisible ? wordData.berharakat : wordData.gundul)?.replace(/(\[[^\]:]+:[^\]]+\]|\{[^}:]+:[^}]+})/g, ''), settings?.arabicNumeralPreference || 'arabic')}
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
    const isNgaLogatVisible = showAllNgaLogat || (isNgaLogatMode && ngaLogatStates[wordId]);
    const isPegonVisible = showAllPegon || (isPegonMode && pegonStates[wordId]);

    return (
      <Word
        key={wIndex}
        id={isTargetTutorialChapter && firstReadableWordKey === wordId ? "tour-first-word" : undefined}
        wordData={wordData}
        isHarakatVisible={isHarakatVisible}
        isTranslationVisible={isTranslationVisible}
        isNgaLogatVisible={isNgaLogatVisible}
        isPegonVisible={isPegonVisible}
        onClick={() => handleWordClick(pIndex, wIndex, wordData)}
        onDoubleClick={() => handleWordDoubleClick(wordData)}
      />
    );
  };

      // Cari kata bacaan pertama non-judul untuk target tutorial
  const isTargetTutorialChapter = Boolean(
    isTutorialTarget ||
    (lessonData?._filename && lessonData._filename === (appConfig.tutorial?.chapterFile || '1-mukadimah.json')) ||
    (lessonData?._path && lessonData._path.includes(appConfig.tutorial?.chapterFile || '1-mukadimah.json'))
  );

  const firstReadableWordKey = useMemo(() => {
    if (!lessonData?.textData) return null;
    for (let pIdx = 0; pIdx < lessonData.textData.length; pIdx++) {
      const p = lessonData.textData[pIdx];
      for (let wIdx = 0; wIdx < p.length; wIdx++) {
        const w = p[wIdx];
        if (!w.isTitle && !w.isNewLine && !w.isShatrDivider && !w.isBaitDivider) {
          return `${pIdx}-${wIdx}`;
        }
      }
    }
    return null;
  }, [lessonData]);

  const syairConfig = appConfig.syair || {};
  const ornamentSymbol = syairConfig.ornament || '❖';
  const showOrnament = syairConfig.showOrnament !== false;
  const ornamentScale = syairConfig.ornamentScale || 0.65;
  const showMobileBorder = syairConfig.showMobileLeftBorder !== false;
  const isStandaloneMdx = Boolean(
    lessonData.isArticle || 
    lessonData.chapterType === 'article' || 
    lessonData.chapter_type === 'article' ||
    lessonData.chapterType === 'mdx' || 
    lessonData.chapter_type === 'mdx' ||
    (lessonData.MdxComponent && (!lessonData.textData || lessonData.textData.length === 0)) ||
    ((lessonData.rawMdxContent || lessonData.content_mdx) && (!lessonData.textData || lessonData.textData.length === 0 || (Array.isArray(lessonData.textData) && lessonData.textData.length === 1 && (!lessonData.textData[0] || lessonData.textData[0].length === 0))))
  );

  if (isStandaloneMdx) {
    const rawMdx = lessonData.rawMdxContent || lessonData.content_mdx || '';
    return (
      <div className="flex flex-col w-full max-w-4xl mx-auto py-2">
        <div className="prose dark:prose-invert max-w-none text-base sm:text-lg leading-relaxed space-y-4">
          {lessonData.MdxComponent ? (
            <MdxRenderer Component={lessonData.MdxComponent} />
          ) : (
            <FullTranslation text={rawMdx} isVisible={true} variant="embedded" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full">
      {/* Tampilan Mode Buku Terjemah (Hanya teks terjemahan jika mode aktif & tersedia) */}
      {showFullTranslation && lessonData.fullTranslation ? (
        <div className="w-full my-2 animate-in fade-in duration-300">
          <FullTranslation text={lessonData.fullTranslation} isVisible={true} isBookMode={true} />
        </div>
      ) : (
        <>
          {showFullTranslation && !lessonData.fullTranslation && lessonData.textData && (
            <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between">
              <span>ℹ️ Terjemahan lengkap untuk bab ini belum tersedia. Menampilkan naskah Arab.</span>
            </div>
          )}

          {lessonData.textData && (
            <div id="text-container" className="text-right leading-loose font-arabic select-none" dir="rtl" style={{ fontSize: 'var(--arabic-font-size)', lineHeight: 'var(--arabic-line-height)' }}>
              {lessonData.textData.map((paragraph, pIndex) => {
                const paragraphId = `${lessonData.id || lessonData.title}-${pIndex}`;
                const isUnfocused = settings.isFocusMode && globalFocusId && globalFocusId !== paragraphId;
                const items = processParagraphItems(paragraph);

                return (
                  <div key={pIndex} className={`mb-6 transition-all duration-300 paragraph-container text-justify [text-align-last:right] ${isUnfocused ? 'paragraph-unfocused' : ''} ${settings.showRowDivider ? 'border-b border-border/40 pb-5 last:border-b-0 last:pb-0' : ''}`}>
                    {items.map((item, iIdx) => {
                      if (item.type === 'prose') {
                        return (
                          <React.Fragment key={iIdx}>
                            {item.words.map((w) => renderSingleWord(w, pIndex, w._originalIndex))}
                          </React.Fragment>
                        );
                      } else if (item.type === 'syair') {
                        return (
                          <div 
                            key={iIdx} 
                            className="w-full max-w-4xl mx-auto my-6 md:my-8 px-4 sm:px-6 md:px-10 py-4 flex flex-col gap-4 md:gap-5 rounded-2xl bg-primary/[0.03] dark:bg-primary/[0.06] border border-primary/20 shadow-xs"
                          >
                            {item.stanzas.map((stanza, sIdx) => (
                              <div
                                key={sIdx}
                                className="relative w-full grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10 lg:gap-14 items-baseline border-b border-border/50 pb-3.5 last:border-b-0 last:pb-0"
                              >
                                {/* Right Column (RTL): Shadr (Paruh Awal Bait) */}
                                <div className="w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2" dir="rtl">
                                  {stanza.shadr.map((w) => renderSingleWord(w, pIndex, w._originalIndex))}
                                </div>

                                {/* Left Column (RTL): 'Ajuz (Paruh Akhir Bait - Menjorok ke kiri di HP) */}
                                <div className={`w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2 md:pr-0 ${showMobileBorder ? 'pr-4 border-r-2 border-primary/30 md:border-r-0' : ''}`} dir="rtl">
                                  {stanza.ajuz.map((w) => renderSingleWord(w, pIndex, w._originalIndex))}
                                </div>

                                {/* Ornamen Pemisah Tengah di Desktop (Hanya jika menggunakan |*| / isDecoratedShatr) */}
                                {showOrnament && stanza.isDecorated && (
                                  <div
                                    className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-primary/70 dark:text-primary/80 font-bold pointer-events-none select-none transition-all duration-200"
                                    style={{ fontSize: `calc(var(--arabic-font-size) * ${ornamentScale})` }}
                                  >
                                    {ornamentSymbol}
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
          )}
        </>
      )}

            {/* Rendering Konten MDX / Markdown (Baik Komponen Statis maupun rawMdxContent dari Supabase) */}
      {(lessonData.MdxComponent || lessonData.rawMdxContent || lessonData.content_mdx) && (
        <div className={`transition-all duration-300 mb-8 ${!isStandaloneMdx ? 'mt-8 border border-border rounded-2xl bg-muted/30 overflow-hidden' : ''}`}>
          {!isStandaloneMdx ? (
            <div className="flex flex-col">
              <button 
                onClick={() => setIsMdxExpanded(!isMdxExpanded)}
                className="flex items-center justify-between w-full p-4 text-left font-bold bg-muted/50 hover:bg-muted transition-colors group cursor-pointer"
                style={{ fontSize: 'var(--accordion-title-size, 14px)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-xl text-primary group-hover:bg-primary/20 transition-colors">
                    <BookOpen size={18} />
                  </div>
                  <span>Penjelasan Tambahan / Syarah</span>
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
                  <div className="p-5 border-t border-border space-y-3" style={{ fontSize: 'var(--accordion-content-size, 14px)' }}>
                    {lessonData.MdxComponent ? (
                      <MdxRenderer Component={lessonData.MdxComponent} />
                    ) : (
                      <FullTranslation text={lessonData.rawMdxContent || lessonData.content_mdx} isVisible={true} variant="embedded" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              {lessonData.MdxComponent ? (
                <MdxRenderer Component={lessonData.MdxComponent} />
              ) : (
                <FullTranslation text={lessonData.rawMdxContent || lessonData.content_mdx} isVisible={true} variant="embedded" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LessonContent;
