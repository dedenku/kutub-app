# 📖 Panduan Ringkas Supabase & SQL: Kutub App

Panduan ini berisi:
1. **Cara Mengunggah Data Kitab ke Supabase**
2. **SQL Migration Sistem Sewa & Proteksi Single Device (1 Akun = 1 Perangkat)**
3. **Kumpulan Query SQL Siap Pakai untuk Manajemen Akses & Sewa**
4. **Panduan Table Editor & Pemeliharaan Database**

---

## 🚀 1. Cara Mengupload Data Kitab (`src/data/books/`) ke Supabase

Aplikasi telah dilengkapi skrip seeder otomatis (**`scripts/seed-to-supabase.js`**) yang akan memindai semua folder kitab, berkas `manifest.json`, dan berkas `.json` bab, lalu mengunggahnya secara otomatis ke database Supabase.

### Langkah-langkah Upload:

#### 1. Pastikan Kunci API di `.env` Terisi
Buka file `.env` di root project `kutub-app`, pastikan ada:
```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
```
*(Service Role Key didapatkan di Dashboard Supabase -> **Project Settings** -> **API** -> bagian `service_role secret`)*.

#### 2. Jalankan Perintah Upload di Terminal
```bash
node scripts/seed-to-supabase.js
```

---

## 🛠️ 2. SQL Migration: Sistem Sewa & Proteksi Single Device

Jalankan script SQL berikut satu kali di **SQL Editor** Supabase untuk mengaktifkan seluruh fitur sewa berwaktu dan proteksi 1 akun 1 perangkat:

```sql
-- 1. Tambah kolom masa sewa & jenis paket di tabel user_book_access
ALTER TABLE public.user_book_access 
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS rental_plan TEXT DEFAULT 'lifetime';

-- 2. Tambah kolom masa berlaku VIP & Single Device Session di tabel profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS current_session_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_device_info TEXT DEFAULT NULL;

-- 3. Aktifkan Supabase Realtime untuk tabel profiles (agar deteksi logout instan)
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- 4. Perbarui aturan keamanan (RLS Policy) agar otomatis mengecek tanggal kedaluwarsa
DROP POLICY IF EXISTS "Chapters are viewable by free access or purchase" ON public.chapters;
DROP POLICY IF EXISTS "Chapters are viewable by free access or active rental" ON public.chapters;

CREATE POLICY "Chapters are viewable by free access or active rental"
ON public.chapters FOR SELECT
USING (
    is_free = true
    OR (
        auth.uid() IS NOT NULL AND (
            -- Akses VIP Semua Kitab (masih aktif)
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE profiles.id = auth.uid() 
                  AND profiles.is_pro = true
                  AND (profiles.pro_expires_at IS NULL OR profiles.pro_expires_at > now())
            )
            -- Akses Sewa Kitab Tertentu (masih aktif)
            OR EXISTS (
                SELECT 1 FROM public.user_book_access 
                WHERE user_book_access.user_id = auth.uid() 
                  AND user_book_access.book_slug = chapters.book_slug
                  AND (user_book_access.expires_at IS NULL OR user_book_access.expires_at > now())
            )
        )
    )
);
```

---

## ⚡ 3. Kumpulan Query SQL Praktis untuk Manajemen Sewa & Pembelian

Buka **SQL Editor** di Supabase -> tempel query yang sesuai:

---

### A. Memberikan Akses Sewa Per-Kitab (Berdasarkan Email Google Santri)

#### 1. Sewa 1 Hari (24 Jam) — Rp 3.000
```sql
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_day', now() + INTERVAL '1 day'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '1 day', rental_plan = '1_day', payment_status = 'success';
```

#### 2. Sewa 1 Minggu (7 Hari) — Rp 10.000
```sql
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_week', now() + INTERVAL '7 days'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '7 days', rental_plan = '1_week', payment_status = 'success';
```

#### 3. Sewa 1 Bulan (30 Hari) — Rp 25.000
```sql
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', '1_month', now() + INTERVAL '30 days'
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = now() + INTERVAL '30 days', rental_plan = '1_month', payment_status = 'success';
```

#### 4. Beli Putus / Akses Selamanya (Lifetime)
```sql
INSERT INTO public.user_book_access (user_id, book_slug, payment_status, rental_plan, expires_at)
SELECT id, 'matan-taqrib', 'success', 'lifetime', NULL
FROM auth.users WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET expires_at = NULL, rental_plan = 'lifetime', payment_status = 'success';
```

---

### B. Memberikan Akses SEMUA Kitab (All-Access VIP Pass)

#### 1. VIP Semua Kitab (1 Bulan) — Rp 49.000
```sql
UPDATE public.profiles
SET is_pro = true, pro_expires_at = now() + INTERVAL '30 days'
WHERE email = 'santri@gmail.com';
```

#### 2. VIP Semua Kitab (Selamanya / Akun Guru & Pengurus)
```sql
UPDATE public.profiles
SET is_pro = true, pro_expires_at = NULL
WHERE email = 'guru@gmail.com';
```

---

### C. Perpanjangan Sewa / Tambah Durasi

Jika santri ingin memperpanjang masa sewa sebelum waktu sewanya habis, gunakan query ini agar durasi baru ditambahkan ke sisa hari yang sudah ada:

```sql
-- Menambah 30 hari lagi dari tanggal kedaluwarsa saat ini:
UPDATE public.user_book_access
SET expires_at = GREATEST(expires_at, now()) + INTERVAL '30 days',
    payment_status = 'success'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';
```

---

### D. Memantau Status Sewa & Santri Aktif

#### 1. Lihat Daftar Santri yang Sedang Aktif Menyewa Kitab
```sql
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
    p.last_device_info AS "Perangkat Terakhir"
FROM public.user_book_access uba
JOIN auth.users u ON u.id = uba.user_id
LEFT JOIN public.profiles p ON p.id = uba.user_id
ORDER BY uba.purchased_at DESC;
```

#### 2. Cabut / Hapus Akses Kitab
```sql
DELETE FROM public.user_book_access
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';
```

---

## 🔒 4. Ringkasan Keamanan & Proteksi Anti-Patungan

1. **Proteksi Single Active Device (1 Akun = 1 Perangkat):** Jika seorang santri membagikan akunnya ke santri lain, saat santri kedua login di HP/laptop lain, santri pertama akan **otomatis ter-logout seketika** via Supabase Realtime dengan pesan peringatan.
2. **Auto-Expire Tanpa Server Khusus:** RLS PostgreSQL secara mandiri memvalidasi kondisi `expires_at > now()`. Anda tidak perlu menjalankan cron-job untuk mencabut akses santri.
