-- ==============================================================================
-- MIGRASI PERBAIKAN RLS TABEL BOOK_CHAPTERS & VISIBILITAS DAFTAR ISI LENGKAP
-- ==============================================================================

-- 1. PASTIKAN ROW LEVEL SECURITY AKTIF PADA TABEL BOOKS DAN BOOK_CHAPTERS
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. KEBIJAKAN RLS TABEL PUBLIC.BOOKS
-- ------------------------------------------------------------------------------

-- Drop semua policy lama untuk menghindari konflik
DROP POLICY IF EXISTS "Public can view all books" ON public.books;
DROP POLICY IF EXISTS "Public can read published books" ON public.books;
DROP POLICY IF EXISTS "Only Admins can manage books" ON public.books;
DROP POLICY IF EXISTS "Admins can manage all books" ON public.books;

-- A. Semua pengunjung (Anon & Santri) dapat membaca daftar kitab
CREATE POLICY "Public can view all books"
ON public.books FOR SELECT
USING (true);

-- B. Hanya Administrator aktif yang berhak Menambah, Mengubah, atau Menghapus Kitab
CREATE POLICY "Only admins can manage books"
ON public.books FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
)
WITH CHECK (
    (SELECT public.is_admin())
);

-- ------------------------------------------------------------------------------
-- 3. KEBIJAKAN RLS TABEL PUBLIC.BOOK_CHAPTERS (DAFTAR ISI & BAB LENGKAP)
-- ------------------------------------------------------------------------------

-- Drop semua policy lama yang memblokir/menyaring baris bab pro
DROP POLICY IF EXISTS "Public can read free preview chapters" ON public.book_chapters;
DROP POLICY IF EXISTS "Users can read paid chapters with active rental" ON public.book_chapters;
DROP POLICY IF EXISTS "Only Admins can manage chapters" ON public.book_chapters;
DROP POLICY IF EXISTS "Public can view all chapters" ON public.book_chapters;
DROP POLICY IF EXISTS "Only admins can manage chapters" ON public.book_chapters;

-- A. Semua pengunjung (Anon & Santri) dapat membaca seluruh daftar bab
--    (Diperlukan agar seluruh bab, baik Gratis maupun Pro, muncul lengkap di Daftar Isi dengan badge Kunci/Gratis)
CREATE POLICY "Public can view all chapters"
ON public.book_chapters FOR SELECT
USING (true);

-- B. Hanya Administrator aktif yang berhak Menambah, Mengubah, atau Menghapus Bab di Studio
CREATE POLICY "Only admins can manage chapters"
ON public.book_chapters FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
)
WITH CHECK (
    (SELECT public.is_admin())
);

-- 4. REFRESH GRANTS UNTUK ANON & AUTHENTICATED ROLES
GRANT SELECT ON public.books TO anon, authenticated;
GRANT SELECT ON public.book_chapters TO anon, authenticated;
GRANT ALL ON public.books TO authenticated;
GRANT ALL ON public.book_chapters TO authenticated;
