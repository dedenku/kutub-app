-- ==============================================================================
-- SKEMA DATABASE SUPABASE: KUTUB APP (PERPUSTAKAAN KITAB KUNING INTERAKTIF)
-- ==============================================================================
-- Jalankan script SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. TABEL KATALOG KITAB (books)
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    title_arabic TEXT NOT NULL,
    author TEXT NOT NULL,
    author_arabic TEXT,
    fan TEXT NOT NULL,
    fan_category TEXT DEFAULT 'fiqh',
    level TEXT DEFAULT 'Ibtida’i',
    description TEXT,
    cover_theme TEXT DEFAULT 'green',
    accent_color TEXT DEFAULT '#10b981',
    is_free BOOLEAN DEFAULT false,
    free_chapters_count INT DEFAULT 3,
    price INT DEFAULT 0, -- Harga dalam Rupiah (0 = gratis)
    display_order INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. TABEL NASKAH BAB & KONTEN JSONB (chapters)
CREATE TABLE IF NOT EXISTS public.chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    chapter_index INT NOT NULL,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    title_arabic TEXT,
    is_free BOOLEAN DEFAULT false,
    text_data JSONB NOT NULL DEFAULT '[]'::jsonb, -- Kata, harakat, pegon, simbol logat
    quiz_data JSONB DEFAULT '[]'::jsonb,         -- Soal kuis pilihan ganda
    full_translation TEXT,                        -- Terjemahan utuh per bab
    is_sub_chapter BOOLEAN DEFAULT false,
    group_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (book_slug, slug)
);

-- 3. TABEL PROFIL PENGGUNA (profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    is_pro BOOLEAN DEFAULT false, -- Akses semua kitab (VIP / Langganan Pro)
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABEL HAK AKSES KITAB PER PENGGUNA (user_book_access)
CREATE TABLE IF NOT EXISTS public.user_book_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    purchased_at TIMESTAMPTZ DEFAULT now(),
    payment_status TEXT DEFAULT 'success',
    UNIQUE (user_id, book_slug)
);

-- ==============================================================================
-- TRIGGER OTOMATIS: BUAT PROFIL SAAT USER LOGIN VIA GOOGLE (auth.users)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
        COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = now();
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Pasang trigger ke tabel auth.users Supabase
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Aktifkan RLS pada seluruh tabel publik
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_book_access ENABLE ROW LEVEL SECURITY;

-- 1. Policies untuk Tabel Books (Katalog Kitab dapat dibaca siapapun secara publik)
CREATE POLICY "Public can view all books"
ON public.books FOR SELECT
USING (true);

-- 2. Policies untuk Tabel Chapters
-- Bab gratis (is_free = true) dapat dibaca publik.
-- Bab berbayar hanya bisa dibaca jika user adalah Pro ATAU memiliki akses kitab tersebut.
CREATE POLICY "Chapters are viewable by free access or purchase"
ON public.chapters FOR SELECT
USING (
    is_free = true
    OR (
        auth.uid() IS NOT NULL AND (
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE profiles.id = auth.uid() AND profiles.is_pro = true
            )
            OR EXISTS (
                SELECT 1 FROM public.user_book_access 
                WHERE user_book_access.user_id = auth.uid() 
                  AND user_book_access.book_slug = chapters.book_slug
            )
        )
    )
);

-- 3. Policies untuk Tabel Profiles (User hanya bisa membaca dan mengedit profilnya sendiri)
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

-- 4. Policies untuk Tabel User Book Access (User bisa melihat buku yang telah dibelinya)
CREATE POLICY "Users can view their own purchases"
ON public.user_book_access FOR SELECT
USING (auth.uid() = user_id);

-- ==============================================================================
-- INDEXING UNTUK QUERY CEPAT
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_chapters_book_slug ON public.chapters(book_slug);
CREATE INDEX IF NOT EXISTS idx_chapters_is_free ON public.chapters(is_free);
CREATE INDEX IF NOT EXISTS idx_user_book_access_user_id ON public.user_book_access(user_id);
