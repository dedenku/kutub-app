# 🛡️ Panduan Lengkap Mekanisme Keamanan Data Naskah Kitab (Kutub App)

Dokumen ini menjelaskan arsitektur keamanan, proteksi hak cipta konten, dan tata kelola data naskah JSON pada aplikasi **Kutub App** agar materi berbayar (*Kutub Pro*) terlindungi 100% dari kebocoran atau pembajakan.

---

## 1. Prinsip Dasar Keamanan Web (Client-side vs Server-side)

Dalam pengembangan aplikasi web modern berbasis *Single Page Application* (React/Vite):

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          APLIKASI FRONTEND                              │
│  (Berjalan di Browser Pengguna & Di-host di Cloudflare Pages)           │
│                                                                         │
│  • File apapun di folder "src/" akan dibundel menjadi file JS publik    │
│  • Cocok untuk: Tampilan UI, Bab Sampel Gratis, dan Metadata Kitab     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                     Request API via HTTPS + Token JWT
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                    DATABASE CLOUD (SUPABASE POSTGRESQL)                 │
│                                                                         │
│  • Diproteksi oleh Row Level Security (RLS) di level database           │
│  • Bab Berbayar HANYA dikirim jika akun terbukti sudah membeli          │
│  • 100% Aman dari Inspect Element / Network Tab                         │
└─────────────────────────────────────────────────────────────────────────┘
```

* **Data di Sisi Frontend (`src/data/books/`)**:
  * Ketika aplikasi di-*build* (`npm run build`), seluruh berkas di dalam `src/data/` akan dikompilasi menjadi berkas bundel JavaScript di `dist/assets/`.
  * Pengguna awam memang tidak bisa melihatnya secara langsung di layar karena ditutup oleh *Paywall UI*, namun orang teknis (*programmer*) dapat mengintip isi bundel JS melalui *Developer Tools (F12)*.
* **Data di Sisi Backend (Supabase PostgreSQL JSONB)**:
  * Naskah disimpan di server database cloud Supabase.
  * Server hanya akan mengirimkan potongan data bab jika pengguna mengirimkan token login yang valid dan terbukti memiliki status `is_pro = true` atau telah membeli kitab tersebut.

---

## 2. Strategi Pembagian Data (Hybrid Security Model)

Untuk mencapai keseimbangan antara **kecepatan maksimal (hemat biaya)** dan **keamanan materi berbayar**, Kutub App menggunakan model hibrida:

| Jenis Konten | Lokasi Penyimpanan | Tingkat Akses | Alasan Keamanan & Performa |
| :--- | :--- | :--- | :--- |
| **Metadata Kitab (`manifest.json`)** | `src/data/books/` & Supabase | Publik | Diperlukan agar kartu kitab di beranda bisa tampil cepat tanpa delay. |
| **Bab Gratis / Preview (Bab 1–3)** | `src/data/books/` & Supabase | Publik | Dibaca instan oleh siapa saja, offline-ready, dan terindeks oleh mesin pencari Google (SEO). |
| **Bab Berbayar / Pro (Bab 4 ke atas)** | **Murni di Supabase** | Terproteksi RLS | **Tidak dimasukkan ke frontend build**, sehingga mustahil diintip atau dibajak oleh pihak yang belum membeli. |

---

## 3. Cara Kerja Row Level Security (RLS) di Supabase

Di database Supabase, tabel `chapters` diproteksi dengan aturan PostgreSQL RLS berikut:

```sql
CREATE POLICY "Chapters are viewable by free access or purchase"
ON public.chapters FOR SELECT
USING (
    -- Syarat 1: Jika bab berstatus gratis, kirimkan data ke publik
    is_free = true
    OR (
        -- Syarat 2: Jika bab berbayar, periksa apakah pengguna sudah login...
        auth.uid() IS NOT NULL AND (
            -- ...dan memiliki status Akun VIP/Pro
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE profiles.id = auth.uid() AND profiles.is_pro = true
            )
            -- ...atau telah membeli kitab ini secara spesifik
            OR EXISTS (
                SELECT 1 FROM public.user_book_access 
                WHERE user_book_access.user_id = auth.uid() 
                  AND user_book_access.book_slug = chapters.book_slug
            )
        )
    )
);
```

### 🔒 Mengapa RLS Sangat Aman?
Pengecekan hak akses terjadi **di dalam mesin database PostgreSQL Supabase**, bukan di browser pengguna. Jika ada pihak yang mencoba memanipulasi kode JavaScript di laptop mereka untuk membuka gembok, database Supabase tetap akan menolak memberikan data (*HTTP 403 Forbidden / Empty Result*).

---

## 4. Alur Kerja Praktis Pengelolaan Data (Workflow)

Berikut adalah panduan langkah demi langkah saat Anda ingin menambah atau mengamankan data kitab:

```
[1. Siapkan Naskah Kitab Lengkap di Folder Master Lokal / Google Drive Privat]
                                 │
                                 ▼
[2. Letakkan File JSON di `src/data/books/[nama-kitab]/`]
                                 │
                                 ▼
[3. Jalankan Seeder: `node scripts/seed-to-supabase.js`]
(Seluruh naskah lengkap berhasil ter-upload ke Supabase Cloud)
                                 │
                                 ▼
[4. Amankan Frontend Repo]
(Hapus bab-bab berbayar dari `src/data/books/`, sisakan `manifest.json` dan bab gratis)
                                 │
                                 ▼
[5. Git Commit & Push ke Cloudflare Pages]
(Frontend bersih dan 100% aman dari pembajakan)
```

---

## 5. Tata Kelola Kunci Kredensial (*API Keys Security*)

Dalam file `.env` dan konfigurasi Supabase, terdapat 2 jenis kunci:

### 🟢 1. Anon Key (`VITE_SUPABASE_ANON_KEY`)
* **Sifat**: Kunci Publik (*Client-side Safe*).
* **Penggunaan**: Dipasang di file `.env` dan Cloudflare Pages.
* **Keamanan**: Sangat aman ditaruh di frontend karena seluruh kewenangan aksesnya dibatasi ketat oleh aturan **RLS**.

### 🔴 2. Service Role Key (`SUPABASE_SERVICE_ROLE_KEY`)
* **Sifat**: Kunci Rahasia Tertinggi (*Admin / Master Key*).
* **Penggunaan**: Hanya dipakai saat menjalankan skrip seeder di komputer lokal Anda (`node scripts/seed-to-supabase.js`).
* **Aturan Mutlak**: **JANGAN PERNAH** memasukkan kunci ini ke dalam folder `src/` atau mengunggahnya ke GitHub/Cloudflare Pages, karena kunci ini memiliki hak istimewa melewati (*bypass*) seluruh proteksi RLS.

---

## 6. Checklist Rekomendasi Backup

1. Simpan salinan cadangan (*Master Backup*) semua berkas `.json` dan spreadsheet `.xlsx` naskah kitab di lokasi privat (misalnya Google Drive pribadi atau harddisk eksternal).
2. Jangan hapus satu-satunya file naskah sebelum memastikan perintah `node scripts/seed-to-supabase.js` telah sukses berjalan dan datanya muncul di tabel `chapters` Supabase Dashboard.
3. Pastikan file `.env` selalu tercantum di `.gitignore` (sudah diamankan).
