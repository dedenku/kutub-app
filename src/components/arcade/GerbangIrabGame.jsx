import React, { useState, useEffect, useMemo, useRef, useContext, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  BookmarkPlus,
  BookmarkCheck,
  Sparkles,
  LogOut,
  Heart,
  Flame,
  Trophy,
  FastForward,
} from 'lucide-react';
import { AppContext } from '../../contexts/AppContext';
import { buildFlashcardId, buildFlashcardPointer } from '../../utils/flashcardService';
import { recordQuizAnswers } from '../../utils/quizHistory';
import {
  GERBANG_LEVELS,
  getAvailableGerbangLevels,
  pickGerbangQuestion,
  stripGerbangHarakat,
} from '../../utils/gerbangIrabAdapter';
import { sfxMove, sfxOk, sfxBad, sfxPhase } from './gerbangSfx';
import GerbangIrabCanvas from './GerbangIrabCanvas';

const LANE_COLORS = ['#2563eb', '#d97706', '#7c3aed'];
const PER_LEVEL = 6;

const storeGet = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
};

const storeSet = (key, val) => {
  try {
    localStorage.setItem(key, String(val));
  } catch {
    // Abaikan error storage
  }
};

const PHASE_LABELS = {
  morning: '🌅 Pagi',
  day: '☀️ Siang',
  sunset: '🌇 Sore',
  night: '🌙 Malam',
  dawn: '🌌 Shubuh',
};

const THEME_CYCLE = ['morning', 'day', 'sunset', 'night', 'dawn'];
const QUESTIONS_PER_PHASE = 10;

const NON_JOINING_ARABIC = /[\u0621-\u0625\u0627\u0629\u062F-\u0632\u0648\u0649\u0671-\u0673\u0675-\u0677]/;
const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

/**
 * Mencari posisi segmen target di dalam kata Arab (tahan terhadap perbedaan harakat)
 * dan mengembalikan potongan { before, match, after } tanpa mengubah huruf asli.
 */
const splitArabicSegment = (word, segment, isGundul = false) => {
  if (!word || !segment) return null;
  const cleanSeg = (isGundul ? stripGerbangHarakat(segment) : segment).replace(/ـ/g, '').trim();
  if (!cleanSeg) return null;

  const exactIdx = word.indexOf(cleanSeg);
  if (exactIdx !== -1) {
    return {
      before: word.slice(0, exactIdx),
      match: word.slice(exactIdx, exactIdx + cleanSeg.length),
      after: word.slice(exactIdx + cleanSeg.length),
    };
  }

  // Fallback: cocokkan berdasarkan kerangka huruf dasar (mengabaikan harakat & variasi ortografi seperti ى/ا, أ/إ/ا, ة/ت)
  const normalizeSkeleton = (s, alifMaqsurahAs = 'ا') =>
    stripGerbangHarakat(s)
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, alifMaqsurahAs)
      .replace(/ة/g, 'ت');

  const findSkeletonRange = (alifMaqsurahAs) => {
    const segBase = normalizeSkeleton(cleanSeg, alifMaqsurahAs);
    if (!segBase) return null;

    const baseChars = [];
    const baseToOrigIdx = [];
    for (let i = 0; i < word.length; i++) {
      if (!ARABIC_DIACRITICS.test(word[i])) {
        baseChars.push(normalizeSkeleton(word[i], alifMaqsurahAs) || word[i]);
        baseToOrigIdx.push(i);
      }
    }
    const baseStr = baseChars.join('');
    const bIdx = baseStr.indexOf(segBase);
    if (bIdx === -1) return null;

    const startOrig = baseToOrigIdx[bIdx];
    const lastBasePos = bIdx + segBase.length - 1;
    let endOrig = baseToOrigIdx[lastBasePos] + 1;
    while (endOrig < word.length && ARABIC_DIACRITICS.test(word[endOrig])) {
      endOrig += 1;
    }
    return {
      before: word.slice(0, startOrig),
      match: word.slice(startOrig, endOrig),
      after: word.slice(endOrig),
    };
  };

  return findSkeletonRange('ا') || findSkeletonRange('ي');
};

const needsZwj = (leftStr, rightStr) => {
  if (!leftStr || !rightStr) return false;
  const leftBase = stripGerbangHarakat(leftStr);
  if (!leftBase) return false;
  const lastChar = leftBase[leftBase.length - 1];
  return /[\u0626\u0628\u062A-\u062E\u0633-\u063A\u0641-\u0647\u064A]/.test(lastChar) && !NON_JOINING_ARABIC.test(lastChar);
};

const renderTargetWordContent = (displayWord, targetSegment, isGundul = false) => {
  const parts = splitArabicSegment(displayWord, targetSegment, isGundul);
  if (!parts) return displayWord;

  const joinLeft = needsZwj(parts.before, parts.match);
  const joinRight = needsZwj(parts.match, parts.after);

  return (
    <>
      {parts.before ? (
        <span className="opacity-35">
          {parts.before}
          {joinLeft ? '\u200D' : ''}
        </span>
      ) : null}
      <span className="text-amber-950 underline decoration-amber-950/70 decoration-1 underline-offset-4">
        {joinLeft ? '\u200D' : ''}
        {parts.match}
        {joinRight ? '\u200D' : ''}
      </span>
      {parts.after ? (
        <span className="opacity-35">
          {joinRight ? '\u200D' : ''}
          {parts.after}
        </span>
      ) : null}
    </>
  );
};

const getThemeKeyForQuestion = (qNum) => {
  const idx = Math.floor(Math.max(0, qNum - 1) / QUESTIONS_PER_PHASE) % THEME_CYCLE.length;
  return THEME_CYCLE[idx];
};

const GerbangIrabGame = ({
  pool = [],
  gameMode = 'irab', // 'irab' | 'tasykil'
  title = "Gerbang I'rab",
  subtitle = 'Geser pelari ke gerbang jawaban yang benar sebelum terlewati.',
  scopeSelector = null,
  initialEnabledLevels = null,
  onExit = null,
}) => {
  const { addFlashcard, isWordInFlashcards } = useContext(AppContext);
  const isTasykil = gameMode === 'tasykil';

  const availableLevels = useMemo(() => getAvailableGerbangLevels(pool), [pool]);

  const [gameState, setGameState] = useState('menu'); // 'menu' | 'play' | 'fb'
  const [charType, setCharType] = useState(() => {
    const saved = storeGet('gi-char', 'putra');
    return saved === 'putri' ? 'putri' : 'putra';
  });
  const [gfxMode, setGfxMode] = useState(() => {
    const saved = storeGet('gi-gfx', 'high');
    return saved === 'low' ? 'low' : 'high';
  });
  const [enabledTypes, setEnabledTypes] = useState(() => {
    const avail = [1, 2, 3].filter((l) => availableLevels[l]);
    if (Array.isArray(initialEnabledLevels) && initialEnabledLevels.length > 0) {
      const filtered = initialEnabledLevels.filter((l) => avail.includes(l));
      if (filtered.length > 0) return filtered.sort((a, b) => a - b);
    }
    const saved = storeGet('gi-types', '')
      .split(',')
      .map((n) => parseInt(n, 10))
      .filter((n) => avail.includes(n));
    if (saved.length > 0) return Array.from(new Set(saved)).sort((a, b) => a - b);
    return avail.length > 0 ? avail : [1];
  });
  const [chillMode, setChillMode] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return true;
    }
    return false;
  });
  const [gundulMode, setGundulMode] = useState(() => storeGet('gi-gundul', '0') === '1');
  const [skipFeedback, setSkipFeedback] = useState(() => storeGet('gi-skip-fb', '0') === '1');
  const [isMuted, setIsMuted] = useState(() => storeGet('gi-muted', '0') === '1');

  const [lane, setLane] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [best, setBest] = useState(() => parseInt(storeGet('gi-best', '0'), 10) || 0);
  const [level, setLevel] = useState(1);
  const [levelCorrect, setLevelCorrect] = useState(0);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [currentQ, setCurrentQ] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [quickToast, setQuickToast] = useState(null);
  const [mistakes, setMistakes] = useState([]);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const askedRef = useRef(0);
  const seqRef = useRef(0);
  const recentRef = useRef([]);
  const missedRef = useRef([]);
  const fbTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const laneRef = useRef(lane);
  const stateRef = useRef(gameState);
  const maxLaneRef = useRef(2);

  useEffect(() => {
    const optsLen = Array.isArray(currentQ?.opts) ? currentQ.opts.length : 3;
    maxLaneRef.current = Math.max(0, optsLen - 1);
    if (lane > maxLaneRef.current) {
      setLane(maxLaneRef.current);
    }
  }, [currentQ, lane]);

  useEffect(() => {
    laneRef.current = lane;
  }, [lane]);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    return () => {
      if (fbTimerRef.current) clearTimeout(fbTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const activeLevels = useMemo(() => {
    const filtered = [1, 2, 3].filter((l) => availableLevels[l] && enabledTypes.includes(l));
    if (filtered.length > 0) return filtered;
    const fallback = [1, 2, 3].filter((l) => availableLevels[l]);
    return fallback.length > 0 ? fallback : [1];
  }, [availableLevels, enabledTypes]);

  useEffect(() => {
    if (Array.isArray(initialEnabledLevels) && initialEnabledLevels.length > 0) {
      const avail = [1, 2, 3].filter((l) => availableLevels[l]);
      const filtered = initialEnabledLevels.filter((l) => avail.includes(l));
      if (filtered.length > 0) {
        setEnabledTypes(filtered.sort((a, b) => a - b));
      }
    }
  }, [initialEnabledLevels, availableLevels]);

  const handleToggleType = (lvl) => {
    if (!availableLevels[lvl]) return;
    setEnabledTypes((prev) => {
      const validPrev = prev.filter((l) => availableLevels[l]);
      let next;
      if (validPrev.includes(lvl)) {
        if (validPrev.length <= 1) return validPrev;
        next = validPrev.filter((l) => l !== lvl);
      } else {
        next = [...validPrev, lvl].sort((a, b) => a - b);
      }
      if (!initialEnabledLevels) {
        storeSet('gi-types', next.join(','));
      }
      return next;
    });
  };

  const themeKey = useMemo(() => getThemeKeyForQuestion(questionNumber), [questionNumber]);
  const prevThemeRef = useRef('morning');
  useEffect(() => {
    if (gameState === 'play' && themeKey !== prevThemeRef.current) {
      prevThemeRef.current = themeKey;
      sfxPhase(isMuted);
    }
  }, [themeKey, gameState, isMuted]);

  const glowColorHex = useMemo(() => {
    if (gameState === 'fb' && feedback) {
      return feedback.ok ? 0x34d399 : 0xfb7185;
    }
    return 0xfbbf24;
  }, [gameState, feedback]);

  const spawnNextQuestion = useCallback(
    (targetLevel, currentLives) => {
      if (fbTimerRef.current) clearTimeout(fbTimerRef.current);
      if (currentLives <= 0) {
        setIsCompleted(false);
        setGameState('menu');
        setCurrentQ(null);
        setFeedback(null);
        return;
      }

      if (isTasykil) {
        const nextIdx = seqRef.current;
        if (nextIdx >= pool.length) {
          setIsCompleted(true);
          setGameState('menu');
          setCurrentQ(null);
          setFeedback(null);
          return;
        }
        const q = pool[nextIdx];
        seqRef.current = nextIdx + 1;
        askedRef.current = nextIdx + 1;
        setQuestionNumber(askedRef.current);
        setCurrentQ(q);
        setFeedback(null);
        setGameState('play');
        return;
      }

      askedRef.current += 1;
      setQuestionNumber(askedRef.current);
      const q = pickGerbangQuestion(pool, targetLevel, {
        recentIds: recentRef.current,
        missedQueue: missedRef.current,
        askedCount: askedRef.current,
      });

      if (!q) {
        setGameState('menu');
        return;
      }

      recentRef.current = [q.id, ...recentRef.current].slice(0, 6);
      setCurrentQ(q);
      setFeedback(null);
      setGameState('play');
    },
    [pool, isTasykil]
  );

  const handleStartGame = () => {
    if (pool.length === 0) return;
    if (fbTimerRef.current) clearTimeout(fbTimerRef.current);
    const effStart = activeLevels[0] || 1;
    askedRef.current = 0;
    seqRef.current = 0;
    setQuestionNumber(0);
    setIsCompleted(false);
    recentRef.current = [];
    missedRef.current = [];
    prevThemeRef.current = 'morning';
    setLevel(effStart);
    setLevelCorrect(0);
    setMistakes([]);
    setScore(0);
    setStreak(0);
    setLives(3);
    setLane(isTasykil && pool[0]?.opts?.length === 2 ? 0 : 1);
    setHasPlayed(true);
    spawnNextQuestion(effStart, 3);
  };

  const handleGateReach = useCallback(() => {
    if (!currentQ || stateRef.current !== 'play') return;

    const chosen = currentQ.opts[laneRef.current];
    const ok = Boolean(chosen && chosen.ok);
    const right = currentQ.opts.find((x) => x.ok) || currentQ.opts[0];

    if (!isTasykil) {
      // Update antrean soal salah untuk spaced repetition
      missedRef.current = missedRef.current.filter((m) => !(m.id === currentQ.id && m.level === currentQ.level));
      if (!ok) {
        missedRef.current.push({ id: currentQ.id, level: currentQ.level, due: askedRef.current + 3 });
      }
    }

    // Catat ke riwayat belajar jika soal berasal dari bab kitab
    if (currentQ.pointer?.wordText) {
      recordQuizAnswers([
        {
          type: isTasykil
            ? 'tasykil'
            : (currentQ.level === 1 ? 'jenis' : currentQ.level === 2 ? 'kedudukan' : 'status'),
          normalizedWord: stripGerbangHarakat(currentQ.pointer.wordText),
          isCorrect: ok,
        },
      ]);
    }

    let nextScore = score;
    let nextStreak = streak;
    let nextLives = lives;
    let nextLevel = level;
    let nextLevelCorrect = levelCorrect;
    let levelUp = false;

    if (ok) {
      nextStreak += 1;
      nextScore += 10 + Math.min(nextStreak, 5) * 2;
      sfxOk(isMuted);
      if (!isTasykil) {
        const curIdx = activeLevels.indexOf(level);
        const nextActiveLvl = curIdx >= 0 && curIdx + 1 < activeLevels.length ? activeLevels[curIdx + 1] : null;
        if (currentQ.level === level && nextActiveLvl) {
          nextLevelCorrect += 1;
          if (nextLevelCorrect >= PER_LEVEL) {
            nextLevel = nextActiveLvl;
            nextLevelCorrect = 0;
            levelUp = true;
          }
        }
      }
    } else {
      nextStreak = 0;
      nextLives = Math.max(0, lives - 1);
      sfxBad(isMuted);
      setMistakes((prev) => [...prev, { q: currentQ, chosen: chosen?.l || chosen?.a || '-', right }]);
    }

    setScore(nextScore);
    setStreak(nextStreak);
    setLives(nextLives);
    setLevel(nextLevel);
    setLevelCorrect(nextLevelCorrect);

    if (nextScore > best) {
      setBest(nextScore);
      storeSet('gi-best', nextScore);
    }

    if (skipFeedback && nextLives > 0) {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      const earned = ok ? 10 + Math.min(nextStreak, 5) * 2 : 0;
      setQuickToast({
        ok,
        levelUp,
        text: levelUp
          ? `Naik Level ${nextLevel}: ${GERBANG_LEVELS[nextLevel]?.name}`
          : ok
            ? `Benar! +${earned}`
            : `Kurang tepat · Benar: ${right?.l || right?.a || '-'}`,
      });
      toastTimerRef.current = setTimeout(() => setQuickToast(null), 1400);
      spawnNextQuestion(nextLevel, nextLives);
      return;
    }

    setFeedback({
      ok,
      levelUp,
      nextLevel,
      right,
      q: currentQ,
    });
    setGameState('fb');

    if (ok && !levelUp && nextLives > 0) {
      fbTimerRef.current = setTimeout(() => {
        spawnNextQuestion(nextLevel, nextLives);
      }, 1500);
    }
  }, [currentQ, isTasykil, score, streak, lives, level, levelCorrect, isMuted, activeLevels, best, skipFeedback, spawnNextQuestion]);

  const moveLane = useCallback((dir) => {
    if (stateRef.current !== 'play') return;
    setLane((prev) => {
      const next = Math.max(0, Math.min(maxLaneRef.current, prev + dir));
      if (next !== prev) sfxMove(isMuted);
      return next;
    });
  }, [isMuted]);

  const setExactLane = useCallback((target) => {
    if (stateRef.current !== 'play') return;
    const clamped = Math.max(0, Math.min(maxLaneRef.current, target));
    setLane((prev) => {
      if (clamped !== prev) sfxMove(isMuted);
      return clamped;
    });
  }, [isMuted]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        moveLane(1);
      } else if ((e.key === '1' || e.key === '2' || e.key === '3') && stateRef.current === 'play') {
        setExactLane(Number(e.key) - 1);
      } else if ((e.key === 'Enter' || e.key === ' ') && stateRef.current === 'fb' && feedback) {
        e.preventDefault();
        spawnNextQuestion(feedback.nextLevel, lives);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moveLane, setExactLane, feedback, lives, spawnNextQuestion]);

  const handleSaveToFlashcard = (qItem) => {
    const pt = qItem?.pointer;
    if (!pt || !addFlashcard) return;
    const pointer = buildFlashcardPointer({
      bookSlug: pt.bookSlug,
      chapterSlug: pt.chapterSlug,
      pIndex: pt.pIndex,
      wIndex: pt.wIndex,
    });
    addFlashcard(pointer);
  };

  const getFlashcardId = (qItem) => {
    const pt = qItem?.pointer;
    if (!pt) return null;
    return buildFlashcardId(pt.bookSlug, pt.chapterSlug, pt.pIndex, pt.wIndex);
  };

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950 text-foreground overflow-hidden select-none">
      {/* Canvas 3D Three.js */}
      <GerbangIrabCanvas
        charType={charType}
        gfxMode={gfxMode}
        gameState={gameState}
        lane={lane}
        question={currentQ}
        chillMode={chillMode}
        themeKey={themeKey}
        glowColorHex={glowColorHex}
        onGateReach={handleGateReach}
        onSwipeLane={moveLane}
      />

      {/* Wrapper Atas: HUD + Kartu Soal + Mini Banner (mengalir vertikal agar tidak pernah saling menimpa) */}
      <div className="fixed top-0 inset-x-0 z-20 px-2.5 sm:px-3 pt-2 sm:pt-2.5 flex flex-col items-center gap-2 pointer-events-none">
        {/* HUD Atas */}
        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="px-2 sm:px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border text-xs font-bold text-foreground hover:bg-muted transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                title="Keluar dari Arcade"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
            <span className="px-2 sm:px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border text-xs font-bold text-foreground shadow-sm inline-flex items-center gap-1 sm:gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>
                <span className="hidden sm:inline">Skor </span>
                {score}
              </span>
            </span>
            <span className="px-2 sm:px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border text-xs font-bold text-foreground shadow-sm inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              <span>{streak}</span>
            </span>
          </div>

          <span className="hidden md:inline-flex px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border text-xs font-bold text-foreground shadow-sm">
            {PHASE_LABELS[themeKey]}
          </span>

          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
            <span
              className="px-2 sm:px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border text-xs font-bold shadow-sm inline-flex items-center gap-0.5 sm:gap-1"
              aria-label={`Nyawa tersisa ${lives}`}
            >
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 ${i < lives ? 'text-rose-500 fill-rose-500' : 'text-muted-foreground/40'}`}
                />
              ))}
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !skipFeedback;
                setSkipFeedback(next);
                storeSet('gi-skip-fb', next ? '1' : '0');
              }}
              aria-label={skipFeedback ? 'Nonaktifkan mode lari terus' : 'Aktifkan mode lari terus (lewati penjelasan)'}
              title={skipFeedback ? 'Mode Lari Terus: AKTIF (klik untuk matikan)' : 'Mode Lari Terus: NONAKTIF (lewati jeda penjelasan)'}
              className={`px-2 sm:px-2.5 py-1.5 rounded-full backdrop-blur-md border text-[11px] font-bold transition shadow-sm cursor-pointer inline-flex items-center gap-1 ${
                skipFeedback
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card/90 border-border text-foreground hover:bg-muted'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lari Terus</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                storeSet('gi-muted', next ? '1' : '0');
              }}
              aria-label={isMuted ? 'Nyalakan suara' : 'Matikan suara'}
              className="p-1.5 sm:p-2 rounded-full bg-card/90 backdrop-blur-md border border-border text-foreground hover:bg-muted transition shadow-sm cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Kartu Soal Aktif */}
        {gameState !== 'menu' && currentQ && (
          <div className="w-[min(600px,100%)] bg-card/95 backdrop-blur-md border border-border rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-xl text-center">
            <p className="text-[11px] font-bold text-muted-foreground mb-1">
              {isTasykil ? (
                <>
                  Soal {questionNumber}/{pool.length}
                  {currentQ.chapterTitle ? ` · ${currentQ.chapterTitle}` : ''}
                  {' · Tebak harakat kata yang disorot'}
                </>
              ) : (
                <>
                  {currentQ.review ? '🔁 Ulangan · ' : ''}
                  Level {currentQ.level}
                  {activeLevels.indexOf(level) >= 0 && activeLevels.indexOf(level) < activeLevels.length - 1
                    ? ` (${levelCorrect}/${PER_LEVEL})`
                    : ''}
                  {' · '}
                  {GERBANG_LEVELS[currentQ.level]?.ask}
                </>
              )}
            </p>
            <div
              className="font-arabic text-2xl sm:text-3xl leading-[2.1] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-slate-900 dark:text-slate-50"
              dir="rtl"
            >
              {currentQ.words.map((w, idx) => {
                if (isTasykil) {
                  const display =
                    idx < currentQ.targetIdx
                      ? (currentQ.wordsBerharakat?.[idx] || w)
                      : (currentQ.wordsGundul?.[idx] || stripGerbangHarakat(w));
                  if (idx === currentQ.targetIdx) {
                    return (
                      <mark
                        key={idx}
                        className="bg-amber-400 text-amber-950 font-bold rounded-xl px-2.5 py-0.5 shadow-xs"
                      >
                        {display}
                      </mark>
                    );
                  }
                  return (
                    <span
                      key={idx}
                      className={idx < currentQ.targetIdx ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground'}
                    >
                      {display}
                    </span>
                  );
                }

                const display = gundulMode ? stripGerbangHarakat(w) : w;
                if (idx !== currentQ.targetIdx) {
                  return <span key={idx}>{display}</span>;
                }
                const segMatched = currentQ.isSegmented && currentQ.targetSegment
                  ? splitArabicSegment(display, currentQ.targetSegment, gundulMode)
                  : null;
                return (
                  <mark
                    key={idx}
                    className="bg-amber-400 text-amber-950 font-bold rounded-xl px-2.5 py-0.5 shadow-xs"
                  >
                    {segMatched
                      ? renderTargetWordContent(display, currentQ.targetSegment, gundulMode)
                      : display}
                  </mark>
                );
              })}
            </div>
            {currentQ.isSegmented &&
              currentQ.targetSegment &&
              !splitArabicSegment(
                gundulMode ? stripGerbangHarakat(currentQ.words[currentQ.targetIdx]) : currentQ.words[currentQ.targetIdx],
                currentQ.targetSegment,
                gundulMode
              ) && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  <span>Fokus segmen:</span>
                  <span className="font-arabic text-base leading-none" dir="rtl">
                    «{gundulMode ? stripGerbangHarakat(currentQ.targetSegment) : currentQ.targetSegment}»
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Mini Banner Umpan Balik Non-Blocking (Saat Mode Lari Terus Aktif) */}
        {gameState === 'play' && quickToast && (
          <div
            className={`px-4 py-1.5 rounded-full text-xs font-extrabold shadow-lg border backdrop-blur-md animate-in fade-in zoom-in-95 ${
              quickToast.ok
                ? 'bg-emerald-500/90 text-white border-emerald-300/40'
                : 'bg-rose-500/90 text-white border-rose-300/40'
            }`}
          >
            {quickToast.text}
          </div>
        )}
      </div>

      {/* Legenda 3 Gerbang */}
      {gameState === 'play' && currentQ && (
        <div className="fixed bottom-24 left-0 right-0 z-10 px-3 flex justify-center gap-2 pointer-events-none">
          {currentQ.opts.map((opt, idx) => {
            const isSelected = idx === lane;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setExactLane(idx)}
                style={{ backgroundColor: LANE_COLORS[idx] }}
                className={`pointer-events-auto flex-1 max-w-[185px] rounded-2xl px-2 py-1.5 text-center text-white font-bold shadow-lg border-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-white opacity-100 -translate-y-1 scale-[1.03]'
                    : 'border-transparent opacity-80 hover:opacity-95'
                }`}
              >
                {opt.l ? (
                  <>
                    <span className="block text-[11px] sm:text-xs leading-tight truncate">{opt.l}</span>
                    <span className="block font-arabic text-base sm:text-lg leading-snug">{opt.a}</span>
                  </>
                ) : (
                  <span className="block font-arabic text-xl sm:text-2xl leading-snug py-1">{opt.a}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Kontrol Sentuh Kiri/Kanan */}
      {gameState === 'play' && (
        <div className="fixed bottom-3 left-0 right-0 z-10 px-4 flex justify-between gap-3 pointer-events-none">
          <button
            type="button"
            onClick={() => moveLane(-1)}
            aria-label="Pindah ke jalur kiri"
            className="pointer-events-auto flex-1 max-w-[170px] min-h-[54px] rounded-2xl bg-card/90 backdrop-blur-md border border-border text-foreground hover:bg-muted active:scale-95 transition shadow-lg flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <button
            type="button"
            onClick={() => moveLane(1)}
            aria-label="Pindah ke jalur kanan"
            className="pointer-events-auto flex-1 max-w-[170px] min-h-[54px] rounded-2xl bg-card/90 backdrop-blur-md border border-border text-foreground hover:bg-muted active:scale-95 transition shadow-lg flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>
      )}

      {/* Panel Feedback Setelah Melewati Gerbang */}
      {gameState === 'fb' && feedback && (
        <div
          className="fixed inset-x-0 bottom-4 z-30 px-4 flex justify-center pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div className="pointer-events-auto w-full max-w-md bg-card/95 backdrop-blur-md text-card-foreground border border-border rounded-3xl p-5 shadow-2xl space-y-2.5 animate-in fade-in slide-in-from-bottom-3">
            <h3
              className={`text-lg font-extrabold ${
                feedback.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {feedback.levelUp
                ? `Benar! Naik ke Level ${feedback.nextLevel}: ${GERBANG_LEVELS[feedback.nextLevel]?.name}`
                : feedback.ok
                  ? 'Benar!'
                  : 'Belum Tepat'}
            </h3>

            {!feedback.ok && feedback.right && (
              <p className="text-xs sm:text-sm font-semibold text-foreground">
                Jawaban benar:{' '}
                {feedback.right.l ? (
                  <>
                    <strong className="text-primary">{feedback.right.l}</strong>{' '}
                    <span className="font-arabic text-base">{feedback.right.a}</span>
                  </>
                ) : (
                  <span className="font-arabic text-xl font-bold text-primary">{feedback.right.a}</span>
                )}
              </p>
            )}

            {(isTasykil || gundulMode || feedback.q.isSegmented) && (
              <div className="p-3 rounded-2xl bg-muted/70 dark:bg-slate-800/90 border border-border space-y-1.5">
                <div
                  className="font-arabic text-xl sm:text-2xl leading-[2.1] flex flex-wrap items-center justify-start gap-x-2.5 gap-y-1 text-slate-900 dark:text-slate-50"
                  dir="rtl"
                >
                  {(feedback.q.wordsBerharakat || feedback.q.words).map((w, idx) =>
                    idx === feedback.q.targetIdx ? (
                      <mark
                        key={idx}
                        className="bg-amber-400 text-amber-950 rounded-xl px-2 py-0.5 font-bold"
                      >
                        {feedback.q.isSegmented && feedback.q.targetSegment
                          ? renderTargetWordContent(w, feedback.q.targetSegment, false)
                          : w}
                      </mark>
                    ) : (
                      <span key={idx}>{w}</span>
                    )
                  )}
                </div>
                {feedback.q.isSegmented &&
                  feedback.q.targetSegment &&
                  !splitArabicSegment(feedback.q.words[feedback.q.targetIdx], feedback.q.targetSegment, false) && (
                    <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                      <span>Fokus segmen:</span>
                      <span className="font-arabic text-base leading-none" dir="rtl">
                        «{feedback.q.targetSegment}»
                      </span>
                    </div>
                  )}
              </div>
            )}

            {feedback.q.explanationAr && (
              <p
                className="font-arabic text-xl sm:text-2xl text-right text-slate-900 dark:text-slate-50 leading-loose p-3 rounded-2xl bg-muted/60 dark:bg-slate-800/80 border border-border/80"
                dir="rtl"
              >
                {feedback.q.explanationAr}
              </p>
            )}
            {feedback.q.explanation && (
              <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">{feedback.q.explanation}</p>
            )}

            <button
              type="button"
              onClick={() => spawnNextQuestion(feedback.nextLevel, lives)}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm transition cursor-pointer"
            >
              {(lives <= 0 && !feedback.ok) || (isTasykil && seqRef.current >= pool.length) ? 'Lihat Hasil' : 'Lanjut'}
            </button>
          </div>
        </div>
      )}

      {/* Menu Awal & Layar Game Over */}
      {gameState === 'menu' && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card text-card-foreground border border-border rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl max-h-[90dvh] overflow-y-auto sleek-scrollbar space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>{isTasykil ? 'Arcade 3D Tasykil' : 'Arcade 3D Nahwu'}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-foreground">{title}</h1>
                <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
              </div>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="px-2.5 py-1.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
                >
                  Tutup
                </button>
              )}
            </div>

            {scopeSelector}

            {hasPlayed && (
              <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/25 text-center space-y-1">
                {isTasykil && isCompleted && (
                  <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    🎉 Khatam! Semua {pool.length} soal tasykil selesai.
                  </p>
                )}
                <div className="text-sm font-extrabold text-foreground">
                  Skor Akhir: <span className="text-primary">{score}</span> · Terbaik: {best}
                </div>
                {mistakes.length === 0 && (
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Sempurna! Tidak ada kesalahan pada sesi ini.
                  </p>
                )}
              </div>
            )}

            {!hasPlayed && best > 0 && (
              <div className="text-center text-xs font-bold text-amber-600 dark:text-amber-400">
                Skor Terbaik Anda: {best}
              </div>
            )}

            {mistakes.length > 0 && (
              <div className="space-y-2 text-left">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
                  Rekap Kesalahan ({mistakes.length})
                </span>
                <div className="max-h-48 overflow-y-auto space-y-2 sleek-scrollbar pr-1">
                  {mistakes.map((m, idx) => {
                    const fcId = getFlashcardId(m.q);
                    const saved = fcId ? isWordInFlashcards?.(fcId) : false;
                    return (
                      <div key={idx} className="p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-1.5 text-xs">
                        <div
                          className="font-arabic text-lg leading-[2.1] flex flex-wrap items-center justify-start gap-x-2 gap-y-1 text-slate-900 dark:text-slate-50"
                          dir="rtl"
                        >
                          {(m.q.wordsBerharakat || m.q.words).map((w, wIdx) =>
                            wIdx === m.q.targetIdx ? (
                              <mark key={wIdx} className="bg-amber-400 text-amber-950 rounded-lg px-2 py-0.5 font-bold">
                                {m.q.isSegmented && m.q.targetSegment
                                  ? renderTargetWordContent(w, m.q.targetSegment, false)
                                  : w}
                              </mark>
                            ) : (
                              <span key={wIdx}>{w}</span>
                            )
                          )}
                        </div>
                        <p className="text-foreground">
                          {isTasykil ? (
                            <>
                              <strong>Tasykil</strong>
                              {m.q.chapterTitle ? ` (${m.q.chapterTitle})` : ''} · Anda memilih{' '}
                              <span className="font-arabic text-sm text-rose-600 dark:text-rose-400 font-semibold">{m.chosen}</span>, yang benar{' '}
                              <strong className="font-arabic text-sm text-emerald-600 dark:text-emerald-400">{m.right?.a}</strong>
                            </>
                          ) : (
                            <>
                              <strong>{GERBANG_LEVELS[m.q.level]?.name}</strong> · Anda memilih{' '}
                              <span className="text-rose-600 dark:text-rose-400 font-semibold">{m.chosen}</span>, yang benar{' '}
                              <strong className="text-emerald-600 dark:text-emerald-400">{m.right?.l}</strong>
                            </>
                          )}
                        </p>
                        {m.q.explanation && <p className="text-muted-foreground text-[11px]">{m.q.explanation}</p>}
                        {fcId && addFlashcard && (
                          <button
                            type="button"
                            disabled={saved}
                            onClick={() => handleSaveToFlashcard(m.q)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:cursor-default ${
                              saved
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                : 'bg-background hover:bg-muted border-border text-foreground'
                            }`}
                          >
                            {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                            <span>{saved ? 'Tersimpan di Flashcard' : 'Simpan ke Flashcard'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pilih Karakter Santri */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                Karakter Santri
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'putra', ico: '🧔🏻‍♂️', label: 'Santri Putra' },
                  { id: 'putri', ico: '🧕🏻', label: 'Santri Putri' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCharType(c.id);
                      storeSet('gi-char', c.id);
                    }}
                    className={`p-2.5 rounded-2xl border text-xs font-bold transition flex flex-col items-center gap-1 cursor-pointer ${
                      charType === c.id
                        ? 'bg-primary/10 border-primary text-primary ring-1 ring-primary'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <span className="text-2xl leading-none">{c.ico}</span>
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Kualitas Visual & Level Awal */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setGfxMode('low');
                  storeSet('gi-gfx', 'low');
                }}
                className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                  gfxMode === 'low'
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                Grafis Ringan
              </button>
              <button
                type="button"
                onClick={() => {
                  setGfxMode('high');
                  storeSet('gi-gfx', 'high');
                }}
                className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                  gfxMode === 'high'
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                Grafis Tinggi
              </button>
            </div>

            {!isTasykil && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                    Fokus Tipe Soal
                  </span>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {activeLevels.length === 1
                      ? 'Fokus 1 tipe soal'
                      : activeLevels.length === 2
                        ? '2 tipe (bertahap)'
                        : 'Semua 3 tipe (bertahap)'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((lvl) => {
                    const enabled = availableLevels[lvl];
                    const selected = activeLevels.includes(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        disabled={!enabled}
                        onClick={() => handleToggleType(lvl)}
                        className={`py-2 px-1.5 rounded-xl border text-[11px] font-bold transition ${
                          !enabled
                            ? 'opacity-40 cursor-not-allowed bg-muted border-border text-muted-foreground'
                            : selected
                              ? 'bg-primary/10 border-primary text-primary cursor-pointer'
                              : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                        }`}
                      >
                        {lvl} · {GERBANG_LEVELS[lvl].name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Opsi Tambahan */}
            <div className="flex flex-col gap-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={chillMode}
                  onChange={(e) => setChillMode(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
                <span>Mode santai (gerbang lebih lambat)</span>
              </label>
              {!isTasykil && (
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={gundulMode}
                    onChange={(e) => {
                      setGundulMode(e.target.checked);
                      storeSet('gi-gundul', e.target.checked ? '1' : '0');
                    }}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <span>Mode mahir (kalimat gundul tanpa harakat)</span>
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={skipFeedback}
                  onChange={(e) => {
                    setSkipFeedback(e.target.checked);
                    storeSet('gi-skip-fb', e.target.checked ? '1' : '0');
                  }}
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
                <span>Mode lari terus (lewati jeda penjelasan)</span>
              </label>
            </div>

            <button
              type="button"
              disabled={pool.length === 0}
              onClick={handleStartGame}
              className="w-full py-3 px-5 rounded-2xl bg-primary hover:bg-primary/90 disabled:opacity-45 disabled:cursor-not-allowed text-primary-foreground font-extrabold text-sm transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {hasPlayed ? <RotateCcw className="w-4 h-4" /> : null}
              <span>{pool.length === 0 ? 'Belum Ada Soal Tersedia' : hasPlayed ? 'Main Lagi' : 'Mulai Permainan'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GerbangIrabGame;
