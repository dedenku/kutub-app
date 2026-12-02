-- ==============================================================================
-- MIGRASI SUPABASE: Tabel user_flashcards (Skema Minimum 1 Baris per User)
-- Tanggal: 2026-12-02
-- Deskripsi: Menyimpan array pointer lokasi kata + metrik SRS (SM-2) per user
--            tanpa menduplikasi teks Arab, terjemahan, Pegon, I'rab, atau Kamus.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.user_flashcards (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    cards JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.user_flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own flashcards" ON public.user_flashcards;
CREATE POLICY "Users can view own flashcards"
    ON public.user_flashcards
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own flashcards" ON public.user_flashcards;
CREATE POLICY "Users can insert own flashcards"
    ON public.user_flashcards
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own flashcards" ON public.user_flashcards;
CREATE POLICY "Users can update own flashcards"
    ON public.user_flashcards
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own flashcards" ON public.user_flashcards;
CREATE POLICY "Users can delete own flashcards"
    ON public.user_flashcards
    FOR DELETE
    USING (auth.uid() = user_id);
