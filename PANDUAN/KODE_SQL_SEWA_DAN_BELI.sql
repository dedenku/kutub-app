
-- ==============================================================================
-- OPSIONAL: PEMBERSIHAN KOLOM LAMA (free_chapters_count)
-- Karena hak akses bab kini sudah dikelola langsung per-bab (Bebas / Wajib Login / Pro),
-- kolom free_chapters_count pada tabel books dapat dihapus agar skema tetap bersih.
-- ==============================================================================
ALTER TABLE public.books DROP COLUMN IF EXISTS free_chapters_count;

-- ==============================================================================
-- 📚 SOROGAN APP: KUMPULAN QUERY SQL SEWA & PEMBELIAN KITAB (SUPABASE)
-- ==============================================================================
-- Buka Supabase Dashboard -> Masuk ke Menu "SQL Editor" -> Tempel Query di bawah ini
-- Ganti 'santri@gmail.com' dan 'matan-taqrib' sesuai kebutuhan pemesan.
-- Catatan: Setiap paket sewa otomatis diberi bonus toleransi waktu +15 Menit.
-- ==============================================================================

-- ==============================================================================
-- BAGIAN 1: MIGRASI DDL (JALANKAN SEKALI SAJA JIKA BELUM)
-- ==============================================================================

-- 1. Tambah kolom masa sewa di tabel user_book_access
ALTER TABLE public.user_book_access 
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS rental_plan TEXT DEFAULT 'lifetime';

-- 2. Tambah kolom masa berlaku VIP & Single Device Session di tabel profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS current_session_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_device_info TEXT DEFAULT NULL;

-- 3. Aktifkan Supabase Realtime (Deteksi Logout 1 Akun 1 Perangkat Otomatis)
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- 4. RLS Policy Bab Otomatis Sesuai Masa Berlaku
DROP POLICY IF EXISTS "Chapters are viewable by free access or active rental" ON public.chapters;
CREATE POLICY "Chapters are viewable by free access or active rental"
ON public.chapters FOR SELECT
USING (
    is_free = true
    OR (
        auth.uid() IS NOT NULL AND (
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE profiles.id = auth.uid() 
                  AND profiles.is_pro = true
                  AND (profiles.pro_expires_at IS NULL OR profiles.pro_expires_at > now())
            )
            OR EXISTS (
                SELECT 1 FROM public.user_book_access 
                WHERE user_book_access.user_id = auth.uid() 
                  AND user_book_access.book_slug = chapters.book_slug
                  AND (user_book_access.expires_at IS NULL OR user_book_access.expires_at > now())
            )
        )
    )
);


-- ==============================================================================
-- BAGIAN 2: MEMBERIKAN AKSES SEWA & BELI PER KITAB (LEWAT EMAIL SANTRI)
-- ==============================================================================

-- [A] SEWA 1 HARI (24 JAM + BONUS 15 MENIT) — Rp 3.000
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_day', now() + INTERVAL '1 day 15 minutes'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '1 day 15 minutes', rental_plan = '1_day', payment_status = 'success';


-- [B] SEWA 1 MINGGU (7 HARI + BONUS 15 MENIT) — Rp 10.000
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_week', now() + INTERVAL '7 days 15 minutes'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '7 days 15 minutes', rental_plan = '1_week', payment_status = 'success';


-- [C] SEWA 1 BULAN (30 HARI + BONUS 15 MENIT) — Rp 25.000
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_month', now() + INTERVAL '30 days 15 minutes'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '30 days 15 minutes', rental_plan = '1_month', payment_status = 'success';


-- [D] BELI PUTUS / AKSES SELAMANYA (LIFETIME)
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', 'lifetime', NULL
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = NULL, rental_plan = 'lifetime', payment_status = 'success';


-- ==============================================================================
-- BAGIAN 3: MEMBERIKAN AKSES SEMUA KITAB (ALL-ACCESS VIP PASS)
-- ==============================================================================

-- [A] VIP SEMUA KITAB (1 BULAN + BONUS 15 MENIT) — Rp 49.000
UPDATE public.profiles
SET is_pro = true, pro_expires_at = now() + INTERVAL '30 days 15 minutes'
WHERE email = 'santri@gmail.com';


-- [B] VIP SEMUA KITAB (SELAMANYA / AKUN GURU & PENGURUS)
UPDATE public.profiles
SET is_pro = true, pro_expires_at = NULL
WHERE email = 'guru@gmail.com';


-- ==============================================================================
-- BAGIAN 4: PERPANJANGAN MASA SEWA (TAMBAH DURASI KE SISA HARI AKTIF)
-- ==============================================================================

-- Tambah 30 hari (+15 menit) lagi dari sisa hari saat ini (jika masih aktif) atau dari hari ini (jika sudah habis):
UPDATE public.user_book_access
SET expires_at = GREATEST(expires_at, now()) + INTERVAL '30 days 15 minutes',
    payment_status = 'success'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';


-- ==============================================================================
-- BAGIAN 5: MONITORING STATUS SANTRI & MASA BERLAKU SEWA
-- ==============================================================================

-- Lihat seluruh santri yang sedang menyewa atau membeli kitab:
SELECT 
    COALESCE(p.full_name, u.email) AS "Nama Santri",
    u.email AS "Email Google",
    uba.book_slug AS "Kitab",
    uba.rental_plan AS "Paket",
    CASE 
        WHEN uba.expires_at IS NULL THEN '♾️ Selamanya (Lifetime)'
        WHEN uba.expires_at > now() THEN '🟢 Aktif (Sisa: ' || ROUND(EXTRACT(epoch FROM (uba.expires_at - now()))/86400, 1) || ' Hari)'
        ELSE '🔴 Kedaluwarsa'
    END AS "Status Sewa",
    uba.expires_at AS "Berlaku Sampai",
    p.last_device_info AS "Perangkat Terakhir Login"
FROM public.user_book_access uba
JOIN auth.users u ON u.id = uba.user_id
LEFT JOIN public.profiles p ON p.id = uba.user_id
ORDER BY uba.purchased_at DESC;


-- ==============================================================================
-- BAGIAN 6: MENCABUT / MENGHAPUS AKSES SEWA KITAB
-- ==============================================================================

DELETE FROM public.user_book_access
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';


-- ==============================================================================
-- BAGIAN 7: EVENT PROMOSI MASSAL (BUKA AKSES UNTUK SEMUA USER SEKALIGUS)
-- ==============================================================================
-- Gunakan query ini saat ada Event Ramadhan, Hari Santri, Promo Peluncuran Kitab Baru, dsb.

-- [A] BUKA AKSES KITAB TERTENTU KE SEMUA USER (Contoh: 'safinatun-najah' selama 3 Hari)
-- Catatan: Query ini 100% aman bagi pembeli permanen (lifetime) MAUPUN santri yang sedang menyewa aktif.
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'safinatun-najah', 'success', 'event_promo', now() + INTERVAL '3 days 15 minutes'
FROM auth.users
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET 
    expires_at = GREATEST(COALESCE(user_book_access.expires_at, now()), now() + INTERVAL '3 days 15 minutes'),
    rental_plan = CASE 
        -- Jaga paket resmi berbayar yang masih aktif agar tidak tertimpa label promo
        WHEN user_book_access.rental_plan IN ('lifetime', '1_month', '1_week', '1_day') 
             AND (user_book_access.expires_at IS NULL OR user_book_access.expires_at > now()) 
             THEN user_book_access.rental_plan
        ELSE 'event_promo'
    END,
    payment_status = 'success'
WHERE user_book_access.expires_at IS NOT NULL OR user_book_access.rental_plan != 'lifetime';


-- [B] BUKA AKSES KITAB TERTENTU KE SEMUA USER SELAMA 1 HARI / 24 JAM
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', 'event_promo', now() + INTERVAL '1 day 15 minutes'
FROM auth.users
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET 
    expires_at = GREATEST(COALESCE(user_book_access.expires_at, now()), now() + INTERVAL '1 day 15 minutes'),
    rental_plan = CASE 
        -- Jaga paket resmi berbayar yang masih aktif agar tidak tertimpa label promo
        WHEN user_book_access.rental_plan IN ('lifetime', '1_month', '1_week', '1_day') 
             AND (user_book_access.expires_at IS NULL OR user_book_access.expires_at > now()) 
             THEN user_book_access.rental_plan
        ELSE 'event_promo'
    END,
    payment_status = 'success'
WHERE user_book_access.expires_at IS NOT NULL OR user_book_access.rental_plan != 'lifetime';


-- [C] BUKA AKSES VIP SEMUA KITAB (ALL-ACCESS VIP) KE SELURUH USER (Contoh: 7 Hari Event Akbar)
-- Catatan: Tidak akan mengubah akun guru / admin yang sudah berstatus seumur hidup (NULL).
UPDATE public.profiles
SET is_pro = true, 
    pro_expires_at = GREATEST(COALESCE(pro_expires_at, now()), now() + INTERVAL '7 days 15 minutes')
WHERE is_pro IS NOT TRUE OR pro_expires_at IS NOT NULL;


-- [D] MENGAKHIRI / MENCABUT EVENT PROMO MASSAL SEBELUM WAKTUNYA (OPSIONAL)
DELETE FROM public.user_book_access
WHERE book_slug = 'safinatun-najah'
  AND rental_plan = 'event_promo';


-- ADMIN AKSES FITUR STUDIO
-- 1. Tambahkan kolom is_admin ke tabel profiles (jika belum ada)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- 2. Berikan hak Admin ke email Google Anda (ganti dengan email asli Anda)
UPDATE public.profiles
SET is_admin = true
WHERE email = 'email_anda@gmail.com';

-- 3. SUPER ADMIN
INSERT INTO public.admin_users (user_id, email, role, display_name)
SELECT id, email, 'super_admin', 'Ustadz / Pengembang'
FROM auth.users
WHERE email = 'EMAIL_AKUN_ANDA_DISINI@gmail.com'
ON CONFLICT (email) DO NOTHING;
