# Rencana Proyek Kamus Arab-Arab: Zero-Supabase & BottomSlider I'rab (Kutub App)

> **Status:** Disetujui & Siap Dieksekusi  
> **Sumber Data:** `public/kamus-sorogan-app.sqlite` (Total: 51.357 entri: *Al-Muhith*, *Al-Wasith*, *Ash-Shihah*)  
> **Arsitektur:** Client-Side On-Demand (Zero-Supabase, 0 MB kuota database, 0 KB initial bundle load)  
> **Titik Akses Eksklusif:** Ikon Kamus 📖 di Header `BottomSlider.jsx` (Slider Penjelasan I'rab), sejajar dengan tombol `X` (Tutup) dan `Flag` (Report).

---

## 1. Filosofi & Alasan Desain

1. **Hemat Kuota & Ruang Supabase (100% Bebas Biaya & Kuota):**
   * Database Supabase tier gratis (500 MB) dan kuota transfer dialokasikan penuh untuk data materi kitab, pengguna, dan catatan sorogan.
   * Kamus **tidak memakan kuota Supabase sama sekali (0 Byte)**.
2. **Anti-Lemot (Zero Initial Loading Impact):**
   * File SQLite asli (28,2 MB) **tidak dibundel mentah** ke dalam aplikasi.
   * Data dipotong menjadi **28 file JSON kecil per huruf hijaiyah** di `public/dict/[huruf].json`.
   * Saat santri membuka aplikasi Kutub, beban unduhan kamus adalah **0 KB**.
   * Ketika ikon kamus diklik pada kata tertentu (misal: `كَتَبَ`), aplikasi hanya mengunduh file huruf tersebut (`kaf.json`, hanya **~70–120 KB gzipped**), lalu langsung disimpan di cache browser.
3. **UX Kontekstual di `BottomSlider.jsx`:**
   * Saat santri mengklik kata di kitab, `BottomSlider` terbuka menampilkan penjelasan i'rab kata tersebut.
   * Di header `BottomSlider`, sejajar dengan tombol `X` (Tutup) dan `Flag` (Report), terdapat ikon kamus 📖.
   * Begitu ikon kamus diklik, sistem langsung mencari penjelasan lema kata Arab tersebut dari 3 kamus (*Al-Muhith*, *Al-Wasith*, *Ash-Shihah*).

---

## 2. Alur Pengguna (User Flow)

```mermaid
flowchart LR
    A["Santri Klik Kata di Teks Kitab"] --> B["BottomSlider Terbuka Menampilkan I'rab"]
    B -->|Klik Ikon Kamus 📖 di Header| C["Ambil Kata Arab (title / wordData) & Normalisasi"]
    C --> D{"Cek Cache Browser"}
    D -->|Sudah Ada| F["Tampilkan Hasil Instan (0 ms)"]
    D -->|Belum Ada| E["Fetch public/dict/[huruf].json (~80 KB)"]
    E --> F
    F --> G["Tampilkan Penjelasan Kamus Lengkap<br/>(Tasrif, Akar Kata, Jamak, Makna 3 Kitab)"]
```

---

## 3. Struktur Pemecahan Data (Chunking Architecture)

Data master dari `public/kamus-sorogan-app.sqlite` (51.357 baris dari 3 tabel: `mujamul_muhith`, `mujamul_wasith`, `mujamul_shihah`) akan diproses oleh skrip generator lokal:

### 3.1 Skrip Builder: `scripts/build-dictionary-chunks.js`
Skrip ini akan:
1. Membaca tabel `mujamul_muhith` (38.944 baris), `mujamul_wasith` (6.763 baris), dan `mujamul_shihah` (5.650 baris) menggunakan `node:sqlite`.
2. Menormalisasi kata kunci (`word_norm`: buang harakat, samakan alif/hamzah, ya/alif maqshurah).
3. Mengekstrak akar kata `[...]` dari teks makna jika ada.
4. Mengelompokkan entri berdasarkan **huruf pertama kata yang dinormalisasi** (Alif, Ba, Ta, Tsa, ..., Ya).
5. Menyimpan output ke `public/dict/[huruf].json` dengan format minified & teroptimasi.

### 3.2 Struktur Objek JSON Tiap Huruf (`public/dict/[huruf].json`)
```json
{
  "كتب": [
    {
      "dict": "muhith",
      "dict_name": "القاموس المحيط",
      "word": "كَتَبَ",
      "root": "كتب",
      "meanings": "كَتَبَ يَكْتُبُ كَتْباً وكِتاباً وكِتابَةً [كتب]: خَطَّ بالقَلَمِ..."
    },
    {
      "dict": "wasith",
      "dict_name": "المعجم الوسيط",
      "word": "كَتَبَ",
      "root": "كتب",
      "meanings": "كَتَبَ الشيءَ: خَطَّه بالقلم..."
    }
  ]
}
```

---

## 4. Rencana Implementasi Frontend di `BottomSlider.jsx`

### 4.1 Modul Pencarian & Cache: `src/services/localDictionaryService.js`
* Fungsi `lookupWord(rawArabicWord)`:
  1. Bersihkan tanda baca, harakat, dan tatwil menggunakan fungsi helper `normalizeArabic(word)`.
  2. Ambil huruf pertama (misal: huruf `ك` / `kaf`).
  3. Ambil data dari in-memory cache jika sudah pernah dibuka.
  4. Jika belum, lakukan `fetch('/dict/kaf.json')`.
  5. Cari kecocokan kata:
     * *Exact match* kata gundul (`word_norm === query`).
     * Jika tidak ketemu, cari bentuk dasar lema tanpa imbuhan (*fallback stripping*: buang `الـ`, `و/فـ`, `بـ`).

### 4.2 Pembaruan Komponen `BottomSlider.jsx`
1. **Header Bar:**
   * Di baris header, sejajar dengan tombol `X` dan tombol `Flag` (Report), tambahkan tombol ikon kamus (`BookOpen` dari `lucide-react`).
   ```jsx
   <button
     onClick={() => handleOpenDictionary()}
     className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-primary rounded-xl hover:bg-primary/10 transition-colors"
     title="Buka Kamus untuk kata ini"
   >
     <BookOpen className="w-4 h-4" />
   </button>
   ```
2. **Tampilan Hasil Kamus:**
   * Ketika ikon kamus diklik, bagian kamus langsung terbuka di dalam `BottomSlider` (bisa berbentuk panel khusus atau *embedded interactive accordion/tab*).
   * Menampilkan:
     * Tab pemilih kitab: *Al-Qamus Al-Muhith*, *Al-Wasith*, *Ash-Shihah*.
     * Akar kata (*Jadr*), tasrif, jamak (`ج`), dan poin-poin makna.
     * Indikator status (loading ~100ms saat fetch pertama, atau pesan jika kata tidak ditemukan).

---

## 5. Rencana Tahapan Eksekusi

| Tahap | Aktivitas | Luaran |
|---|---|---|
| **Tahap 1** | Buat skrip ekstraksi `scripts/build-dictionary-chunks.js` dan jalankan untuk menghasilkan 28 file `public/dict/*.json`. | 28 file JSON terkompresi di `public/dict/` (~80–120 KB per file). |
| **Tahap 2** | Buat service helper `src/services/localDictionaryService.js` (normalisasi Arab, chunk fetcher, memory cache, dan matcher cerdas). | Modul logika pencarian instan. |
| **Tahap 3** | Perbarui `src/components/ui/BottomSlider.jsx`: tambahkan tombol `BookOpen` sejajar tombol `X` & `Flag`, serta panel tampilan makna kamus interaktif. | Fitur aktif di BottomSlider. |
| **Tahap 4** | Uji coba langsung di aplikasi (klik kata di teks bacaan, buka i'rab, klik tombol kamus, verifikasi keakuratan arti & responsivitas). | Fitur selesai 100% dan teruji. |

---

## 6. Keuntungan Mutlak Pendekatan Ini

1. **Biaya & Kuota:** Rp 0 dan 0 Byte di Supabase. Kuota free tier Supabase Anda aman 100%.
2. **Kinerja:** Beban awal aplikasi tetap 0 KB. Begitu kata diklik, unduhannya hanya seukuran gambar kecil (~80 KB) dan langsung instan di pencarian berikutnya.
3. **Dukungan Offline:** Sekali santri membuka kata berhuruf tertentu, huruf tersebut tersimpan di browser dan dapat dibuka tanpa koneksi internet sama sekali.
4. **Tepat Sasaran:** Terintegrasi langsung di slider i'rab (`BottomSlider.jsx`), sejajar dengan tombol `X` dan `Report`, sehingga alur belajar santri mengalir alami dari baca -> i'rab -> kamus.
