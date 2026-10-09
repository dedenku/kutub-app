-- ==============================================================================
-- MIGRASI PERBAIKAN KEAMANAN SUPABASE SECURITY ADVISOR
-- Tanggal: 9 Oktober 2026
-- Masalah yang diatasi:
-- 1. [CRITICAL ERROR] auth_users_exposed pada public.orders_with_details
-- 2. [CRITICAL ERROR] auth_users_exposed pada public.entitlements_with_status
-- 3. [CRITICAL ERROR] security_definer_view pada public.orders_with_details
-- 4. [CRITICAL ERROR] security_definer_view pada public.entitlements_with_status
--
-- Solusi:
-- 1. Hapus ketergantungan langsung ke tabel internal `auth.users`.
--    Gunakan tabel `public.profiles` yang aman dan sudah dilindungi RLS.
-- 2. Tambahkan klausul `WITH (security_invoker = true)` pada setiap VIEW
--    sehingga RLS tabel dasar (orders, entitlements, profiles) tetap aktif
--    dan role 'anon' tidak dapat mengintip data sensitif pengguna.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. PERBAIKI VIEW: public.orders_with_details
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS public.orders_with_details CASCADE;

CREATE VIEW public.orders_with_details
WITH (security_invoker = true) AS
SELECT 
    o.*,
    c.email::TEXT AS confirmed_by_email
FROM public.orders o
LEFT JOIN public.profiles c ON o.confirmed_by = c.id;

-- Beri komentar dokumentasi
COMMENT ON VIEW public.orders_with_details IS 
'View rincian pesanan dengan profil pengguna yang aman (security_invoker = true, tanpa eksposur auth.users).';

-- ------------------------------------------------------------------------------
-- 2. PERBAIKI VIEW: public.entitlements_with_status
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS public.entitlements_with_status CASCADE;

CREATE VIEW public.entitlements_with_status
WITH (security_invoker = true) AS
SELECT
    e.*,
    p.email::TEXT AS user_email,
    p.full_name::TEXT AS user_name,
    CASE
        WHEN e.is_revoked THEN 'revoked'
        WHEN e.ends_at IS NULL THEN 'active'
        WHEN e.ends_at <= now() THEN 'expired'
        WHEN e.ends_at <= now() + INTERVAL '7 days' THEN 'expiring_soon'
        ELSE 'active'
    END AS status,
    CASE 
        WHEN e.ends_at IS NULL THEN NULL
        ELSE GREATEST(0, CEIL(EXTRACT(EPOCH FROM (e.ends_at - now())) / 86400))::INT
    END AS remaining_days
FROM public.entitlements e
LEFT JOIN public.profiles p ON e.user_id = p.id;

-- Beri komentar dokumentasi
COMMENT ON VIEW public.entitlements_with_status IS 
'View rincian hak akses kitab dengan profil pengguna yang aman (security_invoker = true, tanpa eksposur auth.users).';

-- ------------------------------------------------------------------------------
-- 3. CABUT HAK AKSES ROLE 'anon' (PUBLIC API) DARI KEDUA VIEW TERSEBUT
-- ------------------------------------------------------------------------------
REVOKE ALL ON public.orders_with_details FROM anon;
REVOKE ALL ON public.entitlements_with_status FROM anon;

-- Berikan izin SELECT hanya kepada authenticated users (yang hak akses per barisnya diatur via RLS)
GRANT SELECT ON public.orders_with_details TO authenticated;
GRANT SELECT ON public.entitlements_with_status TO authenticated;
