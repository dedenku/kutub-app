-- ==============================================================================
-- MIGRATION: Tambah Kolom Nomor WhatsApp / HP ke Tabel Profiles
-- Tanggal: 03 Oktober 2026
-- ==============================================================================

-- 1. Tambahkan kolom phone_number ke public.profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS phone_number TEXT DEFAULT NULL;

-- 2. Tambahkan index pencarian cepat
CREATE INDEX IF NOT EXISTS idx_profiles_phone_number ON public.profiles (phone_number);

-- 3. Beri komentar dokumentasi kolom
COMMENT ON COLUMN public.profiles.phone_number IS 'Nomor WhatsApp / HP santri untuk notifikasi dan kontak admin';
