-- ==============================================================================
-- MIGRASI RBAC 4 TINGKATAN: SUPER ADMIN, ADMIN DASAR, EDITOR STUDIO, GABUNGAN
-- ==============================================================================

-- 1. PERBARUI CHECK CONSTRAINT PADA TABEL ADMIN_USERS
ALTER TABLE public.admin_users 
  DROP CONSTRAINT IF EXISTS admin_users_role_check;

ALTER TABLE public.admin_users 
  ADD CONSTRAINT admin_users_role_check 
  CHECK (role IN ('super_admin', 'admin_basic', 'studio_editor', 'admin_studio', 'admin'));

-- 2. HELPER FUNCTIONS UNTUK PEMERIKSAAN OTORITAS DI TINGKAT DATABASE
CREATE OR REPLACE FUNCTION public.can_access_admin()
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
    UNION ALL
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_admin = true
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
    UNION ALL
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_admin = true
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
    UNION ALL
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_admin = true
  );
$$;
