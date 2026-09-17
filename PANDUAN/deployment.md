# Panduan Deployment Sorogan Kitab ke Cloudflare Pages

Aplikasi ini menggunakan **Vite** + **React**. Deployment ke **Cloudflare Pages** sangat direkomendasikan karena layanannya cepat, gratis (untuk traffic yang cukup tinggi), dan terintegrasi otomatis dengan repository **GitHub Private** Anda.

Berikut adalah langkah-langkah untuk mendeploy aplikasi ini ke internet:

## Prasyarat
1. Anda sudah memiliki akun [GitHub](https://github.com/) dan repository ini sudah di-push secara penuh (*commit* terakhir) dalam status **Private**.
2. Anda memiliki akun [Cloudflare](https://dash.cloudflare.com/sign-up). Jika belum, silakan daftar secara gratis.

---

## Langkah 1: Hubungkan GitHub ke Cloudflare
1. Login ke *Dashboard* Cloudflare.
2. Di menu navigasi sebelah kiri, cari dan klik **"Workers & Pages"**.
3. Di layar tengah, klik tab biru **"Create"** lalu pilih tab kedua yaitu **"Pages"**.
4. Klik tombol **"Connect to Git"**.
5. Pilih **GitHub** (Authorize jika diminta untuk menghubungkan Cloudflare ke akun GitHub Anda).
6. Saat muncul pop-up instalasi dari GitHub, pada bagian *"Repository access"*, pilih **"Only select repositories"** lalu cari dan pilih repository repository aplikasi ini (contoh: `APP-baca-kitab`).
7. Klik **"Install & Authorize"**.
8. Cloudflare kini akan menampilkan repository Anda. Pilih repository tersebut lalu klik tombol **"Begin setup"**.

---

## Langkah 2: Konfigurasi Build Pipeline
Di halaman *"Set up builds and deployments"*, pastikan Anda mengisi kolom konfigurasi dengan pengaturan Vite berikut ini:

*   **Project name**: Terserah Anda (Bisa jadi sub-domain, misal: `sorogan-kitab`. Alamat Anda menjadi `sorogan-kitab.pages.dev`).
*   **Production branch**: `main` (atau `master` sesuai nama branch GitHub utama Anda).
*   **Framework preset**: Pilih **`None`** dari dropdown (Atau secara spesifik `React` jika ada pilihan).
*   **Build command**: Isi dengan **`npm run build`** *(Penting!)*
*   **Build output directory**: Isi dengan **`dist`** *(Penting! Vite selalu membangun file jadi ke folder `dist`)*

*Biarkan pengaturan *"Root directory"* dan *"Environment variables (advanced)"* kosong apa adanya.*

---

## Langkah 3: Deploy Pertama
1. Klik tombol **"Save and Deploy"**.
2. Cloudflare akan memulai proses *Cloning*, *Building*, dan *Deploying*. Anda akan melihat baris-baris proses berjalan di layar seperti terminal. Proses ini memakan waktu sekitar **1 hingga 3 menit** pada deployment pertama.
3. Setelah selesai, akan muncul pesan **"Success!"** beserta alamat tautan (Link URL) hijau di layar.
4. Klik URL hijau tersebut untuk memastikan situs aplikasi Sorogan Kitab telah tayang (*live*) dan berfungsi dengan baik.

---

## Langkah 4: Routing Fallback (Penting untuk SPA/React)
Aplikasi buatan React/Vite adalah *Single Page Application* (SPA). Ini berarti jika pengunjung merefresh URL rute internal seperti `https://namasitus.pages.dev/studio` maka Cloudflare akan memunculkan error `404 Not Found` karena ia mencari file fisik bernama `/studio/index.html` yang aslinya tidak ada.

**Solusinya (Agar Routing Berjalan Lancar):**
Anda sudah membuatkan file `public/_redirects` di versi lokal ini (jika belum, pastikan repository ini punya file tersebut). Isinya cukup sebaris ini saja:
```text
/* /index.html 200
```
Jika ini sudah masuk saat Cloudflare menarik data dari Git, Cloudflare otomatis mengenali fitur navigasi halaman ala React.

---

## Pembaharuan Konten (Continuous Deployment)
Kelebihan utama Cloudflare Pages adalah integrasi penuh dengan Version Control (Git).
Karena Github Anda tertaut, ke depannya **setiap kali Anda melakukan `git push origin main` dengan update kitab json baru dari PC lokal ini**, maka:
1. Cloudflare Pages akan terdeteksi di server,
2. Otomatis menarik kode terbaru (*pull*),
3. Otomatis membersihkan cache dan mem-*build* ulang aplikasinya.
4. Perubahan akan online di *domain* terpublish Anda kurang dari 3 menit **tanpa campur tangan* Anda.

*Selamat berkreasi!*
