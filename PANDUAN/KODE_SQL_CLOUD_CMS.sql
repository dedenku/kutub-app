-- ==============================================================================
-- SKEMA DATABASE 100% CLOUD-FIRST CMS (SOROGAN APP)
-- Bebas konflik keyword SQL (Menggunakan display_order)
-- ==============================================================================

-- 1. BUAT / PERBARUI TABEL public.books (Katalog & Metadata Kitab)
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,                       -- Contoh: 'matan-taqrib'
    title TEXT NOT NULL,                             -- Contoh: 'Matan Al-Ghayah wat-Taqrib'
    title_arabic TEXT,                               -- Contoh: 'متن الغاية والتقريب'
    author TEXT NOT NULL,                            -- Contoh: 'Al-Qadhi Abu Syuja'
    fan TEXT NOT NULL DEFAULT 'Turats',             -- Contoh: 'Fiqih', 'Nahwu', 'Aqidah'
    description TEXT,                                -- Deskripsi ringkas kitab
    display_order INTEGER DEFAULT 1,                 -- Urutan tampil di katalog/beranda
    is_free BOOLEAN DEFAULT false,                   -- true = Gratis penuh
    is_rental_only BOOLEAN DEFAULT false,            -- true = Khusus sewa (tanpa beli selamanya)
    is_coming_soon BOOLEAN DEFAULT false,            -- true = Segera hadir
    release_info TEXT,                               -- Keterangan rilis (contoh: 'Tahap Digitalisasi')
    release_date DATE,                               -- Tanggal rilis (contoh: '2026-09-29')
    total_chapters INTEGER DEFAULT 0,                -- Jumlah bab/fasal
    cover_url TEXT,                                  -- URL cover kitab (opsional)
    pricing_data JSONB,                              -- Konfigurasi harga khusus (opsional)
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Pastikan seluruh kolom ada jika tabel books sudah pernah dibuat sebelumnya
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS title_arabic TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS author TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS fan TEXT DEFAULT 'Turats';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 1;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS is_free BOOLEAN DEFAULT false;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS is_rental_only BOOLEAN DEFAULT false;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS is_coming_soon BOOLEAN DEFAULT false;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS release_info TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS release_date DATE;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS total_chapters INTEGER DEFAULT 0;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS cover_url TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS pricing_data JSONB;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS pricing_data JSONB;

-- Indexing Tabel books
CREATE INDEX IF NOT EXISTS idx_books_slug ON public.books (slug);
CREATE INDEX IF NOT EXISTS idx_books_display_order ON public.books (display_order ASC);

-- 2. BUAT / PERBARUI TABEL public.book_chapters (Naskah & Isi Bab Lengkap)
CREATE TABLE IF NOT EXISTS public.book_chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_slug TEXT NOT NULL REFERENCES public.books(slug) ON DELETE CASCADE,
    chapter_index INTEGER NOT NULL,                  -- Urutan bab (0, 1, 2, 3...)
    chapter_slug TEXT NOT NULL,                      -- ID unik bab (contoh: '1-mukadimah')
    title TEXT NOT NULL,                             -- Judul bab Latin
    title_arabic TEXT,                               -- Judul bab Arab
    chapter_type TEXT DEFAULT 'json',                -- 'json' (teks kata berharakat/gandul) atau 'mdx' (narasi/pengantar)
    is_free_preview BOOLEAN DEFAULT false,           -- true jika bab gratis/mukadimah, false jika berbayar
    is_sub_chapter BOOLEAN DEFAULT false,            -- Indikator fasal / sub-bab
    is_parent BOOLEAN DEFAULT false,                 -- Indikator bab induk
    group_id TEXT,                                   -- Kelompok bab/kitab bagian
    content_data JSONB,                              -- Naskah kata-per-kata, makna gandul, rumus nahwu & kuis
    content_mdx TEXT,                                -- Teks markdown/MDX (jika chapter_type = 'mdx')
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(book_slug, chapter_slug)
);

-- Indexing Tabel book_chapters
CREATE INDEX IF NOT EXISTS idx_book_chapters_lookup ON public.book_chapters (book_slug, chapter_index ASC);

-- ==============================================================================
-- 3. AKTIFKAN ROW LEVEL SECURITY (RLS) & KEBIJAKAN AKSES
-- ==============================================================================

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- A. KEBIJAKAN TABEL books
-- ------------------------------------------------------------------------------

-- Siapapun (Tamu & Santri) boleh melihat daftar katalog kitab
DROP POLICY IF EXISTS "Public can view all books" ON public.books;
CREATE POLICY "Public can view all books"
ON public.books FOR SELECT
USING (true);

-- Hanya Admin yang boleh Menambah, Mengubah, atau Menghapus Kitab
DROP POLICY IF EXISTS "Only Admins can manage books" ON public.books;
CREATE POLICY "Only Admins can manage books"
ON public.books FOR ALL
TO authenticated
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- ------------------------------------------------------------------------------
-- B. KEBIJAKAN TABEL book_chapters
-- ------------------------------------------------------------------------------

-- Bab Gratis / Preview dapat dibaca oleh Siapapun (Publik)
DROP POLICY IF EXISTS "Public can read free preview chapters" ON public.book_chapters;
CREATE POLICY "Public can read free preview chapters"
ON public.book_chapters FOR SELECT
USING (
    is_free_preview = true
    OR EXISTS (SELECT 1 FROM public.books b WHERE b.slug = book_chapters.book_slug AND b.is_free = true)
);

-- Bab Berbayar HANYA dapat dibaca oleh Santri dengan Sewa/VIP Aktif atau Admin
DROP POLICY IF EXISTS "Users can read paid chapters with active rental" ON public.book_chapters;
CREATE POLICY "Users can read paid chapters with active rental"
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
    -- Atau santri memiliki sewa aktif kitab ini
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

-- Hanya Admin yang boleh Menambah, Mengubah, atau Menghapus Bab
DROP POLICY IF EXISTS "Only Admins can manage chapters" ON public.book_chapters;
CREATE POLICY "Only Admins can manage chapters"
ON public.book_chapters FOR ALL
TO authenticated
USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
)
WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
);

-- ==============================================================================
-- 4. SEED DATA AWAL (4 KITAB SAAT INI)
-- ==============================================================================

INSERT INTO public.books (slug, title, title_arabic, author, fan, description, display_order, is_free, is_rental_only, is_coming_soon, release_info, release_date, total_chapters)
VALUES
(
    'matan-taqrib',
    'Matan Al-Ghayah wat-Taqrib',
    'مَتْنُ الْغَايَةِ وَالتَّقْرِيبِ',
    'Al-Qadhi Abu Syuja'' Ahmad bin Al-Hasan Al-Isfahani',
    'Fiqih',
    'Kitab fiqih madzhab Syafi''i yang sangat populer dan menjadi rujukan dasar pembelajaran syariat di pesantren seluruh Nusantara.',
    1,
    false,
    false,
    false,
    '',
    '2026-08-01',
    15
),
(
    'safinatun-najah',
    'Safinatun Najah',
    'سَفِينَةُ النَّجَاةِ',
    'Salim bin Sumair Al-Hadhrami',
    'Fiqih',
    'Kitab ringkas dasar fiqih ibadah dan akidah praktis bagi pemula karya ulama terkemuka asal Yaman yang berdakwah di tanah Betawi.',
    2,
    false,
    true,
    false,
    '',
    '2026-09-15',
    2
),
(
    'aqidatul-awam',
    'Aqidatul Awam',
    'عَقِيدَةُ الْعَوَامِّ',
    'Syaikh Ahmad Al-Marzuqi Al-Maliki',
    'Aqidah',
    'Nadhom aqidah Ahlussunnah wal Jama''ah dasar yang merangkum sifat wajib, mustahil, dan jaiz bagi Allah serta para Rasul-Nya.',
    4,
    true,
    false,
    false,
    '',
    '2026-09-29',
    2
),
(
    'al-ajurrumiyyah',
    'Al-Ajurrumiyyah',
    'الْآجُرُّومِيَّةُ',
    'Ibnu Ajurrum Ash-Shinhaji',
    'Nahwu',
    'Matan tata bahasa Arab (ilmu nahwu) legendaris yang menjadi standar utama santri dalam memahami kaidah i''rab dan struktur kalimat Arab.',
    3,
    false,
    false,
    true,
    'Tahap Digitalisasi',
    '2026-10-15',
    0
)
ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    title_arabic = EXCLUDED.title_arabic,
    author = EXCLUDED.author,
    fan = EXCLUDED.fan,
    description = EXCLUDED.description,
    display_order = EXCLUDED.display_order,
    is_free = EXCLUDED.is_free,
    is_rental_only = EXCLUDED.is_rental_only,
    is_coming_soon = EXCLUDED.is_coming_soon,
    release_info = EXCLUDED.release_info,
    release_date = EXCLUDED.release_date,
    total_chapters = EXCLUDED.total_chapters;
