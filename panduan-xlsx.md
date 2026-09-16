# Panduan Lengkap Import File XLSX ke Aplikasi

Aplikasi **Sorogan App** mendukung impor materi pembelajaran dari file Excel (`.xlsx`). File Excel ini dapat menampung hingga **3 Sheet** opsional untuk memasukkan materi bab secara utuh dan cepat:

1. **Sheet `Info`**: Berisi metadata bab (Judul, Terjemahan Lengkap, Referensi).
2. **Sheet `Materi`**: Berisi naskah teks Arab kata-per-kata beserta terjemahan, Simbol Logat, Pegon, I'rab, Opsi Tasykil, dan Kamus.
3. **Sheet `Kuis`**: Berisi daftar pertanyaan evaluasi pilihan ganda per bab.

---

## 📄 Sheet 1: `Info` (Metadata Pelajaran)

Sheet ini menggunakan **Format 2 Kolom** (Kolom A = Kunci Data, Kolom B = Nilai Data):

| Kolom A (Kunci) | Kolom B (Nilai) | Keterangan |
|---|---|---|
| `Judul Latin` | Contoh Bab Thaharah | Judul bab dalam alfabet Latin |
| `Judul Arab` | كِتَابُ الطَّهَارَةِ | Judul bab dalam aksara Arab |
| `Terjemahan Lengkap` | Terjemahan utuh... | Teks naskah terjemahan paragraf lengkap |
| `Referensi` / `Sumber` | Kitab Safinatun Najah | Sumber rujukan kitab |

---

## 📖 Sheet 2: `Materi` (Teks Per-Kata & Interaksi)

Setiap **baris** di Excel mewakili **satu kata**, bukan satu kalimat penuh. Hal ini sangat penting agar sistem dapat memberikan interaksi per kata saat disentuh pengguna.

### Struktur Kolom Sheet Materi (Urutan Baru)

| Kolom | Nama Data | Deskripsi & Format |
|---|---|---|
| **A** | **Teks Arab** <br/>*(Wajib)* | Kata dalam tulisan Arab (disarankan lengkap dengan harakat). <br/><br/>**Format Khusus Judul:**<br/>- `=== Teks ===` : Membuat Judul Berdekorasi (rata tengah dengan ornamen ◆◆◆).<br/>- `--- Teks ---` : Membuat Judul Biasa (rata tengah tanpa ornamen). |
| **B** | **Terjemahan** <br/>*(Opsional)* | Terjemahan bahasa Indonesia (atau lokal) untuk kata tersebut. |
| **C** | **Simbol Logat (Rumuz)** <br/>*(Opsional)* | Menampilkan lambang rujukan nahwu ala pesantren (seperti م untuk mubtada).<br/><br/>**Format:** `simbol:posisi`<br/>- Gunakan `[...]` jika ingin membungkus simbol dalam frame lingkaran *hairline* (garis tipis warna utama), contoh: `[م]:top-right`.<br/>- Tanpa `[...]` akan dirender sebagai teks biasa, contoh: `م:top-right`.<br/>- Pisahkan dengan titik koma jika lebih dari 1 simbol, contoh: `[م]:top-right;فا:top-left`. |
| **D** | **Pegon Indonesia** <br/>*(Opsional)* | Terjemahan makna per-kata aksara Pegon Indonesia (`إندونيسيا`).<br/>- **Rumuz Kata Tradisi:** Gunakan `[...]` (contoh: `[أوتوي] كِتَابُ`).<br/>- **Simbol Logat Mikro Nahwu:** Gunakan `{simbol:posisi}` langsung di dalam teks (contoh: `أي {م:tr}هذا {خ:tl}فصل`). Posisi yang didukung: `tr` (top-right), `tl` (top-left), `br` (bottom-right), `bl` (bottom-left). Mendukung multi-simbol dengan pemisah koma: `{م:tr, خ:tl}`. |
| **E** | **I'rab / Kedudukan** <br/>*(Opsional)* | Penjelasan kedudukan tata bahasa Arab (Nahwu/Sharaf), misal: Fa'il marfu'. Ditampilkan menggunakan *font* Arab RTL di dalam panel. |
| **F** | **Opsi Tasykil (Kuis)** <br/>*(Opsional)* | Pilihan jawaban pengecoh (jebakan) untuk interaksi Mode Tasykil.<br/><br/>**Format:** Pisahkan setiap pilihan dengan tanda koma.<br/>*Contoh:* `الْحَمْدَ,الْحَمْدِ` |
| **G** | **Kamus / Penjelasan** <br/>*(Opsional)* | Teks penjelasan mendalam mengenai kosa kata tersebut.<br/><br/>**Format Fleksibel:**<br/>- *Format Kombinasi:* Gunakan titik dua (`:`) untuk memisah Arab dan Latin. Arab akan ditaruh di atas, Latin di bawahnya. *Contoh:* `قَالَ - يَقُوْلُ : Berasal dari kata kerja yang berarti berkata.`<br/>- *Hanya Latin:* Ketik biasa, akan diratakan kiri.<br/>- *Hanya Arab:* Ketik biasa, akan terdeteksi dan diratakan kanan. |
| **H** | **Pegon Sunda** <br/>*(Opsional)* | Terjemahan makna per-kata aksara Pegon Sunda (`سوندا`). Mendukung rumuz `[...]` dan simbol mikro `{simbol:posisi}` (contoh: `أري إيي {م:tr}هذا`). |
| **I** | **Pegon Jawa** <br/>*(Opsional)* | Terjemahan makna per-kata aksara Pegon Jawa (`جاوا`). Mendukung rumuz `[...]` dan simbol mikro `{simbol:posisi}`. |

---

## 📌 Pengaturan Garis Baru & Paragraf (Baris Kosong)

Sistem membaca **baris yang dibiarkan kosong sama sekali** pada Excel untuk merapikan alur teks di layar:

1. **Garis Baru (Line Break):** Menyisipkan **1 baris kosong** di antara dua baris kata akan memaksa kata selanjutnya turun ke garis baru.
2. **Paragraf Baru:** Menyisipkan **2 baris kosong (atau lebih)** akan menganggapnya sebagai paragraf baru dengan jeda margin atas lebih renggang.

---

## ❓ Sheet 3: `Kuis` (Soal Evaluasi Pilihan Ganda)

Daftar soal kuis yang akan ditampilkan pada Mode Kuis Ujian:

| Kolom | Nama Data | Deskripsi & Format |
|---|---|---|
| **A** | **question** | Teks Pertanyaan Kuis |
| **B** | **context** | Konteks teks Arab pendukung (Opsional) |
| **C** | **option1** | Pilihan Jawaban A |
| **D** | **option2** | Pilihan Jawaban B |
| **E** | **option3** | Pilihan Jawaban C |
| **F** | **option4** | Pilihan Jawaban D |
| **G** | **correct_answer** | Indeks jawaban benar: <br/>`0` = Opsi A, `1` = Opsi B, `2` = Opsi C, `3` = Opsi D |
| **H** | **explanation** | Penjelasan / pembahasan jawaban |

---

## 📥 Ekspor Bab ke File Excel (.xlsx)

Selain mengimpor, Anda juga dapat **mengunduh (ekspor)** seluruh materi bab yang tersimpan dalam format JSON ke format file Excel 3-Sheet (`.xlsx`) secara otomatis:

1. **Dari Studio Dashboard (Daftar Bab Kitab)**:
   - Pada setiap baris pelajaran di daftar bab, klik ikon spreadsheet hijau (**Unduh format Excel (.xlsx)**).
   - Seluruh data bab akan otomatis di-generate dan diunduh ke komputer Anda.
2. **Dari Studio Editor (Saat Mengedit Bab)**:
   - Pada bilah toolbar atas editor, klik tombol **📊 Download XLSX** (bersebelahan dengan *Download JSON*).
   - Materi yang sedang diedit (beserta perubahan terkini) langsung tersusun ke dalam file Excel 3-sheet.

File Excel hasil unduhan ini 100% kompatibel dengan format import di atas, sehingga Anda dapat mengedit materi secara offline di Microsoft Excel atau Google Sheets, lalu mengimpornya kembali ke aplikasi kapan saja.

---

> **💡 Tips & Praktik Terbaik:**
> - Jika ingin memasukkan judul bab di sheet Materi, jangan memecahnya ke beberapa baris Excel. Jadikan satu baris penuh, contoh: `=== كِتَابُ الطَّهَارَةِ ===`.
> - Anda dapat mengunduh contoh file Excel lengkap 3 sheet secara langsung melalui tombol **Download Contoh File XLSX (3 Sheet)** pada modal panduan di Sorogan Studio!

