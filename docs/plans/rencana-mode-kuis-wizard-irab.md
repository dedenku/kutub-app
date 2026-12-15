# Analisis Mendalam & Rencana Implementasi: Mode Kuis Berbasis Wizard I'rab (`erab_data`)

Dokumen ini memetakan seluruh potensi mode kuis interaktif yang dapat dibangun secara **otomatis (*zero-authoring*)** dari data terstruktur `erab_data` (Wizard I'rab / Kolom J Excel) tanpa perlu penulis membuat bank soal manual satu per satu.

---

## 1. Aset Data pada Mesin Wizard I'rab

Berdasarkan arsitektur di `src/lib/erab/`, setiap kata yang memiliki `erab_data` menyimpan hingga **7 dimensi gramatikal** terstruktur:

| Komponen Data | Sumber Aturan | Isi Data yang Tersedia |
| :--- | :--- | :--- |
| **Klasifikasi & Status** | `grammaticalData.js` | `jenis` (7 jenis kata), `status` (`rafa`, `nashab`, `jar`, `jazm`), `bina` (7 harakat bina), `kategori` (14 bentuk isim/fi'il), `subJenis` (9 isim mabni, 12 huruf) |
| **Kedudukan Sintaksis** | `KEDUDUKAN_LIST` | Peran kata dalam kalimat (*Mubtada', Khabar, Fa'il, Maf'ul Bih, Hal, Tamyiz, Mudhaf Ilaih, Tawabi'*, dll.) |
| **Tanda & Alasan I'rab** | `TANDA_IRAB_MATRIX` | Tanda Arab (`الضَّمَّةُ`, `الْيَاءُ`, `حَذْفُ النُّونِ`), jenis tanda (`asli`, `niyabah`, `muqaddarah`), serta alasan (`alasanId` / `sebabAr`) |
| **Segmentasi Kata** | `engine.js` (`segments`) | Pemecahan kata gabungan menjadi unit-unit kecil (`text` + `pilihan`), mis. `بِسْمِ`, `كِتَابُهُ`, `ضَرَبْتُ` |
| **Multi-Wajh** | `wujuh[]` | Kemungkinan lebih dari satu analisis i'rab pada satu kata beserta `catatan` perbedaannya |
| **Relasi Antar-Kata** | `relationships.js` | `isMudhaf`, `mustatir` (`tipe`, `hukum`, `dhamir`), `taalluq` (`tipe`, `targetText`), `tabi` (`tipe`, `targetText`) |
| **Pemetaan Simbol Logat** | `logatMapping.js` | `getLogatFromErab()` memetakan `erab_data` ke simbol logat pesantren (`م`, `خ`, `ف`, `مف`, `ن`, dll.) dan posisinya |

Selain itu, `engine.js` menghasilkan `arabText` (redaksi i'rab Arab sesuai profil kitab: Madrasah, Pesantren Ringkas, Mufashshal) dan `indoText` (penjelasan Indonesia).

---

## 2. Sepuluh Kemungkinan Mode Kuis dari Data Wizard I'rab

Mode kuis dapat dikelompokkan berdasarkan **jenjang kemampuan santri** dan **mekanik interaksi**:

### A. Level Dasar (*Mubtadi'* — Pengenalan Bentuk & Hukum Kata)

#### 1. Kuis Klasifikasi Kata (*Isim, Fi'il, Harf*)
- **Cara Kerja:** Menampilkan potongan kalimat Arab berharakat atau gundul dengan satu kata tersorot. Santri memilih jenis katanya (`Isim Mu'rab`, `Isim Mabni`, `Fi'il Madhi`, `Fi'il Mudhari'`, `Fi'il Amr`, atau `Huruf`).
- **Sumber Data:** `pilihan.jenis` (+ `subJenis` untuk level lanjutan).
- **Nilai Pedagogis:** Fondasi awal membaca kitab kuning (*tamyizul kalimah*).

#### 2. Kuis Tebak Status I'rab / Bina (*Rafa', Nashab, Jar, Jazm* / *Mabni*)
- **Cara Kerja:** Kata tersorot dalam konteks kalimat (ideal menggunakan teks **gundul** agar santri berpikir dari posisi dan *'amil*, bukan sekadar melihat harakat!). Santri menebak status i'rabnya (`Rafa'`, `Nashab`, `Jar`, `Jazm`) atau jenis *mabni*-nya (`Mabni Fathah`, `Mabni Sukun`, dll.).
- **Sumber Data:** `pilihan.status` atau `pilihan.bina`.

#### 3. Kuis Tanda & Alasan I'rab (*'Alamat & 'Illat*)
- **Cara Kerja:** Memanfaatkan `TANDA_IRAB_MATRIX`. Contoh soal otomatis:
  - *"Kata «الْمُسْلِمِينَ» berstatus Jar. Apa tanda jar-nya dan mengapa?"*
  - Jawaban: *Ya' (الْيَاءُ) — karena Jamak Mudzakkar Salim.*
- **Sumber Data:** Kombinasi `pilihan.kategori` + `pilihan.status` -> lookup ke `TANDA_IRAB_MATRIX`.

---

### B. Level Menengah (*Mutawassith* — Tarkib & Logat Pesantren)

#### 4. Kuis Kedudukan Nahwu Kontekstual (*Mode Sorogan Tarkib*)
- **Cara Kerja:** Mengadopsi pola interaktif seperti `TasykilMode.jsx` — naskah bab tampil utuh (atau per paragraf), kata-kata yang memiliki `erab_data` menjadi interaktif. Saat santri mengetuk kata, muncul pilihan kedudukan (*Fa'il, Maf'ul Bih, Mubtada', Khabar, Na'at, Mudhaf Ilaih*, dll.).
- **Smart Distractors:** Pengecoh dipilih cerdas dari `KEDUDUKAN_LIST` (misalnya mencampur kedudukan yang *status*-nya berbeda atau kategori *marfu'at/manshubat* yang sering tertukar).
- **Sumber Data:** `pilihan.kedudukan`.

#### 5. Kuis Simbol Logat ↔ I'rab (*Khas Pesantren*)
- **Cara Kerja (Dua Arah):**
  - **Arah 1 (Logat → Nahwu):** Tampilkan kata dengan simbol logat (`م`, `خ`, `ف`, `مف`, `ص`, dll.), santri memilih arti kedudukan nahwunya (*Mubtada', Khabar, Fa'il*, dst.).
  - **Arah 2 (Nahwu → Logat):** Diberikan kata dan kedudukannya (atau konteks kalimat), santri memilih simbol logat yang tepat.
- **Sumber Data:** `getLogatFromErab(erabData)` di `logatMapping.js` (otomatis tersedia bahkan jika kolom `simbol_logat` kata belum diisi!).

#### 6. Kuis Bedah Segmen Kata Majemuk (*Taqthi'ul Kalimah*)
- **Cara Kerja:** Khusus menyaring kata dengan `isSegmented: true` dan `segments.length > 1` (seperti `بِسْمِ`, `لِلَّهِ`, `كِتَابُهُ`, `ضَرَبْتُ`, `وَكَتَبَ`).
  - Santri melihat kata utuh lalu memilih/memasangkan analisis yang tepat untuk **setiap potongan** (mis. `بِ` = Huruf Jar, `سْمِ` = Isim Majrur + Mudhaf).
- **Sumber Data:** `erab_data.segments`.

---

### C. Level Lanjut (*Mutaqaddim* — Relasi & Analisis Lengkap)

#### 7. Kuis Relasi Sintaksis (*Ta'alluq, Dhamir Mustatir, Tabi'-Matbu'*)
- **Cara Kerja:** Menyaring kata yang memiliki properti relasi:
  - **`mustatir`:** *"Pada fi'il «يَكْتُبُ», apa dhamir mustatir dan hukum istitar-nya?"* → Jawaban: *هُوَ (Jawaz)*.
  - **`taalluq`:** *"Syibhul jumlah «فِي الْمَسْجِدِ» muta'alliq ke kata apa atau menempati kedudukan apa?"*
  - **`isMudhaf`:** *"Apakah kata «كِتَابُ» pada frasa ini berperan sebagai Mudhaf?"*
- **Sumber Data:** `pilihan.mustatir`, `pilihan.taalluq`, `pilihan.tabi`, `pilihan.isMudhaf`.

#### 8. Kuis Susun I'rab Berjenjang (*Step-by-Step I'rab Builder*)
- **Cara Kerja:** Simulasi Wizard versi santri! Santri menganalisis 1 kata secara bertahap:
  1. Pilih **Jenis Kata** → 2. Pilih **Kedudukan** → 3. Pilih **Status/Bina** → 4. Pilih **Bentuk/Tanda**.
  - Setiap langkah langsung memvalidasi jawaban; di akhir, aplikasi menampilkan kalimat i'rab Arab utuh hasil `resolveIrab()` sesuai gaya kitab (Madrasah / Pesantren).
- **Sumber Data:** Seluruh objek `pilihan` + `resolveIrab()`.

---

### D. Mode Tantangan & Gamifikasi

#### 9. Kuis Multi-Wajh (*Ihtimalat al-I'rab*)
- **Cara Kerja:** Khusus kata yang memiliki `wujuh.length > 1`. Santri diminta memilih **lebih dari satu** jawaban kedudukan/status yang dibenarkan secara nahwu pada kata tersebut (checkbox / multi-select) dan membaca `catatan` perbedaannya.
- **Sumber Data:** `erab_data.wujuh`.

#### 10. *Hunting Mode* ("Ketuk Semua Kata...")
- **Cara Kerja:** Menampilkan 1 paragraf naskah kitab, lalu memberikan misi singkat, misalnya:
  - *"Ketuk semua kata yang berstatus **Majrur** di paragraf ini! (0/4 ditemukan)"*
  - *"Ketuk semua **Fi'il Madhi** di paragraf ini!"*
- **Kelebihan UX:** Sangat cepat dimainkan di HP, melatih ketajaman pemindaian visual (*scanning*) santri terhadap teks gundul.

---

## 3. Arsitektur Teknis Generator Soal (`erabQuizGenerator.js`)

Agar seluruh mode di atas rapi, tidak menduplikasi kode, dan mudah dirawat:

1. **Satu Mesin Ekstraksi (`src/utils/erabQuizGenerator.js`):**
   - Input: `lessonData.text` (paragraf & kata) + opsi `{ mode, limit, profile, useGundul }`.
   - Langkah:
     1. Kumpulkan semua kata yang memiliki `erab_data` valid beserta konteks kalimatnya (beberapa kata sebelum & sesudah agar tidak lepas dari konteks!).
     2. Untuk kata `isSegmented`, tentukan segmen target atau gunakan mode bedah segmen.
     3. Hasilkan format soal standar `{ id, type, contextWords, targetIndex, question, options, correctAnswer, explanationAr, explanationId }` yang kompatibel dengan UI `Quiz.jsx` maupun mode interaktif paragraf.
2. **Strategi *Smart Distractors* (Pengecoh Cerdas):**
   - **Jenis Kata:** ambil jenis lain dari `JENIS_KATA`.
   - **Status:** ambil dari `['rafa', 'nashab', 'jar', 'jazm']` (kecualikan `jazm` untuk isim agar tetap realistis, atau jadikan pengecoh jebakan di level dasar).
   - **Kedudukan:** ambil dari `KEDUDUKAN_LIST` yang cocok dengan `bolehJenis` kata tersebut (misalnya jika kata adalah *isim*, jangan beri pengecoh `mudhari_majzum`).
   - **Tanda I'rab:** ambil dari entri lain di `TANDA_IRAB_MATRIX` dengan `status` yang sama tetapi `kategori` berbeda (mis. `الفتحة` vs `الياء` vs `الكسرة` pada `nashab`/`jar`).
3. **Konteks Kalimat (Krusial untuk Nahwu!):**
   - Soal i'rab **tidak boleh** menampilkan satu kata sendirian tanpa konteks, karena kedudukan (*Fa'il/Maf'ul/Mubtada*) bergantung pada kalimat. Generator wajib menyertakan potongan kalimat/baris tempat kata itu berada dengan kata target di-highlight.

---

## 4. Rencana Implementasi Bertahap

### Fase 1: Fondasi & Mode Kuis I'rab Inti (Prioritas Tinggi)
1. Buat `src/utils/erabQuizGenerator.js` untuk menghasilkan soal otomatis dari `erab_data` dengan konteks kalimat + *smart distractors*.
2. Tambahkan mode kuis terintegrasi (atau komponen `ErabQuizMode.jsx` / tab di `Quiz.jsx`) yang mendukung 4 sub-mode cepat:
   - **Tebak Kedudukan** (Tarkib)
   - **Tebak Status I'rab / Bina**
   - **Tebak Jenis Kata**
   - **Tebak Alasan & Tanda I'rab**
3. Berikan toggle **Teks Berharakat vs Gundul** pada kuis i'rab agar tingkat kesulitannya fleksibel.
4. Tampilkan pembahasan lengkap (`resolveIrab().arabText` + `indoText`) setiap selesai menjawab soal.

### Fase 2: Mode Khas Pesantren & Interaksi Paragraf
1. Implementasikan **Kuis Simbol Logat ↔ I'rab** memanfaatkan `getLogatFromErab`.
2. Implementasikan **Kuis Bedah Segmen** untuk kata dengan `isSegmented: true`.
3. Implementasikan **Hunting Mode** ("Ketuk semua kata yang berstatus X dalam paragraf ini").

### Fase 3: Analisis Lanjut & Pengaturan Studio/Admin
1. Implementasikan **Step-by-Step I'rab Builder** (4 langkah bertahap + skor per langkah) dan **Kuis Multi-Wajh**.
2. Tambahkan flag kontrol di pengaturan kitab (`features.erabQuiz`, default aktif jika `features.irab !== false` dan bab memiliki minimal 3 kata ber-`erab_data`).
3. Catat statistik akurasi per kedudukan/topik nahwu (mis. akurasi *Fa'il* vs *Hal*) untuk rekomendasi latihan santri.
