-- ==============================================================================
-- MIGRASI FASE 3: FOREIGN KEYS, INTEGRITY CONSTRAINTS, INDEKS & TRIGGERS
-- (VERSI PERBAIKAN: DROP VIEW CASCADE SEBELUM CREATE VIEW BARU)
-- ==============================================================================

-- 1. EXTENSION PG_TRGM UNTUK AUTOCOMPLETE PENCARIAN SUPER CEPAT (< 10ms)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Indeks Trigram pada Tabel Profiles (Pencarian Nama & Email)
CREATE INDEX IF NOT EXISTS idx_profiles_email_trgm ON public.profiles USING gin (email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name_trgm ON public.profiles USING gin (full_name gin_trgm_ops);

-- 2. TRIGGER OTOMATIS UPDATED_AT
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Pasang trigger pada tabel-tabel utama jika belum ada
DO $$
BEGIN
  DROP TRIGGER IF EXISTS trg_entitlements_updated ON public.entitlements;
  CREATE TRIGGER trg_entitlements_updated BEFORE UPDATE ON public.entitlements
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

  DROP TRIGGER IF EXISTS trg_orders_updated ON public.orders;
  CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

  DROP TRIGGER IF EXISTS trg_books_updated ON public.books;
  CREATE TRIGGER trg_books_updated BEFORE UPDATE ON public.books
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

  DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
  CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

  DROP TRIGGER IF EXISTS trg_admin_users_updated ON public.admin_users;
  CREATE TRIGGER trg_admin_users_updated BEFORE UPDATE ON public.admin_users
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 3. INTEGRITAS & FOREIGN KEYS (BOOK_SLUG & ORDERS)
DO $$
BEGIN
  -- Kolom tambahan pada entitlements untuk relasi order dan pencabutan
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'entitlements' AND column_name = 'order_id') THEN
    ALTER TABLE public.entitlements ADD COLUMN order_id UUID REFERENCES public.orders(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'entitlements' AND column_name = 'revoked_at') THEN
    ALTER TABLE public.entitlements ADD COLUMN revoked_at TIMESTAMPTZ;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'entitlements' AND column_name = 'revoked_by') THEN
    ALTER TABLE public.entitlements ADD COLUMN revoked_by UUID REFERENCES auth.users(id);
  END IF;

  -- Pastikan foreign key book_slug terpasang
  BEGIN
    ALTER TABLE public.entitlements DROP CONSTRAINT IF EXISTS entitlements_book_slug_fkey;
    ALTER TABLE public.entitlements ADD CONSTRAINT entitlements_book_slug_fkey 
      FOREIGN KEY (book_slug) REFERENCES public.books(slug) ON UPDATE CASCADE;
  EXCEPTION WHEN OTHERS THEN NULL; END;

  BEGIN
    ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_book_slug_fkey;
    ALTER TABLE public.orders ADD CONSTRAINT orders_book_slug_fkey 
      FOREIGN KEY (book_slug) REFERENCES public.books(slug) ON UPDATE CASCADE;
  EXCEPTION WHEN OTHERS THEN NULL; END;

  BEGIN
    ALTER TABLE public.vouchers DROP CONSTRAINT IF EXISTS vouchers_book_slug_fkey;
    ALTER TABLE public.vouchers ADD CONSTRAINT vouchers_book_slug_fkey 
      FOREIGN KEY (book_slug) REFERENCES public.books(slug) ON UPDATE CASCADE;
  EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;

-- 4. INDEKS PERFORMA QUERY PORTAL ADMIN
CREATE INDEX IF NOT EXISTS idx_entitlements_user_book ON public.entitlements (user_id, book_slug);
CREATE INDEX IF NOT EXISTS idx_entitlements_ends_at ON public.entitlements (ends_at) WHERE NOT is_revoked AND ends_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_book_slug_status ON public.orders (book_slug, status);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON public.audit_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_target ON public.audit_log (target_type, target_id);

-- Indeks Unik Kode Voucher Huruf Besar (Insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS vouchers_code_upper_uidx ON public.vouchers (upper(code));

-- Indeks Unik: Satu order hanya boleh menghasilkan satu entitlement
CREATE UNIQUE INDEX IF NOT EXISTS ent_one_per_order ON public.entitlements(order_id) WHERE order_id IS NOT NULL;

-- 5. VIEW SENTRAL: ENTITLEMENTS_WITH_STATUS (DROP DAHULU AGAR BEBAS ERROR 42P16)
DROP VIEW IF EXISTS public.entitlements_with_status CASCADE;

CREATE VIEW public.entitlements_with_status
WITH (security_invoker = true) AS
SELECT
  e.*,
  p.email AS user_email,
  p.full_name AS user_name,
  CASE
    WHEN e.is_revoked THEN 'revoked'
    WHEN e.ends_at IS NULL THEN 'active'
    WHEN e.ends_at <= now() THEN 'expired'
    WHEN e.ends_at <= now() + interval '7 days' THEN 'expiring_soon'
    ELSE 'active'
  END AS status,
  CASE 
    WHEN e.ends_at IS NULL THEN NULL
    ELSE greatest(0, ceil(extract(epoch from (e.ends_at - now())) / 86400))::int
  END AS remaining_days
FROM public.entitlements e
LEFT JOIN public.profiles p ON p.id = e.user_id;
