# Rencana Implementasi: Fitur Find & Replace Cerdas di Sorogan Studio Editor

Dokumen ini merinci arsitektur sistem, desain antarmuka (UI/UX), spesifikasi pencocokan teks dwibahasa (Arab-Pegon-Latin), alur kerja penggantian data aman (*undo-safe*), serta daftar ceklis implementasi bertahap untuk menghadirkan fitur **Find & Replace (Cari & Ganti)** setara Microsoft Excel / Google Sheets di Sorogan Studio.

---

## 1. Latar Belakang & Masalah Pengguna

Saat menyunting naskah kitab kuning berukuran panjang (ratusan hingga ribuan kata), editor sering kali menghadapi kebutuhan berikut:
1. **Standardisasi Terjemahan Istilah**: Mengubah padanan kata tertentu secara konsisten di seluruh bab (misalnya mengganti terjemahan kata *"utawi"* $\rightarrow$ *"adapun"*, atau menyelaraskan istilah fiqih).
2. **Koreksi Kesalahan Ketik Teks Arab**: Mengoreksi kekeliruan ejaan kata Arab atau kesalahan harakat tasykil yang berulang.
3. **Penyelarasan Simbol Logat / Rumus Makna Gandul**: Mengganti penanda simbol kedudukan sintaksis (misalnya mengubah simbol fa'il `ف` menjadi mubtada' `م` pada frasa tertentu).
4. **Keterbatasan Saat Ini**: Editor harus mencari manual kata per kata dengan menyusuri paragraf secara visual, yang melelahkan, lambat, dan rawan terlewat (*human error*).

---

## 2. Karakteristik Unik Naskah Kitab vs Spreadsheet Konvensional

Di spreadsheet (Excel / Google Sheets), setiap sel hanya menampung satu nilai skalar tunggal. Sebaliknya, pada Sorogan Studio, setiap kata (`word`) merupakan objek data kaya (*rich data record*):

```
+---------------------------------------------------------------------------------+
|                                 OBJEK SATU KATA                                 |
+---------------------------------------------------------------------------------+
| 1. berharakat  : "ضَرَبَ"       (Teks Arab dengan vokal/tasykil)                |
| 2. gundul      : "ضرب"         (Teks Arab konsonan murni)                       |
| 3. terjemahan  : "memukul"     (Id Latin: Terjemahan bahasa Indonesia Latin)     |
| 4. pegon_id    : "مَامُوُكُولْ"  (Pegon Id: Transliterasi Pegon Bhs Indonesia)   |
| 5. pegon_su    : "نَابِكْ"     (Pegon Su: Transliterasi Pegon Bhs Sunda)        |
| 6. pegon_jv    : "مُوكُولْ"     (Pegon Jv: Transliterasi Pegon Bhs Jawa)         |
| 7. simbol_logat: ["م", "ف"]    (Simbol logat gandul pesantren)                  |
| 8. erab        : "فعل ماض..."  (Struktur sintaksis nahwu/sharaf)                |
| 9. _note       : "catatan..."  (Catatan editor internal)                        |
+---------------------------------------------------------------------------------+
```

### Tantangan Pencarian Khusus:
1. **Sensitivitas Harakat (Tasykil)**:
   - Pengguna sering mengetik tanpa harakat (misal `"ضرب"`) dan ingin menemukan `"ضَرَبَ"`, `"ضُرِبَ"`, atau `"ضَرَبُوا"` (**Abaikan Harakat / Fuzzy Harakat**).
   - Di sisi lain, adakalanya editor sengaja mencari bentuk harakat tertentu untuk mengoreksi kesalahan i'rab (**Cocokkan Harakat Persis / Exact Harakat**).
2. **Normalisasi Variasi Huruf Arab & Pegon**:
   - Huruf Alif bertanda: `أ`, `إ`, `آ`, `ٱ` $\leftrightarrow$ `ا`
   - Huruf Ta Marbuthah & Ha: `ة` $\leftrightarrow$ `ه`
   - Huruf Ya & Alif Maqshurah: `ي` $\leftrightarrow$ `ى`
   - Huruf Pegon khusus nusantara: `چ`, `ڠ`, `ڤ`, `ڮ`, `ڽ`, `ۑ`, `ڎ`, `ۏ`.
3. **Pencarian Target Kolom Terperinci (Target Field)**:
   Editor dapat memilih secara spesifik target kolom yang ingin dipindai dan diganti:
   - **Semua (`all`)**: Memindai seluruh field teks kata sekaligus.
   - **Arab (`arab`)**: Memindai teks Arab (`berharakat` dan `gundul`).
   - **Id Latin (`id_latin`)**: Memindai terjemahan bahasa Indonesia teks Latin (`word.terjemahan` string maupun `word.terjemahan.indonesia`).
   - **Pegon Id (`pegon_id`)**: Memindai transliterasi Pegon Bahasa Indonesia (`word.pegon_id` atau fallback `word.pegon`).
   - **Pegon Su (`pegon_su`)**: Memindai transliterasi Pegon Bahasa Sunda (`word.pegon_su`).
   - **Pegon Jv (`pegon_jv`)**: Memindai transliterasi Pegon Bahasa Jawa (`word.pegon_jv`).

---

## 3. Desain Antarmuka Pengguna (UI/UX)

Fitur dirancang dengan pendekatan **Dual-Mode**:
1. **Mode Bar Mengambang (Floating Quick Find Bar)**: Menempel elegan di pojok kanan atas editor, ramping, tidak menghalangi naskah, dipicu lewat `Ctrl + F`.
2. **Mode Panel Lengkap (Expanded Find & Replace Drawer/Modal)**: Menampilkan kontrol penggantian kata (*Replace*), target kolom, opsi harakat, dan daftar hasil pencarian (*Match List*), dipicu lewat `Ctrl + H` atau klik ikon ekspansi $(\vee)$.

### 3.1. Layout Mockup Mode Cepat (Floating Bar — `Ctrl + F`)

```
+------------------------------------------------------------------------------+
| [🔍 Cari kata...]   [ 3 / 12 ]   [▲ Prev] [▼ Next]  [⚙️ Opsi] [✏️ Replace] [✕] |
+------------------------------------------------------------------------------+
```

### 3.2. Layout Mockup Mode Lengkap (Expanded Panel — `Ctrl + H`)

```
+------------------------------------------------------------------------------------+
| 🔍 Cari & Ganti Teks (Find & Replace)                                         [✕] |
+------------------------------------------------------------------------------------+
| Cari Kata    : [ مَاءً                                    ] [🇸🇦 Arab] [✕ Hapus]   |
| Ganti Dengan : [ مَاءٌ                                    ]                       |
+------------------------------------------------------------------------------------+
| Target Kolom : [ Semua ] [ Arab ] [ Id Latin ] [ Pegon Id ] [ Pegon Su ] [ Pegon Jv ]
| Opsi Cocok   : [✓] Abaikan Harakat Arab    [ ] Match Case    [ ] Kata Utuh (Word)  |
| Cakupan      : (●) Bab Ini                 ( ) Seluruh Kitab (12 Bab)              |
+------------------------------------------------------------------------------------+
| Ditemukan 8 kata cocok:                                                            |
| 1. Paragraf #1, Kata #4: "... طَهُورٌ مَاءً لَا يُنَجِّسُهُ ..."      [Lompat ↗]    |
| 2. Paragraf #2, Kata #1: "... وَإِذَا بَلَغَ الْمَاءُ قُلَّتَيْنِ ..."    [Lompat ↗]    |
| 3. Paragraf #2, Kata #9: "... فِي مَاءٍ رَاكِدٍ ..."                   [Lompat ↗]    |
+------------------------------------------------------------------------------------+
| [ Ganti Bab Ini (8) ]  [ Ganti Kata Aktif ]   [ ◄ Sebelumnya ]  [ Selanjutnya ► ]   |
+------------------------------------------------------------------------------------+
```

### 3.3. Indikator Visual Pada Teks Naskah (`FlowingTextEditor`)
- **Active Match (Kata yang sedang dipilih)**:
  - Diberi *ring highlight* warna oranye menyala / emas berdenyut (`ring-2 ring-amber-500 bg-amber-500/20`).
  - Naskah otomatis di-scroll secara halus (*smooth scroll*) agar kata yang aktif berada di tengah layar (*center viewport*).
  - Inspector Kata (di dock bawah atau samping) langsung memuat data kata tersebut secara real-time.
- **Other Matches (Kata cocok lainnya)**:
  - Diberi latar kuning transparan halus (`bg-amber-400/10 border-dashed border-amber-400/40`) agar pengguna dapat melihat persebaran kata secara sekilas.

---

## 4. Alur Kerja Sistem (*User Workflow*)

```
               [ Editor Menekan Ctrl + F atau Ctrl + H ]
                                  |
                                  v
             +-----------------------------------------+
             | Buka Dialog Find & Replace              |
             | Fokus otomatis ke input "Cari Kata"     |
             +-----------------------------------------+
                                  |
                                  v
             +-----------------------------------------+
             | Real-time Indexing Match:               |
             | - Scan textData paragraf & kata         |
             | - Terapkan filter kolom & opsi harakat  |
             | - Hitung counter: misal "1 of 14"       |
             +-----------------------------------------+
                                  |
                  +---------------+---------------+
                  |                               |
       [ Klik Next / Prev / Enter ]       [ Klik Replace ]
                  |                               |
                  v                               v
    +---------------------------+   +-------------------------------+
    | Lompat ke kata berikutnya |   | Simpan Snapshot (Push Undo)   |
    | Scroll naskah ke viewport |   | Ganti teks pada kata aktif    |
    | Sorot aktif kata tersebut |   | Perbarui state & counter      |
    +---------------------------+   +-------------------------------+
                                                  |
                                                  v
                                    [ Klik Replace All ]
                                                  |
                                                  v
                                    +-------------------------------+
                                    | Konfirmasi modal / dialog     |
                                    | Simpan Snapshot (Push Undo)   |
                                    | Ganti serentak di semua match |
                                    | Tampilkan toast notifikasi:   |
                                    | "14 kata berhasil diganti.    |
                                    |  Tekan Ctrl+Z untuk batalkan" |
                                    +-------------------------------+
```

---

## 5. Spesifikasi Teknis & Aturan Penggantian Data

### 5.1. Struktur Data Match Result & Definisi Target Kolom

Definisi target kolom yang didukung:
| Target Kolom | Nilai State | Field Data yang Diperiksa & Diganti |
| :--- | :---: | :--- |
| **Semua** | `'all'` | Memeriksa seluruh teks pada kata (`berharakat`, `gundul`, `terjemahan`, `pegon_id`, `pegon_su`, `pegon_jv`) |
| **Arab** | `'arab'` | Teks Arab berharakat (`word.berharakat`) dan Arab gundul (`word.gundul`) |
| **Id Latin** | `'id_latin'` | Terjemahan Bahasa Indonesia huruf Latin (`word.terjemahan` string atau `word.terjemahan.indonesia`) |
| **Pegon Id** | `'pegon_id'` | Terjemahan Pegon Bahasa Indonesia (`word.pegon_id` atau fallback `word.pegon`) |
| **Pegon Su** | `'pegon_su'` | Terjemahan Pegon Bahasa Sunda (`word.pegon_su`) |
| **Pegon Jv** | `'pegon_jv'` | Terjemahan Pegon Bahasa Jawa (`word.pegon_jv`) |

Setiap kecocokan hasil pencarian disimpan dalam struktur objek:
```javascript
{
  pIndex: number,           // Indeks paragraf
  wIndex: number,           // Indeks kata dalam paragraf
  field: 'arab' | 'id_latin' | 'pegon_id' | 'pegon_su' | 'pegon_jv', // Field spesifik yang cocok
  matchedText: string,      // Potongan teks asli yang cocok
  contextSnippet: string    // Potongan konteks kalimat di sekitar kata (untuk preview list)
}
```

### 5.2. Logika Normalisasi dan Pencocokan Teks Arab
```javascript
// Helper normalisasi teks Arab (Abaikan Harakat & Varian Alif/Ya/Ta)
export const normalizeArabicForSearch = (text = '', options = {}) => {
  if (!text) return '';
  let str = text;
  
  if (options.ignoreHarakat !== false) {
    // Hapus seluruh harakat (fathah, kasrah, dhommah, tanwin, sukun, tasydid, dagger alif)
    str = str.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
  }
  
  if (options.normalizeAlef !== false) {
    // Normalisasi variasi Alif & Hamzah
    str = str.replace(/[أإآٱ]/g, 'ا');
    // Normalisasi Ta Marbuthah ke Ha
    str = str.replace(/ة/g, 'ه');
    // Normalisasi Ya / Alif Maqshurah
    str = str.replace(/ى/g, 'ي');
  }
  
  return str.trim();
};
```

### 5.3. Keamanan Data & Undo/Redo (*Zero Data Loss Guarantee*)
1. Setiap kali tombol **Replace** atau **Replace All** dieksekusi, sistem **wajib** memanggil `pushSnapshot(lessonData)` sebelum mutasi state dilakukan.
2. Pengguna dapat langsung menekan `Ctrl + Z` untuk membatalkan seluruh penggantian kata jika terjadi kesalahan.
3. Menandai status bab menjadi `unsaved` agar terdeteksi oleh auto-save dan prompt peringatan keluar.

---

## 6. Rencana Pembagian Berkas & Modul

1. **`src/utils/findReplaceUtils.js`** *(Baru)*:
   - Helper pencarian regex cerdas, normalisasi Arab, pembangun snippet konteks kalimat, dan eksekutor mutasi kata.
2. **`src/components/studio/FindReplaceBar.jsx`** *(Baru)*:
   - Komponen UI Floating Toolbar & Panel Pencarian Lanjutan dengan dukungan Dark/Light mode, transisi animasi, dan tab kontrol.
3. **`src/pages/studio/StudioEditor.jsx`** *(Modifikasi)*:
   - Menghubungkan listener shortcut global `Ctrl+F` dan `Ctrl+H`.
   - Mengelola state `isFindBarOpen`, `activeMatchIndex`, dan `searchMatches`.
   - Menyalurkan event navigasi kata dan highlight ke `FlowingTextEditor`.
4. **`src/components/studio/FlowingTextEditor.jsx`** *(Modifikasi)*:
   - Menerima prop `searchMatches` dan `activeMatchLocation`.
   - Menampilkan visual badge/ring khusus pada kata-kata yang sedang cocok.

---

## 7. Daftar Ceklis Implementasi Bertahap

### Tahap 1: Utilitas Mesin Pencarian & Normalisasi Dwibahasa (`findReplaceUtils.js`)
- [x] **1.1.** Buat fungsi `normalizeArabicForSearch(text, options)` untuk pembersihan harakat dan unifikasi varian huruf Arab (Alif, Hamzah, Ta Marbuthah, Ya).
- [x] **1.2.** Buat fungsi `buildSearchPattern(query, options)` yang mendukung:
  - Mode kata utuh (*Whole Word boundaries* untuk Latin maupun Arab).
  - Mode *Case Sensitive* vs *Case Insensitive*.
  - Mode *Ignore Harakat* (memetakan regex fleksibel pada teks berharakat).
- [x] **1.3.** Buat fungsi `findMatchesInChapter(textData, query, options)`:
  - Memindai seluruh paragraf dan kata.
  - Memeriksa field target sesuai pilihan: `all`, `arab`, `id_latin`, `pegon_id`, `pegon_su`, atau `pegon_jv`.
  - Mengembalikan array `matches` lengkap dengan snippet konteks kalimat.
- [x] **1.4.** Buat fungsi `applyReplacementToWord(word, match, replaceQuery)`:
  - Mengganti teks pada field yang bersangkutan secara aman tanpa merusak struktur properti kata lainnya.
  - Jika yang diganti adalah teks Arab berharakat, lakukan sinkronisasi otomatis ke field `gundul` menggunakan `removeHarakat()`.

### Tahap 2: Komponen Antarmuka Find & Replace (`FindReplaceBar.jsx`)
- [x] **2.1.** Rancang container Floating Toolbar responsif:
  - Input teks pencarian dengan ikon kaca pembesar dan tombol reset cepat.
  - Counter indeks kecocokan: `1 / X` (atau `0 / 0` jika tidak ditemukan).
  - Tombol navigasi Previous (`▲`) dan Next (`▼`).
  - Tombol ekspansi panel opsi lanjutan (`⚙️`).
  - Tombol tutup (`✕` / `Escape`).
- [x] **2.2.** Rancang sub-panel "Replace" (Ganti Teks):
  - Input teks pengganti (*Replace with*).
  - Tombol aksi: `Ganti Kata Ini` (*Replace Current*) dan `Ganti Semua` (*Replace All*).
- [x] **2.3.** Rancang panel pengaturan filter lanjutan:
  - Selektor Target Kolom (Pill Buttons): `Semua`, `Arab`, `Id Latin`, `Pegon Id`, `Pegon Su`, `Pegon Jv`.
  - Checkbox opsi: `Abaikan Harakat`, `Match Case`, `Kata Utuh (Whole Word)`.
  - Selektor Cakupan: `Bab Ini` vs `Seluruh Kitab`.
- [x] **2.4.** Rancang panel daftar pratinjau hasil (*Results Drawer*):
  - List baris hasil pencarian menampilkan nomor paragraf dan potongan kalimat.
  - Klik baris untuk langsung melompat (*jump to*) ke kata yang dituju.

### Tahap 3: Integrasi Shortcut Keyboard & Navigasi di `StudioEditor.jsx`
- [x] **3.1.** Tangkap shortcut keyboard global di `StudioEditor`:
  - `Ctrl + F` / `Cmd + F`: Membuka bar pencarian (mode Cari).
  - `Ctrl + H` / `Cmd + H`: Membuka bar pencarian langsung dalam mode Ganti (*Replace*).
  - `Escape`: Menutup bar/panel pencarian dan mengembalikan fokus ke naskah.
  - `Enter`: Lompat ke hasil berikutnya (*Find Next*).
  - `Shift + Enter`: Lompat ke hasil sebelumnya (*Find Previous*).
- [x] **3.2.** Hubungkan state kecocokan (`activeMatch`) dengan seleksi kata aktif `setSelectedWordLoc({ pIndex, wIndex })`.
- [x] **3.3.** Implementasikan auto-scroll naskah agar kata yang terpilih otomatis berada di area pandang layar pengguna (*smooth scrollIntoView*).

### Tahap 4: Mesin Eksekusi Ganti Kata & Integrasi Undo Stack
- [x] **4.1.** Implementasikan fungsi `handleReplaceOne()`:
  - Ambil match yang sedang aktif.
  - Panggil `pushSnapshot(lessonData)` untuk mencatat riwayat ke undo stack.
  - Terapkan penggantian teks dan perbarui state `lessonData`.
  - Otomatis melompat ke match berikutnya.
- [x] **4.2.** Implementasikan fungsi `handleReplaceAll()`:
  - Tampilkan dialog konfirmasi ringkas: *"Ganti X kemunculan kata 'A' menjadi 'B' di bab ini?"*.
  - Panggil `pushSnapshot(lessonData)`.
  - Lakukan mutasi massal pada seluruh kata yang cocok.
  - Tampilkan toast pemberitahuan: *"✓ Berhasil mengganti X kata. Tekan Ctrl+Z untuk membatalkan."*.
- [x] **4.3.** Verifikasi fungsionalitas `Ctrl + Z` (Undo) dan `Ctrl + Y` (Redo) mengembalikan data ke kondisi semula dengan sempurna setelah eksekusi Replace All.

### Tahap 5: Highlight Visual, Pengujian & QA Produksi
- [x] **5.1.** Tambahkan styling highlight pada `FlowingTextEditor.jsx`:
  - Gaya visual untuk kata aktif: `ring-2 ring-amber-500 bg-amber-500/25 font-bold shadow-md`.
  - Gaya visual untuk kata cocok lainnya: `bg-amber-400/10 border-b-2 border-amber-400/60`.
- [x] **5.2.** Uji coba kasus pencarian teks Arab berharakat dengan opsi *Abaikan Harakat* aktif dan non-aktif.
- [x] **5.3.** Uji coba pencarian terjemahan Pegon dan simbol rumus logat.
- [x] **5.4.** Jalankan verifikasi build produksi (`npx vite build`) untuk memastikan bebas dari kesalahan sintaksis atau error *bundling*.

