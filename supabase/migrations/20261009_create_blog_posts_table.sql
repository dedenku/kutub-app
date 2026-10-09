-- ==============================================================================
-- MIGRASI: FITUR BLOG & PUBLIKASI ARTIKEL MANDIRI FORMAT MDX
-- ==============================================================================

-- 1. Tambah kolom izin akses blog di tabel admin_users (jika belum ada)
ALTER TABLE public.admin_users 
  ADD COLUMN IF NOT EXISTS can_manage_blog BOOLEAN DEFAULT false;

-- 2. Fungsi Helper Otoritas: can_manage_blog()
-- Dapat diakses oleh Super Admin, Admin Studio, atau Admin yang diberi izin khusus
CREATE OR REPLACE FUNCTION public.can_manage_blog()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users a
    WHERE a.user_id = (SELECT auth.uid())
      AND a.is_active = true
      AND (
        a.role = 'super_admin'
        OR a.role = 'admin_studio'
        OR COALESCE(a.can_manage_blog, false) = true
      )
  );
$$;

-- 3. Tabel public.blog_posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL,
    excerpt TEXT,
    content_mdx TEXT NOT NULL DEFAULT '',
    cover_image_url TEXT,
    category TEXT NOT NULL DEFAULT 'Kajian',
    tags TEXT[] DEFAULT '{}',
    author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL DEFAULT 'Redaksi Sorogan',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    read_time_minutes INTEGER DEFAULT 3,
    views_count INTEGER DEFAULT 0,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT blog_posts_slug_key UNIQUE (slug)
);

-- Indeks performa query & pencarian
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON public.blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_published ON public.blog_posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON public.blog_posts(category);
CREATE INDEX IF NOT EXISTS idx_blog_posts_created_at ON public.blog_posts(created_at DESC);

-- Trigger updated_at otomatis
CREATE OR REPLACE FUNCTION public.set_blog_posts_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated_at
BEFORE UPDATE ON public.blog_posts
FOR EACH ROW
EXECUTE FUNCTION public.set_blog_posts_updated_at();

-- 4. Keamanan Row Level Security (RLS)
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- Policy SELECT: Publik hanya bisa baca yang published, Admin Blog bisa baca semua (termasuk draft)
DROP POLICY IF EXISTS "Public can view published blog posts" ON public.blog_posts;
CREATE POLICY "Public can view published blog posts"
ON public.blog_posts FOR SELECT
USING (
    (status = 'published' AND (published_at IS NULL OR published_at <= now()))
    OR public.can_manage_blog()
);

-- Policy INSERT: Hanya admin yang punya izin blog
DROP POLICY IF EXISTS "Authorized admins can insert blog posts" ON public.blog_posts;
CREATE POLICY "Authorized admins can insert blog posts"
ON public.blog_posts FOR INSERT
TO authenticated
WITH CHECK (public.can_manage_blog());

-- Policy UPDATE: Hanya admin yang punya izin blog
DROP POLICY IF EXISTS "Authorized admins can update blog posts" ON public.blog_posts;
CREATE POLICY "Authorized admins can update blog posts"
ON public.blog_posts FOR UPDATE
TO authenticated
USING (public.can_manage_blog())
WITH CHECK (public.can_manage_blog());

-- Policy DELETE: Hanya admin yang punya izin blog
DROP POLICY IF EXISTS "Authorized admins can delete blog posts" ON public.blog_posts;
CREATE POLICY "Authorized admins can delete blog posts"
ON public.blog_posts FOR DELETE
TO authenticated
USING (public.can_manage_blog());

-- 5. RPC Helper untuk Menambah Jumlah Pembaca (Views) Secara Aman
CREATE OR REPLACE FUNCTION public.increment_blog_post_views(p_post_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.blog_posts
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = p_post_id;
END;
$$;

-- Izin eksekusi RPC increment views untuk publik (anon & authenticated)
GRANT EXECUTE ON FUNCTION public.increment_blog_post_views(UUID) TO anon, authenticated;

-- Hardening: Cabut eksekusi can_manage_blog dari anon
REVOKE EXECUTE ON FUNCTION public.can_manage_blog() FROM anon;

-- 6. Artikel Perdana Contoh (Seed Data)
INSERT INTO public.blog_posts (
    title,
    slug,
    excerpt,
    content_mdx,
    cover_image_url,
    category,
    tags,
    author_name,
    status,
    read_time_minutes,
    published_at
) VALUES (
    'Mengenal Metode Sorogan dan Makna Gandul Pegon dalam Pembelajaran Kitab Kuning',
    'mengenal-metode-sorogan-dan-makna-gandul-pegon',
    'Menyelami tradisi emas pesantren Nusantara: bagaimana metode sorogan dan aksara pegon membimbing santri menguasai tata bahasa Arab dan pemahaman kitab salaf secara presisi.',
    '# Mengenal Tradisi Sorogan & Makna Gandul Pegon

Metode **sorogan** adalah salah satu pusaka intelektual terbaik yang diwariskan oleh para ulama pesantren di Nusantara. Berasal dari kata bahasa Jawa *"sorog"* yang bermakna menyodorkan, metode ini menempatkan santri secara langsung berhadapan dengan kiai atau ustadz untuk menyodorkan kitabnya dan membacakannya kata demi kata.

---

## Mengapa Metode Sorogan Begitu Efektif?

Dalam metode sorogan, proses belajar bersifat individual dan berfokus pada ketepatan gramatikal (*tarkib nahwu wa sharaf*):

1. **Akurasi Harakat & I''rab**: Santri tidak hanya dituntut menerjemahkan, melainkan harus mengetahui kedudukan setiap kata (*fa''il, maf''ul, mubtada'', khabar*).
2. **Kemandirian Berpikir**: Santri dituntut mempersiapkan muthala''ah mandiri sebelum menghadap guru.
3. **Koreksi Langsung**: Guru dapat langsung membenarkan kekeliruan membaca atau logika pemaknaan pada detik itu juga.

> [!faidah]
> **Hikmah Sorogan:**
> Guru besar pesantren sering berpesan bahwa santri yang istiqamah mengikuti sorogan akan memiliki fondasi baca kitab (*futuhat*) yang jauh lebih kokoh dibandingkan metode klasikal semata.

---

## Peran Aksara Pegon dan Rumus Logat Nahwu

Ciri khas sorogan di tanah Jawa dan Nusantara adalah penggunaan **aksara Pegon** dan **rumus logat cepat** (seperti huruf *Mim* untuk mubtada'', *Kha* untuk khabar, *Fa* untuk fa''il, dan tanda ruju'' dhamir).

Dengan tanda-tanda ini, santri dapat:
- Mencatat penjelasan yang sangat padat di sela-sela baris kitab gundul (*hamisy*).
- Menelusuri kembalinya kata ganti (*ruju'' dhamir*) dengan presisi tanpa tertukar.
- Menguasai nuansa rasa bahasa (*dzauq al-lughah*) secara mendalam.

```arabic
مَنْ جَدَّ وَجَدَ ، وَمَنْ سَارَ عَلَى الدَّرْبِ وَصَلَ
```

Semoga kehadiran **Sorogan App** dapat menjadi jembatan modern yang mempermudah para santri, asatidz, dan pecinta ilmu di mana pun berada untuk mendalami keindahan literatur Islam klasik.',
    'https://images.unsplash.com/photo-1584286595398-a59f21d313f5?auto=format&fit=crop&w=1200&q=80',
    'Kajian',
    ARRAY['Pesantren', 'Sorogan', 'Kitab Kuning', 'Pegon'],
    'Redaksi Sorogan',
    'published',
    4,
    now()
) ON CONFLICT (slug) DO NOTHING;
