# 📖 Panduan Ringkas Supabase & SQL: Kutub App

Panduan ini berisi cara mengunggah data kitab ke Supabase, kumpulan query SQL siap pakai, dan panduan praktis Supabase Dashboard untuk mengelola pengguna, akses kitab berbayar (*satu kitab satu harga*), serta pemeliharaan data aplikasi **Kutub App**.

---

## 🚀 1. Cara Mengupload Data Kitab (`src/data/books/`) ke Supabase

Aplikasi telah dilengkapi skrip seeder otomatis (**`scripts/seed-to-supabase.js`**) yang akan memindai semua folder kitab, berkas `manifest.json`, dan berkas `.json` bab, lalu mengunggahnya secara otomatis ke database Supabase.

### Langkah-langkah Upload:

#### 1. Pastikan Kunci API di `.env` Terisi
Buka file `.env` di root project `kutub-app`, pastikan ada:
```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...

# Sangat disarankan: masukkan Service Role Key agar tidak terhalang policy RLS saat upload
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
```
*(Service Role Key bisa didapatkan di Dashboard Supabase -> **Project Settings** -> **API** -> bagian `service_role secret`)*.

#### 2. Jalankan Perintah Upload di Terminal
Buka terminal/Command Prompt di folder `kutub-app`, lalu jalankan:
```bash
node scripts/seed-to-supabase.js
```

#### 3. Output yang Dihasilkan
Terminal akan menampilkan proses upload secara *real-time*:
```text
🚀 Memulai proses seeding data kitab ke Supabase...

📚 Memproses Kitab: Matan Taqrib (matan-taqrib)...
✅ Kitab Matan Taqrib tersimpan.
   Ditemukan 15 file bab untuk diunggah...
   ✨ [1/15] Mukadimah -> 🟢 Gratis
   ✨ [2/15] Pembagian Air -> 🟢 Gratis
   ...
   ✨ [8/15] Pembatal Wudhu -> 🔒 Pro
   ✨ [9/15] Mandi Wajib -> 🔒 Pro

🎉 Selesai! Seluruh data kitab berhasil diunggah ke Supabase.
```

> **Catatan Penting:** 
> - Skrip bersifat **Upsert** (Update or Insert). Anda bisa menjalankan perintah ini berulang kali dengan aman kapan pun Anda menambah bab baru atau mengedit teks kitab. Data yang sudah ada akan diperbarui secara otomatis.

---

## 🗂️ 2. Struktur Tabel Utama di Supabase

| Nama Tabel | Fungsi Utama |
| :--- | :--- |
| **`auth.users`** | Tabel bawaan Supabase yang menyimpan akun login Google. |
| **`public.profiles`** | Profil santri/pengguna (nama, avatar, role). Terisi otomatis saat login. |
| **`public.books`** | Daftar katalog kitab, slug, harga, dan fan ilmu. |
| **`public.chapters`** | Konten bab kitab (teks Arab, makna gandul, terjemah, status `is_free`). |
| **`public.user_book_access`** | Hak akses santri ke kitab berbayar (entitlement "satu kitab satu harga"). |

---

## ⚡ 3. Kumpulan Query SQL Praktis (Siap Pakai)

Buka dashboard Supabase Anda -> pilih menu **SQL Editor** -> klik **New Query** -> tempel perintah yang Anda butuhkan.

---

### A. Mengelola Akses Kitab Pengguna (Entitlement)

#### 1. Berikan Akses Kitab ke User Berdasarkan Email (Manual Grant)
Gunakan ini saat santri telah menyelesaikan pembayaran (misal via transfer bank/QRIS manual):
```sql
-- Memberikan akses kitab 'matan-taqrib' ke santri
INSERT INTO public.user_book_access (user_id, book_slug, status)
SELECT id, 'matan-taqrib', 'active'
FROM auth.users
WHERE email = 'santri@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET status = 'active', updated_at = timezone('utc'::text, now());
```

#### 2. Berikan Akses SEMUA Kitab (Akses Guru / VIP / Pengurus)
```sql
-- Memberikan akses ke semua kitab yang terdaftar di tabel books
INSERT INTO public.user_book_access (user_id, book_slug, status)
SELECT u.id, b.slug, 'active'
FROM auth.users u
CROSS JOIN public.books b
WHERE u.email = 'guru@gmail.com'
ON CONFLICT (user_id, book_slug) 
DO UPDATE SET status = 'active', updated_at = timezone('utc'::text, now());
```

#### 3. Cabut / Nonaktifkan Akses Kitab dari User
```sql
-- Menghapus akses kitab tertentu
DELETE FROM public.user_book_access
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';

-- ATAU mengubah status menjadi nonaktif (history tetap tersimpan)
UPDATE public.user_book_access
SET status = 'inactive', updated_at = timezone('utc'::text, now())
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'santri@gmail.com')
  AND book_slug = 'matan-taqrib';
```

---

### B. Memantau & Menganalisis Pengguna

#### 1. Lihat Daftar Santri & Kitab yang Dimilikinya
```sql
SELECT 
    p.full_name AS "Nama Santri",
    u.email AS "Email Google",
    uba.book_slug AS "Kitab yang Dibeli",
    uba.status AS "Status Akses",
    uba.created_at AS "Tanggal Akses"
FROM public.user_book_access uba
JOIN auth.users u ON u.id = uba.user_id
LEFT JOIN public.profiles p ON p.id = uba.user_id
ORDER BY uba.created_at DESC;
```

#### 2. Lihat Semua Pengguna yang Pernah Login Google
```sql
SELECT 
    p.full_name AS "Nama",
    u.email AS "Email",
    u.created_at AS "Pertama Login",
    u.last_sign_in_at AS "Terakhir Aktif"
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
ORDER BY u.last_sign_in_at DESC NULLS LAST;
```

#### 3. Hitung Jumlah Pembeli per Kitab
```sql
SELECT 
    book_slug AS "Kitab",
    COUNT(user_id) AS "Total Pembeli Aktif"
FROM public.user_book_access
WHERE status = 'active'
GROUP BY book_slug
ORDER BY "Total Pembeli Aktif" DESC;
```

---

## 🖥️ 4. Cara Mengelola via Supabase Dashboard (Tanpa SQL)

Jika Anda lebih menyukai tampilan grafis (*klik-klik*):

### Cara Input Manual Pembeli Baru via Table Editor:
1. Masuk ke **Authentication** > **Users**, salin kolom **UID** dari email pembeli.
2. Masuk ke **Table Editor** > pilih tabel **`user_book_access`**.
3. Klik tombol **Insert row** di kanan atas.
4. Isi data:
   - `user_id`: Tempel UID tadi.
   - `book_slug`: Ketik slug kitab (misal `matan-taqrib`).
   - `status`: Pilih `active`.
5. Klik **Save**. Pengguna langsung bisa membaca bab premium seketika.

---

## 🔒 5. Ringkasan Keamanan & Tips Pemeliharaan

1. **Prinsip RLS (Row Level Security):**
   - Santri **hanya bisa membaca** data hak akses miliknya sendiri.
   - Santri **tidak bisa mengubah** status akses sendiri dari browser.
   - Hanya Anda (Admin/Service Role) yang bisa memodifikasi tabel `user_book_access`.

2. **Daftar Slug Kitab Resmi:**
   - `matan-taqrib` (Matan Al-Ghayah wat Taqrib - Fiqih Syafi'i)
   - `safinatun-najah` (Safinatun Najah - Fiqih Dasar)
   - `al-ajurrumiyyah` (Matan Al-Ajurrumiyyah - Nahwu)
   *(Pastikan penulisan `book_slug` sama persis dengan yang ada di `manifest.json`)*.

3. **Backup Database Rutin:**
   - Di Supabase Dashboard, Anda dapat menuju menu **Project Settings** > **Database** > **Backups** untuk melihat pencadangan otomatis harian.
