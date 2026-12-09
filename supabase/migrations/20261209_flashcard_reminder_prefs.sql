-- Preferensi pengingat harian Push Notification untuk Flashcard Muroja'ah
ALTER TABLE public.user_flashcards
    ADD COLUMN IF NOT EXISTS reminder_enabled BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS reminder_hour SMALLINT NOT NULL DEFAULT 20 CHECK (reminder_hour >= 0 AND reminder_hour <= 23),
    ADD COLUMN IF NOT EXISTS timezone_offset_minutes SMALLINT NOT NULL DEFAULT 420,
    ADD COLUMN IF NOT EXISTS last_reminded_on DATE;

CREATE INDEX IF NOT EXISTS idx_user_flashcards_reminder_enabled
    ON public.user_flashcards (reminder_enabled, reminder_hour)
    WHERE reminder_enabled = true;
