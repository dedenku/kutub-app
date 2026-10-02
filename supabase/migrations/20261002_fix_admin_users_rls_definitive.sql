-- ==============================================================================
-- SOLUSI LENGKAP & DEFINITIF: PERBAIKAN TOTAL TABEL ADMIN_USERS & RLS TIM ADMIN
-- ==============================================================================

-- 1. PASTIKAN STRUKTUR TABEL ADMIN_USERS LENGKAP & BENAR
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
    display_name TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT admin_users_user_id_key UNIQUE (user_id),
    CONSTRAINT admin_users_email_key UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON public.admin_users(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON public.admin_users(role);

-- 2. HAPUS SEMUA POLICY LAMA PADA ADMIN_USERS AGAR BEBAS DARI INFINITE RECURSION
DROP POLICY IF EXISTS "Admin users can read admin list" ON public.admin_users;
DROP POLICY IF EXISTS "Allow authenticated users to read admin list" ON public.admin_users;
DROP POLICY IF EXISTS "Super admin can manage admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Admins can insert admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Admins can update admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Admins can delete admin users" ON public.admin_users;

-- 3. FUNGSI PEMERIKSA ROLE (SECURITY DEFINER = BYPASS RLS SECARA AMAN DI TINGKAT POSTGRES)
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

-- 4. PASANG POLICY RLS BARU YANG BERSIH TANPA REKURSI
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Semua user login dapat membaca daftar tim admin (agar verifikasi UI tidak deadlock)
CREATE POLICY "Allow authenticated users to read admin list"
ON public.admin_users FOR SELECT
TO authenticated
USING (true);

-- Hanya Super Admin (atau pemilik is_admin) yang dapat Menambah, Mengubah, Menghapus admin
CREATE POLICY "Super admin can insert admin users"
ON public.admin_users FOR INSERT
TO authenticated
WITH CHECK (
  public.is_super_admin()
);

CREATE POLICY "Super admin can update admin users"
ON public.admin_users FOR UPDATE
TO authenticated
USING (
  public.is_super_admin()
)
WITH CHECK (
  public.is_super_admin()
);

CREATE POLICY "Super admin can delete admin users"
ON public.admin_users FOR DELETE
TO authenticated
USING (
  public.is_super_admin()
);

-- 5. SINKRONISASI DATA: DAFTARKAN SEMUA AKUN SUPER ADMIN DARI PROFILES & AUTH.USERS
INSERT INTO public.admin_users (user_id, email, role, display_name, is_active)
SELECT 
    u.id AS user_id, 
    u.email, 
    'super_admin' AS role, 
    coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)) AS display_name, 
    true AS is_active
FROM auth.users u
ON CONFLICT (user_id) DO UPDATE
SET role = 'super_admin', is_active = true;

-- Pastikan tabel profiles juga tersinkron
UPDATE public.profiles
SET is_admin = true
WHERE id IN (SELECT user_id FROM public.admin_users WHERE role = 'super_admin');
