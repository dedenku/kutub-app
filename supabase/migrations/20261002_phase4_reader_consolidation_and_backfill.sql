-- ==============================================================================
-- MIGRASI FASE 4: KONSOLIDASI AKSES READER, BACKFILL DATA & INTEGRITAS TABEL BAB
-- (VERSI PENYEMPURNAAN TANPA DEPENDENSI KOLOM TIMESTAMP LAMA)
-- ==============================================================================

-- 1. PASTIKAN SELURUH KOLOM ENTITLEMENTS LENGKAP
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'entitlements' AND column_name = 'notes') THEN
    ALTER TABLE public.entitlements ADD COLUMN notes TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'entitlements' AND column_name = 'granted_by') THEN
    ALTER TABLE public.entitlements ADD COLUMN granted_by UUID REFERENCES auth.users(id);
  END IF;
END $$;

-- 2. FUNGSI SENTRAL PEMERIKSA AKSES KITAB UNTUK READER (HIGH PERFORMANCE)
CREATE OR REPLACE FUNCTION public.has_book_access(
    p_user_id UUID,
    p_book_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    -- 1. Akses Penuh Administrator Aktif
    SELECT 1 FROM public.admin_users WHERE user_id = p_user_id AND is_active = true
    UNION ALL
    -- 2. Kitab Gratis
    SELECT 1 FROM public.books WHERE slug = p_book_slug AND is_free = true
    UNION ALL
    -- 3. Akun VIP Global (is_pro)
    SELECT 1 FROM public.profiles WHERE id = p_user_id AND is_pro = true AND (pro_expires_at IS NULL OR pro_expires_at > now())
    UNION ALL
    -- 4. Hak Akses (Entitlement) Aktif
    SELECT 1 FROM public.entitlements 
    WHERE user_id = p_user_id 
      AND book_slug = p_book_slug 
      AND NOT is_revoked 
      AND (ends_at IS NULL OR ends_at > now())
  );
$$;

-- 3. MIGRASI DATA OTOMATIS DARI USER_BOOK_ACCESS KE ENTITLEMENTS (SAFE BACKFILL DENGAN EXCEPTION GUARD)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_book_access') THEN
    BEGIN
      INSERT INTO public.entitlements (
          user_id,
          book_slug,
          access_type,
          starts_at,
          ends_at,
          is_revoked,
          notes
      )
      SELECT 
          uba.user_id,
          uba.book_slug,
          CASE WHEN uba.rental_plan IN ('buy', 'lifetime', 'permanent') THEN 'buy' ELSE 'rent' END,
          now(),
          uba.expires_at,
          false,
          'Migrasi otomatis dari sistem lama user_book_access'
      FROM public.user_book_access uba
      JOIN public.books b ON b.slug = uba.book_slug
      WHERE uba.payment_status = 'success'
      ON CONFLICT (user_id, book_slug) DO UPDATE
      SET ends_at = GREATEST(coalesce(public.entitlements.ends_at, '1970-01-01'::timestamptz), coalesce(EXCLUDED.ends_at, '1970-01-01'::timestamptz)),
          updated_at = now();
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Migrasi user_book_access disesuaikan: %', SQLERRM;
    END;
  END IF;
END $$;

-- 4. INTEGRITAS TABEL BAB (BOOK_CHAPTERS)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'book_chapters') THEN
    BEGIN
      ALTER TABLE public.book_chapters DROP CONSTRAINT IF EXISTS bc_unique_index;
      ALTER TABLE public.book_chapters ADD CONSTRAINT bc_unique_index UNIQUE (book_slug, chapter_index);
    EXCEPTION WHEN OTHERS THEN NULL; END;

    BEGIN
      ALTER TABLE public.book_chapters DROP CONSTRAINT IF EXISTS bc_unique_slug;
      ALTER TABLE public.book_chapters ADD CONSTRAINT bc_unique_slug UNIQUE (book_slug, chapter_slug);
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END IF;
END $$;
