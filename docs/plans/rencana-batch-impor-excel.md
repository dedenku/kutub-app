# Rencana Implementasi: Fitur Batch Impor Excel & Kontrol Tingkat Akses Pembaca

Dokumen ini merinci arsitektur, desain antarmuka (UI/UX), alur kerja pemrosesan data massal, serta daftar ceklis bertahap untuk mengimplementasikan fitur **Batch Impor Berkas Excel (.xlsx)** di Sorogan Studio, dilengkapi fitur **Pemilihan Tingkat Akses Pembaca (Access Level)** sebelum disimpan ke Supabase Cloud dengan nilai baku (*default*) **PRO / Premium**.

---

## 1. Latar Belakang & Tujuan

Saat ini, `ImportExcelModal.jsx` hanya mendukung pengunggahan satu per satu file Excel bab (`single-file upload`). Untuk kitab yang memiliki belasan hingga puluhan bab, pengelola konten harus mengulang proses upload berulang kali. 

Tujuan dari pembaruan ini:
1. **Efisiensi Waktu**: Memungkinkan upload banyak berkas Excel bab (`multiple .xlsx`) sekaligus dalam satu sesi.
2. **Kontrol Akses Terpusat**: Memberikan wewenang kepada editor untuk menentukan tingkat akses pembaca secara serentak (*batch*) maupun individual per-bab sebelum disinkronkan ke Supabase Cloud.
3. **Standar Akses Berbayar (Monetisasi Kitab)**: Menetapkan nilai baku (*default*) tingkat akses pada level **PRO / Premium** agar kitab berbayar terlindungi secara default dari akses bebas yang tidak disengaja.
4. **Aman dari Duplikasi (Idempoten)**: Menjamin berkas bab dengan judul/slug yang sama akan memperbarui materi secara aman (*UPSERT*) tanpa menghasilkan bab ganda atau merusak urutan bab yang telah ada.

---

## 2. Spesifikasi Tingkat Akses Pembaca (*Reader Access Level*)

Setiap bab yang diimpor akan memiliki salah satu dari tiga tingkat akses berikut:

| Tingkat Akses | Nilai Teknis (`accessLevel`) | Properti Data | Keterangan & Perilaku di Aplikasi |
| :--- | :---: | :--- | :--- |
| 🔒 **PRO / Premium** *(Default)* | `'pro'` | `isPremium: true`<br>`requiresLogin: true`<br>`is_free_preview: false` | **Hanya dapat dibaca oleh santri yang telah membeli kitab atau memiliki langganan aktif.** Pengguna gratis akan diarahkan ke dialog sewa/beli kitab. |
| 👤 **Hanya Pengguna Login** | `'login'` | `isPremium: false`<br>`requiresLogin: true`<br>`is_free_preview: false` | Dapat dibaca gratis setelah login akun Kutub App, tanpa perlu membeli kitab. |
| 🌐 **Pratinjau Bebas (Publik)** | `'public'` | `isPremium: false`<br>`requiresLogin: false`<br>`is_free_preview: true` | Dapat dibaca siapa saja secara bebas tanpa perlu login (cocok untuk Mukadimah / Bab 1 sebagai sampel bacaan gratis). |

---

## 3. Alur Kerja Sistem (*User Workflow*)

```
 +--------------------------------------------------------------------+
 | 1. DRAG & DROP / PILIH MULTIPLE BERKAS EXCEL (.xlsx)                |
 |    - Mendukung pemilihan puluhan file sekaligus                     |
 +--------------------------------------------------------------------+
                                   |
                                   v
 +--------------------------------------------------------------------+
 | 2. PEMROSESAN & PARSING AWAL DI BROWSER                            |
 |    - Baca info bab (Judul Latin, Judul Arab, dsb)                  |
 |    - Hitung total kata, persentase terjemahan & pegon              |
 |    - Buat daftar antrean berkas (File Queue)                       |
 +--------------------------------------------------------------------+
                                   |
                                   v
 +--------------------------------------------------------------------+
 | 3. KONTROL TINGKAT AKSES & PENGATURAN GLOBAL                       |
 |    - Default Radio: [🔒 PRO / Premium]                             |
 |    - Opsi massal: Terapkan ke semua bab dalam antrean              |
 |    - Opsi per-bab: Ubah bab tertentu (misal Bab 1 -> Publik)       |
 |    - Pratinjau individual per bab (ImportPreviewModal)             |
 +--------------------------------------------------------------------+
                                   |
                                   v
 +--------------------------------------------------------------------+
 | 4. EKSEKUSI BATCH SIMPAN KE SUPABASE CLOUD                         |
 |    - Sekuensial terkontrol dengan Progress Bar (misal 5/12 bab)    |
 |    - UPSERT onConflict (book_slug, chapter_slug)                   |
 |    - Fault-tolerant: File gagal tidak menghentikan file lainnya    |
 +--------------------------------------------------------------------+
                                   |
                                   v
 +--------------------------------------------------------------------+
 | 5. RINGKASAN HASIL & TINJAUAN AKHIR                                |
 |    - Kartu laporan: Total Berhasil / Gagal                         |
 |    - Tombol Buka Kitab di Studio Dashboard                         |
 +--------------------------------------------------------------------+
```

---

## 4. Rincian Antarmuka Pengguna (UI/UX Design)

### 4.1. Zona Unggah & Antrean Berkas (*Upload Dropzone & Queue List*)
- Dropzone menerima atribut `multiple` pada elemen input berkas:
  ```html
  <input type="file" accept=".xlsx,.xls" multiple />
  ```
- Area tabel antrean berkas menampilkan:
  1. **Nomor & Nama File**: `01-fardhu-wudhu.xlsx`
  2. **Judul Bab Terdeteksi**: Judul Latin & Judul Arab
  3. **Statistik Cepat**: Jumlah Paragraf / Kata, % Terjemahan, Pegon, Tasykil
  4. **Selektor Akses Individual**: Dropdown kecil per baris (`PRO`, `Login`, `Publik`)
  5. **Tombol Aksi**: Ikon Pratinjau Mata 👁️ (buka `ImportPreviewModal`) dan Ikon Hapus 🗑️

### 4.2. Bilah Pengaturan Massal (*Batch Toolbar*)
Ditempatkan di atas tabel antrean untuk mengubah setelan seluruh bab dalam 1 klik:
- **Tingkat Akses Massal**:
  - Tombol pill / radio: `🔒 PRO (Default)` | `👤 Perlu Login` | `🌐 Publik / Bebas`
  - Tombol kecil: *"Jadikan Bab 1 Publik, Sisanya PRO"* (Preset praktis yang sering dipakai penulis kitab).
- **Pengaturan Harakat Global**: Checkbox mempertahankan Tasydid, Sukun, dll.

### 4.3. Progress Bar & Indikator Simpan Massal
Saat tombol **"Simpan Semua ke Cloud"** diklik:
- Progress bar horizontal persentase (0% - 100%).
- Label dinamis: *"Menyimpan Bab 4 dari 12: Fardhu-Fardhu Wudhu..."*.
- Status per-baris pada tabel berubah secara real-time: `Menunggu` $\rightarrow$ `Menyimpan...` $\rightarrow$ `✓ Berhasil` (atau `✗ Gagal`).

---

## 5. Rincian Teknis & Arsitektur Kode

### 5.1. Komponen yang Dimodifikasi / Dibuat
1. **`src/components/studio/ImportExcelModal.jsx`**:
   - Diperbarui dari mode *single-file* menjadi *multi-file batch queue*.
   - Menyediakan state: `fileQueue` (array objek berkas dan hasil parse-nya).
   - Menyediakan state: `batchAccessLevel` (default: `'pro'`).
   - Menyediakan fungsi: `handleBatchSaveToCloud()`.

2. **Integrasi ke `saveChapterToSupabase` di `supabaseBookService.js`**:
   - Memastikan properti `accessLevel`, `isPremium`, `requiresLogin`, dan `is_free_preview` tersimpan konsisten di Supabase tabel `book_chapters`.
   - Menggunakan `resolvedIndex` yang teratur agar nomor urut bab berurutan dengan benar.

---

## 6. Daftar Ceklis Implementasi Bertahap

### Tahap 1: Parser Multi-File & Antrean State
- [x] **1.1.** Ubah input file di `ImportExcelModal.jsx` agar mendukung atribut `multiple` dan event drag-and-drop banyak file sekaligus.
- [x] **1.2.** Buat fungsi helper `parseSingleExcelFile(file)` yang mengembalikan Promise hasil ekstraksi metadata dan teks materi kata.
- [x] **1.3.** Kelola state `fileQueue: Array<QueueItem>` dengan struktur:
  ```javascript
  {
    id: string,
    file: File,
    title: string,
    titleArabic: string,
    parsedData: Object,
    accessLevel: 'pro' | 'login' | 'public',
    status: 'idle' | 'parsing' | 'ready' | 'saving' | 'success' | 'error',
    errorMessage: string
  }
  ```

### Tahap 2: Komponen UI Kontrol Akses & Preset Massal
- [x] **2.1.** Tambahkan panel kontrol **"Tingkat Akses Pembaca"** di header modal dengan pilihan radio:
  - `(●) PRO / Premium (Default)`
  - `( ) Khusus Login`
  - `( ) Publik / Pratinjau Bebas`
- [x] **2.2.** Tambahkan tombol jalan pintas (*Smart Preset*): **"Set Bab Pertama Publik, Sisanya PRO"**.
- [x] **2.3.** Tambahkan dropdown/select tingkat akses pada masing-masing baris antrean agar pengguna bisa menyesuaikan bab secara individual.

### Tahap 3: Tabel Antrean Interaktif & Pratinjau
- [x] **3.1.** Tampilkan tabel ringkasan antrean berkas:
  - Kolom: Nomor, Nama File, Judul Bab, Kata/Terjemahan, Tingkat Akses, Aksi (Preview / Hapus).
- [x] **3.2.** Hubungkan tombol pratinjau mata 👁️ pada setiap baris antrean ke `ImportPreviewModal` dengan data parsed dari baris bersangkutan.
- [x] **3.3.** Berikan tombol "Tambah Berkas Lain" untuk menambah file tambahan ke antrean yang sedang aktif.

### Tahap 4: Mesin Eksekusi Simpan Massal (*Batch Saver*)
- [x] **4.1.** Buat fungsi asinkron `handleExecuteBatchSave()`:
  - Iterasi setiap item dalam antrean yang berstatus `'ready'`.
  - Kirim ke `saveChapterToSupabase` secara sekuensial.
  - Perbarui status baris menjadi `'saving'` $\rightarrow$ `'success'` atau `'error'`.
- [x] **4.2.** Tampilkan komponen Progress Bar dengan persentase dan counter (misal: `5/12 Selesai`).
- [x] **4.3.** Pastikan jika 1 file gagal, proses tetap lanjut ke file berikutnya tanpa berhenti (fault-tolerant).

### Tahap 5: Ringkasan Hasil, Pengujian & QA
- [x] **5.1.** Tampilkan dialog ringkasan di akhir proses (*Summary Card*): Berapa bab sukses, berapa gagal (jika ada, tampilkan alasan error).
- [x] **5.2.** Trigger callback `onImportSuccess` agar dashboard kitab otomatis me-refresh daftar bab terbaru.
- [x] **5.3.** Uji coba batch upload 3-5 file Excel sekaligus:
  - Verifikasi semua file tersimpan ke Supabase dengan status `accessLevel = 'pro'`.
  - Verifikasi bab tidak duplikat saat di-upload ulang.
- [x] **5.4.** Jalankan verifikasi build produksi (`npx vite build`).

