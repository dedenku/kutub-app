# Rencana Implementasi: Fitur Produktivitas Pengelola Konten Sorogan Studio

Dokumen ini merinci arsitektur, desain antarmuka (UI/UX), spesifikasi data, dan tahapan implementasi dari **3 Fitur Pengelola Konten** untuk Kutub App / Sorogan Studio:
1. **Batch Akses Pembaca**: Mengubah tingkat akses (`public`, `login`, `pro`) banyak bab sekaligus dengan sistem ceklis.
2. **Metadata Feature Toggles (Pegon Terpisah)**: Ceklis di level kitab untuk mengaktifkan/menonaktifkan fitur secara mandiri:
   * 📖 **I'rab & Kamus**
   * 🇮🇩 **Terjemah Indonesia Latin** (per kata & terjemah utuh)
   * 🖋️ **Pegon Indonesia (`pegon_id`)**
   * 🌿 **Pegon Sunda (`pegon_su`)**
   * 🌾 **Pegon Jawa (`pegon_jv`)**
   * ✏️ **Mode Latihan Tasykil**
   * ❓ **Mode Kuis Bab**
3. **Duplikasi / Salin Kitab (Clone Book)**: Menggandakan kitab beserta seluruh babnya dengan satu klik untuk membuat varian edisi kitab dengan konfigurasi fitur yang berbeda-beda.

---

## 1. Analisis Kebutuhan & Nilai Tambah

### 1.1. Latar Belakang Masalah
* **Kendala Akses Massal**: Saat ini pengubahan tingkat akses bab setelah diimpor harus dilakukan satu demi satu via editor atau impor ulang. Mengelola kitab dengan 20–50 bab memakan waktu dan rentan kelalaian akses.
* **Kebutuhan Varian Edisi Bahasa & Pegon Mandiri**: Tradisi pesantren di Nusantara memiliki kekhasan bahasa daerah masing-masing:
  * *Edisi Jawa*: Hanya Arab + Pegon Jawa (`pegon_jv`), tanpa Pegon Sunda atau terjemah latin.
  * *Edisi Sunda*: Hanya Arab + Pegon Sunda (`pegon_su`), tanpa Pegon Jawa.
  * *Edisi Nasional/Umum*: Arab + Pegon Indonesia (`pegon_id`) + Terjemah Latin.
  * *Edisi Hafalan Santri*: Teks Arab gundul/berharakat + Kuis, tanpa terjemahan & i'rab.
* **Efisiensi Data**: Pengelola cukup membuat 1 kitab master lengkap, lalu menyalin (*clone*) dan menentukan bahasa/fitur mana saja yang aktif untuk edisi tersebut.

---

## 2. Fitur 1: Batch Mengubah Tingkat Akses Pembaca Bab

### 2.1. Desain Antarmuka (UI/UX)
Ditempatkan di **`src/pages/studio/StudioDashboard.jsx`** pada tampilan daftar bab (ketika membuka kitab tertentu):

```
+--------------------------------------------------------------------------------------------------+
|  [ ] Pilih Semua (18 Bab)                  Filter: [Semua Status v] [Semua Tipe v]   [🔍 Cari..] |
+--------------------------------------------------------------------------------------------------+
|  [x] 1.  Mukadimah                🟢 Publik          240 kata   [Edit] [Preview] [::]            |
|  [x] 2.  Bab Thaharah             🔒 Santri Pro      520 kata   [Edit] [Preview] [::]            |
|  [x] 3.  Pasal Air Najis          🔒 Santri Pro      310 kata   [Edit] [Preview] [::]            |
|  [ ] 4.  Pasal Istinja            🔒 Santri Pro      190 kata   [Edit] [Preview] [::]            |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|  FLOATING ACTION BAR (Muncul jika ada >= 1 item tercentang):                                     |
|  +--------------------------------------------------------------------------------------------+  |
|  |  ☑ 3 Bab Terpilih  |  Ubah Akses: [🟢 Bebas Publik] [👤 Perlu Login] [🔒 Santri Pro] | [X] |  |
|  +--------------------------------------------------------------------------------------------+  |
+--------------------------------------------------------------------------------------------------+
```

### 2.2. Spesifikasi Tingkat Akses
| Nilai Teknis | Label UI | Properti Data Supabase | Dampak Akses Pembaca |
| :--- | :--- | :--- | :--- |
| `'public'` | 🟢 Bebas / Publik | `is_free_preview: true`<br>`requires_login: false` | Siapa pun bisa membaca langsung tanpa login & tanpa beli. |
| `'login'` | 👤 Perlu Login | `is_free_preview: true`<br>`requires_login: true` | Gratis setelah login akun, tidak perlu berlangganan/sewa. |
| `'pro'` | 🔒 Santri Pro | `is_free_preview: false`<br>`requires_login: true` | Hanya santri yang telah menyewa/membeli kitab atau akun VIP. |

### 2.3. Alur Eksekusi Database
1. Kumpulkan seluruh `chapter_slug` yang tercentang.
2. Jalankan pembaruan massal (*bulk update*) di Supabase:
   ```javascript
   await supabase
     .from('book_chapters')
     .update({
       is_free_preview: targetAccessLevel !== 'pro',
       requires_login: targetAccessLevel === 'pro' || targetAccessLevel === 'login',
       updated_at: new Date().toISOString()
     })
     .eq('book_slug', activeBookSlug)
     .in('chapter_slug', selectedSlugs);
   ```
3. Update state lokal secara instan (*optimistic UI update*).
4. Tampilkan Toast notifikasi sukses: *"Berhasil mengubah 12 bab menjadi Santri Pro!"*.

---

## 3. Fitur 2: Ceklis Metadata Penonaktifan Fitur Kitab (Pegon Terpisah)

### 3.1. Struktur Data Metadata Kitab (`features_config`)
Disimpan di tabel `books` (metadata kitab) dalam kolom JSON / properti `features_config` (fallback ke dalam `pricing_data.features`):

```json
{
  "features": {
    "irab": true,              // false = nonaktifkan I'rab & Kamus
    "latin_translation": true, // false = nonaktifkan Terjemah Latin & Terjemah Utuh
    "pegon_id": true,          // false = nonaktifkan Makna Gandul Pegon Indonesia
    "pegon_su": true,          // false = nonaktifkan Makna Gandul Pegon Sunda
    "pegon_jv": true,          // false = nonaktifkan Makna Gandul Pegon Jawa
    "tasykil": true,           // false = nonaktifkan Mode Latihan Tasykil
    "quiz": true               // false = nonaktifkan Mode Kuis Bab
  }
}
```

*Nilai bawaan (*default*): Semua bernilai `true` (aktif jika datanya tersedia).*

### 3.2. Form Pengaturan di `ManifestEditorModal.jsx`
Menambahkan seksi khusus **"Kelengkapan & Fitur Kitab"** dengan Switch / Checkbox mandiri per bahasa & fitur:

```
+-------------------------------------------------------------------------+
| ⚙️ Kelengkapan Fitur Kitab (Feature Toggles)                            |
| Atur fitur apa saja yang dapat diakses pembaca pada edisi kitab ini:    |
|                                                                         |
|  [✓] 📖 Penjelasan I'rab & Kamus Kata (Bottom Slider)                  |
|      Izinkan santri klik kata untuk melihat uraian nahwu & kamus.      |
|                                                                         |
|  [✓] 🇮🇩 Terjemahan Indonesia Latin & Terjemah Utuh                     |
|      Tampilkan terjemahan latin per kata dan tab buku terjemah.        |
|                                                                         |
|  --- RAGAM BAHASA MAKNA GANDUL PEGON (Masing-masing Mandiri) ---       |
|  [✓] 🖋️ Makna Pegon Indonesia (ID)                                      |
|      Tampilkan opsi makna gandul pegon bahasa Indonesia.               |
|                                                                         |
|  [✓] 🌿 Makna Pegon Sunda (SU)                                          |
|      Tampilkan opsi makna gandul pegon bahasa Sunda.                   |
|                                                                         |
|  [✓] 🌾 Makna Pegon Jawa (JV)                                           |
|      Tampilkan opsi makna gandul pegon bahasa Jawa.                    |
|  ---------------------------------------------------------------        |
|                                                                         |
|  [✓] ✏️ Mode Latihan Tasykil (Harakat)                                 |
|      Sediakan kuis interaktif tebak harakat akhir kata Arab.          |
|                                                                         |
|  [✓] ❓ Mode Kuis Pemahaman Bab                                         |
|      Sediakan lembar evaluasi pilihan ganda di akhir bab.              |
+-------------------------------------------------------------------------+
```

### 3.3. Penegakan (*Enforcement*) di Sisi Pembaca

| Fitur | Komponen Terdampak | Perilaku Jika Dinonaktifkan |
| :--- | :--- | :--- |
| **I'rab** | `LessonContent.jsx`, `Word.jsx` | Klik/double click kata tidak memicu slider i'rab. Ikon i'rab dihilangkan. |
| **Terjemah Latin** | `LearningToolbar.jsx`, `Word.jsx` | Switch terjemah latin disembunyikan. Tab terjemah utuh dihilangkan. |
| **Pegon Indonesia (`pegon_id`)** | `LearningToolbar.jsx`, `Word.jsx` | Opsi radio/pill Pegon ID disembunyikan dari daftar bahasa gandul. |
| **Pegon Sunda (`pegon_su`)** | `LearningToolbar.jsx`, `Word.jsx` | Opsi radio/pill Pegon Sunda disembunyikan dari daftar bahasa gandul. |
| **Pegon Jawa (`pegon_jv`)** | `LearningToolbar.jsx`, `Word.jsx` | Opsi radio/pill Pegon Jawa disembunyikan dari daftar bahasa gandul. |
| *(Jika Semua Pegon Nonaktif)* | `LearningToolbar.jsx` | Seluruh seksi Makna Gandul Pegon & slider kemiringan disembunyikan. |
| **Mode Tasykil** | `LearningToolbar.jsx`, `BookPage.jsx` | Tombol & kartu "Latihan Tasykil" disembunyikan dari toolbar dan menu. |
| **Mode Kuis** | `LearningToolbar.jsx`, `BookPage.jsx` | Tombol "Kuis Bab" disembunyikan dari toolbar dan menu. |

---

## 4. Fitur 3: Buat Salinan Kitab (Duplicate / Clone Book)

### 4.1. Alur Interaksi Pengguna
1. Di `StudioDashboard.jsx` (kartu koleksi kitab) dan di `AdminBooksPage.jsx`, tambahkan tombol **"Duplikasi Kitab"** (Ikon `Copy` / `Layers`).
2. Muncul dialog modal **"Buat Salinan Kitab"**:
   * **Judul Asal**: *Matan Taqrib (Ghayah wa al-Taqrib)*
   * **Judul Kitab Baru**: `Matan Taqrib (Edisi Pegon Jawa)` *(default: [Judul Asal] (Salinan))*
   * **Slug Baru**: `matan-taqrib-pegon-jawa` *(auto-slug, validasi unik real-time)*
   * **Kategori / Fan**: Otomatis mengikuti kitab asal.
   * **Pilihan Fitur Salinan**: Centang cepat fitur yang aktif di salinan ini (misal: hanya centang Arab + Pegon Jawa).
   * **Visibilitas**: Default `hidden` (tersembunyi/draft) agar pengelola bisa memeriksa dulu sebelum mempublikasikannya.
   * **Pilihan Salin Konten**:
     * `[✓] Salin seluruh isi bab & materi (19 bab)` *(default: aktif)*.
3. Klik **"Proses Duplikasi Kitab"**.

```
+-------------------------------------------------------------------------+
| 📑 Duplikasi Kitab                                                  [X] |
+-------------------------------------------------------------------------+
| Anda akan menduplikasi seluruh struktur kitab "Matan Taqrib".           |
|                                                                         |
| Judul Kitab Salinan:                                                    |
| [ Matan Taqrib (Edisi Makna Pegon Jawa)                               ] |
|                                                                         |
| Slug URL Unik:                                                          |
| [ matan-taqrib-pegon-jawa                                             ] |
|                                                                         |
| Fitur & Bahasa yang Diaktifkan di Salinan Ini:                          |
| [ ] I'rab & Kamus         [ ] Terjemah Latin       [ ] Pegon Indonesia  |
| [ ] Pegon Sunda           [✓] Pegon Jawa           [✓] Kuis Pemahaman   |
| [✓] Latihan Tasykil                                                     |
|                                                                         |
| Visibilitas:                                                            |
| (•) 🚫 Sembunyikan Dulu (Draft)      ( ) 🟢 Langsung Publikasikan       |
|                                                                         |
| [✓] Salin seluruh isi materi 19 bab ke kitab baru                       |
|                                                                         |
| [ Batal ]                                      [ 🚀 Buat Salinan Kitab ]|
+-------------------------------------------------------------------------+
```

### 4.2. Logika Pemrosesan Data (`cloneBookInSupabase`)
Implementasi fungsi di `src/utils/supabaseBookService.js`:
```javascript
export const cloneBookInSupabase = async ({
  sourceBookSlug,
  newBookSlug,
  newTitle,
  newTitleArabic,
  featuresConfig,
  visibility = 'hidden',
  copyChapters = true
}) => {
  // 1. Ambil data kitab asal
  const sourceBook = await fetchBookDetail(sourceBookSlug);
  
  // 2. Buat record buku baru di public.books
  const newBookPayload = {
    ...sourceBook,
    slug: newBookSlug,
    title: newTitle,
    title_arabic: newTitleArabic || sourceBook.title_arabic,
    visibility: visibility,
    is_visible: visibility !== 'hidden',
    features_config: featuresConfig,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  await supabase.from('books').insert(newBookPayload);

  // 3. Salin seluruh bab jika copyChapters = true
  if (copyChapters) {
    const chapters = await fetchChaptersFromSupabase(sourceBookSlug);
    const newChapters = chapters.map(ch => ({
      ...ch,
      book_slug: newBookSlug,
      id: undefined, // ID baru otomatis di Supabase
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    // Batch insert bertahap (chunk per 25 bab) agar aman dari batas payload
    await batchInsertChapters(newChapters);
  }

  return { success: true, slug: newBookSlug };
};
```

---

## 5. Rencana Tahapan Implementasi (Checklist)

### Tahap 1: Batch Mengubah Akses Pembaca di Studio
- [ ] Tambahkan state `selectedChapterSlugs` (Set / Array) di `StudioDashboard.jsx`.
- [ ] Tambahkan checkbox "Pilih Semua" pada baris kontrol daftar bab.
- [ ] Tambahkan checkbox individual pada setiap kartu/baris bab di daftar.
- [ ] Buat komponen **Floating Batch Action Bar** dengan tombol aksi `🟢 Publik`, `👤 Login`, `🔒 Pro`.
- [ ] Buat fungsi `batchUpdateChapterAccess(bookSlug, chapterSlugs, newAccessLevel)` di `supabaseBookService.js`.
- [ ] Hubungkan aksi batch dengan konfirmasi Toast dan pembaruan state lokal seketika.

### Tahap 2: Feature Toggles di Metadata Kitab (Pegon ID, SU, JV Terpisah)
- [ ] Perluas payload tabel `books` di `supabaseBookService.js` untuk membaca dan menyimpan `features_config` (dengan field `pegon_id`, `pegon_su`, `pegon_jv`).
- [ ] Tambahkan formulir ceklis fitur mandiri di `ManifestEditorModal.jsx`.
- [ ] Sambungkan `features_config` ke `LearningToolbar.jsx` agar:
  * Opsi Pegon ID hanya tampil jika `features_config.pegon_id !== false`
  * Opsi Pegon Sunda hanya tampil jika `features_config.pegon_su !== false`
  * Opsi Pegon Jawa hanya tampil jika `features_config.pegon_jv !== false`
  * Opsi Latin hanya tampil jika `features_config.latin_translation !== false`
  * Tombol Tasykil hanya tampil jika `features_config.tasykil !== false`
  * Tombol Kuis hanya tampil jika `features_config.quiz !== false`
- [ ] Sambungkan `features_config` ke `LessonContent.jsx` agar mengabaikan event klik i'rab jika `features_config.irab === false`.
- [ ] Tampilkan indikator/badge bahasa & fitur aktif pada kartu kitab di Katalog & Studio.

### Tahap 3: Fitur Salin / Duplikasi Kitab (Clone Book)
- [ ] Buat fungsi `cloneBookInSupabase` di `src/utils/supabaseBookService.js` (duplikasi record buku + batch copy bab).
- [ ] Buat komponen modal dialog `CloneBookModal.jsx` dengan validasi slug unik dan pemilihan fitur salinan.
- [ ] Tambahkan tombol "Salin Kitab" pada kartu kitab di `StudioDashboard.jsx` dan `AdminBooksPage.jsx`.
- [ ] Uji coba duplikasi kitab lengkap (contoh: salin Matan Taqrib menjadi edisi Pegon Jawa saja) dan verifikasi data bab di Supabase.

### Tahap 4: Verifikasi & Uji Kualitas
- [ ] Pengujian batch akses: ubah akses 10 bab sekaligus, pastikan hak akses pembaca terisolasi dengan benar.
- [ ] Pengujian granular pegon: matikan Pegon Sunda dan Latin, pastikan hanya Pegon Jawa dan Indonesia yang muncul di toolbar.
- [ ] Pengujian clone kitab: pastikan kitab salinan memiliki slug terisolasi, bab-bab tidak tertukar dengan kitab asal, dan fitur yang dinonaktifkan berlaku spesifik hanya pada kitab salinan.
- [ ] Menjalankan `vite build` untuk memastikan tidak ada kesalahan kompilasi.
