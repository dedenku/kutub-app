import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { createInitialFlashcardMetrics } from '../lib/srs';
import { fetchChaptersFromSupabase } from './supabaseBookService';
import { matchChapter } from './chapterHierarchy';

const LOCAL_KEY_PREFIX = 'kutubFlashcards_';

// Cache bab per bookSlug dalam satu sesi agar tidak fetch berulang saat halaman flashcard dibuka
const sessionChapterCache = new Map();

export const clearFlashcardChapterCache = (bookSlug = null) => {
    if (bookSlug) {
        sessionChapterCache.delete(bookSlug);
    } else {
        sessionChapterCache.clear();
    }
};

/**
 * Menghasilkan ID deterministik untuk satu kata dalam kitab & bab tertentu.
 */
export const buildFlashcardId = (bookSlug, chapterSlug, pIndex, wIndex) => {
    return `${bookSlug}::${chapterSlug}::${pIndex}-${wIndex}`;
};

/**
 * Membuat objek pointer flashcard ringkas (tanpa duplikasi teks Arab/I'rab/Kamus/Pegon).
 */
export const buildFlashcardPointer = ({ bookSlug, chapterSlug, pIndex, wIndex }) => {
    return {
        id: buildFlashcardId(bookSlug, chapterSlug, pIndex, wIndex),
        bookSlug,
        chapterSlug,
        pIndex: Number(pIndex),
        wIndex: Number(wIndex),
        ...createInitialFlashcardMetrics(),
    };
};

export const loadLocalFlashcards = (userId) => {
    if (!userId || typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(`${LOCAL_KEY_PREFIX}${userId}`);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

export const saveLocalFlashcards = (userId, cards) => {
    if (!userId || typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(`${LOCAL_KEY_PREFIX}${userId}`, JSON.stringify(cards || []));
    } catch (err) {
        console.warn('Gagal menyimpan cache flashcard lokal:', err);
    }
};

/**
 * Mengambil array pointer flashcard dari tabel public.user_flashcards (1 baris per user).
 */
export const fetchUserFlashcards = async (userId) => {
    if (!userId || !isSupabaseConfigured || !supabase) {
        return { cards: loadLocalFlashcards(userId), fromCloud: false };
    }

    try {
        const { data, error } = await supabase
            .from('user_flashcards')
            .select('cards, updated_at')
            .eq('user_id', userId)
            .maybeSingle();

        if (error) {
            console.warn('Gagal memuat flashcard dari Supabase:', error.message);
            return { cards: loadLocalFlashcards(userId), fromCloud: false };
        }

        if (data && Array.isArray(data.cards)) {
            saveLocalFlashcards(userId, data.cards);
            return { cards: data.cards, fromCloud: true };
        }

        return { cards: loadLocalFlashcards(userId), fromCloud: true };
    } catch (err) {
        console.warn('Error fetchUserFlashcards:', err);
        return { cards: loadLocalFlashcards(userId), fromCloud: false };
    }
};

/**
 * Menyimpan array pointer flashcard ke tabel public.user_flashcards (1 baris per user).
 */
export const saveUserFlashcards = async (userId, cards) => {
    if (!userId) return false;
    saveLocalFlashcards(userId, cards);

    if (!isSupabaseConfigured || !supabase) return false;

    try {
        const { error } = await supabase
            .from('user_flashcards')
            .upsert(
                {
                    user_id: userId,
                    cards: cards || [],
                    updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
            );

        if (error) {
            console.warn('Gagal sinkron flashcard ke Supabase:', error.message);
            return false;
        }
        return true;
    } catch (err) {
        console.warn('Error saveUserFlashcards:', err);
        return false;
    }
};

/**
 * Mengambil preferensi pengingat push notification flashcard user.
 */
export const fetchFlashcardReminderPrefs = async (userId) => {
    const defaultPrefs = {
        enabled: false,
        hour: 20,
        timezoneOffsetMinutes: typeof window !== 'undefined' ? -new Date().getTimezoneOffset() : 420,
    };
    if (!userId || !isSupabaseConfigured || !supabase) return defaultPrefs;

    try {
        const { data, error } = await supabase
            .from('user_flashcards')
            .select('reminder_enabled, reminder_hour, timezone_offset_minutes')
            .eq('user_id', userId)
            .maybeSingle();

        if (error || !data) return defaultPrefs;

        return {
            enabled: Boolean(data.reminder_enabled),
            hour: Number.isInteger(data.reminder_hour) ? data.reminder_hour : 20,
            timezoneOffsetMinutes: Number.isInteger(data.timezone_offset_minutes)
                ? data.timezone_offset_minutes
                : defaultPrefs.timezoneOffsetMinutes,
        };
    } catch (err) {
        console.warn('Error fetchFlashcardReminderPrefs:', err);
        return defaultPrefs;
    }
};

/**
 * Menyimpan preferensi pengingat push notification flashcard user.
 */
export const saveFlashcardReminderPrefs = async (userId, prefs = {}) => {
    if (!userId || !isSupabaseConfigured || !supabase) return false;

    const tzOffset = Number.isInteger(prefs.timezoneOffsetMinutes)
        ? prefs.timezoneOffsetMinutes
        : (typeof window !== 'undefined' ? -new Date().getTimezoneOffset() : 420);

    try {
        const { error } = await supabase
            .from('user_flashcards')
            .upsert(
                {
                    user_id: userId,
                    reminder_enabled: Boolean(prefs.enabled),
                    reminder_hour: Math.max(0, Math.min(23, Number(prefs.hour ?? 20))),
                    timezone_offset_minutes: tzOffset,
                    updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
            );

        if (error) {
            console.warn('Gagal menyimpan preferensi pengingat flashcard:', error.message);
            return false;
        }
        return true;
    } catch (err) {
        console.warn('Error saveFlashcardReminderPrefs:', err);
        return false;
    }
};

const getBookChaptersCached = async (bookSlug) => {
    if (!bookSlug) return [];
    if (sessionChapterCache.has(bookSlug)) {
        return sessionChapterCache.get(bookSlug);
    }
    const chapters = await fetchChaptersFromSupabase(bookSlug);
    sessionChapterCache.set(bookSlug, chapters || []);
    return chapters || [];
};

const isStructuralToken = (w) => {
    if (!w) return true;
    if (w.isNewLine || w.isShatrDivider || w.isBaitDivider || w.isSyairStart || w.isSyairEnd || w.isTitle || w.isTasykilBreak) {
        return true;
    }
    const raw = (w.berharakat || w.gundul || '').trim();
    if (!raw) return true;
    if (raw === '[SYAIR]' || raw === '[/SYAIR]' || raw === '[SYAIR/]' || raw === '||' || raw === '|*|' || raw === '||||' || raw === '❖' || raw === '⁕') {
        return true;
    }
    return false;
};

/**
 * Menghidrasi array pointer flashcard menjadi objek lengkap dengan teks Arab,
 * terjemahan, Pegon, I'rab, Kamus, dan konteks paragraf langsung dari naskah kitab.
 * @param {Array} pointerCards
 * @param {Array} books Daftar metadata kitab dari useLibrary
 */
export const resolveFlashcardCards = async (pointerCards = [], books = []) => {
    if (!Array.isArray(pointerCards) || pointerCards.length === 0) return [];

    const uniqueBookSlugs = [...new Set(pointerCards.map((c) => c.bookSlug).filter(Boolean))];
    await Promise.all(uniqueBookSlugs.map((slug) => getBookChaptersCached(slug)));

    const bookMap = new Map((books || []).map((b) => [b.slug, b]));

    return pointerCards.map((pointer) => {
        const bookMeta = bookMap.get(pointer.bookSlug) || null;
        const chapters = sessionChapterCache.get(pointer.bookSlug) || [];
        const chapter = chapters.find((ch) => matchChapter(ch, pointer.chapterSlug));
        const paragraph = chapter?.textData?.[pointer.pIndex];
        const wordData = Array.isArray(paragraph) ? paragraph[pointer.wIndex] : null;

        if (!wordData) {
            return {
                ...pointer,
                resolved: false,
                bookTitle: bookMeta?.title || pointer.bookSlug,
                bookFeatures: bookMeta?.features || null,
                lessonTitle: chapter?.title || pointer.chapterSlug,
                berharakat: '',
                gundul: '',
                terjemahan: '',
                pegon_id: '',
                pegon_su: '',
                pegon_jv: '',
                pegon: '',
                irab: '',
                kamus: '',
                simbol_logat: [],
                contextSentence: '',
                paragraphWordsBerharakat: [],
                paragraphWordsGundul: [],
                wordIndex: pointer.wIndex,
            };
        }

        const contextTokens = paragraph
            .map((w, idx) => ({ w, idx }))
            .filter(({ w, idx }) => idx === pointer.wIndex || !isStructuralToken(w));

        const resolvedWordIndex = Math.max(
            0,
            contextTokens.findIndex(({ idx }) => idx === pointer.wIndex)
        );
        const paragraphWordsBerharakat = contextTokens.map(({ w }) => w.berharakat || w.gundul || '');
        const paragraphWordsGundul = contextTokens.map(({ w }) => w.gundul || w.berharakat || '');

        return {
            ...pointer,
            resolved: true,
            bookTitle: bookMeta?.title || pointer.bookSlug,
            bookFeatures: bookMeta?.features || null,
            lessonTitle: chapter?.title || pointer.chapterSlug,
            berharakat: wordData.berharakat || wordData.gundul || '',
            gundul: wordData.gundul || wordData.berharakat || '',
            terjemahan: wordData.terjemahan || '',
            pegon_id: wordData.pegon_id || wordData.pegon || '',
            pegon_su: wordData.pegon_su || '',
            pegon_jv: wordData.pegon_jv || '',
            pegon: wordData.pegon || wordData.pegon_id || '',
            irab: wordData.irab || '',
            kamus: wordData.kamus || '',
            lexicon: wordData.lexicon || null,
            simbol_logat: wordData.simbol_logat || wordData.simbolLogat || [],
            contextSentence: paragraphWordsBerharakat.filter(Boolean).join(' '),
            paragraphWordsBerharakat,
            paragraphWordsGundul,
            wordIndex: resolvedWordIndex,
        };
    });
};
