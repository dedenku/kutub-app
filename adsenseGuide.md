# Panduan Integrasi Google AdSense
Aplikasi web ini telah dilengkapi dengan komponen dan struktur kode yang siap disisipi Google AdSense. Untuk mendapatkan penghasilan dari aplikasi Anda selambatnya, silakan ikuti petunjuk berikut ini.

## 1. Mendaftar & Menghubungkan Google AdSense
1. Pergi ke **[Google AdSense](https://adsense.google.com/)** dan daftar/masuk menggunakan akun Google Anda.
2. Di beranda AdSense, klik **Situs (Sites)** pada menu di sisi kiri, kemudian klik tombol **Situs Baru (New site)**.
3. Masukkan nama domain pangkalan (*domain name*) milik Anda (contoh: `sorogan-kitab.pages.dev` atau `domainanda.com`).
4. Google AdSense akan memberikan sepotong **Kode Skrip AdSense** (mirip dengan `<script async src="https://pagead2.googlesyndication.com/..."></script>`). **Salin kode tersebut**.
5. Buka file **`index.html`** aplikasi ini.
6. Tempelkan/Ganti blok kode peringatan yang berada di dalam tag `<head>` (perhatikan area yang ditandai komentar penanganan AdSense di file `index.html`) dengan kode skrip yang baru Anda salin:

```html
<!-- === GOOGLE ADSENSE (Ubah ca-pub-XXXXX dengan ID Anda) === -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
```
7. PENTING: Kembali ke Dasbor AdSense dan klik **Minta peninjauan (Request review)**. *Perhatian: Proses ini memerlukan waktu hingga beberapa minggu sebelum situs sepenuhnya disetujui untuk menampilkan iklan.*

## 2. Mengaktifkan Iklan Otomatis (Anchor & Layar Penuh)
Fitur Google AdSense *Auto-Ads* ini secara otomatis mencocokkan tempat paling optimal. Secara spesifik, ia akan langsung menayangkan:
- **Iklan Anchor (Jangkar)**: Melayang lengket di atas atau bawah halaman ponsel.
- **Iklan Vignette (Transisi)**: Layar penuh yang dapat dilewati.

**Cara mengaktifkannya:**
1. Masuk ke Google AdSense, klik tab **Iklan (Ads)** > **Tampilan Global**.
2. Di sebelah nama web Anda (`sorogan-kitab.pages.dev`), klik logo **Pensil (Kustomisasi)**.
3. Di bilah samping kanan kustomisasi, Aktifkan saklar **Iklan Otomatis (Auto ads)**.
4. Di bagian *Format Iklan*, centang **Iklan Anchor** dan **Iklan Vignette**. Biarkan sisa iklan dalam-artikel (*in-page*) mati jika tidak ingin ruang baca penuh iklan berantakan.
5. Klik **Terapkan ke Situs**.

## 3. Memasang Iklan Spanduk Statis (Ad Banner)
Jika Anda ingin meletakkan iklan menetap di salah satu ruang antarmuka, (misalnya kotak yang menempel di ujung bawah halaman / *Sticky Bottom* seperti yang baru dibuatkan):
1. Di dasbor AdSense, pilih **Iklan > Menurut unit iklan (By ad unit)**.
2. Klik **Iklan bergambar (Display ads)**.
3. Beri nama unit iklannya (misal: `Spanduk Bawah Sorogan`), pilih format penyesuaian (biasanya *Responsif*), lalu klik **Buat**.
4. Salin kode tag iklan yang diberikan (format `<ins>`). Ia akan memiliki atribut spesifik `data-ad-client` (ID Akun Anda) dan `data-ad-slot` (ID Unit Iklan).
5. Pada *source code* aplikasi ini, buka file **`src/components/ui/AdBanner.jsx`**.
6. Urung-komentar (*Uncomment*) barisan kode `<!-- GANTI DENGAN KODE ASLI AD SENSE... -->` dan silakan timpa `<ins className="adsbygoogle"...>` dengan kode salinan `<ins>` milik Anda sendiri dari dasbor tadi.
7. Anda juga boleh *menghapus blok peringatan Mockup (Kotak Abu-Abu)* jika dirasa tak lagi diperlukan. 

## 4. Konfigurasi Saklar Aplikasi
Agar sistem mulai menayangkan seluruh kotak tersebut di halaman (*Page Render*), buka file konfigurasi utama di **`src/config/app-config.js`**:
```javascript
...
defaultFeatures: {
    // ... opsi lainnya ... 
    enableAds: true     // <-- Pastikan nilainya 'true'
}
```
*Selesai!* Begitu *Repository* dibuild ulang ke Github Pages / Cloudflare Pages, spanduk iklan otomatis langsung berjalan sekencang kilat begitu sistem pembukuan AdSense Anda "Hijau".
