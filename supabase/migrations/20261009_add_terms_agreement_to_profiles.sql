-- ==============================================================================
-- MIGRASI: PELACAK PERSETUJUAN SYARAT & KETENTUAN (EULA CONSENT AUDIT)
-- ==============================================================================

-- Tambahkan kolom jejak audit persetujuan pengguna di tabel profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS terms_agreed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_agreed_version TEXT;

-- Komentar dokumentasi kolom
COMMENT ON COLUMN public.profiles.terms_agreed_at IS 'Waktu saat pengguna menyetujui Syarat & Ketentuan serta Lisensi Konten';
COMMENT ON COLUMN public.profiles.terms_agreed_version IS 'Versi dokumen legalitas yang disetujui (misal: v2026.10)';
