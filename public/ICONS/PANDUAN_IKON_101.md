# 🎨 Panduan Ikon 101 - Sorogan App

Dokumen ini adalah pedoman lengkap dan standar teknis pengelolaan seluruh file aset ikon aplikasi di direktori `public/ICONS/`. Panduan ini memastikan aplikasi tampil sempurna, tajam, dan tidak mengalami masalah teknis saat dipasang sebagai **PWA (Progressive Web App)** di berbagai platform (**Android, iOS/iPhone, Windows Desktop, macOS**), serta saat menerima **Web Push Notification**.

---

## 📋 Daftar Rangkuman File Ikon & Spesifikasi

| Nama File | Dimensi (px) | Format | Latar Belakang (*Background*) | Kegunaan Utama & Lokasi Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **`apple-touch-icon.png`** | **180 × 180** | **PNG** | **Padat / Solid** *(rekomendasi: gelap/tema)* | Ikon Layar Utama (*Home Screen*) iPhone & iPad (Safari iOS). Digunakan di `index.html`. |
| **`icon_192.png`** | **192 × 192** | **PNG** | Transparan / Tema | Ikon standar PWA Android (*Add to Home Screen*) & Favicon peramban mobile. Didaftarkan di `manifest.json` & `index.html`. |
| **`icon_512.png`** | **512 × 512** | **PNG** | Transparan / Maskable | Ikon layar splash (*Splash Screen*) saat PWA dibuka, serta ikon resolusi tinggi toko aplikasi/PWA. Didaftarkan di `manifest.json`. |
| **`icon_push.png`** | **192 × 192** | **PNG** | Transparan / Bebas | Ikon avatar/logo utama berwarna pada kartu notifikasi pop-up (Android & Windows). Dikonfigurasi di `sw.js` & `send-push.js`. |
| **`badge_push.png`** | **96 × 96** | **PNG** | **100% Transparan** (*Siluet Putih Monokrom*) | Ikon kecil pada **Status Bar** paling atas HP Android saat notifikasi masuk. Dikonfigurasi di `sw.js` & `send-push.js`. |
| **`icon_PWA.svg`** | Vektor Bebas | **SVG** | Transparan | Favicon modern browser desktop (Chrome, Edge, Firefox) pada tab browser. Didaftarkan di `index.html`. |
| **`icon.svg`** | Vektor Bebas | **SVG** | Transparan | Aset vektor master untuk kebutuhan umum logo aplikasi di antarmuka web. |

---

## 🔍 Aturan Teknis Khusus Antar Sistem Operasi

### 1. 🍎 Mengapa iPhone (iOS Safari) Wajib PNG 180×180 & Berlatar Padat?
- **Safari iOS Menolak Format SVG**: Jika tag `apple-touch-icon` diarahkan ke file `.svg`, iOS *SpringBoard* akan gagal merender gambar dan secara otomatis beralih ke fallback darurat: **hanya menampilkan huruf inisial pertama nama aplikasi (huruf "S" untuk Sorogan)** di dalam kotak abu-abu.
- **Larangan Background Transparan di iOS**: iOS tidak mendukung transparansi pada ikon home screen. Jika Anda menggunakan gambar transparan untuk `apple-touch-icon.png`, iOS otomatis mengubah area transparan menjadi **warna hitam pekat (*black box*)**. Oleh karena itu, pastikan gambar memiliki latar belakang warna solid (misalnya `#0f172a` atau warna tema `#14b8a6`).
- **Sudut Lengkung Dikelola Otomatis oleh iOS**: Jangan membulatkan sudut gambar secara manual di file PNG. Biarkan file berbentuk persegi kotak sempurna (*square*), karena iOS akan otomatis menerapkan efek *rounded corner (squircle)* dan bayangan secara native.

### 2. 🤖 Mengapa Push Notification Wajib PNG (Bukan SVG)?
- **Android NotificationManager & Windows Action Center Memerlukan Bitmap**: Sistem notifikasi native di level OS (Android dan Windows) hanya dapat mendekode format raster/bitmap (PNG/JPG/WebP). Format vektor SVG tidak didukung oleh modul rendering notifikasi browser.
- **Dampak Jika Menggunakan SVG**: Jika `icon` atau `badge` diarahkan ke file `.svg`, sistem Android akan membatalkan rendering notifikasi secara diam-diam (*silent drop*) atau gagal mengeksekusi `showNotification()`.

### 3. 🔔 Mengapa Badge Android Wajib Siluet Putih Monokrom (*Alpha Mask*)?
- **Standar Android Material Design**: Ikon baris status (*small icon / badge*) di Android Lollipop hingga Android 15 hanya membaca saluran transparansi (*alpha channel*). Sistem Android akan mewarnai siluet tersebut sesuai tema perangkat (gelap/terang).
- **Dampak Gambar Berwarna**: Jika `badge_push.png` berisi gambar berwarna-warni atau memiliki latar belakang kotak padat yang tidak transparan, Android **menolak gambar tersebut dan menggantinya dengan ikon default dari Google Chrome (ikon lonceng 🔔)**.
- **Syarat Badge yang Benar**: Gambar harus berupa siluet putih bersih (`#FFFFFF`) dengan latar belakang 100% transparan murni (*transparent background*).

---

## 🛠️ Panduan Mengganti Logo Aplikasi dengan Desain Baru

Jika suatu saat pengelola pondok pesantren atau admin ingin memperbarui logo aplikasi:

### Langkah 1: Siapkan Desain Logo Master
- Buat file master logo dalam format resolusi tinggi (minimal **1024 × 1024 px**) atau file vektor **SVG**.

### Langkah 2: Ekspor ke Masing-Masing File yang Dibutuhkan
1. **`icon_512.png`**: Ekspor logo berukuran 512 × 512 px (format PNG transparan).
2. **`icon_192.png`**: Ekspor logo berukuran 192 × 192 px (format PNG transparan).
3. **`icon_push.png`**: Ekspor logo berwarna berukuran 192 × 192 px (format PNG).
4. **`apple-touch-icon.png`**: Letakkan logo di tengah kanvas berukuran 180 × 180 px dengan latar belakang warna solid (contoh: warna gelap `#0f172a` dengan margin logo sekitar 15% dari tepi kanvas). Simpan sebagai format PNG.
5. **`badge_push.png`**: Buat siluet putih bentuk logo (hanya warna putih `#FFFFFF`) di atas kanvas 96 × 96 px dengan latar belakang 100% transparan (*transparent*).
6. **`icon_PWA.svg`** & **`icon.svg`**: Simpan file vektor SVG master ke kedua nama file ini.

### Langkah 3: Letakkan File di Direktori Ini
Timpa (*overwrite*) file-file lama di dalam folder `public/ICONS/` dengan file-file baru yang telah dibuat.

### Langkah 4: Perbarui Versi Service Worker
Buka file `public/sw.js`, lalu naikkan nomor versinya pada baris:
```javascript
const SW_VERSION = 'v1.0.4'; // Naikkan versi agar peramban mengunduh ikon baru
```
Hal ini memastikan seluruh perangkat santri/pengguna otomatis mengunduh ikon terbaru saat aplikasi dibuka kembali.

---

## 📂 Lokasi Kode Sumber yang Merujuk ke Folder ICONS

| File Sumber | Baris / Bagian Kode | Fungsi |
| :--- | :--- | :--- |
| **`index.html`** | `<link rel="apple-touch-icon" ...>` & `<link rel="icon" ...>` | Menghubungkan favicon tab browser & ikon Home Screen iPhone. |
| **`public/manifest.json`** | Bagian `"icons": [ ... ]` | Menyediakan metadata instalasi PWA untuk Android, Edge, & Chrome. |
| **`public/sw.js`** | Event `self.addEventListener('push')` | Mengatur `icon` dan `badge` saat notifikasi push diterima perangkat. |
| **`functions/api/send-push.js`** | Nilai default `icon` & `badge` | Mengirimkan URL default ikon saat Cloudflare Pages Function memicu push. |
| **`src/utils/pushNotificationService.js`** | Fungsi `sendWebPushNotification()` | Menyiapkan parameter fallback URL ikon dari antarmuka web. |

---

*Disusun untuk Tim Pengembang & Tim Desain Sorogan App (Pondok Pesantren Al-Hijaziyyah).*
