-- ==============================================================================
-- PERBAIKAN: RLS TABEL PROFILES & SINKRONISASI USER DARI AUTH.USERS
-- (VERSI TANPA KOLOM ROLE PADA PROFILES)
-- ==============================================================================

-- 1. AKTIFKAN RLS PADA TABEL PROFILES & BERIKAN HAK BACA UNTUK ADMIN
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama yang membatasi pembacaan hanya untuk diri sendiri
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can see own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users and admins can read profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Policy baru: Santri bisa membaca profil sendiri, Admin/Super Admin bisa membaca SEMUA profil santri
CREATE POLICY "Users and admins can read profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

-- Policy update: User bisa mengupdate profilnya sendiri atau oleh Admin
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (
  id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

-- 2. SINKRONISASI SANTRI YANG SUDAH TERDAFTAR DARI AUTH.USERS KE PUBLIC.PROFILES (BACKFILL)
INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
SELECT 
  au.id,
  au.email,
  coalesce(
    au.raw_user_meta_data->>'full_name', 
    au.raw_user_meta_data->>'name', 
    split_part(au.email, '@', 1)
  ) AS full_name,
  au.created_at,
  now()
FROM auth.users au
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    full_name = coalesce(public.profiles.full_name, EXCLUDED.full_name),
    updated_at = now();

-- 3. TRIGGER OTOMATIS: SETIAP ADA SANTRI BARU MENDAFTAR, LANGSUNG MUNCUL DI PROFILES
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    coalesce(
      NEW.raw_user_meta_data->>'full_name', 
      NEW.raw_user_meta_data->>'name', 
      split_part(NEW.email, '@', 1)
    ),
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
