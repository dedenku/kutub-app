/**
 * Algoritma Spaced Repetition System (SM-2 Disempurnakan) untuk Flashcard Muroja'ah.
 */

export const RATING = {
    AGAIN: 1,
    HARD: 2,
    GOOD: 3,
    EASY: 4,
};

const MIN_EF = 1.3;
const MAX_INTERVAL_DAYS = 365;
const DAY_START_HOUR = 4; // Hari belajar dimulai pukul 04:00 waktu lokal

const EF_DELTA = {
    [RATING.AGAIN]: -0.2,
    [RATING.HARD]: -0.15,
    [RATING.GOOD]: 0,
    [RATING.EASY]: 0.15,
};

// Interval langkah pertama dan kedua (hari) per tombol
const FIRST_STEP = {
    [RATING.HARD]: 1,
    [RATING.GOOD]: 1,
    [RATING.EASY]: 3,
};

const SECOND_STEP = {
    [RATING.HARD]: 3,
    [RATING.GOOD]: 6,
    [RATING.EASY]: 8,
};

const HARD_MULT = 1.2;
const EASY_BONUS = 1.3;

const dueAt = (now, days) => {
    const logical = new Date(now);
    logical.setHours(logical.getHours() - DAY_START_HOUR);
    logical.setDate(logical.getDate() + days);
    logical.setHours(DAY_START_HOUR, 0, 0, 0);
    return logical;
};

/**
 * Format interval hari secara ringkas untuk pratinjau pada tombol rating.
 * @param {number} days
 */
export const formatIntervalPreview = (days) => {
    const d = Math.max(1, Math.round(days || 1));
    if (d < 30) return `${d}h`;
    if (d < 365) return `${Math.round(d / 30)}b`;
    return `${(d / 365).toFixed(1).replace(/\.0$/, '')}t`;
};

/**
 * Membuat metrik SRS awal untuk kartu flashcard baru.
 * @param {Date} [now]
 */
export const createInitialFlashcardMetrics = (now = new Date()) => ({
    repetitions: 0,
    interval: 0,
    lapses: 0,
    easeFactor: 2.5,
    lastReviewedAt: null,
    nextReviewDate: now.toISOString(),
    createdAt: now.toISOString(),
});

/**
 * Menghitung pembaruan metrik SRS berdasarkan rating penilaian pengguna.
 * @param {{ repetitions?: number, interval?: number, easeFactor?: number, lapses?: number }} card
 * @param {number} rating Salah satu nilai RATING (1..4)
 * @param {Date} [now]
 */
export const updateCardMetrics = (card, rating, now = new Date()) => {
    let repetitions = card?.repetitions || 0;
    let interval = card?.interval || 0;
    let easeFactor = card?.easeFactor || 2.5;
    let lapses = card?.lapses || 0;

    if (rating === RATING.AGAIN) {
        if (repetitions > 0) lapses += 1;
        repetitions = 0;
        interval = 1;
    } else {
        if (repetitions === 0) {
            interval = FIRST_STEP[rating] ?? 1;
        } else if (repetitions === 1) {
            interval = SECOND_STEP[rating] ?? 6;
        } else if (rating === RATING.HARD) {
            interval = Math.round(Math.max(1, interval) * HARD_MULT);
        } else if (rating === RATING.GOOD) {
            interval = Math.round(Math.max(1, interval) * easeFactor);
        } else {
            interval = Math.round(Math.max(1, interval) * easeFactor * EASY_BONUS);
        }
        repetitions += 1;
    }

    interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));
    easeFactor = Math.max(MIN_EF, easeFactor + (EF_DELTA[rating] ?? 0));

    return {
        repetitions,
        interval,
        lapses,
        easeFactor: Number(easeFactor.toFixed(2)),
        lastReviewedAt: now.toISOString(),
        nextReviewDate: dueAt(now, interval).toISOString(),
    };
};
