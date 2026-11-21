# Rencana Optimasi Performa & Code Splitting (React.lazy + Suspense)

Dokumen ini memuat analisis mendalam arsitektur bundle saat ini, temuan akar masalah (bottlenecks), serta rencana bertahap untuk membuat **Sorogan App** berjalan jauh lebih ringan, cepat, dan hemat kuota bagi pengguna santri.

---

## 1. Analisis & Baseline Saat Ini

Berdasarkan audit build Vite terbaru:
* **Ukuran Bundle Utama (`dist/assets/index-*.js`)**: **~2.076 KB (2,07 MB uncompressed / ~560 KB gzipped)**.
* **Ukuran Chunk Studio (`StudioPage-*.js`)**: **~851 KB**.
* **Peringatan Build Vite**: `(!) Some chunks are larger than 500 kB after minification.`
* **Kondisi Pengguna Biasa**: Ketika santri membuka halaman utama (*Home*) atau membaca kitab, browser mereka dipaksa mengunduh ratusan kilobyte pustaka berat (*Mermaid diagram*, *Cytoscape*, *KaTeX*, *React-Joyride*, *Admin Service*, *Layout Admin*, serta lusinan halaman statis lainnya) yang sama sekali tidak digunakan untuk membaca kitab.

---

## 2. Temuan Akar Masalah (Root Causes)

### A. Kebocoran Modul Admin ke Main Bundle
1. **`AdminLayout` diimpor statis di baris 31 `src/App.jsx`**:
   ```javascript
   import AdminLayout from './components/admin/AdminLayout';
   ```
   Meskipun halaman sub-admin seperti `AdminDashboard` sudah menggunakan `React.lazy`, wadah induknya (`AdminLayout`) diimpor statis.
2. **`CatalogPage` menarik `adminService.js`**:
   `CatalogPage.jsx` mengimpor fungsi `fetchAppSettings` dari `src/utils/adminService.js`. Akibatnya, seluruh modul `adminService` (73 KB) beserta dependensi pengelolaan pesanan, voucher, audit log, dan push notification terseret masuk ke bundle publik.
3. **Peringatan Vite**:
   `adminService.js is dynamically imported by AppContext.jsx but also statically imported by AdminLayout.jsx, CatalogPage.jsx... dynamic import will not move module into another chunk.`

### B. Library Raksasa yang Terseret ke Jalur Pembacaan Kitab
1. **`mermaid` (~1,2 MB dengan Cytoscape & KaTeX)**:
   * Diimpor statis oleh `src/components/common/Mermaid.jsx`.
   * `Mermaid.jsx` diimpor oleh `src/components/common/MdxRenderer.jsx`.
   * `MdxRenderer.jsx` diimpor oleh `src/components/learning/LessonContent.jsx`.
   * `LessonContent.jsx` diimpor oleh `BookPage.jsx`, dan `BookPage.jsx` diimpor statis di `App.jsx`.
   * **Dampak**: 99% santri hanya membaca teks Arab & makna gandul tanpa diagram MDX, namun tetap dipaksa mengunduh mesin parser diagram Mermaid berukuran raksasa.
2. **`react-joyride` (~300 KB)**:
   * Diimpor statis oleh `src/components/ui/Tutorial.jsx`.
   * `Tutorial.jsx` diimpor statis oleh `BookPage.jsx`, `LessonContent.jsx`, dan `HowToUsePage.jsx`.
   * **Dampak**: Santri yang sudah berkali-kali memakai aplikasi tetap harus mengunduh kode tur tutorial setiap kali refresh halaman.
3. **`xlsx` (SheetJS)**:
   * Dipakai di Studio (`studioUtils.js`, `ImportExcelModal.jsx`, `StudioGuideModal.jsx`) dan halaman panduan admin. Harus dipastikan terisolasi murni di chunk Studio/Admin.

### C. Ketiadaan Route-Level Splitting pada Halaman Publik & Sekunder
* Di `App.jsx`, halaman-halaman seperti `BookPage`, `CatalogPage`, `DaftarIsiPage`, `RumuzLogatPage`, `BookUpdatesPage`, serta 7 halaman statis (`AboutUsPage`, `HowToUsePage`, `PrivacyPolicyPage`, `TermsOfServicePage`, `ContentLicensePage`, `CareersPage`, `ContactPage`) diimpor secara statis.
* Membuka halaman Beranda (`/`) memicu pengunduhan kode untuk seluruh aplikasi sekaligus.

### D. Ketiadaan Chunking Manual di `vite.config.js`
* Konfigurasi Vite saat ini tidak memiliki `rollupOptions.output.manualChunks`.
* Vendor library yang stabil (`react`, `react-dom`, `@supabase/supabase-js`, `lucide-react`) dicampur aduk dengan kode aplikasi, sehingga setiap ada revisi kecil pada satu komponen, cache browser pengguna untuk seluruh vendor library ikut hangus.

---

## 3. Rencana Implementasi Bertahap

```mermaid
flowchart TD
    A["Mulai Optimasi"] --> B["Tahap 1: Route-Level Code Splitting di App.jsx"]
    B --> C["Tahap 2: Isolasi Total Admin & Studio"]
    C --> D["Tahap 3: Lazy-Loading Komponen Berat (Mermaid & Joyride)"]
    D --> E["Tahap 4: Konfigurasi Vendor Chunking di vite.config.js"]
    E --> F["Tahap 5: Verifikasi Build & Pengukuran Metrik"]
```

### Tahap 1: Route-Level Code Splitting di `src/App.jsx`
Mengonversi seluruh rute sekunder, publik, dan wadah admin menjadi `React.lazy`:
* **Halaman Baca & Perpustakaan**:
  * `BookPage` (`/book/:bookSlug`)
  * `CatalogPage` (`/katalog`)
  * `DaftarIsiPage` (`/daftar-isi`)
  * `RumuzLogatPage` (`/rumus-logat`)
  * `BookUpdatesPage` (`/pembaruan-kitab`)
* **Halaman Informasi & Legal**:
  * `AboutUsPage`, `HowToUsePage`, `PrivacyPolicyPage`, `TermsOfServicePage`, `ContentLicensePage`, `CareersPage`, `ContactPage`
* **Wadah Admin**:
  * `AdminLayout` diubah menjadi `React.lazy(() => import('./components/admin/AdminLayout'))`
* **Suspense & Fallback UI**:
  * Menyiapkan fallback transisi yang halus (skeleton loading khas kitab) agar perpindahan halaman mulus tanpa layout shift.

### Tahap 2: Isolasi Total Modul Studio & Admin dari Pengguna Biasa
1. **Pemisahan `fetchAppSettings`**:
   * Buat file terpisah `src/services/appSettingsService.js` yang hanya berisi query pembacaan setting umum publik dari Supabase.
   * Ganti impor di `CatalogPage.jsx` agar mengarah ke file ringan ini, bukan ke `adminService.js`.
2. **Pemisahan Modal Transaksi di Katalog**:
   * Jadikan `CheckoutModal` dan `UserOrdersModal` sebagai dynamic import / conditional import (hanya dimuat saat tombol beli/sewa/riwayat diklik).
3. **Hasil yang diharapkan**:
   * `adminService.js` (dan seluruh modul terkait admin/studio) tidak lagi bocor ke chunk publik. Warning Vite hilang sepenuhnya.

### Tahap 3: Lazy-Loading Komponen Berat di Reader (`BookPage` & `LessonContent`)
1. **Isolasi Mermaid & MDX**:
   * Di `src/components/common/Mermaid.jsx`, gunakan dynamic import saat diagram benar-benar akan dirender:
     ```javascript
     const mermaid = (await import('mermaid')).default;
     ```
   * Di `src/components/learning/LessonContent.jsx`, ubah `MdxRenderer` menjadi `React.lazy`:
     ```javascript
     const MdxRenderer = React.lazy(() => import('../common/MdxRenderer'));
     ```
   * **Hasil**: Chunk Mermaid (~1,2 MB), Cytoscape (~430 KB), dan KaTeX (~250 KB) terlempar keluar dari main bundle dan hanya diunduh jika ada bab kitab berbasis MDX/diagram.
2. **Isolasi Tutorial Tour (`react-joyride`)**:
   * Di `src/pages/BookPage.jsx` dan `src/components/learning/LessonContent.jsx`, jadikan `Tutorial` sebagai lazy component:
     ```javascript
     const Tutorial = React.lazy(() => import('../components/ui/Tutorial'));
     ```
   * Komponen hanya di-render jika status tutorial belum pernah diselesaikan (`!hasSeenTutorial`).
3. **Lazy-Loading Fitur Pembelajaran Tambahan**:
   * `Quiz.jsx` (hanya dimuat saat santri membuka tab/mode Kuis).
   * `TasykilMode.jsx` (63 KB, hanya dimuat saat santri memilih mode Latihan Tasykil).

### Tahap 4: Konfigurasi Vendor Chunking di `vite.config.js`
Menambahkan pengaturan `manualChunks` di `vite.config.js` untuk memaksimalkan browser caching:
```javascript
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'vendor-react': ['react', 'react-dom', 'react-router-dom'],
        'vendor-supabase': ['@supabase/supabase-js'],
        'vendor-icons': ['lucide-react'],
        'vendor-ui': ['clsx', 'tailwind-merge'],
      }
    }
  },
  chunkSizeWarningLimit: 600
}
```

### Tahap 5: Pengujian & Validasi
1. Menjalankan `npm run build` dan memverifikasi penurunan drastis ukuran `index.js`.
2. Memastikan tidak ada peringatan circular dependency atau static/dynamic import conflicts.
3. Memastikan semua fungsi navigasi santri (membaca naskah, mengganti mode harakat, kuis, katalog) dan fungsi studio/admin tetap berjalan 100% normal tanpa regresi.

---

## 4. Hasil Pengukuran & Pencapaian Aktual

Optimasi telah selesai diimplementasikan secara berurutan (Tahap 1 s.d. 4). Berikut perbandingan metrik sebelum dan sesudah optimasi berdasarkan hasil build Vite:

| Metrik / Asset | Sebelum Optimasi | Hasil Aktual Sesudah Optimasi | Perubahan |
| :--- | :--- | :--- | :--- |
| **Main Bundle (`index.js`)** | **2.076,0 KB** (2,07 MB) | **245,1 KB** (gzipped: **62,3 KB**) | **Turun 88,2% (~1,83 MB lebih ringan!)** |
| **Pustaka Diagram (`vendor-diagram`)** | Digabung di main bundle | **3.418,3 KB** (chunk terisolasi) | **0 KB dimuat santri biasa** |
| **Modul Excel SheetJS (`vendor-excel`)** | Digabung di main bundle | **424,1 KB** (chunk terisolasi) | **0 KB dimuat santri biasa** |
| **Studio Editor (`StudioPage.js`)** | 851,5 KB | **443,6 KB** | Lebih ramping & terisolasi |
| **Admin Service (`adminService.js`)** | Bocor ke main bundle | **31,7 KB** (chunk terisolasi) | **0 KB dimuat santri biasa** |
| **Admin Layout (`AdminLayout.js`)** | Diimpor statis | **5,3 KB** (chunk terisolasi) | Hanya dimuat di `/admin/*` |
| **Tasykil Mode (`TasykilMode.js`)** | Diimpor statis di reader | **25,6 KB** (chunk terisolasi) | Hanya dimuat saat mode tasykil aktif |
| **Evaluasi Kuis (`Quiz.js`)** | Diimpor statis di reader | **9,9 KB** (chunk terisolasi) | Hanya dimuat saat kuis dibuka |
| **Tur Tutorial (`Tutorial.js`)** | Diimpor statis | **8,5 KB** (chunk terisolasi) | Hanya dimuat saat `startTutorial=true` |
| **Peringatan Build Vite** | Static/dynamic import conflict | **BERSIH (0 conflict)** | Berhasil diatasi |

---

## 5. Ringkasan Perubahan Kode
1. **[src/utils/appSettingsService.js](file:///d:/My%20Husband/App%20Projects/kutub-app/src/utils/appSettingsService.js)**: Dibuat sebagai modul mandiri untuk query publik `app_settings` dari Supabase. Memutus ketergantungan `CatalogPage` & `CheckoutModal` terhadap `adminService.js`.
2. **[src/App.jsx](file:///d:/My%20Husband/App%20Projects/kutub-app/src/App.jsx)**: Menerapkan `React.lazy` untuk seluruh rute perpustakaan, bacaan, legalitas, serta wadah `AdminLayout`, dengan `Suspense` fallback yang responsif.
3. **[src/components/common/Mermaid.jsx](file:///d:/My%20Husband/App%20Projects/kutub-app/src/components/common/Mermaid.jsx)**: Mengubah impor `mermaid` dari statis menjadi *dynamic import* on-demand di dalam `useEffect`.
4. **[src/components/learning/LessonContent.jsx](file:///d:/My%20Husband/App%20Projects/kutub-app/src/components/learning/LessonContent.jsx)**: `MdxRenderer` diubah menjadi `React.lazy` dengan pembungkus `Suspense`.
5. **[src/pages/BookPage.jsx](file:///d:/My%20Husband/App%20Projects/kutub-app/src/pages/BookPage.jsx)**: `TasykilMode`, `Quiz`, `RumuzLogatTable`, dan `Tutorial` diubah menjadi lazy components, serta `Tutorial` hanya di-*mount* saat parameter tutorial aktif.
6. **[vite.config.js](file:///d:/My%20Husband/App%20Projects/kutub-app/vite.config.js)**: Menambahkan konfigurasi `manualChunks` granular untuk vendor (`vendor-react`, `vendor-supabase`, `vendor-icons`, `vendor-markdown`, `vendor-ui`, `vendor-diagram`, `vendor-excel`, `vendor-joyride`).
