# Rencana Implementasi: Pembaruan & Penyelarasan Data Simbol Logat
*Sinkronisasi Master Rumus Logat dengan Seluruh Kedudukan Nahwu Tool Wizard I'rab*

Dokumen ini merinci inventarisasi kedudukan nahwu pada **Wizard I'rab (`KEDUDUKAN_LIST`)**, pemetaannya terhadap data master **`rumus-logat-unified.json`** dan tabel Supabase **`rumus_logat`**, penambahan entri dasar yang belum ada, serta daftar ceklis implementasi bertahap.

---

## 1. Analisis Kesenjangan Data (Audit Kedudukan)

Di dalam mesin i'rab (`src/lib/erab/rules/grammaticalData.js`), terdapat **34 kedudukan nahwu baku**.
Setelah diaudit terhadap daftar 48 simbol logat pesantren (`src/data/rumus-logat-unified.json`), ditemukan:
- **18 Kedudukan Utama** sudah memiliki simbol logat baku (Mubtada', Khabar, Fa'il, Na'ibul Fa'il, Isim/Khabar Kana & Inna, Maf'ul Bih, Maf'ul Muthlaq, Zharf, Hal, Tamyiz, Maf'ul Li Ajlih, Badal, Na'at, Athaf).
- **16 Kedudukan** belum memiliki entri logat dasar khusus di master simbol logat.

### Rincian 16 Kedudukan yang Perlu Dilengkapi Simbol Dasarnya:

| No | ID Kedudukan (`id`) | Nama Kedudukan | Nama Arab | Kategori | Usulan Simbol Baku | Usulan Posisi |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| 1 | `majrur_bil_harf` | Isim Majrur oleh Huruf Jar | اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ | Majrurat | `ج` / `مت` | `tahtaha` (bawah) |
| 2 | `mudhaf_ilaih` | Mudhaf Ilaih | مُضَافٌ إِلَيْهِ | Majrurat | `مض` / `إل` | `tahtaha` (bawah) |
| 3 | `mustatsna` | Mustatsna bi Illa | مُسْتَثْنًى بـِ (إِلَّا) | Manshubat | `است` | `fawqaha` (atas) |
| 4 | `munada` | Munada | مُنَادَى | Manshubat | `ندا` / `من` | `fawqaha` (atas) |
| 5 | `tabi_marfu_taukid` | Taukid (Penguat Marfu') | تَوْكِيدٌ لِلْمَرْفُوعِ | Tawabi' | `كد` | `fawqaha` (atas) |
| 6 | `tabi_manshub_naat` | Na'at (Pengikut Manshub) | نَعْتٌ لِلْمَنْصُوبِ | Tawabi' | `ن` | `fawqaha` (atas) |
| 7 | `tabi_manshub_athaf` | Ma'thuf (Pengikut Manshub) | مَعْطُوفٌ عَلَى الْمَنْصُوبِ | Tawabi' | `ع` | `fawqaha` (atas) |
| 8 | `tabi_manshub_taukid` | Taukid (Pengikut Manshub) | تَوْكِيدٌ لِلْمَنْصُوبِ | Tawabi' | `كد` | `fawqaha` (atas) |
| 9 | `tabi_manshub_badal` | Badal (Pengikut Manshub) | بَدَلٌ مِنَ الْمَنْصُوبِ | Tawabi' | `بد` | `fawqaha` (atas) |
| 10 | `tabi_majrur_naat` | Na'at (Pengikut Majrur) | نَعْتٌ لِلْمَجْرُورِ | Tawabi' | `ن` | `tahtaha` (bawah) |
| 11 | `tabi_majrur_athaf` | Ma'thuf (Pengikut Majrur) | مَعْطُوفٌ عَلَى الْمَجْرُورِ | Tawabi' | `ع` | `tahtaha` (bawah) |
| 12 | `tabi_majrur_taukid` | Taukid (Pengikut Majrur) | تَوْكِيدٌ لِلْمَجْرُورِ | Tawabi' | `كد` | `tahtaha` (bawah) |
| 13 | `tabi_majrur_badal` | Badal (Pengikut Majrur) | بَدَلٌ مِنَ الْمَجْرُورِ | Tawabi' | `بد` | `tahtaha` (bawah) |
| 14 | `mudhari_tajarrud` | Fi'il Mudhari' Marfu' | فِعْلٌ مُضَارِعٌ مَرْفُوعٌ | Fi'il | `فع` / `مض` | `fawqaha` (atas) |
| 15 | `mudhari_manshub` | Fi'il Mudhari' Manshub | فِعْلٌ مُضَارِعٌ مَنْصُوبٌ | Fi'il | `فص` | `fawqaha` (atas) |
| 16 | `mudhari_majzum` | Fi'il Mudhari' Majzum | فِعْلٌ مُضَارِعٌ مَجْزُومٌ | Fi'il | `فز` | `fawqaha` (atas) |

> **Catatan Tawabi' (Na'at, Athaf, Taukid, Badal):**
> Pada tradisi pesantren, simbol hurufnya identik (`ن`, `ع`, `كد`, `بد`). Namun pembedaan posisi atau status i'rabnya (Marfu'/Manshub/Majrur) memudahkan pemetaan balik ke wizard i'rab.
> Anda nantinya dapat melengkapi makna Pegon Jawa, Sunda, dan contoh kalimat secara bebas melalui editor di `/studio/rumus`.

---

## 2. Struktur Data Entri Simbol Logat Baru

Setiap entri dasar baru akan ditambahkan dengan struktur baku berikut:

```json
{
  "id": "rumuz-49",
  "no": 49,
  "no_arabic": "٤٩",
  "symbol": "ج",
  "position": "tahtaha",
  "position_label": "Bawah (تحتها)",
  "makan_arab": "تَحْتَهَا",
  "al_musyar_ilaih": "اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ",
  "al_musyar_ilaih_latin": "Isim Majrur oleh Huruf Jar",
  "al_irab": "مَجْرُورٌ",
  "kategori": "Majrurat",
  "kategori_id": "majrurat",
  "kedudukan_id": "majrur_bil_harf",
  "makna_pegon_indo": "إِيڠْ",
  "makna_pegon_sunda": "kana / di",
  "contoh": "عَلَى {ج:br}أُمُورِ الدُّنْيَا",
  "is_in_palette": true,
  "palette_color": "text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30",
  "palette_label": "ج (مَجْرُور)",
  "order_index": 48
}
```

---

## 3. Langkah-Langkah Sinkronisasi Dua Tempat Penyimpanan

1. **Pembaruan Berkas JSON Lokal (`src/data/rumus-logat-unified.json`)**:
   - Menambahkan field `kedudukan_id` pada setiap entri simbol logat yang ada agar memiliki referensi resmi ke ID kedudukan Wizard I'rab.
   - Menambahkan entri dasar untuk kedudukan yang belum ada (seperti `majrur_bil_harf`, `mudhaf_ilaih`, `mustatsna`, `munada`, `taukid`, dan `fi'il mudhari'`).
   - Merapikan nomor urut (`no`, `no_arabic`, `order_index`).
2. **Penyelarasan ke Database Supabase (`rumus_logat`)**:
   - Memastikan skrip seeder (`scripts/seed-rumus-logat.js`) atau migrasi menyertakan data baru tersebut.
   - Di `/studio/rumus`, editor dapat menyunting teks makna dan contohnya kapan saja secara visual.

---

## 4. Daftar Ceklis Implementasi

### Tahap A: Penambahan Properti `kedudukan_id` pada Simbol yang Sudah Ada
- [x] **A.1.** Petakan 18 simbol logat yang sudah ada di `src/data/rumus-logat-unified.json` dengan `kedudukan_id` Wizard I'rab:
  - `rumuz-1` (م) $\rightarrow$ `kedudukan_id: 'mubtada'`
  - `rumuz-2` (خ) $\rightarrow$ `kedudukan_id: 'khabar'`
  - `rumuz-3` (ف) $\rightarrow$ `kedudukan_id: 'fail'`
  - `rumuz-4` (نف) $\rightarrow$ `kedudukan_id: 'naibul_fail'`
  - `rumuz-5` (فا) $\rightarrow$ `kedudukan_id: 'ismu_kana'`
  - `rumuz-6` (خا) $\rightarrow$ `kedudukan_id: 'khabaru_kana'`
  - `rumuz-7` (فإ) $\rightarrow$ `kedudukan_id: 'ismu_inna'`
  - `rumuz-8` (خإ) $\rightarrow$ `kedudukan_id: 'khabaru_inna'`
  - `rumuz-9` (مف) $\rightarrow$ `kedudukan_id: 'maful_bih'`
  - `rumuz-10` (مع) $\rightarrow$ `kedudukan_id: 'maful_maah'`
  - `rumuz-11` (مل) $\rightarrow$ `kedudukan_id: 'maful_liahlih'`
  - `rumuz-12` (مط) $\rightarrow$ `kedudukan_id: 'maful_muthlaq'`
  - `rumuz-13` (ظ) $\rightarrow$ `kedudukan_id: 'zharf_zaman'` & `'zharf_makan'`
  - `rumuz-15` (ن) $\rightarrow$ `kedudukan_id: 'tabi_marfu_naat'`
  - `rumuz-18` (بد) $\rightarrow$ `kedudukan_id: 'tabi_marfu_badal'`
  - `rumuz-19` (حا) $\rightarrow$ `kedudukan_id: 'hal'`
  - `rumuz-23` (ع) $\rightarrow$ `kedudukan_id: 'tabi_marfu_athaf'`
  - `rumuz-28` (تم) $\rightarrow$ `kedudukan_id: 'tamyiz'`

### Tahap B: Penambahan Data Dasar 16 Kedudukan yang Belum Tercantum
- [x] **B.1.** Tambahkan data dasar `majrur_bil_harf` (Simbol `ج`, posisi `tahtaha`).
- [x] **B.2.** Tambahkan data dasar `mudhaf_ilaih` (Simbol `مض`, posisi `tahtaha`).
- [x] **B.3.** Tambahkan data dasar `mustatsna` (Simbol `است`, posisi `fawqaha`).
- [x] **B.4.** Tambahkan data dasar `munada` (Simbol `ندا`, posisi `fawqaha`).
- [x] **B.5.** Tambahkan data dasar `tabi_marfu_taukid` (Simbol `كد`, posisi `fawqaha`).
- [x] **B.6.** Tambahkan data varian tawabi' manshub & majrur (Na'at, Athaf, Taukid, Badal) dengan opsi `show_in_table: false` agar rapi.
- [x] **B.7.** Tambahkan data dasar Fi'il Mudhari' (`mudhari_tajarrud`, `mudhari_manshub`, `mudhari_majzum`).

### Tahap C: Pembaruan Skrip Seeder Supabase & Service
- [x] **C.1.** Perbarui `scripts/seed-rumus-logat.js` agar menyertakan data baru dan membaca file unified.
- [x] **C.2.** Pastikan `kedudukan_id` dan `show_in_table` tersimpan serta didukung di `src/services/rumusLogatService.js` (dengan graceful fallback).

### Tahap D: Verifikasi & Uji di Studio Rumus Editor
- [x] **D.1.** Halaman `/studio/rumus` mendukung relasi kedudukan wizard i'rab via dropdown visual.
- [x] **D.2.** Simbol-simbol baru muncul rapi di tabel daftar rumus logat (total 64 entri).
- [x] **D.3.** Form edit modal `/studio/rumus` dapat digunakan untuk melengkapi makna Pegon Jawa, Sunda, dan contoh kalimat secara manual.
- [x] **D.4.** Jalankan verifikasi build (`npx vite build`) — sukses 100%.

