# 📖 Panduan Lengkap Penulisan Konten Kitab (Simbol Logat, Terjemahan, Pegon, & Syair)

Panduan ini berisi standarisasi penulisan teks materi kitab pada aplikasi **Sorogan Kutub**, baik saat menginput melalui **Studio Editor**, file **Excel (`.xlsx`)**, maupun file **JSON** (`src/data/books/...`).

---

## 📑 Daftar Isi
1. [Struktur Dasar Sel/Kata](#1-struktur-dasar-selkata)
2. [Simbol Logat (Rumuz Nahwu)](#2-simbol-logat-rumuz-nahwu)
   - [A. Simbol Logat Eksternal (Array / Kolom)](#a-simbol-logat-eksternal)
   - [B. Simbol Logat Internal / Tersemat (Embedded Teks Arab)](#b-simbol-logat-internal-tersemat-pada-teks-arab)
   - [C. Kode Posisi & Bentuk Simbol Lingkaran](#c-kode-posisi--simbol-lingkaran)
3. [Terjemahan Per Kata & Tanda Sisipan](#3-terjemahan-per-kata--tanda-sisipan)
4. [Makna Pegon / Gandul (Jawa, Sunda, Indonesia)](#4-makna-pegon--gandul-jawa-sunda-indonesia)
5. [Format Khusus: Judul, Baris Baru, & Syair/Nazham](#5-format-khusus-judul-baris-baru--syairnazham)
6. [Tabel Ringkasan Kode](#6-tabel-ringkasan-kode)

---

## 1. Struktur Dasar Sel/Kata

Setiap kata dalam kitab disimpan dalam format objek dengan properti utama:
```json
{
  "berharakat": "الْحَمْدُ",
  "gundul": "الحمد",
  "terjemahan": "[adapun] segala puji",
  "simbol_logat": [
    { "symbol": "م", "position": "top-right" }
  ],
  "pegon_id": "[utawi] sekabehane puji",
  "pegon_su": "[ari] sadayana puji",
  "pegon_jv": "[utawi] sekabehane puji",
  "irab": "مبتدأ مرفوع بالضمة",
  "kamus": "حَمْدٌ : pujian",
  "tasykil_options": ["الْحَمْدُ", "الْحَمْدَ", "الْحَمْدِ"],
  "isTitle": false,
  "isDecoratedTitle": false,
  "isNewLine": false
}
```

---

## 2. Simbol Logat (Rumuz Nahwu)

Simbol logat adalah tanda tarkib nahwu khas pesantren (seperti `م` untuk Mubtada', `خ` untuk Khabar, `ف` untuk Fa'il, `د` untuk Do'a, dll). Aplikasi menyediakan **2 metode penulisan**:

### A. Simbol Logat Eksternal
Digunakan jika 1 sel hanya memiliki 1 kata Arab utuh, atau simbol berlaku untuk keseluruhan sel.

* **Format Excel (Kolom `Simbol Logat`)**:
  - `m:tr` *(Mubtada' di kanan atas - teks biasa)*
  - `[kh]:tl` *(Khabar di kiri atas - badge lingkaran)*
  - `[1]:br` *(Angka 1 di kanan bawah - badge lingkaran)*
  - `m:tr, [1]:br` *(Bisa lebih dari 1 simbol, dipisah koma)*
* **Format JSON**:
  ```json
  "simbol_logat": [
    { "symbol": "م", "position": "top-right" },
    { "symbol": "[خ]", "position": "top-left" },
    { "symbol": "[1]", "position": "bottom-right" }
  ]
  ```

---

### B. Simbol Logat Internal (Tersemat pada Teks Arab)
Digunakan jika dalam 1 sel terdapat **beberapa kata/morfem bersambung** dan Anda ingin meletakkan simbol tepat pada kata tertentu (misal kata `وَصَلَّىٰ` di mana simbol `د` hanya milik `صلّى`, bukan `وَ`).

#### Format Penulisan:
Gunakan tag `[simbol:posisi]` atau `{simbol:posisi}` di dalam teks `berharakat` maupun `gundul`.

1. **Posisi Menempel di Depan Kata (Prefix)**:
   - Contoh: `وَ[د:br]صَلَّىٰ` atau `و [د:br]صلّى`
   - *Hasil di Layar*: Teks menjadi `وَ صَلَّىٰ` dengan simbol `د` mengambang di bawah kanan kata `صَلَّىٰ`. Tag `[د:br]` **100% otomatis dihilangkan** dari teks bacaan.
2. **Posisi Menempel di Belakang Kata (Suffix)**:
   - Contoh: `الرَّحْمَنِ[ن:tr]`
   - *Hasil di Layar*: Teks menjadi `الرَّحْمَنِ` dengan simbol `ن` mengambang di kanan atas kata.
3. **Simbol Berurutan dalam Satu Sel**:
   - Contoh: `بِسْمِ اللهِ الرَّحْمَنِ[ن:tr] [ن:tr]الرَّحِيمِ`
   - *Hasil di Layar*: Kata `الرَّحْمَنِ` dan `الرَّحِيمِ` masing-masing memiliki simbol `ن` di pojok kanan atas.

---

### C. Kode Posisi & Simbol Lingkaran

| Kode Singkat | Nama Posisi Panjang | Keterangan Letak |
| :--- | :--- | :--- |
| `tr` | `top-right` | Pojok kanan atas kata Arab |
| `tl` | `top-left` | Pojok kiri atas kata Arab |
| `br` | `bottom-right` | Pojok kanan bawah kata Arab |
| `bl` | `bottom-left` | Pojok kiri bawah kata Arab |
| `t` | `top` | Tepat di tengah atas kata Arab |
| `b` | `bottom` | Tepat di tengah bawah kata Arab |

#### 🔘 Fitur Simbol Berlingkar (*Numbered / Letter Circle Badge* - Khusus Simbol Eksternal):
Badge lingkaran berbingkai (*circular badge*) **khusus berlaku untuk simbol logat eksternal** (pada kolom Excel `Simbol Logat` atau array JSON `simbol_logat`). Jika nilai simbol dibungkus tanda kurung siku (misalnya `[خ]`, `[1]`, `[١]`), aplikasi akan merendernya dalam bentuk **lingkaran cantik berbingkai**.

> **Catatan**: Simbol logat internal (seperti `[د:br]`, `[ن:tr]`) akan selalu tampil mengambang sebagai teks simbol murni (tanpa bingkai lingkaran).

---

## 3. Terjemahan Per Kata & Tanda Sisipan

Pada kolom `terjemahan`, Anda dapat menyisipkan kata keterangan/pelengkap terjemahan menggunakan **tanda kurung siku `[...]`**:

### Contoh Penulisan:
- `[adapun] segala puji`
- `[yang] maha pengasih`
- `Dan [semoga] merahmati`
- `[atas] segala urusan`

### Keunggulan Format Ini:
1. **Pembedaan Visual**: Kata di dalam `[...]` otomatis diformat khusus (warna tema *primary* atau cetak tebal) sesuai konfigurasi `app-config.js`.
2. **Fleksibilitas Pengguna**: Pengguna dapat memilih untuk:
   - Menyembunyikan tanda kurung siku tanpa menghilangkan katanya: `adapun segala puji`.
   - Menampilkan tanda kurung lengkap: `[adapun] segala puji`.
   - Mengatur cetak tebal / warna tersendiri.

---

## 4. Makna Pegon / Gandul (Jawa, Sunda, Indonesia)

Kolom Pegon (`pegon_id`, `pegon_su`, `pegon_jv`) mendukung rumuz gandul pesantren:

1. **Rumuz Gandul Utama `[...]`**:
   - Contoh: `[utawi] sekabehane puji`, `[iku] tetep keduwe Allah`, `[kelawan] nyebut asma Allah`.
   - Kata di dalam `[...]` otomatis diberi warna primer yang elegan dan dapat diatur tebal/tipisnya di setelan pembaca.
2. **Simbol Mikro Khusus `{simbol:posisi}`**:
   - Contoh: `مَرْفُوعٌ{نف:bl}` atau `{م:tr}utawi`
   - Simbol mikro akan mengambang di sudut kata sesuai koordinat (`tr`, `tl`, `br`, `bl`).

---

## 5. Format Khusus: Judul, Baris Baru, & Syair/Nazham

### A. Judul & Hiasan Bab
* **Judul Standar**: Set `"isTitle": true` (atau beri tanda `#` di Excel). Teks akan berukuran besar dan berada di tengah (*center aligned*).
* **Judul Berornamen**: Set `"isDecoratedTitle": true`. Teks judul akan dilengkapi dengan garis pembatas ganda dan ornamen berlian `◆◆◆`.

### B. Baris Baru / Ganti Paragraf
* Set `"isNewLine": true` pada kata pertama di baris baru tersebut, atau tambahkan sel kosong / baris kosong di Excel/Studio.

### C. Syair / Nazham (2 Kolom Seimbang)
Aplikasi memiliki mesin pendeteksi bait syair otomatis:

| Kode Pembatas | Jenis Tampilan Syair |
| :--- | :--- |
| `\|*\|` | **Syathr Berornamen**: Memisahkan bait kanan & kiri dengan ornamen bunga/bintang `◆◆◆`. |
| `\|\|` | **Syathr Polos**: Memisahkan bait kanan & kiri menjadi 2 kolom simetris tanpa ornamen tengah. |
| `\|\|\|\|` | **Pemisah Bait Baru**: Mengakhiri satu bait utuh dan memulai bait berikutnya di baris baru. |

#### Contoh Penulisan Syair dalam Data JSON/Excel:
* **Sel 1**: `بَدَأْتُ بِبِسْمِ اللهِ فِيْ النَّظْمِ أَوَّلَا`
* **Sel 2**: `|*|` *(atau `||`)*
* **Sel 3**: `تَبَارَكَ رَحْمَانًا رَحِيْمًا وَمَوْئِلَا`
* **Sel 4**: `||||` *(lanjut ke bait berikutnya)*

---

## 6. Tabel Ringkasan Kode

| Fitur | Contoh Input | Tampilan yang Dihasilkan |
| :--- | :--- | :--- |
| **Simbol Logat Internal** | `وَ[د:br]صَلَّىٰ` | Teks `وَ صَلَّىٰ` + simbol teks `د` mengambang polos di bawah-kanan `صَلَّىٰ` |
| **Simbol Logat Eksternal (Polos)** | `"symbol": "م"` | Teks simbol `م` mengambang polos |
| **Simbol Logat Eksternal (Lingkaran)** | `"symbol": "[خ]"` atau `"symbol": "[١]"` | Badge lingkaran berbingkai dengan huruf `خ` atau angka `١` |
| **Sisipan Terjemahan** | `[adapun] segala puji` | Kata `adapun` berwarna aksen/bold, `segala puji` teks normal |
| **Rumuz Pegon Gandul** | `[utawi] sekabehane puji` | Teks `utawi` menyala sebagai rumuz nahwu gandul |
| **Pemisah Syair Ornamen** | `\|*\|` | Pemisah kolom syair dengan ikon `◆◆◆` |
| **Pemisah Syair Polos** | `\|\|` | Pemisah kolom syair 2 kolom seimbang |
| **Pemisah Bait Syair** | `\|\|\|\|` | Ganti baris antar bait syair |

---
💡 *Tips: Anda dapat langsung mencoba dan mempratinjau kombinasi penulisan di atas melalui menu **Studio Editor** aplikasi.*
