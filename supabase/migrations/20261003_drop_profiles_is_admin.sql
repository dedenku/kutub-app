-- ==============================================================================
-- Migration: Hapus Kolom profiles.is_admin & Enforce admin_users Single Source of Truth
-- Tanggal: 2026-10-03 (Dengan CASCADE & Pembaruan Policy Dependen)
-- ==============================================================================

-- 1. PERBARUI FUNGSI KEAMANAN POSTGRES
--    Hapus ketergantungan pada profiles.is_admin agar murni membaca admin_users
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
      AND a.role IN ('super_admin', 'admin_basic', 'admin_studio', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_studio()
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
      AND a.role IN ('super_admin', 'studio_editor', 'admin_studio', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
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
      AND a.role = 'super_admin'
  );
$$;

-- 2. PERBARUI TRIGGER KEAMANAN PROFILES
CREATE OR REPLACE FUNCTION public.protect_sensitive_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_super_admin() THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.is_pro := OLD.is_pro;
      NEW.pro_expires_at := OLD.pro_expires_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 3. HAPUS POLICY LAMA YANG TERIKAT LANGSUNG KE profiles.is_admin
DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;

-- 4. HAPUS KOLOM is_admin PADA TABEL PROFILES DENGAN KLAUSA CASCADE
ALTER TABLE public.profiles DROP COLUMN IF EXISTS is_admin CASCADE;

-- 5. PASANG KEMBALI POLICY app_settings MENGGUNAKAN public.is_admin()
CREATE POLICY "Admins can manage app settings"
ON public.app_settings FOR ALL
TO authenticated
USING (public.is_admin());
