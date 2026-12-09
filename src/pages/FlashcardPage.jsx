import React, { useState, useContext, useMemo, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    BookOpen, Bookmark, Crown, Lock, Search, Trash2, Shuffle,
    ExternalLink, Tag, Feather, Sparkles, CheckCircle2, ArrowRight,
    SlidersHorizontal, X, Check, Undo2, Bell
} from 'lucide-react';
import { AppContext } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../hooks/useLibrary';
import { updateCardMetrics, formatIntervalPreview, RATING } from '../lib/srs';
import { hasAnyFlashcardAccess, partitionFlashcardsByAccess } from '../utils/flashcardAccess';
import {
    resolveFlashcardCards,
    fetchFlashcardReminderPrefs,
    saveFlashcardReminderPrefs,
} from '../utils/flashcardService';
import {
    isPushNotificationSupported,
    getPushPermissionState,
    subscribeToPushNotification,
} from '../utils/pushNotificationService';
import { formatBookTitleLatin } from '../utils/accessMeta';
import { formatArabicNumerals } from '../lib/utils';
import { parseWordSimbolLogat, getNgaLogatPositionStyle } from '../components/learning/Word';
import ConfirmationModal from '../components/ui/ConfirmationModal';
import DictionaryContent from '../components/ui/DictionaryContent';
import { appConfig } from '../config/app-config';

const removeHarakatLocal = (text) => (text || '').replace(/[ً-ِْ-ٰٟـ]/g, '');
const PUNCTUATION_ONLY_REGEX = /^[\s.,;:!?؟؛،«»()[\]{}—\-_/\\*❖⁕|]+$/;
const isPunctuationToken = (text) => PUNCTUATION_ONLY_REGEX.test(String(text || '').trim());

const renderTargetSimbolLogat = (simbolLogatRaw, showLogat, settings) => {
    if (!showLogat || !simbolLogatRaw) return null;
    const parsed = parseWordSimbolLogat(simbolLogatRaw);
    if (!parsed.length) return null;

    const numeralPreference = settings?.arabicNumeralPreference || appConfig.defaultTextSettings?.arabicNumeralPreference || 'arabic';

    return parsed.map((logat, index) => {
        const rawSymbol = String(logat.symbol || '').trim();
        const isBracketed = rawSymbol.startsWith('[') && rawSymbol.endsWith(']');
        const cleanSymbol = isBracketed ? rawSymbol.slice(1, -1) : rawSymbol;
        const displaySymbol = formatArabicNumerals(cleanSymbol, numeralPreference);
        const isCompact = cleanSymbol.length <= 2;

        return (
            <span
                key={index}
                className={`absolute whitespace-nowrap z-10 text-primary pointer-events-none select-none ${isBracketed
                    ? 'inline-flex items-center justify-center rounded-full border border-primary/50 font-bold text-center bg-transparent'
                    : 'leading-none'
                    }`}
                style={{
                    fontSize: isBracketed ? '0.45em' : '0.52em',
                    borderColor: isBracketed ? 'hsl(var(--primary) / 0.5)' : undefined,
                    borderWidth: isBracketed ? '1px' : undefined,
                    borderStyle: isBracketed ? 'solid' : undefined,
                    width: isBracketed && isCompact ? '1.4em' : undefined,
                    height: isBracketed ? '1.4em' : undefined,
                    minWidth: isBracketed ? '1.4em' : undefined,
                    padding: isBracketed ? (isCompact ? '0' : '0 0.3em') : undefined,
                    lineHeight: 1,
                    boxSizing: 'border-box',
                    ...getNgaLogatPositionStyle(logat.position, settings),
                }}
            >
                <span className={isBracketed ? 'flex items-center justify-center w-full h-full text-center leading-none' : 'leading-none'}>
                    {displaySymbol}
                </span>
            </span>
        );
    });
};

const renderProgressiveContext = (card, contextLevel, showHarakatOnFront, showLogatOnCard, settings) => {
    const wordsBerharakat = card.paragraphWordsBerharakat;
    const wordsGundul = card.paragraphWordsGundul;
    const targetIdx = card.wordIndex;

    if (
        !card.resolved ||
        !Array.isArray(wordsBerharakat) ||
        wordsBerharakat.length === 0 ||
        !Array.isArray(wordsGundul) ||
        wordsGundul.length === 0 ||
        typeof targetIdx !== 'number' ||
        targetIdx < 0 ||
        contextLevel === 0
    ) {
        return (
            <div className="text-4xl sm:text-5xl md:text-6xl font-bold font-arabic text-foreground my-auto text-center leading-relaxed" dir="rtl">
                <span className="relative inline-block">
                    {showHarakatOnFront ? (card.berharakat || card.gundul || '—') : (card.gundul || removeHarakatLocal(card.berharakat) || '—')}
                    {renderTargetSimbolLogat(card.simbol_logat, showLogatOnCard, settings)}
                </span>
            </div>
        );
    }

    const displayWords = showHarakatOnFront ? wordsBerharakat : wordsGundul;
    const clampedTargetIdx = Math.min(Math.max(0, targetIdx), displayWords.length - 1);

    // Hitung batas kiri (startIdx) dengan mengecualikan tanda baca dari hitungan langkah contextLevel
    let startIdx = clampedTargetIdx;
    let wordsBeforeCount = 0;
    while (startIdx > 0 && wordsBeforeCount < contextLevel) {
        startIdx -= 1;
        if (!isPunctuationToken(displayWords[startIdx])) {
            wordsBeforeCount += 1;
        }
    }
    // Sertakan tanda baca pembuka yang langsung menempel di sebelah kiri kata terakhir
    while (startIdx > 0 && isPunctuationToken(displayWords[startIdx - 1])) {
        const prevChar = String(displayWords[startIdx - 1]).trim();
        if (['(', '[', '{', '«', '"'].includes(prevChar)) {
            startIdx -= 1;
        } else {
            break;
        }
    }

    // Hitung batas kanan (endIdx) dengan mengecualikan tanda baca dari hitungan langkah contextLevel
    let endIdx = clampedTargetIdx;
    let wordsAfterCount = 0;
    while (endIdx < displayWords.length - 1 && wordsAfterCount < contextLevel) {
        endIdx += 1;
        if (!isPunctuationToken(displayWords[endIdx])) {
            wordsAfterCount += 1;
        }
    }
    // Sertakan tanda baca yang langsung mengikuti kata terakhir (misal: koma, titik, tanda tanya)
    while (endIdx < displayWords.length - 1 && isPunctuationToken(displayWords[endIdx + 1])) {
        endIdx += 1;
    }

    const wordsBefore = displayWords.slice(startIdx, clampedTargetIdx).join(' ');
    const targetWord = displayWords[clampedTargetIdx] || (showHarakatOnFront ? card.berharakat : card.gundul);
    const wordsAfter = displayWords.slice(clampedTargetIdx + 1, endIdx + 1).join(' ');

    return (
        <div className="text-2xl md:text-3xl font-arabic text-foreground my-auto leading-loose text-center px-3" dir="rtl">
            {startIdx > 0 && <span className="opacity-40 text-muted-foreground font-normal">... </span>}
            {wordsBefore && <span className="opacity-65 text-muted-foreground font-normal">{wordsBefore} </span>}
            <span className="relative text-primary font-bold underline underline-offset-8 decoration-primary/50 bg-primary/10 px-2.5 py-1 rounded-lg shadow-2xs mx-1 inline-block">
                {targetWord}
                {renderTargetSimbolLogat(card.simbol_logat, showLogatOnCard, settings)}
            </span>
            {wordsAfter && <span className="opacity-65 text-muted-foreground font-normal"> {wordsAfter}</span>}
            {endIdx < displayWords.length - 1 && <span className="opacity-40 text-muted-foreground font-normal"> ...</span>}
        </div>
    );
};

const FlashcardPage = () => {
    const navigate = useNavigate();
    const { flashcards = [], setFlashcards, removeFlashcard, updateFlashcard, settings, updateSettings } = useContext(AppContext);
    const { user, isAdmin, isPro, userPurchases, isLoading: authLoading, signInWithGoogle, refreshUserData } = useAuth();
    const { books = [] } = useLibrary();

    // Sinkronkan ulang status VIP & sewa kitab dari Supabase setiap kali halaman /flashcard dibuka atau tab kembali aktif
    useEffect(() => {
        if (!user?.id || !refreshUserData) return;
        refreshUserData();

        const handleFocus = () => refreshUserData();
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const [activeTab, setActiveTab] = useState('study'); // 'study' | 'manage'
    const [isFlipped, setIsFlipped] = useState(false);
    const [sessionCompleted, setSessionCompleted] = useState(0);
    const [showConfetti, setShowConfetti] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [lastRatingSnapshot, setLastRatingSnapshot] = useState(null);
    const [shuffleOrderMap, setShuffleOrderMap] = useState({});
    const [sessionRequeueIds, setSessionRequeueIds] = useState([]);
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [reminderHour, setReminderHour] = useState(20);
    const [isSavingReminder, setIsSavingReminder] = useState(false);
    const [reminderFeedback, setReminderFeedback] = useState(null);

    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;
        fetchFlashcardReminderPrefs(user.id).then((prefs) => {
            if (cancelled) return;
            setReminderEnabled(Boolean(prefs.enabled));
            setReminderHour(prefs.hour ?? 20);
        });
        return () => { cancelled = true; };
    }, [user?.id]);

    const handleToggleReminder = async (nextEnabled) => {
        if (!user?.id) return;
        setIsSavingReminder(true);
        setReminderFeedback(null);
        try {
            if (nextEnabled) {
                await subscribeToPushNotification(user.id);
            }
            const tzOffset = -new Date().getTimezoneOffset();
            const ok = await saveFlashcardReminderPrefs(user.id, {
                enabled: nextEnabled,
                hour: reminderHour,
                timezoneOffsetMinutes: tzOffset,
            });
            if (!ok) throw new Error('Gagal menyimpan preferensi pengingat ke server.');
            setReminderEnabled(nextEnabled);
            setReminderFeedback({
                type: 'success',
                text: nextEnabled
                    ? `Pengingat harian aktif pukul ${String(reminderHour).padStart(2, '0')}:00.`
                    : 'Pengingat harian dinonaktifkan.',
            });
        } catch (err) {
            setReminderFeedback({
                type: 'error',
                text: err?.message || 'Gagal mengatur notifikasi push.',
            });
        } finally {
            setIsSavingReminder(false);
        }
    };

    const handleChangeReminderHour = async (nextHour) => {
        const parsed = Math.max(0, Math.min(23, Number(nextHour)));
        setReminderHour(parsed);
        if (!user?.id || !reminderEnabled) return;
        setIsSavingReminder(true);
        setReminderFeedback(null);
        try {
            const tzOffset = -new Date().getTimezoneOffset();
            const ok = await saveFlashcardReminderPrefs(user.id, {
                enabled: true,
                hour: parsed,
                timezoneOffsetMinutes: tzOffset,
            });
            if (!ok) throw new Error('Gagal memperbarui jam pengingat.');
            setReminderFeedback({
                type: 'success',
                text: `Jam pengingat diubah ke ${String(parsed).padStart(2, '0')}:00.`,
            });
        } catch (err) {
            setReminderFeedback({ type: 'error', text: err?.message || 'Gagal memperbarui jam.' });
        } finally {
            setIsSavingReminder(false);
        }
    };

    const showHarakatOnFront = Boolean(settings?.flashcardShowHarakat);
    const contextLevel = Math.max(0, Number(settings?.flashcardContextLevel) || 0);
    const shuffleEnabled = Boolean(settings?.flashcardShuffle);
    const showLogatOnCard = Boolean(settings?.flashcardShowLogat);
    const defaultFlashcardLang = settings?.flashcardDefaultLang || 'indonesia';

    // Toggle opsi panel belakang kartu (Terjemahan selalu tampil utama)
    const [showKamusPanel, setShowKamusPanel] = useState(false);
    const [showIrabPanel, setShowIrabPanel] = useState(false);
    const [showPegonPanel, setShowPegonPanel] = useState(false);
    const [activePegonDialect, setActivePegonDialect] = useState('pegon_id');

    // Filter & manajemen koleksi
    const [studyBookFilter, setStudyBookFilter] = useState('');
    const [studyChapterFilter, setStudyChapterFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [bookFilter, setBookFilter] = useState('');
    const [lessonFilter, setLessonFilter] = useState('');
    const [sortBy, setSortBy] = useState('nextReviewDate');
    const [sortAsc, setSortAsc] = useState(true);
    const [isClearModalOpen, setIsClearModalOpen] = useState(false);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);

    // State hidrasi konten dari pointer
    const [resolvedMap, setResolvedMap] = useState({});
    const [isResolving, setIsResolving] = useState(false);

    const celebratedRef = useRef(false);
    const touchStartX = useRef(0);
    const touchStartY = useRef(0);

    const authState = useMemo(
        () => ({ user, isAdmin, isPro, userPurchases }),
        [user, isAdmin, isPro, userPurchases]
    );
    const hasAccess = hasAnyFlashcardAccess(authState);

    const { accessibleCards: accessiblePointers, lockedCards: lockedPointers } = useMemo(
        () => partitionFlashcardsByAccess(flashcards, authState),
        [flashcards, authState]
    );

    const accessiblePointersRef = useRef(accessiblePointers);
    accessiblePointersRef.current = accessiblePointers;

    const accessiblePointerKey = useMemo(
        () => accessiblePointers.map((p) => p.id).sort().join('|'),
        [accessiblePointers]
    );

    // Hidrasi konten pointer hanya saat daftar ID kartu aktif atau daftar kitab berubah (bukan tiap penilaian SRS)
    useEffect(() => {
        let cancelled = false;
        const pointers = accessiblePointersRef.current;
        if (!hasAccess || pointers.length === 0) {
            setResolvedMap({});
            setIsResolving(false);
            return;
        }

        setIsResolving(true);
        resolveFlashcardCards(pointers, books)
            .then((hydrated) => {
                if (cancelled) return;
                const map = {};
                hydrated.forEach((item) => {
                    map[item.id] = item;
                });
                setResolvedMap(map);
                setIsResolving(false);
            })
            .catch(() => {
                if (!cancelled) setIsResolving(false);
            });

        return () => {
            cancelled = true;
        };
    }, [hasAccess, accessiblePointerKey, books]);

    const hydratedAccessibleCards = useMemo(() => {
        return accessiblePointers.map((ptr) => {
            const resolved = resolvedMap[ptr.id];
            if (resolved) {
                return { ...resolved, ...ptr };
            }
            return {
                ...ptr,
                resolved: false,
                bookTitle: formatBookTitleLatin(ptr.bookSlug),
                lessonTitle: ptr.chapterSlug,
                berharakat: '',
                gundul: '',
                terjemahan: '',
                pegon_id: '',
                pegon_su: '',
                pegon_jv: '',
                irab: '',
                kamus: '',
            };
        });
    }, [accessiblePointers, resolvedMap]);

    const lockedCardsDisplay = useMemo(() => {
        const bookMap = new Map((books || []).map((b) => [b.slug, b]));
        return lockedPointers.map((ptr) => ({
            ...ptr,
            isLocked: true,
            bookTitle: bookMap.get(ptr.bookSlug)?.title || formatBookTitleLatin(ptr.bookSlug),
            lessonTitle: ptr.chapterSlug,
        }));
    }, [lockedPointers, books]);

    // Daftar kitab unik yang aktif dimiliki user di flashcard
    const accessibleBookOptions = useMemo(() => {
        const map = new Map();
        hydratedAccessibleCards.forEach((c) => {
            if (c.bookSlug && !map.has(c.bookSlug)) {
                map.set(c.bookSlug, c.bookTitle || formatBookTitleLatin(c.bookSlug));
            }
        });
        return Array.from(map.entries()).map(([slug, title]) => ({ slug, title }));
    }, [hydratedAccessibleCards]);

    // Deteksi bahasa terjemahan & Pegon yang tersedia di koleksi aktif
    const availableTranslationOptions = useMemo(() => {
        let hasPegonId = false;
        let hasPegonSu = false;
        let hasPegonJv = false;

        hydratedAccessibleCards.forEach((c) => {
            if (c.pegon_id && c.pegon_id.trim()) hasPegonId = true;
            if (c.pegon_su && c.pegon_su.trim()) hasPegonSu = true;
            if (c.pegon_jv && c.pegon_jv.trim()) hasPegonJv = true;
        });

        return [
            { id: 'indonesia', label: 'Indonesia (Latin)', sub: 'Terjemah bahasa Indonesia standar', available: true },
            { id: 'pegon_id', label: 'Pegon Indonesia (إندونيسيا)', sub: 'Makna gandul aksara Pegon Indonesia', available: hasPegonId },
            { id: 'pegon_su', label: 'Pegon Sunda (سوندا)', sub: 'Makna gandul aksara Pegon Sunda', available: hasPegonSu },
            { id: 'pegon_jv', label: 'Pegon Jawa (جاوا)', sub: 'Makna gandul aksara Pegon Jawa', available: hasPegonJv },
        ];
    }, [hydratedAccessibleCards]);

    // Daftar bab unik berdasarkan filter kitab aktif di Study Mode
    const accessibleChapterOptions = useMemo(() => {
        const map = new Map();
        hydratedAccessibleCards.forEach((c) => {
            if (studyBookFilter && c.bookSlug !== studyBookFilter) return;
            if (c.chapterSlug && !map.has(c.chapterSlug)) {
                map.set(c.chapterSlug, c.lessonTitle || c.chapterSlug);
            }
        });
        return Array.from(map.entries()).map(([slug, title]) => ({ slug, title }));
    }, [hydratedAccessibleCards, studyBookFilter]);

    // Bangun urutan acak yang stabil per sesi saat shuffle aktif
    useEffect(() => {
        if (!shuffleEnabled) {
            setShuffleOrderMap({});
            return;
        }
        const ids = accessiblePointersRef.current.map((p) => p.id);
        for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ids[i], ids[j]] = [ids[j], ids[i]];
        }
        const map = {};
        ids.forEach((id, idx) => {
            map[id] = idx;
        });
        setShuffleOrderMap(map);
    }, [shuffleEnabled, accessiblePointerKey, studyBookFilter, studyChapterFilter]);

    // Kartu jatuh tempo untuk Study Mode
    const dueCards = useMemo(() => {
        const now = new Date();
        let cards = hydratedAccessibleCards.filter((card) => {
            if (studyBookFilter && card.bookSlug !== studyBookFilter) return false;
            if (studyChapterFilter && card.chapterSlug !== studyChapterFilter) return false;
            if (!card.nextReviewDate) return true;
            return new Date(card.nextReviewDate) <= now;
        });

        if (shuffleEnabled) {
            cards = [...cards].sort((a, b) => (shuffleOrderMap[a.id] ?? 0) - (shuffleOrderMap[b.id] ?? 0));
        } else {
            cards = [...cards].sort((a, b) => new Date(a.nextReviewDate || 0) - new Date(b.nextReviewDate || 0));
        }
        return cards;
    }, [hydratedAccessibleCards, studyBookFilter, studyChapterFilter, shuffleEnabled, shuffleOrderMap]);

    // Kartu "Lagi" yang diulang di sesi ini (disimpan lokal agar 0 request ekstra ke Supabase)
    const { studyQueue, requeuedIdSet } = useMemo(() => {
        if (sessionRequeueIds.length === 0) {
            return { studyQueue: dueCards, requeuedIdSet: new Set() };
        }
        const dueIdSet = new Set(dueCards.map((c) => c.id));
        const accessibleById = new Map(hydratedAccessibleCards.map((c) => [c.id, c]));
        const requeuedCards = [];
        const activeRequeuedIds = new Set();

        sessionRequeueIds.forEach((id) => {
            if (dueIdSet.has(id)) return;
            const card = accessibleById.get(id);
            if (!card) return;
            if (studyBookFilter && card.bookSlug !== studyBookFilter) return;
            if (studyChapterFilter && card.chapterSlug !== studyChapterFilter) return;
            requeuedCards.push(card);
            activeRequeuedIds.add(id);
        });

        return {
            studyQueue: [...dueCards, ...requeuedCards],
            requeuedIdSet: activeRequeuedIds,
        };
    }, [dueCards, sessionRequeueIds, hydratedAccessibleCards, studyBookFilter, studyChapterFilter]);

    const currentCard = studyQueue.length > 0 ? studyQueue[0] : null;
    const isCurrentCardRequeued = currentCard ? requeuedIdSet.has(currentCard.id) : false;
    const totalDueToday = studyQueue.length + sessionCompleted;

    // Pratinjau interval tiap tombol rating untuk kartu aktif
    const ratingPreviews = useMemo(() => {
        if (!currentCard) return {};
        if (isCurrentCardRequeued) {
            const lockedPreview = formatIntervalPreview(currentCard.interval || 1);
            return {
                [RATING.AGAIN]: 'Sesi ini',
                [RATING.HARD]: lockedPreview,
                [RATING.GOOD]: lockedPreview,
                [RATING.EASY]: lockedPreview,
            };
        }
        return {
            [RATING.AGAIN]: 'Sesi ini',
            [RATING.HARD]: formatIntervalPreview(updateCardMetrics(currentCard, RATING.HARD).interval),
            [RATING.GOOD]: formatIntervalPreview(updateCardMetrics(currentCard, RATING.GOOD).interval),
            [RATING.EASY]: formatIntervalPreview(updateCardMetrics(currentCard, RATING.EASY).interval),
        };
    }, [currentCard, isCurrentCardRequeued]);

    // Confetti terkontrol via useEffect (sekali per sesi selesai, tidak berulang)
    useEffect(() => {
        if (!currentCard && sessionCompleted > 0 && !celebratedRef.current) {
            celebratedRef.current = true;
            setShowConfetti(true);
            const timer = setTimeout(() => setShowConfetti(false), 4000);
            return () => clearTimeout(timer);
        }
        if (currentCard) {
            celebratedRef.current = false;
        }
    }, [currentCard, sessionCompleted]);

    // Reset panel detail saat pindah kartu
    useEffect(() => {
        setShowKamusPanel(false);
        setShowIrabPanel(false);
        setShowPegonPanel(false);
        if (currentCard?.pegon_id) setActivePegonDialect('pegon_id');
        else if (currentCard?.pegon_su) setActivePegonDialect('pegon_su');
        else if (currentCard?.pegon_jv) setActivePegonDialect('pegon_jv');
    }, [currentCard?.id, currentCard?.pegon_id, currentCard?.pegon_su, currentCard?.pegon_jv]);

    const handleShowAnswer = useCallback(() => {
        setIsFlipped(true);
    }, []);

    const handleRating = useCallback((rating) => {
        if (!currentCard) return;

        const isAgain = rating === RATING.AGAIN;
        const shouldUpdateSrs = !isCurrentCardRequeued;

        setLastRatingSnapshot({
            cardId: currentCard.id,
            didUpdateSrs: shouldUpdateSrs,
            didIncrementCompleted: !isAgain,
            previousRequeueIds: sessionRequeueIds,
            previousMetrics: shouldUpdateSrs
                ? {
                    repetitions: currentCard.repetitions || 0,
                    interval: currentCard.interval || 0,
                    lapses: currentCard.lapses || 0,
                    easeFactor: currentCard.easeFactor || 2.5,
                    lastReviewedAt: currentCard.lastReviewedAt || null,
                    nextReviewDate: currentCard.nextReviewDate,
                }
                : null,
        });

        if (shouldUpdateSrs) {
            const newMetrics = updateCardMetrics({
                repetitions: currentCard.repetitions,
                interval: currentCard.interval,
                lapses: currentCard.lapses,
                easeFactor: currentCard.easeFactor,
            }, rating);
            updateFlashcard(currentCard.id, newMetrics);
        }

        if (isAgain) {
            setSessionRequeueIds((prev) => [...prev.filter((id) => id !== currentCard.id), currentCard.id]);
        } else {
            if (isCurrentCardRequeued) {
                setSessionRequeueIds((prev) => prev.filter((id) => id !== currentCard.id));
            }
            setSessionCompleted((prev) => prev + 1);
        }

        setIsFlipped(false);
    }, [currentCard, isCurrentCardRequeued, sessionRequeueIds, updateFlashcard]);

    const handleUndoLastRating = useCallback(() => {
        if (!lastRatingSnapshot) return;
        if (lastRatingSnapshot.didUpdateSrs && lastRatingSnapshot.previousMetrics) {
            updateFlashcard(lastRatingSnapshot.cardId, lastRatingSnapshot.previousMetrics);
        }
        setSessionRequeueIds(lastRatingSnapshot.previousRequeueIds || []);
        if (lastRatingSnapshot.didIncrementCompleted) {
            setSessionCompleted((prev) => Math.max(0, prev - 1));
        }
        setLastRatingSnapshot(null);
        setIsFlipped(false);
    }, [lastRatingSnapshot, updateFlashcard]);

    // Keyboard shortcuts bebas stale closure & ramah aksesibilitas tombol fokus
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!hasAccess || activeTab !== 'study' || isClearModalOpen || deleteConfirmId !== null || isSettingsModalOpen) return;
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
                if (lastRatingSnapshot) {
                    e.preventDefault();
                    handleUndoLastRating();
                    return;
                }
            }

            if (!currentCard) return;

            if (e.key === ' ') {
                e.preventDefault();
                if (!isFlipped) handleShowAnswer();
            } else if (e.key === 'Enter' && !isFlipped && e.target?.tagName !== 'BUTTON') {
                e.preventDefault();
                handleShowAnswer();
            } else if (isFlipped) {
                if (e.key === '1') handleRating(RATING.AGAIN);
                else if (e.key === '2') handleRating(RATING.HARD);
                else if (e.key === '3') handleRating(RATING.GOOD);
                else if (e.key === '4') handleRating(RATING.EASY);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        hasAccess, activeTab, currentCard, isFlipped,
        isClearModalOpen, deleteConfirmId, isSettingsModalOpen,
        lastRatingSnapshot, handleShowAnswer, handleRating, handleUndoLastRating
    ]);

    const handleJumpToContext = (card) => {
        if (!card?.bookSlug) return;
        const params = new URLSearchParams();
        if (card.chapterSlug) params.set('bab', card.chapterSlug);
        if (card.pIndex !== undefined && card.wIndex !== undefined) {
            params.set('focusWord', `${card.pIndex}-${card.wIndex}`);
        }
        navigate(`/book/${card.bookSlug}?${params.toString()}`);
    };

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e) => {
        if (!currentCard) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        const deltaY = e.changedTouches[0].clientY - touchStartY.current;
        if (Math.abs(deltaX) > 85 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
            if (!isFlipped) {
                if (deltaX < 0) handleShowAnswer();
            } else {
                if (deltaX < 0) handleRating(RATING.AGAIN);
                else handleRating(RATING.GOOD);
            }
        }
    };

    const confirmClearAll = () => {
        // Hanya hapus kartu dari kitab yang bisa diakses (atau semua jika VIP)
        const accessibleIdSet = new Set(accessiblePointers.map((c) => c.id));
        setFlashcards((prev) => prev.filter((c) => !accessibleIdSet.has(c.id)));
        setSessionRequeueIds((prev) => prev.filter((id) => !accessibleIdSet.has(id)));
        setLastRatingSnapshot(null);
        setIsClearModalOpen(false);
    };

    const confirmDeleteCard = () => {
        if (deleteConfirmId) {
            removeFlashcard(deleteConfirmId);
            setSessionRequeueIds((prev) => prev.filter((id) => id !== deleteConfirmId));
            setDeleteConfirmId(null);
        }
    };

    // Daftar kartu gabungan untuk Koleksi Kata (aktif + terkunci)
    const allManageCards = useMemo(() => {
        return [...hydratedAccessibleCards, ...lockedCardsDisplay];
    }, [hydratedAccessibleCards, lockedCardsDisplay]);

    const filteredCards = useMemo(() => {
        let cards = [...allManageCards];

        if (bookFilter) {
            cards = cards.filter((c) => c.bookSlug === bookFilter);
        }
        if (lessonFilter) {
            cards = cards.filter((c) => c.lessonTitle === lessonFilter);
        }
        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            cards = cards.filter((c) =>
                (c.berharakat || '').includes(q) ||
                (c.gundul || '').includes(q) ||
                (c.terjemahan || '').toLowerCase().includes(q) ||
                (c.bookTitle || '').toLowerCase().includes(q) ||
                (c.lessonTitle || '').toLowerCase().includes(q)
            );
        }

        cards.sort((a, b) => {
            let valA;
            let valB;
            if (sortBy === 'nextReviewDate') {
                valA = new Date(a.nextReviewDate);
                valB = new Date(b.nextReviewDate);
            } else {
                valA = String(a[sortBy] || '').toLowerCase();
                valB = String(b[sortBy] || '').toLowerCase();
            }
            if (valA < valB) return sortAsc ? -1 : 1;
            if (valA > valB) return sortAsc ? 1 : -1;
            return 0;
        });

        return cards;
    }, [allManageCards, bookFilter, lessonFilter, searchQuery, sortBy, sortAsc]);

    const handleSort = (column) => {
        if (sortBy === column) {
            setSortAsc((prev) => !prev);
        } else {
            setSortBy(column);
            setSortAsc(true);
        }
    };

    const sortIcon = (column) => {
        if (sortBy !== column) return '';
        return sortAsc ? ' ↑' : ' ↓';
    };

    // Loading auth state
    if (authLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center py-16 px-4 space-y-3">
                <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                <div className="text-xs text-muted-foreground font-medium animate-pulse">Memeriksa status akses...</div>
            </div>
        );
    }

    // Gate 1 & 2: Belum Login atau Belum Berlangganan VIP / Sewa / Beli Kitab
    if (!user || !hasAccess) {
        return (
            <div className="container mx-auto max-w-2xl pt-8 pb-16 px-4 animate-in fade-in">
                <div className="bg-card text-card-foreground border border-border rounded-3xl shadow-lg p-6 sm:p-10 text-center space-y-6">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold uppercase tracking-wider border border-amber-500/30">
                        <Crown className="w-3.5 h-3.5" />
                        <span>Fitur Eksklusif VIP & Sewa Kitab</span>
                    </div>

                    <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary border border-primary/25 mx-auto flex items-center justify-center">
                        <Lock className="w-8 h-8" />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                            Pusat Menghafal (Flashcard SRS)
                        </h1>
                        <p className="text-sm text-muted-foreground leading-relaxed max-w-lg mx-auto">
                            {!user
                                ? 'Masuk akun Google terlebih dahulu dan aktifkan langganan VIP atau sewa/beli kitab untuk menikmati fitur muroja\'ah kosakata berbasis Spaced Repetition.'
                                : 'Fitur Flashcard tersedia eksklusif bagi pengguna berlangganan VIP (semua kitab) atau penyewa/pembeli kitab aktif (khusus kitab yang disewa/dibeli).'}
                        </p>
                    </div>

                    {user && lockedPointers.length > 0 && (
                        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-medium leading-relaxed">
                            🔒 Anda memiliki <strong>{lockedPointers.length} kartu hafalan tersimpan</strong> yang sedang terkunci karena masa VIP atau sewa kitab telah berakhir. Aktifkan kembali akses Anda untuk melanjutkan muroja'ah tanpa kehilangan progres.
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
                        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60">
                            <div className="text-xs font-bold text-foreground mb-1">🧠 Jadwal SM-2</div>
                            <p className="text-[11px] text-muted-foreground">Pengulangan otomatis sesuai tingkat ingatan Anda.</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60">
                            <div className="text-xs font-bold text-foreground mb-1">👁️ Konteks Progresif</div>
                            <p className="text-[11px] text-muted-foreground">Uji kata gundul lalu buka kata sekitar bila lupa.</p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60">
                            <div className="text-xs font-bold text-foreground mb-1">📖 Kamus, I'rab & Pegon</div>
                            <p className="text-[11px] text-muted-foreground">Analisis lengkap tersedia langsung di balik kartu.</p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                        {!user && (
                            <button
                                type="button"
                                onClick={signInWithGoogle}
                                className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-all shadow-md cursor-pointer"
                            >
                                Masuk dengan Google
                            </button>
                        )}
                        <Link
                            to="/katalog"
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-all shadow-md"
                        >
                            <span>Lihat Paket VIP & Sewa Kitab</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const renderBackSide = (card) => {
        const hasPegonId = Boolean(card.pegon_id && card.pegon_id.trim());
        const hasPegonSu = Boolean(card.pegon_su && card.pegon_su.trim());
        const hasPegonJv = Boolean(card.pegon_jv && card.pegon_jv.trim());
        const hasAnyPegon = hasPegonId || hasPegonSu || hasPegonJv;
        const hasIrab = Boolean(card.irab && card.irab.trim());
        const hasKamusField = Boolean(card.kamus && card.kamus.trim());
        const hasArabicWord = Boolean(card.berharakat || card.gundul);

        const activePegonText =
            activePegonDialect === 'pegon_su'
                ? card.pegon_su
                : activePegonDialect === 'pegon_jv'
                    ? card.pegon_jv
                    : card.pegon_id;

        const isPegonDefault = defaultFlashcardLang.startsWith('pegon_');
        const defaultPegonText =
            defaultFlashcardLang === 'pegon_su'
                ? card.pegon_su
                : defaultFlashcardLang === 'pegon_jv'
                    ? card.pegon_jv
                    : card.pegon_id;
        const hasDefaultPegonText = Boolean(defaultPegonText && defaultPegonText.trim());
        const showingPegonAsMain = isPegonDefault && hasDefaultPegonText;

        const defaultLangLabelMap = {
            indonesia: 'Terjemahan',
            pegon_id: 'Terjemah Pegon Indonesia',
            pegon_su: 'Terjemah Pegon Sunda',
            pegon_jv: 'Terjemah Pegon Jawa',
        };

        return (
            <div className="p-6 sm:p-10 flex flex-col min-h-[320px] h-full bg-card text-card-foreground rounded-2xl shadow-md border border-border border-b-4 border-b-primary relative">
                {/* Bar Atas Kartu Belakang */}
                <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full truncate max-w-[55%]">
                        {card.bookTitle} · {card.lessonTitle}
                    </span>
                    <button
                        type="button"
                        onClick={() => handleJumpToContext(card)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg transition-colors border border-primary/20 cursor-pointer shrink-0"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Lihat Konteks</span>
                    </button>
                </div>

                {/* Kata Arab + Konteks */}
                <div className="my-4 flex flex-col items-center justify-center">
                    {renderProgressiveContext(card, contextLevel, true, showLogatOnCard, settings)}
                </div>

                {/* Konten Utama (Sesuai Default: Indonesia Latin atau Pegon) */}
                <div className="text-center py-4 border-y border-border/60 mb-4">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                        {showingPegonAsMain
                            ? defaultLangLabelMap[defaultFlashcardLang]
                            : isPegonDefault
                                ? 'Terjemahan (Fallback Indonesia Latin)'
                                : 'Terjemahan'}
                    </span>
                    {showingPegonAsMain ? (
                        <div className="text-2xl sm:text-3xl font-bold font-arabic text-primary leading-relaxed" dir="rtl">
                            {defaultPegonText}
                        </div>
                    ) : (
                        <div className="text-xl sm:text-2xl font-bold text-primary">
                            {card.terjemahan || <span className="text-sm font-normal text-muted-foreground italic">(Terjemahan tidak tersedia)</span>}
                        </div>
                    )}
                </div>

                {/* Bar Tombol Opsi Tambahan: Kamus, I'rab, Pegon / Latin */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                        type="button"
                        disabled={!hasArabicWord && !hasKamusField}
                        onClick={() => setShowKamusPanel((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${showKamusPanel
                            ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                            : 'bg-muted/50 hover:bg-muted text-foreground border-border'
                            }`}
                    >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Kamus</span>
                    </button>

                    <button
                        type="button"
                        disabled={!hasIrab}
                        onClick={() => setShowIrabPanel((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${showIrabPanel
                            ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                            : 'bg-muted/50 hover:bg-muted text-foreground border-border'
                            }`}
                        title={!hasIrab ? 'Data I\'rab tidak tersedia untuk kata ini' : 'Tampilkan penjelasan I\'rab'}
                    >
                        <Tag className="w-3.5 h-3.5" />
                        <span>I'rab</span>
                    </button>

                    <button
                        type="button"
                        disabled={showingPegonAsMain ? !card.terjemahan : !hasAnyPegon}
                        onClick={() => setShowPegonPanel((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${showPegonPanel
                            ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                            : 'bg-muted/50 hover:bg-muted text-foreground border-border'
                            }`}
                        title={
                            showingPegonAsMain
                                ? 'Tampilkan Terjemahan Indonesia Latin'
                                : !hasAnyPegon
                                    ? 'Data Pegon tidak tersedia untuk kata ini'
                                    : 'Tampilkan makna gandul Pegon'
                        }
                    >
                        <Feather className="w-3.5 h-3.5" />
                        <span>{showingPegonAsMain ? 'Indonesia Latin' : 'Pegon'}</span>
                    </button>
                </div>

                {/* Panel Opsi: Pegon atau Indonesia Latin (jika default-nya Pegon) */}
                {showPegonPanel && (showingPegonAsMain ? Boolean(card.terjemahan) : hasAnyPegon) && (
                    <div className="mt-4 p-4 rounded-2xl bg-muted/40 border border-border animate-in fade-in duration-150 space-y-2.5">
                        {showingPegonAsMain ? (
                            <>
                                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                    Terjemahan Indonesia (Latin)
                                </span>
                                <p className="text-base sm:text-lg font-semibold text-foreground">
                                    {card.terjemahan}
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                        Makna Gandul Pegon
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {hasPegonId && (
                                            <button
                                                type="button"
                                                onClick={() => setActivePegonDialect('pegon_id')}
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${activePegonDialect === 'pegon_id' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground border border-border'
                                                    }`}
                                            >
                                                ID
                                            </button>
                                        )}
                                        {hasPegonSu && (
                                            <button
                                                type="button"
                                                onClick={() => setActivePegonDialect('pegon_su')}
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${activePegonDialect === 'pegon_su' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground border border-border'
                                                    }`}
                                            >
                                                SU
                                            </button>
                                        )}
                                        {hasPegonJv && (
                                            <button
                                                type="button"
                                                onClick={() => setActivePegonDialect('pegon_jv')}
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${activePegonDialect === 'pegon_jv' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground border border-border'
                                                    }`}
                                            >
                                                JV
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <p className="font-arabic text-xl text-right text-foreground leading-relaxed" dir="rtl">
                                    {activePegonText}
                                </p>
                            </>
                        )}
                    </div>
                )}

                {/* Panel Opsi: I'rab */}
                {showIrabPanel && hasIrab && (
                    <div className="mt-4 p-4 rounded-2xl bg-muted/40 border border-border animate-in fade-in duration-150 space-y-1.5">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Penjelasan I'rab
                        </span>
                        <p className="font-arabic text-lg sm:text-xl text-right text-foreground leading-loose" dir="rtl">
                            {card.irab}
                        </p>
                    </div>
                )}

                {/* Panel Opsi: Kamus */}
                {showKamusPanel && (
                    <div className="mt-4 p-4 rounded-2xl bg-muted/30 border border-border animate-in fade-in duration-150 space-y-3 text-left">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-primary">
                            Kamus & Leksikon Kata
                        </span>
                        {hasKamusField && (
                            <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-xs sm:text-sm text-foreground leading-relaxed">
                                {card.kamus}
                            </div>
                        )}
                        {hasArabicWord && (
                            <DictionaryContent
                                arabicWord={card.berharakat || card.gundul}
                                explicitLexicon={card.lexicon}
                                bookFeatures={card.bookFeatures}
                            />
                        )}
                    </div>
                )}
            </div>
        );
    };

    const renderFrontSide = (card) => (
        <div className="p-6 sm:p-10 flex flex-col items-center justify-center min-h-[320px] h-full bg-card text-card-foreground rounded-2xl shadow-md border border-border border-b-4 border-b-primary relative">
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                {requeuedIdSet.has(card.id) ? (
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2.5 py-1 rounded-full truncate max-w-[60%]">
                        Ulangi Sesi Ini
                    </span>
                ) : (
                    <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full truncate max-w-[60%]">
                        {/* {card.bookTitle} · {card.lessonTitle} */}
                    </span>
                )}
                <span className="bg-primary/15 text-primary text-xs font-bold px-3 py-1 rounded-full shrink-0">
                    Sisa: {studyQueue.length} kartu
                </span>
            </div>
            <div className="mt-8 w-full flex flex-col items-center justify-center flex-1">
                {renderProgressiveContext(card, contextLevel, showHarakatOnFront, showLogatOnCard, settings)}
            </div>
        </div>
    );

    const renderStudyMode = () => {
        if (isResolving && accessiblePointers.length > 0 && Object.keys(resolvedMap).length === 0) {
            return (
                <div className="flex flex-col items-center justify-center p-12 bg-card border border-border rounded-2xl text-center space-y-3">
                    <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground font-medium">Memuat teks naskah kitab untuk flashcard...</p>
                </div>
            );
        }

        if (!currentCard) {
            return (
                <div className="flex flex-col items-center justify-center p-10 sm:p-12 bg-card border border-border rounded-2xl shadow-xs text-center animate-in fade-in relative overflow-hidden">
                    {showConfetti && (
                        <div className="absolute inset-0 pointer-events-none overflow-hidden">
                            {Array.from({ length: 24 }).map((_, i) => (
                                <span
                                    key={i}
                                    className="absolute rounded-sm"
                                    style={{
                                        width: `${(i % 4) * 2 + 5}px`,
                                        height: `${(i % 4) * 2 + 5}px`,
                                        backgroundColor: ['#14b8a6', '#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'][i % 6],
                                        left: `${(i * 4.2) % 100}%`,
                                        top: '-10%',
                                        animation: `confettiFall ${1.6 + (i % 5) * 0.3}s ease-in ${(i % 6) * 0.12}s forwards`,
                                    }}
                                />
                            ))}
                            <style>{`
                                @keyframes confettiFall {
                                    0% { transform: translateY(0) rotate(0deg); opacity: 1; }
                                    100% { transform: translateY(480px) rotate(540deg); opacity: 0; }
                                }
                            `}</style>
                        </div>
                    )}
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                        <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Semua Kartu Tuntas!</h2>
                    <p className="text-sm text-muted-foreground max-w-md">
                        {sessionCompleted > 0 ? (
                            <>Anda baru saja menyelesaikan <strong className="text-primary">{sessionCompleted} kartu</strong> dalam sesi ini. Luar biasa!</>
                        ) : accessiblePointers.length > 0 ? (
                            'Tidak ada kartu yang jatuh tempo saat ini. Kembali lagi nanti sesuai jadwal muroja\'ah Anda.'
                        ) : (
                            'Belum ada kata yang disimpan ke flashcard. Buka kitab yang Anda miliki lalu ketuk kata untuk menyimpannya.'
                        )}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="mt-6 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl transition-all shadow-md cursor-pointer"
                    >
                        Jelajahi Perpustakaan Kitab
                    </button>
                </div>
            );
        }

        const maxContext = appConfig.flashcard?.maxContextLevel ?? 5;
        const enable3D = settings?.enable3DFlashcard ?? (appConfig.flashcard?.enable3DFlip !== false);

        return (
            <div className="max-w-2xl mx-auto w-full animate-in fade-in relative">
                {totalDueToday > 0 && (
                    <div className="mb-4">
                        <div className="flex justify-between items-center text-xs text-muted-foreground mb-1">
                            <span>Progres sesi</span>
                            <span className="font-bold text-primary">{sessionCompleted}/{totalDueToday}</span>
                        </div>
                        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${totalDueToday > 0 ? (sessionCompleted / totalDueToday) * 100 : 0}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row justify-between items-center mb-5 gap-3">
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-center sm:justify-start">
                        <h2 className="text-lg font-bold text-foreground">Ujian Memori</h2>
                        {accessibleBookOptions.length > 1 && (
                            <select
                                value={studyBookFilter}
                                onChange={(e) => {
                                    setStudyBookFilter(e.target.value);
                                    setStudyChapterFilter('');
                                    setSessionCompleted(0);
                                    setIsFlipped(false);
                                }}
                                className="bg-card border border-border rounded-lg text-xs px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 max-w-[160px]"
                            >
                                <option value="">Semua Kitab</option>
                                {accessibleBookOptions.map((b) => (
                                    <option key={b.slug} value={b.slug}>{b.title}</option>
                                ))}
                            </select>
                        )}
                        {accessibleChapterOptions.length > 1 && (
                            <select
                                value={studyChapterFilter}
                                onChange={(e) => {
                                    setStudyChapterFilter(e.target.value);
                                    setSessionCompleted(0);
                                    setIsFlipped(false);
                                }}
                                className="bg-card border border-border rounded-lg text-xs px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 max-w-[160px]"
                            >
                                <option value="">Semua Bab</option>
                                {accessibleChapterOptions.map((ch) => (
                                    <option key={ch.slug} value={ch.slug}>{ch.title}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    <div className="inline-flex rounded-full shadow-xs border border-border bg-card overflow-hidden" role="group">
                        <button
                            type="button"
                            onClick={() => {
                                updateSettings({ flashcardShuffle: !shuffleEnabled });
                                setIsFlipped(false);
                            }}
                            className={`px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${shuffleEnabled ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                            title={shuffleEnabled ? 'Urutan Acak (Aktif)' : 'Urutan Acak (Nonaktif)'}
                        >
                            <Shuffle className="w-4 h-4" />
                        </button>

                        <button
                            type="button"
                            onClick={() => updateSettings({ flashcardShowHarakat: !showHarakatOnFront })}
                            className={`px-3.5 py-2 text-sm font-medium transition-colors border-l border-border cursor-pointer ${showHarakatOnFront ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                            title={showHarakatOnFront ? 'Harakat Depan Tampil' : 'Harakat Depan Tersembunyi'}
                        >
                            <span className="font-arabic text-base leading-none">{showHarakatOnFront ? 'حَ' : 'ح'}</span>
                        </button>

                        {/* Toggle Simbol Logat di Samping Tombol Harakat */}
                        <button
                            type="button"
                            onClick={() => updateSettings({ flashcardShowLogat: !showLogatOnCard })}
                            className={`px-3.5 py-2 text-sm font-medium transition-colors border-l border-border cursor-pointer flex items-center justify-center ${showLogatOnCard ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                            title={showLogatOnCard ? 'Simbol Logat Tampil (Aktif)' : 'Simbol Logat Tersembunyi'}
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" className="pointer-events-none">
                                {showLogatOnCard ? (
                                    <g className="font-arabic">
                                        <text x="17" y="9" textAnchor="middle" fontSize="0.65rem" fontWeight="bold" fill="currentColor">م</text>
                                        <text x="9" y="19" textAnchor="middle" fontSize="1.25rem" fill="currentColor">ع</text>
                                    </g>
                                ) : (
                                    <text x="50%" y="17" textAnchor="middle" className="font-arabic" fontSize="1.3rem" fill="currentColor">ع</text>
                                )}
                            </svg>
                        </button>

                        <div
                            className={`flex items-center border-l border-border transition-colors ${contextLevel > 0 ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}
                            title={`Konteks Bertahap (Maks ${maxContext} kata)`}
                        >
                            <button
                                type="button"
                                onClick={() => updateSettings({ flashcardContextLevel: Math.max(0, contextLevel - 1) })}
                                disabled={contextLevel <= 0}
                                className="w-8 h-9 flex items-center justify-center text-sm font-bold disabled:opacity-30 hover:bg-muted/60 cursor-pointer"
                                aria-label="Kurangi Konteks"
                            >
                                −
                            </button>
                            <button
                                type="button"
                                onClick={() => updateSettings({ flashcardContextLevel: 0 })}
                                disabled={contextLevel === 0}
                                title={contextLevel > 0 ? 'Klik untuk reset konteks ke 0' : 'Konteks saat ini 0'}
                                className="px-1.5 h-9 flex items-center justify-center text-xs font-bold font-mono select-none hover:bg-muted/60 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default"
                                aria-label="Reset Konteks ke 0"
                            >
                                {contextLevel > 0 ? `+${contextLevel}` : '0'}
                            </button>
                            <button
                                type="button"
                                onClick={() => updateSettings({ flashcardContextLevel: Math.min(maxContext, contextLevel + 1) })}
                                disabled={contextLevel >= maxContext}
                                className="w-8 h-9 flex items-center justify-center text-sm font-bold disabled:opacity-30 hover:bg-muted/60 cursor-pointer"
                                aria-label="Tambah Konteks"
                            >
                                +
                            </button>
                        </div>

                        {/* Tombol Pengaturan Flashcard Ringkas */}
                        <button
                            type="button"
                            onClick={() => setIsSettingsModalOpen(true)}
                            className="px-3.5 py-2 text-sm font-medium transition-colors border-l border-border text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            title="Pengaturan Terjemah Default & Tampilan Flashcard"
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Area Kartu */}
                <div
                    className="mb-6 relative min-h-[320px]"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    <div
                        key={`main-${currentCard.id}`}
                        className="w-full relative z-10"
                        style={{ perspective: enable3D ? '1000px' : 'none' }}
                    >
                        <div
                            className="transition-all duration-500 ease-in-out w-full grid grid-cols-1 grid-rows-1"
                            style={{
                                transformStyle: enable3D ? 'preserve-3d' : 'flat',
                                transform: isFlipped && enable3D ? 'rotateY(180deg)' : 'none',
                            }}
                        >
                            <div
                                className="w-full col-start-1 row-start-1"
                                style={{
                                    backfaceVisibility: enable3D ? 'hidden' : 'visible',
                                    display: (!enable3D && isFlipped) ? 'none' : 'block',
                                }}
                            >
                                {renderFrontSide(currentCard)}
                            </div>

                            <div
                                className="w-full col-start-1 row-start-1"
                                style={{
                                    backfaceVisibility: enable3D ? 'hidden' : 'visible',
                                    transform: enable3D ? 'rotateY(180deg)' : 'none',
                                    display: enable3D ? 'block' : (isFlipped ? 'block' : 'none'),
                                }}
                            >
                                {renderBackSide(currentCard)}
                            </div>
                        </div>
                    </div>
                </div>

                {!isFlipped ? (
                    <button
                        type="button"
                        onClick={handleShowAnswer}
                        className="w-full py-4 text-base sm:text-lg font-bold text-primary-foreground bg-primary hover:bg-primary/90 rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer"
                    >
                        Tampilkan Jawaban
                    </button>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 animate-in fade-in">
                        {[
                            { rating: RATING.AGAIN, emoji: '😩', label: 'Lagi', btnClass: 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30' },
                            { rating: RATING.HARD, emoji: '🤔', label: 'Sulit', btnClass: 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30' },
                            { rating: RATING.GOOD, emoji: '😊', label: 'Baik', btnClass: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
                            { rating: RATING.EASY, emoji: '😎', label: 'Mudah', btnClass: 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 border-sky-500/30' },
                        ].map(({ rating, emoji, label, btnClass }) => (
                            <button
                                key={rating}
                                type="button"
                                onClick={() => handleRating(rating)}
                                className={`py-3 px-2 flex flex-col items-center justify-center rounded-xl font-bold transition-colors border cursor-pointer ${btnClass}`}
                            >
                                <span className="text-xl mb-0.5">{emoji}</span>
                                <span className="text-xs uppercase tracking-wider">{label}</span>
                                <span className="text-[10px] font-mono opacity-80 mt-0.5">
                                    {ratingPreviews[rating] || '1h'}
                                </span>
                            </button>
                        ))}
                    </div>
                )}

                {lastRatingSnapshot && (
                    <div className="flex justify-center mt-4">
                        <button
                            type="button"
                            onClick={handleUndoLastRating}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-muted/70 hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground border border-border transition-colors cursor-pointer"
                            title="Urungkan penilaian terakhir (Z)"
                        >
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>Urungkan Penilaian Terakhir</span>
                        </button>
                    </div>
                )}

                <p className="text-center text-xs text-muted-foreground mt-4 hidden md:block">
                    Tekan <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Spasi</kbd> untuk membuka jawaban, lalu <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">1</kbd>-<kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">4</kbd> untuk menilai
                </p>
                <p className="text-center text-xs text-muted-foreground mt-3 md:hidden">
                    Geser kartu ke kiri/kanan untuk navigasi cepat
                </p>
            </div>
        );
    };

    const renderManageMode = () => {
        const avgEf = hydratedAccessibleCards.length > 0
            ? (hydratedAccessibleCards.reduce((sum, c) => sum + (c.easeFactor || 2.5), 0) / hydratedAccessibleCards.length).toFixed(1)
            : '—';

        return (
            <div className="bg-card text-card-foreground rounded-2xl shadow-xs border border-border p-5 sm:p-6 animate-in fade-in">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-foreground">Koleksi Flashcard ({allManageCards.length})</h2>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                            Daftar kosakata pilihan Anda yang tersinkronisasi ke akun.
                        </p>
                    </div>
                    {accessiblePointers.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setIsClearModalOpen(true)}
                            className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold rounded-xl transition-colors text-xs sm:text-sm border border-rose-500/20 cursor-pointer"
                        >
                            Hapus Kartu Aktif
                        </button>
                    )}
                </div>

                {allManageCards.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        <div className="bg-primary/10 rounded-xl p-3 text-center border border-primary/15">
                            <div className="text-2xl font-bold text-primary">{allManageCards.length}</div>
                            <div className="text-xs text-muted-foreground">Total Kartu</div>
                        </div>
                        <div className="bg-amber-500/10 rounded-xl p-3 text-center border border-amber-500/15">
                            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{dueCards.length}</div>
                            <div className="text-xs text-muted-foreground">Jatuh Tempo</div>
                        </div>
                        <div className="bg-muted/60 rounded-xl p-3 text-center border border-border">
                            <div className="text-2xl font-bold text-foreground">{lockedCardsDisplay.length}</div>
                            <div className="text-xs text-muted-foreground">Terkunci</div>
                        </div>
                        <div className="bg-sky-500/10 rounded-xl p-3 text-center border border-sky-500/15">
                            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">{avgEf}</div>
                            <div className="text-xs text-muted-foreground">Rata-rata EF</div>
                        </div>
                    </div>
                )}

                {allManageCards.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-border rounded-xl">
                        <Bookmark className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                        <p className="text-foreground font-semibold">Belum ada flashcard yang disimpan.</p>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 max-w-md mx-auto">
                            Buka kitab yang Anda sewa/miliki (atau kitab apa pun bagi VIP), lalu ketuk kata untuk menyimpannya.
                        </p>
                        <Link
                            to="/"
                            className="inline-block mt-4 px-4 py-2 bg-primary/10 text-primary rounded-xl text-sm font-bold hover:bg-primary/20 transition-colors"
                        >
                            Mulai Membaca
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="flex flex-col md:flex-row gap-3 mb-4">
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="text"
                                    placeholder="Cari kata, terjemahan, kitab, atau bab..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                                />
                            </div>
                            <select
                                value={bookFilter}
                                onChange={(e) => setBookFilter(e.target.value)}
                                className="bg-background border border-input rounded-xl text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 md:w-48"
                            >
                                <option value="">Semua Kitab</option>
                                {[...new Map(allManageCards.map((c) => [c.bookSlug, c.bookTitle])).entries()].map(([slug, title]) => (
                                    <option key={slug} value={slug}>{title}</option>
                                ))}
                            </select>
                            <select
                                value={lessonFilter}
                                onChange={(e) => setLessonFilter(e.target.value)}
                                className="bg-background border border-input rounded-xl text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 md:w-48"
                            >
                                <option value="">Semua Bab</option>
                                {[...new Set(allManageCards.map((c) => c.lessonTitle).filter(Boolean))].sort().map((title) => (
                                    <option key={title} value={title}>{title}</option>
                                ))}
                            </select>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                                        <th className="p-3 font-semibold cursor-pointer hover:text-primary" onClick={() => handleSort('berharakat')}>Kata{sortIcon('berharakat')}</th>
                                        <th className="p-3 font-semibold">Terjemahan & Info</th>
                                        <th className="p-3 font-semibold hidden md:table-cell cursor-pointer hover:text-primary" onClick={() => handleSort('bookTitle')}>Kitab & Bab{sortIcon('bookTitle')}</th>
                                        <th className="p-3 font-semibold text-center cursor-pointer hover:text-primary" onClick={() => handleSort('nextReviewDate')}>Jadwal{sortIcon('nextReviewDate')}</th>
                                        <th className="p-3 text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCards.map((card) => {
                                        const isLocked = Boolean(card.isLocked);
                                        const reviewDate = new Date(card.nextReviewDate);
                                        const isDue = reviewDate <= new Date();

                                        return (
                                            <tr key={card.id} className={`border-b border-border/50 transition-colors ${isLocked ? 'opacity-70 bg-muted/20' : 'hover:bg-muted/30'}`}>
                                                <td className="p-3 font-arabic text-xl" dir="rtl">
                                                    {isLocked ? (
                                                        <span className="text-xs font-sans text-muted-foreground flex items-center gap-1" dir="ltr">
                                                            <Lock className="w-3.5 h-3.5 text-amber-500" /> Terkunci
                                                        </span>
                                                    ) : (
                                                        card.berharakat || '—'
                                                    )}
                                                </td>
                                                <td className="p-3">
                                                    {isLocked ? (
                                                        <div className="space-y-1">
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                                                <Lock className="w-3 h-3" /> Masa Sewa Berakhir
                                                            </span>
                                                            <div className="md:hidden text-xs text-muted-foreground">{card.bookTitle}</div>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="font-medium text-sm text-foreground">{card.terjemahan || '—'}</div>
                                                            <div className="flex flex-wrap gap-1 mt-1">
                                                                {card.irab && <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">I'rab</span>}
                                                                {(card.pegon_id || card.pegon_su || card.pegon_jv) && <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground">Pegon</span>}
                                                                {card.kamus && <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary">Kamus</span>}
                                                            </div>
                                                        </>
                                                    )}
                                                </td>
                                                <td className="p-3 text-xs hidden md:table-cell">
                                                    {isLocked ? (
                                                        <Link to="/katalog" className="text-amber-600 dark:text-amber-400 font-semibold hover:underline inline-flex items-center gap-1">
                                                            <span>{card.bookTitle}</span>
                                                            <span>(Perpanjang →)</span>
                                                        </Link>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleJumpToContext(card)}
                                                            className="text-primary hover:underline font-medium text-left inline-flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <span>{card.bookTitle} · {card.lessonTitle}</span>
                                                            <ExternalLink className="w-3 h-3 opacity-70" />
                                                        </button>
                                                    )}
                                                </td>
                                                <td className="p-3 text-xs text-center">
                                                    {isLocked ? (
                                                        <span className="text-muted-foreground">—</span>
                                                    ) : isDue ? (
                                                        <span className="px-2 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 rounded-full font-bold">Sekarang</span>
                                                    ) : (
                                                        <span className="text-muted-foreground">{reviewDate.toLocaleDateString('id-ID')}</span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteConfirmId(card.id)}
                                                        className="text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 p-2 rounded-full transition-colors cursor-pointer"
                                                        title="Hapus kartu"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {filteredCards.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="p-8 text-center text-muted-foreground text-sm">
                                                Tidak ditemukan kartu yang cocok.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        );
    };

    return (
        <div className="container mx-auto max-w-4xl pt-4 sm:pt-8 pb-16 px-2 sm:px-4">
            <ConfirmationModal
                isOpen={isClearModalOpen}
                title="Hapus Semua Kartu Aktif?"
                message="Tindakan ini tidak dapat dibatalkan. Anda yakin ingin menghapus semua kartu flashcard dari kitab yang aktif?"
                onConfirm={confirmClearAll}
                onCancel={() => setIsClearModalOpen(false)}
                confirmText="Hapus Semua"
                variant="danger"
            />

            <ConfirmationModal
                isOpen={deleteConfirmId !== null}
                title="Hapus Kata Ini?"
                message="Kata ini akan dihapus dari koleksi flashcard Anda."
                onConfirm={confirmDeleteCard}
                onCancel={() => setDeleteConfirmId(null)}
                confirmText="Hapus"
                variant="danger"
            />

            {/* Dialog Ringkas Pengaturan Flashcard */}
            {isSettingsModalOpen && (
                <div
                    className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in"
                    onClick={() => setIsSettingsModalOpen(false)}
                >
                    <div
                        className="bg-card text-card-foreground border border-border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2">
                                <SlidersHorizontal className="w-4 h-4 text-primary" />
                                <h3 className="text-base font-bold text-foreground">Pengaturan Flashcard</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsSettingsModalOpen(false)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                aria-label="Tutup"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-2.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                Terjemah Utama Default (Sisi Belakang)
                            </label>
                            <div className="space-y-2">
                                {availableTranslationOptions.map((opt) => {
                                    const isSelected = defaultFlashcardLang === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            disabled={!opt.available && !isSelected}
                                            onClick={() => updateSettings({ flashcardDefaultLang: opt.id })}
                                            className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${isSelected
                                                ? 'bg-primary/10 border-primary text-foreground shadow-2xs'
                                                : 'bg-background hover:bg-muted/50 border-border text-foreground'
                                                }`}
                                        >
                                            <div>
                                                <div className="text-xs sm:text-sm font-bold flex items-center gap-2">
                                                    <span>{opt.label}</span>
                                                    {!opt.available && (
                                                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                                            Belum ada di koleksi
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground mt-0.5">{opt.sub}</div>
                                            </div>
                                            {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Jika suatu kartu tidak memiliki makna Pegon pilihan Anda, sistem otomatis menampilkan Indonesia Latin sebagai cadangan.
                            </p>
                        </div>

                        <div className="pt-2 border-t border-border flex items-center justify-between">
                            <div>
                                <div className="text-xs font-bold text-foreground">Animasi Flip 3D Kartu</div>
                                <div className="text-[11px] text-muted-foreground">Efek membalik kartu secara 3 dimensi</div>
                            </div>
                            <input
                                type="checkbox"
                                checked={settings?.enable3DFlashcard ?? (appConfig.flashcard?.enable3DFlip !== false)}
                                onChange={(e) => updateSettings({ enable3DFlashcard: e.target.checked })}
                                className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                            />
                        </div>

                        {/* Pengingat Harian Push Notification */}
                        <div className="pt-3 border-t border-border space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-start gap-2">
                                    <Bell className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-bold text-foreground">Pengingat Muroja&apos;ah Harian</div>
                                        <div className="text-[11px] text-muted-foreground">
                                            Notifikasi push jika ada kartu jatuh tempo (otomatis nonaktif jika masa akses habis)
                                        </div>
                                    </div>
                                </div>
                                <input
                                    type="checkbox"
                                    disabled={isSavingReminder || !isPushNotificationSupported()}
                                    checked={reminderEnabled}
                                    onChange={(e) => handleToggleReminder(e.target.checked)}
                                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer disabled:opacity-40"
                                />
                            </div>

                            {reminderEnabled && (
                                <div className="flex items-center justify-between gap-2 bg-muted/40 border border-border rounded-xl px-3 py-2">
                                    <span className="text-[11px] font-semibold text-foreground">Jam Pengingat</span>
                                    <select
                                        value={reminderHour}
                                        disabled={isSavingReminder}
                                        onChange={(e) => handleChangeReminderHour(e.target.value)}
                                        className="px-2.5 py-1 rounded-lg bg-background border border-border text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                                    >
                                        {[5, 6, 8, 9, 12, 16, 18, 20, 21, 22].map((h) => (
                                            <option key={h} value={h}>
                                                {String(h).padStart(2, '0')}:00
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {!isPushNotificationSupported() && (
                                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                    Browser/perangkat ini belum mendukung Web Push Notification.
                                </p>
                            )}

                            {isPushNotificationSupported() && getPushPermissionState() === 'denied' && (
                                <p className="text-[11px] text-destructive">
                                    Izin notifikasi diblokir browser. Aktifkan izin notifikasi di pengaturan situs terlebih dahulu.
                                </p>
                            )}

                            {reminderFeedback && (
                                <p className={`text-[11px] font-medium ${reminderFeedback.type === 'error' ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                    {reminderFeedback.text}
                                </p>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsSettingsModalOpen(false)}
                            className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                            Selesai
                        </button>
                    </div>
                </div>
            )}

            <header className="mb-8 border-b border-border pb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="text-center md:text-left">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary mb-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isPro ? 'Akses Penuh VIP' : 'Akses Kitab Aktif'}</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground">Pusat Menghafal</h1>
                    <p className="text-muted-foreground text-xs sm:text-sm mt-1">
                        Muroja'ah kosakata kitab kuning dengan metode Spaced Repetition (SM-2).
                    </p>
                </div>

                {allManageCards.length > 0 && (
                    <div className="p-1 bg-muted rounded-xl flex border border-border shrink-0">
                        <button
                            type="button"
                            onClick={() => { setActiveTab('study'); setIsFlipped(false); }}
                            className={`relative px-5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'study'
                                ? 'bg-card shadow-xs text-primary'
                                : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            {studyQueue.length > 0 && (
                                <span className="bg-rose-500 text-white text-[10px] min-w-5 h-5 px-1 flex items-center justify-center rounded-full pointer-events-none absolute -top-2 -right-2 ring-2 ring-background">
                                    {studyQueue.length > 99 ? '99+' : studyQueue.length}
                                </span>
                            )}
                            Latihan Muroja'ah
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('manage')}
                            className={`px-5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'manage'
                                ? 'bg-card shadow-xs text-primary'
                                : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            Koleksi Kata
                        </button>
                    </div>
                )}
            </header>

            <main>
                {allManageCards.length === 0 ? renderManageMode() : (
                    activeTab === 'study' ? renderStudyMode() : renderManageMode()
                )}
            </main>
        </div>
    );
};

export default FlashcardPage;
