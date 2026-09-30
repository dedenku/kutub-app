-- ==============================================================================
-- SKEMA TABEL & KEAMANAN NASKAH KITAB DIGITAL (BOOK_CHAPTERS)
-- Jalankan kode ini di SQL Editor Supabase Anda
-- ==============================================================================

-- 1. Buat Tabel book_chapters
CREATE TABLE IF NOT EXISTS public.book_chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_slug TEXT NOT NULL,                  -- Relasi slug kitab (contoh: 'matan-taqrib')
    chapter_index INTEGER NOT NULL,           -- Urutan bab (0, 1, 2, 3...)
    chapter_slug TEXT NOT NULL,               -- Nama file / ID bab (contoh: '1-mukadimah')
    title TEXT NOT NULL,                      -- Judul bab Latin
    title_arabic TEXT,                        -- Judul bab Arab
    chapter_type TEXT DEFAULT 'json',         -- 'json' (naskah berharakat/gandul) atau 'mdx' (narasi/catatan)
    is_free_preview BOOLEAN DEFAULT false,    -- true jika bab gratis/mukadimah, false jika bab sewa/pro
    is_sub_chapter BOOLEAN DEFAULT false,     -- Indikator fasal / sub-bab
    is_parent BOOLEAN DEFAULT false,          -- Indikator bab induk
    group_id TEXT,                            -- ID kelompok bab/kitab bagian
    content_data JSONB,                       -- Data naskah kata-per-kata, harakat, nahwu & kuis
    content_mdx TEXT,                         -- Teks markdown/MDX (jika chapter_type = 'mdx')
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(book_slug, chapter_slug)
);

-- 2. Indexing agar Query Naskah Instan & Cepat
CREATE INDEX IF NOT EXISTS idx_book_chapters_lookup ON public.book_chapters (book_slug, chapter_index ASC);

-- 3. Aktifkan Row Level Security (RLS)
ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;

-- 4. KEBIJAKAN KEAMANAN (RLS POLICIES)

-- Kebijakan 1: Bab Gratis / Mukadimah dapat dibaca oleh Publik (Tamu & Santri)
DROP POLICY IF EXISTS "Public can read free preview chapters" ON public.book_chapters;
CREATE POLICY "Public can read free preview chapters"
ON public.book_chapters FOR SELECT
USING (
    is_free_preview = true
);

-- Kebijakan 2: Bab Berbayar HANYA dapat dibaca oleh Santri dengan Masa Sewa / VIP Aktif
DROP POLICY IF EXISTS "Users can read paid chapters with active access" ON public.book_chapters;
CREATE POLICY "Users can read paid chapters with active access"
ON public.book_chapters FOR SELECT
TO authenticated
USING (
    -- Santri memiliki VIP Pro Aktif
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.is_pro = true
          AND (profiles.pro_expires_at IS NULL OR profiles.pro_expires_at > now())
    )
    OR
    -- Atau santri memiliki sewa spesifik kitab ini yang masih aktif
    EXISTS (
        SELECT 1 FROM public.user_book_access uba
        WHERE uba.user_id = auth.uid()
          AND uba.book_slug = book_chapters.book_slug
          AND (uba.expires_at IS NULL OR uba.expires_at > now())
    )
    OR
    -- Atau akun adalah Admin / Editor Studio
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.is_admin = true
    )
);

-- Kebijakan 3: Hanya Admin yang dapat Menambah, Mengubah, atau Menghapus Bab
DROP POLICY IF EXISTS "Only Admins can insert or update chapters" ON public.book_chapters;
CREATE POLICY "Only Admins can insert or update chapters"
ON public.book_chapters FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.is_admin = true
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE profiles.id = auth.uid()
          AND profiles.is_admin = true
    )
);
