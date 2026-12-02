/**
 * Algoritma Spaced Repetition System (SM-2) untuk Flashcard Muroja'ah.
 */

export const RATING = {
    AGAIN: 1,
    HARD: 2,
    GOOD: 3,
    EASY: 4,
};

/**
 * Membuat metrik SRS awal untuk kartu flashcard baru.
 * @param {Date} [now]
 */
export const createInitialFlashcardMetrics = (now = new Date()) => ({
    repetitions: 0,
    interval: 0,
    easeFactor: 2.5,
    nextReviewDate: now.toISOString(),
    createdAt: now.toISOString(),
});

/**
 * Menghitung pembaruan metrik SRS berdasarkan rating penilaian pengguna.
 * @param {{ repetitions?: number, interval?: number, easeFactor?: number }} card
 * @param {number} rating Salah satu nilai RATING (1..4)
 */
export const updateCardMetrics = (card, rating) => {
    let repetitions = card?.repetitions || 0;
    let interval = card?.interval || 0;
    let easeFactor = card?.easeFactor || 2.5;

    if (rating === RATING.AGAIN) {
        repetitions = 0;
        interval = 1;
    } else {
        if (repetitions === 0) {
            interval = 1;
        } else if (repetitions === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * easeFactor);
        }

        if (rating === RATING.HARD) {
            interval = Math.max(1, Math.round(interval * 0.8));
        } else if (rating === RATING.EASY) {
            interval = Math.round(interval * 1.3);
        }

        repetitions += 1;
    }

    // Penyesuaian Ease Factor standar SM-2 (batas minimal 1.3)
    const qualityMap = {
        [RATING.AGAIN]: 1,
        [RATING.HARD]: 3,
        [RATING.GOOD]: 4,
        [RATING.EASY]: 5,
    };
    const q = qualityMap[rating] ?? 4;
    easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (easeFactor < 1.3) easeFactor = 1.3;

    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + interval);

    return {
        repetitions,
        interval,
        easeFactor: Number(easeFactor.toFixed(2)),
        nextReviewDate: nextDate.toISOString(),
    };
};
