# Panduan Menggunakan Sorogan-Kitab (Template)

Aplikasi **Sorogan Kitab** ini didesain sebagai sebuah *template* yang modular. Artinya, jika Anda ingin merilis atau membuat aplikasi baru dengan judul kitab yang berbeda (misalnya: *Tafsir Jalalain*, *Bulughul Maram*, dll.), Anda tidak perlu merombak seluruh struktur kode.

Anda hanya perlu men-clone (menyalin) seluruh proyek ini dan menyesuaikan beberapa berkas utama.

Berikut adalah panduan lengkap **Apa saja yang harus diubah** ketika Anda membuat salinan aplikasi baru.

---

## 1. Persiapan Data (Isi Kitab)
Aplikasi ini membaca konten dari file JSON. 
Semua data teks Arab, terjemahan, dan logat pegon disimpan di folder **`src/data/`**.

*   **Penting:** File JSON utama wajib di-ekspor/didapatkan dari format struktur selasar Sorogan. Struktur bab, sub-bab, serta perkata harus mengikuti patron yang sama agar komponen UI tidak pecah.
*   **Cara mengganti:** Hapus file `.json` lama di dalam `src/data/`, letakkan file `.json` isi kitab Anda yang baru. Pastikan file JSON Anda menggunakan awalan angka (misal: `1-muqaddimah.json`, `2-bab-thaharah.json`).
*   **Registrasi Otomatis (Tanpa Coding):** Aplikasi ini menggunakan sistem impor dinamis (`import.meta.glob` di `useBookData.js`). Anda **TIDAK PERLU** mendaftarkan file JSON satu per satu! Selama file diletakkan di dalam `src/data/`, aplikasi akan otomatis memindai, mengurutkan huruf/angkanya, mendeteksi folder sub-bab, lalu menampilkannya menjadi daftar isi aplikasi utuh secara otomatis. File `AppContext.jsx` murni hanya menangani sistem Pengaturan Baca pembaca saja (bukan untuk mengolah teks ayat kitab).

## 2. Mengubah Nama dan Identitas Aplikasi (Branding)
Pendaftaran nama dan *slug* (URL) yang tampil di tab peramban dan sistem HP harus diganti merata:

1.  **`index.html`** (di root proyek)
    *   Buka lalu cari tag `<title>Sorogan</title>`.
    *   Ubah dengan nama Kitab/Aplikasi baru Anda.
2.  **`package.json`** (di root proyek)
    *   Ubah nilai key `"name": "sorogan-kitab"` menjadi nama unik (huruf kecil semua, dipisah tanda hubung `-`).
    *   *(Opsional untuk Publikasi)* Jika Anda menggunakan GitHub Pages (seperti template bawaan ini), Anda sangat **wajib** mengubah alamat tautan pada key `"homepage": "https://[username].github.io/[nama-proyek-baru]"` agar hasil build tidak salah tautan asistennya.
3.  **`vite.config.js`**
    *   Sama seperti poin sebelumnya, jika Anda mendompleng Github Pages, segera ganti parameter **`base: "/sorogan-kitab/"`** menjadi **`base: "/[nama-proyek-repo-baru]/"`**. Jika Anda memakai hosting server (cPanel dsb.), ubah menjadi **`base: "/"`**.

## 3. Menyesuaikan Logo & Web App Manifest (PWA Homescreen)
Agar aplikasi Anda tampil cantik dengan logonya sendiri ketika ditambahkan ke Layar Beranda (*Add to Homescreen*) oleh pemakai HP.

1.  **Ganti Logo (`public/ICONS/icon.svg` atau `public/ICONS/icon.png`)**
    *   Siapkan gambar logo berbentuk kotak (disarankan resolusi `512x512 px`).
    *   Timpa file di dalam direktori `public/` dengan gambar logo Anda yang baru. Pastikan namanya seragam dan cocok dengan referensi pemanggilan.
2.  **Edit `public/manifest.json`**
    *   Ubah `"short_name": "Sorogan"`
    *   Ubah `"name": "Sorogan Kitab"` (Nama panjang yang muncul saat *install*)
    *   Ubah `"description": "..."`
    *   Ubah nilai `"theme_color": "#14b8a6"` jika menginginkan warna sorot bilah *toolbar* HP yang berbenda (Misal diubah ke merah maroon: `#800000`).

## 4. Konfigurasi Kosmetik (Tampilan & Tata Letak Dasar)
Terdapat satu *file* utama sebagai markas besar penyetelan nilai-nilai perwajahan *(styling configuration)*. Di sini Anda dapat menyetel warna, batas margin, hingga sudut lengkungan tanpa repot memutar otak mencari CSS satu per satu!

*   Buka **`src/config/app-config.js`**.
*   **Warna Utama (`colors`)**: Mengatur tema `primary` yang meliputi warna tombol, teks aktif, bingkai kelip, dll.
*   **Font Arab Dasar**: `defaultArabicFontFamily` (Misalnya dari basis *Noto Naskh* diubah jadi *Amiri* untuk kesan salaf).
*   **Pengaturan Khusus Ngalogat/Pegon**:
    *   `pegonLineHeight` : Jarak kerapatan baris gandul
    *   `pegonAngle` : Derajat kemiringan tulisan
    *   `pegonMarginBottom` : Batas ruang sekat bawah untuk mengatur ketumpukan teks
    *   `pegonMaxWrapWidth`: Limit bentangan per baris. Semakin besar angkanya, baris Pegon akan tambah memanjang ke kiri.

*(Sebagian pengaturan di atas juga bisa dikontrol langsung oleh pembaca di Antarmuka Pengaturan (Advanced Settings), namun nilai di `app-config.js` akan menjadi fondasi default saat pertama kali aplikasi diunduh).*

---
✅ **Selesai!** 
Dengan mengubah keempat sasaran komponen inti di atas, aplikasi salinan Anda *"Sorogan Kitab"* kini telah 100% matang bersalin rupa (*white-label*) menjadi aplikasi utuh yang baru. Selamat mempublikasi kitab!


---
## 5. Panduan Penulisan Teks, Simbol Logat, & Pegon
Pedoman lengkap penulisan tag simbol logat internal (`[د:br]`, `[ن:tr]`), makna kurung siku (`[adapun]`), rumus gandul pegon, serta bait syair kini telah terintegrasi langsung di dalam aplikasi pada menu **Sorogan Studio (`/studio`)** melalui tombol **"Buku Panduan Studio"**.
