-- ==============================================================================
-- MIGRASI VISIBILITAS KITAB PADA TABEL PUBLIC.BOOKS
-- ==============================================================================

ALTER TABLE public.books 
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'public';

-- Pastikan update nilai default untuk baris yang sudah ada
UPDATE public.books 
SET is_visible = true, visibility = 'public' 
WHERE visibility IS NULL;
