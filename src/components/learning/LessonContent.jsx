import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import FullTranslation from './FullTranslation';
import React, { useState, useEffect, useContext, useMemo, useRef, useCallback, useLayoutEffect, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Word from './Word';
import { appConfig } from '../../config/app-config';
import { AppContext } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { canUseFlashcardForBook } from '../../utils/flashcardAccess';
import { buildFlashcardId, buildFlashcardPointer } from '../../utils/flashcardService';
import { getChapterSlug, matchChapter } from '../../utils/chapterHierarchy';
import { formatArabicNumerals } from '../../lib/utils';
import { BookOpen, ChevronDown, Crown, Lock, X } from 'lucide-react';
const MdxRenderer = React.lazy(() => import('../common/MdxRenderer'));

// Komponen yang mendeteksi baris visual secara dinamis menggunakan ResizeObserver
// dan menggambar garis hairline di antara setiap baris visual (bukan per isNewLine editorial)
const ProseParagraphBlock = React.memo(function ProseParagraphBlock({
  words,
  blockKey,
  pIndex,
  renderWord,
  showDivider,
  dividerThickness,
  dividerColorKey,
  rowGap,
}) {
  const containerRef = useRef(null);
  const [hairlinePositions, setHairlinePositions] = useState([]);

  const borderColor = useMemo(() => {
    if (dividerColorKey === 'primary') return 'hsl(var(--primary) / 0.55)';
    if (dividerColorKey === 'foreground') return 'hsl(var(--foreground) / 0.25)';
    return 'hsl(var(--border))';
  }, [dividerColorKey]);

  // Dapatkan batas visual SEBENARNYA dari sebuah elemen,
  // termasuk semua turunan (simbol logat, harakat, dll.) yang position:absolute
  // sehingga menonjol keluar dari kotak layout elemen itu sendiri.
  const getTrueRect = useCallback((el) => {
    let minTop = Infinity, maxBottom = -Infinity;
    const walk = (node) => {
      if (node.getAttribute && node.getAttribute('data-flashcard-popup') === 'true') return;
      const r = node.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        minTop = Math.min(minTop, r.top);
        maxBottom = Math.max(maxBottom, r.bottom);
      }
      for (const child of node.children) walk(child);
    };
    walk(el);
    return {
      top: minTop === Infinity ? el.getBoundingClientRect().top : minTop,
      bottom: maxBottom === -Infinity ? el.getBoundingClientRect().bottom : maxBottom,
    };
  }, []);

  const measureLines = useCallback(() => {
    const container = containerRef.current;
    if (!container || !showDivider) {
      setHairlinePositions([]);
      return;
    }

    const containerRect = container.getBoundingClientRect();

    // Dapatkan semua elemen kata di dalam container
    const children = Array.from(container.querySelectorAll('.group')).filter(
      (el) =>
        el.getAttribute('data-hairline') !== 'true' &&
        el.getAttribute('data-is-newline') !== 'true'
    );
    if (children.length < 1) {
      setHairlinePositions([]);
      return;
    }

    // Kelompokkan kata berdasarkan posisi top KOTAK KATA (stabil untuk grouping),
    // toleransi ±4px untuk menoleransi perbedaan sub-pixel antar kata satu baris.
    const TOLERANCE = 4;
    const lines = [];
    let currentLine = [];
    let currentTop = null;

    for (const el of children) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const top = rect.top;
      if (currentTop === null || Math.abs(top - currentTop) > TOLERANCE) {
        if (currentLine.length > 0) lines.push(currentLine);
        currentLine = [el];
        currentTop = top;
      } else {
        currentLine.push(el);
      }
    }
    if (currentLine.length > 0) lines.push(currentLine);
    if (lines.length < 1) {
      setHairlinePositions([]);
      return;
    }

    // Hitung posisi hairline menggunakan batas visual SEBENARNYA (termasuk simbol logat)
    const positions = [];
    let prevOffset = 12;

    for (let i = 0; i < lines.length; i++) {
      const lineEls = lines[i];
      // Bottom paling bawah baris ini — termasuk simbol yang menonjol ke bawah atau terjemahan
      const trueBottom = Math.max(...lineEls.map((el) => getTrueRect(el).bottom));

      if (i < lines.length - 1) {
        // Top paling atas baris berikutnya — termasuk simbol logat yang menonjol ke atas
        const nextLineEls = lines[i + 1];
        const trueTopNext = Math.min(...nextLineEls.map((el) => getTrueRect(el).top));

        let yPos;
        // Jika sela bersih positif (trueTopNext > trueBottom), tempatkan tepat di tengah sela
        if (trueTopNext > trueBottom) {
          yPos = ((trueBottom + trueTopNext) / 2) - containerRect.top;
        } else {
          // Fallback aman jika sela sempit
          yPos = (trueBottom + 6) - containerRect.top;
        }
        prevOffset = Math.max(8, (yPos + containerRect.top) - trueBottom);
        positions.push(yPos);
      } else {
        // Baris terakhir: berikan ruang nafas yang seragam di bawah baris terakhir
        // Mengikuti jarak dari baris sebelumnya agar konsisten dan tidak menempel huruf/harakat
        positions.push((trueBottom + prevOffset) - containerRect.top);
      }
    }

    setHairlinePositions(positions);
  }, [showDivider, getTrueRect]);

  useLayoutEffect(() => {
    measureLines();
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(measureLines);
    ro.observe(container);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measureLines, blockKey, showDivider, rowGap]);

  // Kelompokkan kata menjadi baris-baris editorial berdasarkan tanda isNewLine
  const editorialLines = useMemo(() => {
    const lines = [];
    let currentLine = [];
    words.forEach((w) => {
      currentLine.push(w);
      if (w.isNewLine) {
        lines.push(currentLine);
        currentLine = [];
      }
    });
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
    return lines;
  }, [words]);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex flex-col"
      dir="rtl"
    >
      {editorialLines.map((lineWords, lineIdx) => (
        <div
          key={`line-${lineIdx}`}
          className="w-full flex flex-wrap"
          dir="rtl"
          style={{
            rowGap: rowGap,
            marginBottom: lineIdx < editorialLines.length - 1 ? rowGap : undefined,
          }}
        >
          {lineWords.map((w, wIdxInLine) => renderWord(w, pIndex, w._originalIndex, lineWords[wIdxInLine + 1]))}
        </div>
      ))}

      {/* Hairline dividers — posisi absolut berdasarkan pengukuran layout nyata */}
      {showDivider && hairlinePositions.map((y, i) => (
        <div
          key={`hl-${i}`}
          data-hairline="true"
          style={{
            position: 'absolute',
            top: `${y}px`,
            left: 0,
            right: 0,
            height: 0,
            borderTopStyle: 'solid',
            borderTopWidth: dividerThickness || '1px',
            borderTopColor: borderColor,
            pointerEvents: 'none',
          }}
        />
      ))}
    </div>
  );
});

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
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, addFlashcard, removeFlashcard, isWordInFlashcards } = useContext(AppContext);
  const { user, isAdmin, isPro, userPurchases, signInWithGoogle } = useAuth();
  const isNgaLogatMode = Boolean(settings.isNgaLogatMode);
  const showAllNgaLogat = Boolean(settings.showAllNgaLogat);
  const isPegonMode = Boolean(settings.isPegonMode);
  const showAllPegon = Boolean(settings.showAllPegon);
  const isFlashcardPopupEnabled = settings.enableFlashcardPopup !== false;
  const [harakatStates, setHarakatStates] = useState({});
  const [translationStates, setTranslationStates] = useState({});
  const [ngaLogatStates, setNgaLogatStates] = useState({});
  const [pegonStates, setPegonStates] = useState({});
  const [activeFlashcardWordId, setActiveFlashcardWordId] = useState(null);
  const [flashcardPaywallOpen, setFlashcardPaywallOpen] = useState(false);
  const [isMdxExpanded, setIsMdxExpanded] = useState(false);

  const activeBookSlug = bookData?.slug || lessonData?.bookSlug || '';
  const activeChapterSlug = getChapterSlug(lessonData) || lessonData?.chapterSlug || '';
  const canUseFlashcard = canUseFlashcardForBook(activeBookSlug, { user, isAdmin, isPro, userPurchases });

  // Tutup pop-up ikon flashcard saat klik di luar area kata
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.word-container')) {
        setActiveFlashcardWordId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Tutup pop-up ikon flashcard jika pengaturan dimatikan oleh user
  useEffect(() => {
    if (!isFlashcardPopupEnabled) {
      setActiveFlashcardWordId(null);
    }
  }, [isFlashcardPopupEnabled]);

  // Clear focus states when lesson changes
  useEffect(() => {
    setHarakatStates({});
    setTranslationStates({});
    setNgaLogatStates({});
    setPegonStates({});
    setActiveFlashcardWordId(null);
  }, [lessonData?.id, lessonData?._path, lessonData?.title]);

  // Deep-link ?focusWord=pIndex-wIndex dari Flashcard "Lihat Konteks"
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const focusWord = params.get('focusWord');
    const babQuery = params.get('bab');
    if (!focusWord || !activeChapterSlug) return;
    if (babQuery && !matchChapter(lessonData, babQuery)) return;

    const timer = setTimeout(() => {
      const selector = `[data-word-id="word-${activeChapterSlug}-${focusWord}"]`;
      const el = document.querySelector(selector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.backgroundColor = 'rgba(251, 191, 36, 0.4)';
        el.style.borderRadius = '0.35rem';
        el.style.transition = 'background-color 1.5s ease-in-out';
        setTimeout(() => {
          el.style.backgroundColor = 'transparent';
        }, 4000);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [location.search, activeChapterSlug, lessonData]);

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
    const rawText = (wordData?.berharakat || wordData?.gundul || '').trim();
    const isPunctuationOrSymbol = /^[s.,;:!?؟؛،«»()[\]{}—\-_/\\*❖⁕|]+$/.test(rawText) || rawText === '[SYAIR]' || rawText === '[/SYAIR]' || wordData?.isNewLine || wordData?.isShatrDivider || wordData?.isBaitDivider || wordData?.isTitle;

    if (!isPunctuationOrSymbol && isFlashcardPopupEnabled) {
      setActiveFlashcardWordId(wordId);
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

    // Hanya buka bottom slider jika fitur irab aktif, kata memiliki penjelasan i'rab dan bukan tanda baca / pemisah
    const isIrabEnabled = bookData?.features?.irab !== false;
    if (!hasModeToggle && wordData && isIrabEnabled) {
      const hasIrab = Boolean(wordData.irab && wordData.irab.trim());

      if (!isPunctuationOrSymbol && hasIrab) {
        handleWordDoubleClick(wordData, pIndex, wIndex);
      }
    }
  };

  const handleToggleFlashcard = (pIndex, wIndex) => {
    if (!canUseFlashcard) {
      setFlashcardPaywallOpen(true);
      return;
    }
    if (!activeBookSlug || !activeChapterSlug) return;
    const cardId = buildFlashcardId(activeBookSlug, activeChapterSlug, pIndex, wIndex);
    if (isWordInFlashcards(cardId)) {
      removeFlashcard(cardId);
    } else {
      addFlashcard(buildFlashcardPointer({
        bookSlug: activeBookSlug,
        chapterSlug: activeChapterSlug,
        pIndex,
        wIndex,
      }));
    }
  };

  const handleWordDoubleClick = (wordData, pIndex, wIndex) => {
    if (!wordData) return;
    const isIrabEnabled = bookData?.features?.irab !== false;
    if (!isIrabEnabled) return;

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
      bookData: bookData,
      bookFeatures: bookData?.features || null,
      bookTitle: bookData?.title || 'Kitab',
      bookSlug: activeBookSlug,
      chapterTitle: lessonData?.title || '',
      chapterArabic: lessonData?.titleArabic || '',
      chapterId: lessonData?.id || (lessonData?.title ? 'chapter-' + lessonData.title.toLowerCase().replace(/[^a-z0-9]/g, '-') : ''),
      chapterSlug: activeChapterSlug,
      pIndex,
      wIndex,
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

  const renderSingleWord = (wordData, pIndex, wIndex, nextWord) => {
    const wordId = `${pIndex}-${wIndex}`;

    if (wordData.isTasykilBreak || (typeof wordData.gundul === 'string' && wordData.gundul.startsWith('[TASYKIL_BREAK')) || (typeof wordData.berharakat === 'string' && wordData.berharakat.startsWith('[TASYKIL_BREAK'))) {
      return null;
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
            <span className="text-sm font-sans text-muted-foreground mt-2 font-medium">{formatArabicNumerals(wordData.terjemahan, 'latin')}</span>
          )}
        </div>
      );
    }

    const isHarakatVisible = settings.showAllHarakat || (settings.isHarakatMode && harakatStates[wordId]);
    const isTranslationVisible = settings.showAllTranslations || (settings.isTranslationMode && translationStates[wordId]);
    const isNgaLogatVisible = showAllNgaLogat || (isNgaLogatMode && ngaLogatStates[wordId]);
    const isPegonVisible = showAllPegon || (isPegonMode && pegonStates[wordId]);

    const isNextPunctuation = /[.،؟:!()"«»]/.test(nextWord?.gundul || '') && (nextWord?.gundul || '').length < 3;
    const nextHasPegon = nextWord !== undefined
      ? Boolean(nextWord && !isNextPunctuation && (nextWord.pegon || nextWord.terjemahan))
      : true;

    const flashcardId = activeBookSlug && activeChapterSlug
      ? buildFlashcardId(activeBookSlug, activeChapterSlug, pIndex, wIndex)
      : '';
    const isInFlashcard = flashcardId ? isWordInFlashcards(flashcardId) : false;

    return (
      <Word
        key={wIndex}
        id={isTargetTutorialChapter && firstReadableWordKey === wordId ? "tour-first-word" : undefined}
        dataWordId={`word-${activeChapterSlug || 'ch'}-${pIndex}-${wIndex}`}
        wordData={wordData}
        isHarakatVisible={isHarakatVisible}
        isTranslationVisible={isTranslationVisible}
        isNgaLogatVisible={isNgaLogatVisible}
        isPegonVisible={isPegonVisible}
        nextHasPegon={nextHasPegon}
        onClick={() => handleWordClick(pIndex, wIndex, wordData)}
        onDoubleClick={() => handleWordDoubleClick(wordData, pIndex, wIndex)}
        showFlashcardPopup={isFlashcardPopupEnabled && activeFlashcardWordId === wordId}
        isInFlashcard={isInFlashcard}
        canUseFlashcard={canUseFlashcard}
        onToggleFlashcard={() => handleToggleFlashcard(pIndex, wIndex)}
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
            <Suspense fallback={<div className="py-4 text-center text-xs text-muted-foreground animate-pulse">Memuat format artikel...</div>}>
              <MdxRenderer Component={lessonData.MdxComponent} />
            </Suspense>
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

                // Jarak antar-baris (line-height) teks Arab:
                // lineHeight default 2.5 (skala multiplier). Di flexbox, jarak sela antar-baris diatur oleh rowGap.
                // Rumus rowGap: (lineHeight - 1.0) × 1.25 × (arabicSize / 1.35) dalam rem.
                // Jarak antar-baris ini konstan dan tidak berubah apakah garis pembatas aktif maupun non-aktif.
                const baseLineHeight = Number(settings.lineHeight !== undefined ? settings.lineHeight : 2.5);
                const baseArabicSize = Number(settings.arabicSize !== undefined ? settings.arabicSize : 1.35);
                const baseLineGapRem = Math.max(0.4, (baseLineHeight - 1.0) * 1.25 * (baseArabicSize / 1.35));
                const rowGap = `${baseLineGapRem}rem`;

                // Jarak antar-paragraf (paragraph-spacing):
                // Mengikuti settings.paragraphSpacing dari admin (default 2.25rem di app-config.js)
                const paragraphMarginRem = Number(settings.paragraphSpacing !== undefined ? settings.paragraphSpacing : 2.25) * (baseArabicSize / 1.35);

                return (
                  <div
                    key={pIndex}
                    className={`transition-all duration-300 paragraph-container ${isUnfocused ? 'paragraph-unfocused' : ''}`}
                    style={{
                      // Jarak antar paragraf independen dari settings/admin (default 2.25rem)
                      marginBottom: `${paragraphMarginRem}rem`,
                    }}
                  >
                    {items.map((item, iIdx) => {
                      if (item.type === 'prose') {
                        const blockKey = `${lessonData.id || lessonData.title}-${pIndex}-${iIdx}`;
                        return (
                          <ProseParagraphBlock
                            key={iIdx}
                            blockKey={blockKey}
                            words={item.words}
                            pIndex={pIndex}
                            renderWord={renderSingleWord}
                            showDivider={Boolean(settings.showRowDivider)}
                            dividerThickness={settings.rowDividerThickness || '1px'}
                            dividerColorKey={settings.rowDividerColor || 'border'}
                            rowGap={rowGap}
                          />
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
                                className={`relative w-full grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10 lg:gap-14 items-baseline border-b border-border/50 pb-3.5 ${settings.showRowDivider ? 'mb-3.5' : 'last:border-b-0 last:pb-0'}`}
                              >
                                {/* Right Column (RTL): Shadr (Paruh Awal Bait) */}
                                <div className="w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2" dir="rtl">
                                  {stanza.shadr.map((w, wIdx) => renderSingleWord(w, pIndex, w._originalIndex, stanza.shadr[wIdx + 1]))}
                                </div>

                                {/* Left Column (RTL): 'Ajuz (Paruh Akhir Bait - Menjorok ke kiri di HP) */}
                                <div className={`w-full font-arabic flex flex-wrap justify-between items-baseline gap-x-2 gap-y-2 md:pr-0 ${showMobileBorder ? 'pr-4 border-r-2 border-primary/30 md:border-r-0' : ''}`} dir="rtl">
                                  {stanza.ajuz.map((w, wIdx) => renderSingleWord(w, pIndex, w._originalIndex, stanza.ajuz[wIdx + 1]))}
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
                      <Suspense fallback={<div className="py-4 text-center text-xs text-muted-foreground animate-pulse">Memuat format artikel...</div>}>
                        <MdxRenderer Component={lessonData.MdxComponent} />
                      </Suspense>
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
                <Suspense fallback={<div className="py-4 text-center text-xs text-muted-foreground animate-pulse">Memuat format artikel...</div>}>
                  <MdxRenderer Component={lessonData.MdxComponent} />
                </Suspense>
              ) : (
                <FullTranslation text={lessonData.rawMdxContent || lessonData.content_mdx} isVisible={true} variant="embedded" />
              )}
            </div>
          )}
        </div>
      )}
      {/* Modal Eksklusif Flashcard VIP / Sewa Kitab */}
      {flashcardPaywallOpen && (
        <div
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in"
          onClick={() => setFlashcardPaywallOpen(false)}
        >
          <div
            className="bg-card text-card-foreground border border-border rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFlashcardPaywallOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 mx-auto flex items-center justify-center">
              {user ? <Crown className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-foreground">
                Flashcard Eksklusif VIP & Sewa Kitab
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {user
                  ? `Fitur simpan & muroja'ah flashcard pada kitab "${bookData?.title || activeBookSlug}" khusus untuk pelanggan VIP atau penyewa/pembeli kitab ini.`
                  : 'Masuk akun Google terlebih dahulu, lalu aktifkan paket VIP atau sewa/beli kitab ini untuk menggunakan fitur Flashcard.'}
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardPaywallOpen(false);
                    signInWithGoogle();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors"
                >
                  Masuk dengan Google
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFlashcardPaywallOpen(false);
                  navigate('/katalog');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
              >
                Lihat Paket VIP & Sewa Kitab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonContent;
