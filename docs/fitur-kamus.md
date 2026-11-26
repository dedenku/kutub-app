# Dokumentasi Fitur Kamus Arab-Arab (Kutub App)

Dokumen ini adalah referensi teknis ringkas mengenai arsitektur, struktur data, alur kerja, dan panduan penambahan kitab kamus baru di Kutub App.

---

## 1. Gambaran Umum Arsitektur (Hybrid Zero-Supabase)

Fitur kamus menggunakan pendekatan **Hybrid**:
1. **Basis Data Leksikon Lokal (On-Demand Chunking):**
   * Data kamus (60.709 entri dari *Al-Mu'jam Al-Wasith*, *Al-Qamus Al-Muhith*, *Ash-Shihah al-Jauhari*, dan *Lisanul Arab*) dipecah menjadi **28 file JSON per huruf hijaiyah** di `public/dict/`.
   * **0 Byte kuota database Supabase** dan **0 KB beban loading awal** — file huruf hanya diunduh via `fetch('/dict/[huruf].json')` saat pengguna membuka kamus untuk huruf tersebut, lalu disimpan di *in-memory cache*.
2. **Kurasi Lema per Kata di Supabase (`wordData.lexicon`):**
   * Editor/ustadz di Studio dapat menyetel lema dasar pencarian secara eksplisit pada properti `word.lexicon` (string atau array kata untuk frasa).
   * Properti ini otomatis ikut tersimpan di kolom JSON `content_data.textData` pada tabel `public.book_chapters` di Supabase tanpa perlu migrasi tabel baru.

---

## 2. Peta File Utama

| Peran | File |
|---|---|
| **Master Sumber Data** | `scripts/sources/4-kamus-sorogan-app.db` (diadaptasi dari [wizsk/arabic_lexicons](https://github.com/wizsk/arabic_lexicons) - Lisensi GPL-3.0; tabel: `mujamul_wasith`, `mujamul_muhith`, `mujamul_shihah`, `lisanularab`) |
| **Skrip Generator Chunk** | `scripts/build-dictionary-chunks.js` |
| **Output Chunk Kamus** | `public/dict/*.json` & `public/dict/_index.json` |
| **Service Pencarian & Cache** | `src/services/localDictionaryService.js` |
| **Komponen UI Kamus (3 Tab)** | `src/components/ui/DictionaryContent.jsx` |
| **Akses Reader (I'rab Slider)** | `src/components/ui/BottomSlider.jsx` |
| **Preview & Edit di Studio** | `src/components/studio/DictionaryPreviewModal.jsx` |
| **Input Lexicon di Studio** | `src/components/studio/WordInspector.jsx`, `src/components/studio/ZenWordDock.jsx` |

---

## 3. Struktur Data

### A. Format Chunk JSON (`public/dict/[huruf].json`)
Setiap file dikelompokkan berdasarkan huruf pertama lema yang sudah dinormalisasi (misal `kaf.json`, `alif.json`, `ha_pedas.json`), dengan struktur:

```json
{
  "كتب": [
    {
      "d": "wasith",
      "w": "كَتَبَ",
      "r": "كتب",
      "m": "كَتَبَ الكتابَ -ُ كَتْباً..."
    }
  ]
}
```

* `d`: Kode unik kamus (`'wasith'` | `'muhith'` | `'shihah'` | `'lisan'`). Nama kitab dipetakan di frontend via `DICTIONARY_META`.
* `w`: Lema asli (boleh berharakat).
* `r`: Akar kata (*jadr*) hasil ekstraksi pola `[...]` (opsional).
* `m`: Teks lengkap penjelasan/makna kamus.

### B. Properti `wordData.lexicon` (Kurasi Studio)
Tersimpan pada objek kata di `textData`:
* **Kosong (`""` / `undefined`):** Menggunakan pencarian otomatis (*auto-detect* + *stemmer*).
* **String tunggal:** `"سلم"` — langsung mencari lema `سلم`.
* **Array (untuk frasa multi-kata):** `["على", "سيد"]` — menampilkan tombol pilihan lafaz `على` dan `سيد` di kamus.

---

## 4. Cara Kerja Pencarian & UI

### A. Alur Pencarian (`localDictionaryService.js`)
1. `stripArabicMarkup(rawText)`: Menghapus anotasi logat internal (`{...}`, `[...]`, `||`, `|`, `<sup>`, `<sub>`).
2. `normalizeArabic(text)`: Menghapus harakat/tatwil dan menyamakan karakter (`أ إ آ ٱ` → `ا`, `ى` → `ي`, `ة` → `ه`).
3. `loadLetterChunk(firstLetter)`: Mengambil data huruf dari `chunkCache` (atau `fetch` jika belum ada).
4. `lookupWord(rawWord)`:
   * Mencoba *exact match* di chunk.
   * Jika tidak ditemukan, menjalankan `generateStemCandidates()` (memotong `الـ`, `و/ف/ب/لـ`, akhiran dhomir/jamak, pola jamak taksir `فُعُول` / `أَفْعَال`, serta awalan fi'il mudhari' `ي/ت/ن` dan `يست/نست/تست`).
   * Jika masih belum cocok, melakukan *prefix fallback* untuk daftar saran lema terkait.

### B. Alur Tampilan (`DictionaryContent.jsx` & `BottomSlider.jsx`)
* **Mode Tashih Editor (`explicitLexicon` terisi):** Hanya menampilkan hasil untuk lema di `lexicon` (tanpa daftar kata otomatis & tanpa pesan disclaimer).
* **Mode Otomatis (`lexicon` kosong):** Memecah frasa multi-kata via `extractArabicWords()`, memilih kata inti (> 1 huruf) secara default, serta menampilkan catatan info bahwa hasil belum ditashih editor.
* **4 Tab Tetap:** Selalu menampilkan 4 tab kitab (`المعجم الوسيط`, `القاموس المحيط`, `الصحاح للجوهري`, `لسان العرب`). Jika dalam satu kitab ada banyak entri yang cocok, entri disusun vertikal sebagai daftar kartu bernomor (`#1`, `#2`, dst.). Deskripsi singkat kitab diletakkan pada tombol ikon **Info (`i`)** di sisi kanan tab.

---

## 5. Panduan Menambah Kitab Kamus Baru (Untuk AI Agent / Developer)

Jika ingin menambahkan sumber kamus baru ke dalam sistem:

1. **Siapkan Sumber Data di `scripts/build-dictionary-chunks.js`:**
   * Tambahkan sumber tabel SQLite (atau pembacaan CSV/JSON) ke array `SOURCES` dengan kode `code` unik (misal: `{ table: 'mujam_baru', code: 'misbah', name: 'المصباح المنير' }`).
   * Pastikan setiap entri di-push dengan format `{ d: src.code, w: rawWord, r: root, m: meanings }`.
2. **Regenerasi Chunk JSON:**
   * Jalankan perintah:
     ```bash
     node scripts/build-dictionary-chunks.js
     ```
   * Perintah ini akan memperbarui seluruh file di `public/dict/*.json`.
3. **Daftarkan Metadata UI di `src/components/ui/DictionaryContent.jsx`:**
   * Tambahkan objek metadata kamus baru ke konstanta `DICTIONARY_META` (`code`, `name`, `titleId`, `description`).
   * Tambahkan key kode baru pada objek `groups` di `groupedByDict` (mis. `const groups = { wasith: [], muhith: [], shihah: [], misbah: [] };`).
   * Sesuaikan kelas grid tab di `DictionaryContent.jsx` (misal dari `grid-cols-3` menjadi `grid-cols-4` atau layout *scrollable*).
4. **Verifikasi Build:**
   * Jalankan `npm run build` untuk memastikan tidak ada error kompilasi.

---

## 6. Lisensi & Atribusi Data Terbuka (Open Source Attribution)

Data digital leksikon kamus Arab (*Al-Mu'jam Al-Wasith*, *Al-Qamus Al-Muhith*, *Ash-Shihah Al-Jauhari*, dan *Lisanul Arab*) diadaptasi dari repositori sumber terbuka:
* **Repositori Asal:** [wizsk/arabic_lexicons](https://github.com/wizsk/arabic_lexicons) (karya kontributor `wizsk`).
* **Lisensi Data:** **GNU General Public License v3.0 (GPL-3.0)**.
* **Status Teks Asal:** Teks matan kitab kamus merupakan warisan ulama klasik (*Domain Publik*). Struktur digitalisasi dan ekstraksi basis data SQLite didistribusikan di bawah lisensi terbuka GPL-3.0.

