# Rencana Teknis & UI/UX: Manajemen Kamus Bertingkat & Redesign Editor Metadata Kitab

> **Status:** Draft Usulan Arsitektur & Desain  
> **Tanggal:** 26 November 2026  
> **Target Implementasi:** `AdminSettingsPage.jsx`, `AdminBooksPage.jsx`, `ManifestEditorModal.jsx`, `DictionaryContent.jsx`, `supabaseBookService.js`  
> **Referensi Format Kamus:** [format-teks-kamus.md](../format-teks-kamus.md), [fitur-kamus.md](../fitur-kamus.md)

---

## 1. Latar Belakang & Urgensi

Aplikasi *Kutub Sorogan Digital* saat ini telah mengintegrasikan 4 leksikon Arab-Arab utama:
1. **Al-Mu'jam Al-Wasith** (*Modern-Standar*, Majma' Al-Lughah Al-Arabiyyah)
2. **Al-Qamus Al-Muhith** (*Klasik-Alfabetis*, Al-Fairuzabadi)
3. **Ash-Shihah Tajul Lughah** (*Klasik-Rima/Bab-Fashl*, Al-Jauhari)
4. **Lisanul Arab** (*Klasik Komprehensif*, Ibnu Manzhur)

Meskipun sistem chunking JSON dan pengindeksan SQLite berjalan sangat efisien dan lulus uji invarian 100%, ada dua kebutuhan strategis yang mendesak:

1. **Kontrol Visibilitas Kamus Bertingkat (Cascading Dictionary Control):**
   - **Tingkat Global (Admin Settings):** Pengelola sistem perlu fleksibilitas untuk menonaktifkan salah satu kamus untuk seluruh aplikasi (misalnya saat leksikon sedang dimutakhirkan, dalam masa pemeliharaan, atau disesuaikan dengan kuota penyimpanan santri).
   - **Tingkat Per-Kitab (Book Metadata):** Tidak semua kitab memerlukan keempat kamus tersebut. Kitab santri ibtida'i (pemula) seperti *Safinatun Naja* atau *Al-Ajurumiyyah* cukup disajikan kamus *Al-Wasith* agar santri tidak bingung dengan takwil bahasa klasik yang rumit. Sebaliknya, kitab tingkat tinggi (*Fathul Wahhab*, *Jam'ul Jawami'*) dapat membuka seluruh kamus hingga *Lisanul Arab*.

2. **Rancang Ulang UI/UX Editor Metadata Kitab (`AdminBooksPage.jsx`):**
   - Modal edit buku saat ini di `AdminBooksPage.jsx` hanya mencakup form sempit untuk penetapan harga sewa/beli dan status visibilitas.
   - Pengelola tidak memiliki antarmuka yang elegan di halaman admin untuk mengubah judul (Arab & Latin), pengarang, fan ilmu, deskripsi, urutan buku, tema visual, toggle fitur sorogan (i'rab, pegon, tasykil, kuis), dan **pilihan kamus aktif per-kitab**.
   - Diperlukan antarmuka editor metadata yang lapang, modular dengan navigasi tab, modern, rapih, dan memiliki pratinjau langsung (*live preview*).

---

## 2. Arsitektur Data & Logika Cascading Kamus

### 2.1 Skema Data Pengaturan Kamus Global (`app_settings` / `system_config`)
Pengaturan global disimpan pada record `system_config` atau `app_settings` di Supabase.

```json
{
  "dictionaries": {
    "wasith": {
      "enabled": true,
      "label": "المعجم الوسيط",
      "subtitle": "Kamus Modern Akademik",
      "era": "Modern",
      "priority": 1
    },
    "muhith": {
      "enabled": true,
      "label": "القاموس المحيط",
      "subtitle": "Kamus Ringkas Klasik",
      "era": "Klasik",
      "priority": 2
    },
    "shihah": {
      "enabled": true,
      "label": "الصحاح للجوهري",
      "subtitle": "Rujukan Bahasa Murni",
      "era": "Klasik",
      "priority": 3
    },
    "lisan": {
      "enabled": true,
      "label": "لسان العرب",
      "subtitle": "Ensiklopedia Leksikografi Terbesar",
      "era": "Klasik",
      "priority": 4
    }
  }
}
```

### 2.2 Skema Data Fitur Kitab (`books.features_config` / `pricing_data.features`)
Setiap kitab menyimpan konfigurasi fitur spesifiknya di Supabase. Field `dictionaries` ditambahkan ke dalam objek `features`:

```json
{
  "features": {
    "irab": true,
    "latin_translation": true,
    "pegon_id": true,
    "pegon_su": true,
    "pegon_jv": true,
    "tasykil": true,
    "quiz": true,
    "dictionaries": {
      "wasith": true,
      "muhith": true,
      "shihah": false,
      "lisan": false
    }
  }
}
```

> **Prinsip Backward-Compatibility:**  
> Jika `dictionaries` pada metadata kitab bernilai `undefined` (kitab lama), sistem otomatis menganggap nilainya `{ wasith: true, muhith: true, shihah: true, lisan: true }`.

### 2.3 Pohon Keputusan Cascading Filter (Cascading Logic)

Sebuah kamus dengan kode `D` (`wasith` | `muhith` | `shihah` | `lisan`) hanya akan aktif dan tampil di reader jika memenuhi aturan logika berikut:

```mermaid
flowchart TD
    Start([Santri membuka Kamus pada Kata Arab]) --> CheckGlobal{Apakah Kamus D Aktif di Pengaturan Global Admin?}
    CheckGlobal -- Tidak --> HideDict[Sembunyikan Tab Kamus D]
    CheckGlobal -- Ya --> CheckBook{Apakah Kamus D Aktif di Metadata Kitab Ini?}
    CheckBook -- Tidak --> HideDict
    CheckBook -- Ya --> CheckContent{Apakah Kata Memiliki Entri di Kamus D?}
    CheckContent -- Ya --> ShowDict[Tampilkan Tab Kamus D dengan Konten]
    CheckContent -- Tidak --> ShowEmpty[Tampilkan Tab Kamus D dengan Status Kosong]
```

**Formula Logika Evaluasi:**
```javascript
export const isDictionaryAvailable = (dictCode, globalConfig, bookFeatures) => {
  // 1. Cek Evaluasi Global Admin
  const globalEnabled = globalConfig?.dictionaries?.[dictCode]?.enabled ?? true;
  if (!globalEnabled) return false;

  // 2. Cek Evaluasi Spesifik Kitab
  const bookEnabled = bookFeatures?.dictionaries?.[dictCode] ?? true;
  if (!bookEnabled) return false;

  return true;
};
```

---

## 3. Rancang UI/UX: Pengaturan Kamus Global di Admin Settings

### 3.1 Penempatan Menu
Di `src/pages/admin/AdminSettingsPage.jsx`, kita menambahkan tab mandiri baru yang khusus mengelola leksikon Arab:
- **ID Tab:** `'dictionary'`
- **Label:** `Kamus Arab-Arab`
- **Icon:** `BookMarked` (Lucide React)
- **Akses:** Khusus Super Admin / Admin Utama (`isSuperOnly: true`)

### 3.2 Layout & Komponen Tab Kamus Global
Tab ini akan memuat:
1. **Header Ringkasan Status:**
   - Menampilkan total kamus terpasang (4 kamus), total entri (~190.000 entri leksikon), dan status operasional sistem kamus offline/online.
2. **Kartu Konfigurasi Tiap Kamus (Grid 2 Kolom atau List Card):**
   Setiap kartu kamus memuat:
   - **Header Kartu:** Icon buku, Nama Arab (`المعجم الوسيط`), Nama Transliterasi Latin, Badge Era (`Modern` / `Klasik`).
   - **Toggle Switch:** Aktifkan/Nonaktifkan leksikon secara instan di seluruh sistem.
   - **Deskripsi Singkat & Karakteristik:**
     - *Al-Wasith:* Bahasa kontemporer, format teratur, cocok untuk pemula.
     - *Al-Muhith:* Ringkas, padat simbol, sistem huruf akhir (*bab*) & huruf awal (*fashl*).
     - *Ash-Shihah:* Fashih murni Al-Jauhari, rujukan utama sastrawan dan ulama.
     - *Lisanul Arab:* Uraian mendalam syawahid Al-Qur'an, hadits, dan syi'ir Arab kuno.
   - **Statistik Entri:** Estimasi jumlah lema dan ukuran bundle chunk JSON.
   - **Indikator Dampak:** Label status *"Aktif di semua kitab yang mengizinkan"* atau *"Nonaktif di seluruh sistem (maintenance)"*.
3. **Peringatan Proteksi (Guard Warning):**
   - Jika admin mematikan keempat kamus sekaligus, muncul kotak peringatan oranye:  
     *"Perhatian: Menonaktifkan seluruh kamus akan menyembunyikan panel kamus leksikon dari pembaca santri. Tombol I'rab akan tetap aktif untuk analisis nahwu."*

---

## 4. Rancang UI/UX: Redesign Editor Metadata Kitab (`AdminBooksPage.jsx`)

### 4.1 Permasalahan Modal Saat Ini vs Solusi Desain Baru
| Aspek | Modal Saat Ini | Desain Baru (Redesign) |
|---|---|---|
| **Cakupan Pengaturan** | Terbatas pada harga dan visibilitas saja. | Menyeluruh: Identitas Kitab, Fitur Sorogan, Kamus Aktif, Monetisasi, dan Visual/Cover. |
| **Ukuran & Layout** | Lebar kecil (`max-w-xl`), formulir menumpuk panjang ke bawah. | Lebar proporsional (`max-w-4xl`), navigasi tab rapi, 2 kolom terstruktur. |
| **Kontrol Fitur** | Tidak ada akses ke `features_config`. | Panel toggle visual interaktif untuk setiap fitur sorogan dan kamus. |
| **Pratinjau (Preview)** | Tidak ada pratinjau kartu kitab. | Miniatur kartu kitab interaktif (*Live Cover Preview*) di tab tampilan. |
| **Stabilitas Form** | Input angka tidak memiliki kalkulator margin diskon. | Ada kalkulator persentase diskon otomatis antara harga coret vs harga jual. |

### 4.2 Struktur Navigasi Tab pada Modal Editor

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 📚 Editor Metadata Kitab: Matan Safinatun Naja                    [✕ Tutup] │
├─────────────────────────────────────────────────────────────────────────────┤
│  [📋 Info Dasar]  │  [⚙️ Fitur & Kamus]  │  [💰 Harga & Akses]  │  [🎨 Tampilan] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  (Area Konten Tab Aktif - Tinggi Maksimal 70vh dengan Scroll Halus)         │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  ⚠️ Ada 2 perubahan belum disimpan              [ Batal ]  [ 💾 Simpan Data ]│
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Tab 1: Informasi Dasar (`Info`)
- **Slug Kitab:** Input teks unik (read-only untuk kitab yang sudah dipublikasikan demi menjaga integritas link dan progress santri).
- **Judul Latin:** Nama transliterasi kitab (contoh: *Safinatun Naja*).
- **Judul Arab:** Teks Arab formal kaligrafi (contoh: *سفينة النجاة فيما يجب على العبد لمولاه*).
- **Pengarang Latin:** Nama mu'allif dalam ejaan Latin (contoh: *Salim bin Sumair al-Hadhrami*).
- **Pengarang Arab:** Nama mu'allif dalam aksara Arab.
- **Fan / Kategori Keilmuan:** Dropdown pilihan kategori (Fikih, Nahwu/Sharaf, Aqidah/Tauhid, Akhlak/Tasawuf, Hadits, Tafsir, Tarikh, Lainnya).
- **Urutan Tampil (`display_order`):** Angka urutan sorting di katalog perpustakaan santri.
- **Deskripsi Ringkas:** Ringkasan isi kitab untuk kartu preview dan halaman katalog.

#### Tab 2: Fitur Sorogan & Pemilihan Kamus (`Sliders`)
Dibagi menjadi 3 kelompok kartu yang rapi:
1. **Fitur Inti Pembelajaran (Core Features):**
   - Toggle *I'rab & Analisis Tarkib* (Aktif/Nonaktif)
   - Toggle *Terjemahan Latin Per-Kata & Naratif*
   - Toggle *Tasykil Interaktif (Latihan Harakat)*
   - Toggle *Kuis Evaluasi Pemahaman Bab*
2. **Dukungan Aksara Makna Gandul (Pegon Localization):**
   - Toggle *Pegon Bahasa Indonesia (ID)*
   - Toggle *Pegon Bahasa Jawa (JV)*
   - Toggle *Pegon Bahasa Sunda (SU)*
3. **Pilihan Kamus Arab Aktif untuk Kitab Ini (Dictionary Permissions):**
   - Checklist/Switch untuk masing-masing 4 leksikon:
     - [x] **Al-Mu'jam Al-Wasith** *(Direkomendasikan untuk semua jenjang)*
     - [x] **Al-Qamus Al-Muhith**
     - [ ] **Ash-Shihah Al-Jauhari**
     - [ ] **Lisanul Arab**
   - *Catatan Cerdas:* Jika salah satu kamus telah dinonaktifkan di Pengaturan Global Admin, tampilkan badge abu-abu: `[Dinonaktifkan Global]` sehingga admin tidak bingung mengapa kamus tersebut tidak muncul di reader.

#### Tab 3: Harga & Visibilitas Publik (`DollarSign`)
- **Visibilitas Kitab:** Radio card interaktif:
  - 🌐 **Publik (Tampil di Katalog):** Dapat dilihat dan diakses oleh semua santri.
  - 🔒 **Tersembunyi (Hidden/Draf):** Hanya dapat diakses oleh admin/tashih melalui link langsung.
  - ⏳ **Segera Rilis (Coming Soon):** Ditampilkan di katalog dengan pita *"Segera Hadir"* dan tombol pre-order / info rilis.
- **Tipe Monetisasi:**
  - Checkbox: *Kitab Gratis Penuh (Semua bab bebas dibaca)*
  - Checkbox: *Hanya Sewa (Rental Only, menutup opsi beli permanen)*
- **Grid Konfigurasi Harga:**
  - Akses Selamanya (*Lifetime Purchase*)
  - Paket Sewa 30 Hari (*1 Bulan*)
  - Paket Sewa 7 Hari (*1 Minggu*)
  - Paket Sewa 1 Hari (*Akses Kilat*)
  - *Fitur Diskon Pintar:* Input otomatis menghitung persentase diskon jika harga coret diisi.

#### Tab 4: Tampilan & Cover (`Palette`)
- **Preset Tema Warna Kitab:** Palet warna instan (Emerald, Blue, Amber, Rose, Violet, Neutral).
- **Warna Aksen Kustom (Hex):** Color picker untuk aksen tajuk dan border.
- **URL Gambar Cover Kustom:** Input link gambar cover dengan fallback cover generator bawaan Sorogan OS.
- **Live Preview Miniatur:** Menampilkan pratinjau kartu kitab persis seperti yang akan dilihat santri di beranda aplikasi.

---

## 5. Integrasi Pada Komponen Reader (`DictionaryContent.jsx`)

### 5.1 Perubahan Prop & State Flow
Komponen `DictionaryContent` saat ini menerima props:
```javascript
<DictionaryContent
  arabicWord={title || sliderState?.wordData?.berharakat}
  explicitLexicon={sliderState?.wordData?.lexicon}
/>
```

Kita memperluas kemampuan ini agar peka terhadap konteks kitab yang sedang dibaca:
1. Mengambil pengaturan global dari context atau caching Supabase: `useSystemConfig()`.
2. Menerima `bookFeatures` atau context kitab dari `currentBook.features`.
3. Melakukan penyaringan tab aktif:
   ```javascript
   const activeDictionaries = useMemo(() => {
     return DICTIONARY_META.filter(dict => {
       const isGlobalOn = systemConfig?.dictionaries?.[dict.code]?.enabled ?? true;
       const isBookOn = currentBook?.features?.dictionaries?.[dict.code] ?? true;
       return isGlobalOn && isBookOn;
     });
   }, [systemConfig, currentBook]);
   ```
4. Jika hasil penyaringan menghasilkan 0 kamus aktif:
   Tampilkan layar penjelasan informatif yang rapi:
   > *"Kamus Arab-Arab tidak diaktifkan untuk materi kitab ini. Silakan manfaatkan fitur I'rab dan Terjemahan Per-Kata untuk menganalisis makna kalimat."*

---

## 6. Rencana Tahapan Eksekusi (Implementation Roadmap)

```mermaid
flowchart LR
    Phase1[Tahap 1: Service Layer & Schema] --> Phase2[Tahap 2: Admin Settings Global]
    Phase2 --> Phase3[Tahap 3: Redesign Modal Admin Books]
    Phase3 --> Phase4[Tahap 4: Integrasi Reader & Verifikasi]
```

### Tahap 1: Fondasi Skema & Service Layer
- Perbarui `src/config/app-config.js` untuk memuat default `dictionaries: { wasith, muhith, shihah, lisan }`.
- Perbarui `src/utils/supabaseBookService.js` untuk memastikan field `features.dictionaries` tersimpan dan terbaca dengan benar saat `saveBookToSupabase()` maupun `updateBookPricingAndVisibility()`.

### Tahap 2: Tab Pengaturan Kamus Global di `AdminSettingsPage.jsx`
- Buat sub-komponen baru `src/components/admin/settings/DictionarySettingsTab.jsx`.
- Daftarkan tab `'dictionary'` ke dalam array `tabs` di `AdminSettingsPage.jsx`.
- Hubungkan state tab dengan `systemConfig` dan handler penyimpanan Supabase `saveSystemConfig()`.

### Tahap 3: Redesign Modal Metadata Kitab di `AdminBooksPage.jsx`
- Buat komponen modal terpisah yang modular: `src/components/admin/books/BookMetadataEditorModal.jsx`.
- Pindahkan logika edit harga yang lama ke dalam modal baru yang memiliki 4 tab lengkap (Info, Fitur & Kamus, Harga & Akses, Tampilan).
- Sambungkan form dengan `saveBookToSupabase` dan update state lokal pada daftar kitab.

### Tahap 4: Integrasi dan Pengujian Cascading di Reader
- Perbarui `src/components/ui/DictionaryContent.jsx` agar mengevaluasi kamus aktif berdasarkan kombinasi pengaturan global dan fitur kitab.
- Uji skenario:
  1. *Skenario A:* Matikan kamus `lisan` secara global -> Pastikan tab Lisan hilang di seluruh kitab.
  2. *Skenario B:* Nyalakan semua secara global, matikan `shihah` dan `lisan` di kitab *Safinah* -> Pastikan hanya tab Wasith & Muhith yang muncul saat membuka *Safinah*.
  3. *Skenario C:* Kitab tingkat lanjut (*Fathul Wahhab*) dengan semua kamus aktif -> Pastikan keempat tab kamus muncul utuh.
- Verifikasi uji `npm run build` dan pastikan tidak ada regresi pada fungsionalitas aplikasi.

---

## 7. Kesimpulan & Rekomendasi
Rancangan ini memberikan solusi yang menyeluruh:
- **Terkendali & Fleksibel:** Memberikan kontrol penuh bagi pengelola madrasah/pesantren dalam menyajikan leksikon yang tepat bagi santri sesuai jenjang kitab.
- **UI/UX Bersih & Terstruktur:** Mengubah modal edit kitab yang sebelumnya kaku dan sempit menjadi pusat kendali metadata kitab yang modern dan komprehensif.
- **Aman & Kompatibel:** Tidak mengubah struktur chunk data leksikon yang sudah optimal, serta menjamin data kitab lama tetap berjalan tanpa error (*zero-downtime backward compatibility*).
