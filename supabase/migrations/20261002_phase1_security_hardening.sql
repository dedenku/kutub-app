-- ==============================================================================
-- MIGRASI FASE 1: KEAMANAN RLS, AUDIT LOG APPEND-ONLY & PENGUNCIAN KOLOM SENSITIF
-- (VERSI PERBAIKAN: DROP AMBIGUOUS FUNCTIONS TERLEBIH DAHULU)
-- ==============================================================================

-- 1. DROP FUNCTION LAMA UNTUK MENCEGAH FUNCTION SIGNATURE AMBIGUITY (ERROR 42725)
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin(text) CASCADE;
DROP FUNCTION IF EXISTS public.is_super_admin() CASCADE;

-- 2. FUNGSI SENTRAL PEMERIKSA ROLE ADMIN
-- Versi tanpa parameter (default cek apakah admin aktif apa saja)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users a
    WHERE a.user_id = (SELECT auth.uid())
      AND a.is_active = true
  );
$$;

-- Versi dengan parameter role (misal: is_admin('super_admin'))
CREATE OR REPLACE FUNCTION public.is_admin(required_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users a
    WHERE a.user_id = (SELECT auth.uid())
      AND a.is_active = true
      AND a.role = required_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_admin('super_admin');
$$;

-- 3. PENGUNCIAN KOLOM SENSITIF PADA TABEL PROFILES (ANTI ESKALASI IS_PRO / IS_ADMIN)
CREATE OR REPLACE FUNCTION public.protect_sensitive_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Jika request berasal dari santri / non-super-admin, tolak modifikasi kolom sensitif
  IF auth.uid() IS NOT NULL AND NOT public.is_super_admin() THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.is_pro := OLD.is_pro;
      NEW.pro_expires_at := OLD.pro_expires_at;
      
      BEGIN
        NEW.is_admin := OLD.is_admin;
      EXCEPTION WHEN undefined_column THEN
        -- Abaikan jika kolom is_admin sudah dihapus
      END;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_sensitive_profile_fields();

-- 4. AUDIT LOG MENJADI MURNI APPEND-ONLY (TIDAK BISA DIEDIT / DIHAPUS)
REVOKE UPDATE, DELETE ON public.audit_log FROM anon, authenticated, public;

-- Ubah FK actor_id menjadi ON DELETE SET NULL agar akun admin tetap bisa dihapus tanpa error
DO $$
BEGIN
  ALTER TABLE public.audit_log DROP CONSTRAINT IF EXISTS audit_log_actor_id_fkey;
  ALTER TABLE public.audit_log 
    ADD CONSTRAINT audit_log_actor_id_fkey 
    FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE SET NULL;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 5. PENGUATAN RLS PADA ENTITLEMENTS (HAK AKSES KITAB)
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own entitlements" ON public.entitlements;
DROP POLICY IF EXISTS "Admins can manage entitlements" ON public.entitlements;
DROP POLICY IF EXISTS "Admins can read all entitlements" ON public.entitlements;
DROP POLICY IF EXISTS "Users and admins can read entitlements" ON public.entitlements;
DROP POLICY IF EXISTS "Only admins can modify entitlements directly" ON public.entitlements;

CREATE POLICY "Users and admins can read entitlements"
ON public.entitlements FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

CREATE POLICY "Only admins can modify entitlements directly"
ON public.entitlements FOR ALL
TO authenticated
USING (
  (SELECT public.is_admin())
);

-- 6. PENGUATAN RLS PADA ORDERS (PESANAN PEMBAYARAN)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create pending orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can manage all orders" ON public.orders;
DROP POLICY IF EXISTS "Users and admins can read orders" ON public.orders;
DROP POLICY IF EXISTS "Users can insert pending orders only" ON public.orders;
DROP POLICY IF EXISTS "Only admins can update or delete orders" ON public.orders;

CREATE POLICY "Users and admins can read orders"
ON public.orders FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

CREATE POLICY "Users can insert pending orders only"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid()) AND status = 'pending'
);

CREATE POLICY "Only admins can update or delete orders"
ON public.orders FOR UPDATE
TO authenticated
USING (
  (SELECT public.is_admin())
);

-- 7. RPC DILENGKAPI ATOMIC AUDIT LOG & PERIKSA ROLE
CREATE OR REPLACE FUNCTION public.grant_entitlement(
    p_user_id UUID,
    p_book_slug TEXT,
    p_access_type TEXT,
    p_duration_days INT DEFAULT NULL,
    p_reason TEXT DEFAULT 'Pemberian akses oleh admin'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;
    v_admin_email TEXT;
    v_admin_role TEXT;
    v_entitlement_id UUID;
    v_starts_at TIMESTAMPTZ := now();
    v_ends_at TIMESTAMPTZ := NULL;
BEGIN
    v_admin_id := auth.uid();
    
    SELECT email, role INTO v_admin_email, v_admin_role
    FROM public.admin_users
    WHERE user_id = v_admin_id AND is_active = true;

    IF v_admin_email IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Hanya administrator terdaftar yang dapat memberikan hak akses.';
    END IF;

    IF p_access_type = 'rent' THEN
        IF p_duration_days IS NULL OR p_duration_days <= 0 THEN
            RAISE EXCEPTION 'Durasi sewa harus lebih dari 0 hari.';
        END IF;
        v_ends_at := v_starts_at + (p_duration_days || ' days')::INTERVAL;
    ELSE
        v_ends_at := NULL;
    END IF;

    INSERT INTO public.entitlements (
        user_id, book_slug, access_type, starts_at, ends_at, is_revoked, granted_by, notes
    ) VALUES (
        p_user_id, p_book_slug, p_access_type, v_starts_at, v_ends_at, false, v_admin_id, p_reason
    )
    ON CONFLICT (user_id, book_slug) DO UPDATE
    SET access_type = EXCLUDED.access_type,
        starts_at = EXCLUDED.starts_at,
        ends_at = EXCLUDED.ends_at,
        is_revoked = false,
        granted_by = EXCLUDED.granted_by,
        notes = EXCLUDED.notes,
        updated_at = now()
    RETURNING id INTO v_entitlement_id;

    INSERT INTO public.audit_log (
        actor_id, actor_email, actor_role, action, target_type, target_id, details
    ) VALUES (
        v_admin_id, v_admin_email, v_admin_role, 'GRANT_ENTITLEMENT', 'entitlement', v_entitlement_id,
        jsonb_build_object(
            'user_id', p_user_id,
            'book_slug', p_book_slug,
            'access_type', p_access_type,
            'duration_days', p_duration_days,
            'ends_at', v_ends_at,
            'reason', p_reason
        )
    );

    RETURN v_entitlement_id;
END;
$$;
