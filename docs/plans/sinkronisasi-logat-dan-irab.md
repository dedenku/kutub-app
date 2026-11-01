# Rencana Implementasi: Sinkronisasi Simbol Logat, Tool Penyusun I'rab & Format Naskah Mentah
*Dilengkapi Dukungan Inline Markup `{simbol:posisi}kata` dan Persiapan Arsitektur Color Coding Nahwu*

Dokumen ini merinci arsitektur, alur data, spesifikasi teknis, parser sintaks naskah mentah, skema data taksonomi nahwu, serta daftar ceklis bertahap untuk menyinkronkan data **Simbol Logat Pesantren** dengan **Tool Penyusun I'rab (Erab Wizard)** di Sorogan Studio, sekaligus mendukung **Format Naskah Mentah Inline Markup** dan meletakkan fondasi fitur **Color Coding Nahwu**.

---

## 1. Prinsip Desain & Batasan Ruang Lingkup

1. **Simbol Logat Terikat pada Kedudukan Nahwu, Bukan Teks Makna**:
   - Simbol logat (`simbol_logat`, format `posisi:simbol`) murni merepresentasikan fungsi gramatikal / kedudukan sintaksis kata (seperti *Mubtada'*, *Khabar*, *Fa'il*, *Maf'ul Bih*, *Hal*, dll.).
   - Kolom makna (`terjemahan`, `pegon_id`, `pegon_su`, `pegon_jv`) tidak dimodifikasi otomatis oleh sinkronisasi ini, sehingga penerjemah memiliki kebebasan penuh dalam ragam dialek dan redaksi arti gandul.
2. **Dukungan Tiga Wujud Data (Tri-Representation Consistency)**:
   - **Wujud 1 (Teks Mentah Inline)**: Tag melekat pada teks naskah, misal `عَلَى {ج:br}أُمُورِ`.
   - **Wujud 2 (Objek Atomik Kata)**: Objek JavaScript di memori/database:
     ```javascript
     {
       berharakat: "أُمُورِ",
       gundul: "امور",
       simbol_logat: "bottom-right:ج",
       irab: "اِسْمٌ مَجْرُورٌ بِـ (عَلَى)...",
       erab_data: { kedudukan: "majrur_bil_harf", status: "jar", ... },
       grammar_type: "isim",
       irab_status: "jar",
       irab_role: "majrur_bil_harf"
     }
     ```
   - **Wujud 3 (Wizard I'rab Visual)**: Form pilihan interaktif di `ErabComposerModal.jsx`.
3. **Sinkronisasi Dua Arah Terkendali (Bidirectional with Manual Override)**:
   - **Arah 1 (I'rab Wizard $\rightarrow$ Simbol Logat & Taksonomi)**: Saat editor menyusun i'rab di wizard dan menekan *Terapkan*, simbol logat dan tag taksonomi gramatika otomatis terisi/terbarui (dapat dinonaktifkan via toggle jika ingin pertahankan logat manual).
   - **Arah 2 (Simbol Logat / Tag Mentah $\rightarrow$ I'rab Wizard)**: Jika suatu kata memiliki simbol logat (baik dari impor teks mentah `{ج:br}أُمُورِ` atau input manual), saat wizard i'rab dibuka, form wizard otomatis terisi awal (*pre-filled*) mengarah ke kedudukan yang sesuai.

---

## 2. Spesifikasi Format Naskah Mentah (*Inline Markup Syntax*)

### Format Standar: `{simbol:posisi}kata` atau `kata{simbol:posisi}`
- Pola utama: Kurung kurawal pembuka `{`, diikuti simbol Arab/Latin, titik dua `:`, kode posisi ringkas, dan kurung kurawal penutup `}` yang menempel langsung tanpa spasi pada kata Arab.
- Contoh:
  - `عَلَى {ج:br}أُمُورِ` $\rightarrow$ Kata: `أُمُورِ`, Simbol: `ج`, Posisi: `bottom-right`
  - `{م:tr}زَيْدٌ` $\rightarrow$ Kata: `زَيْدٌ`, Simbol: `م`, Posisi: `top-right`
  - `{ف:tr}قَامَ` $\rightarrow$ Kata: `قَامَ`, Simbol: `ف`, Posisi: `top-right`

### Tabel Konversi Posisi Ringkas (Shorthand $\leftrightarrow$ Canonical)
| Kode Shorthand | Nama Kanonikal | Letak Visual | Keterangan Tradisional |
| :---: | :--- | :--- | :--- |
| `tr` | `top-right` | Kanan Atas | Atas kata (فَوْقَهَا) |
| `br` | `bottom-right` | Kanan Bawah | Bawah kata (تَحْتَهَا) |
| `tl` | `top-left` | Kiri Atas | Atas kata bagian akhir |
| `bl` | `bottom-left` | Kiri Bawah | Bawah kata bagian akhir |
| `top` | `top` / `top-center` | Tengah Atas | Di atas tepat |
| `bottom` | `bottom` / `bottom-center`| Tengah Bawah | Di bawah tepat |

---

## 3. Arsitektur Alur Data Lengkap

```
        +--------------------------------------------------------+
        |             Naskah Mentah Ber-Markup                   |
        |             Contoh: عَلَى {ج:br}أُمُورِ                |
        +--------------------------------------------------------+
                                   |
                     (handleProcessRawText / Impor)
                                   v
        +--------------------------------------------------------+
        |          Parser Naskah Inline (Regex Extractor)        |
        |   - Bersihkan teks Arab: "أُمُورِ"                      |
        |   - Ekstrak simbol logat: "bottom-right:ج"             |
        +--------------------------------------------------------+
                                   |
                                   v
        +--------------------------------------------------------+
        |                  Objek Kata di Editor                  |
        |   word.berharakat  = "أُمُورِ"                         |
        |   word.simbol_logat = "bottom-right:ج"                 |
        +--------------------------------------------------------+
                     ^                           ^
                     | (Buka Wizard)             | (Terapkan I'rab)
                     v                           |
        +--------------------------------------------------------+
        |         Modul Pemetaan (logatMapping.js)               |
        |   - getSuggestionFromLogat("bottom-right:ج")          |
        |       ==> Rekomendasi: Majrur bi Harf (عَلَى)           |
        |   - getLogatFromErab(erabData)                         |
        |       ==> Hasil: { symbol: "ج", position: "br" }       |
        +--------------------------------------------------------+
                                   |
                                   v
        +--------------------------------------------------------+
        |            Serializer / Export Naskah                  |
        |   Format ulang menjadi: عَلَى {ج:br}أُمُورِ             |
        +--------------------------------------------------------+
```

---

## 4. Spesifikasi Pemetaan Kedudukan Nahwu $\leftrightarrow$ Simbol Logat & Warna

| ID Kedudukan (`irab_role`) | Nama Kedudukan | Simbol | Posisi | Shorthand | Status (`irab_status`) | Tema Warna Nahwu |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `mubtada` | Mubtada' | `م` | `top-right` | `{م:tr}` | `rafa` | **Sky Blue** (`text-sky-600 bg-sky-500/10`) |
| `khabar` | Khabar | `خ` | `top-right` | `{خ:tr}` | `rafa` | **Blue Indigo** (`text-blue-600 bg-blue-500/10`) |
| `fail` | Fa'il | `ف` | `top-right` | `{ف:tr}` | `rafa` | **Cyan** (`text-cyan-600 bg-cyan-500/10`) |
| `naibul_fail` | Na'ibul Fa'il | `نف` | `top-right` | `{نف:tr}` | `rafa` | **Teal** (`text-teal-600 bg-teal-500/10`) |
| `ismu_kana` | Isim Kana | `اسم ك` | `top-right` | `{اسم ك:tr}` | `rafa` | **Light Sky** (`text-sky-500 bg-sky-500/5`) |
| `khabar_inna` | Khabar Inna | `خ ان` | `top-right` | `{خ ان:tr}` | `rafa` | **Indigo** (`text-indigo-600 bg-indigo-500/10`) |
| `maful_bih` | Maf'ul Bih | `مف` | `bottom-right` | `{مف:br}` | `nashab` | **Amber** (`text-amber-600 bg-amber-500/10`) |
| `maful_muthlaq` | Maf'ul Muthlaq | `مص` | `top-right` | `{مص:tr}` | `nashab` | **Orange** (`text-orange-600 bg-orange-500/10`) |
| `maful_fih_zhaman` | Zharf Zaman | `زم` | `bottom-right` | `{زم:br}` | `nashab` | **Yellow** (`text-yellow-600 bg-yellow-500/10`) |
| `maful_fih_makan` | Zharf Makan | `مك` | `bottom-right` | `{مك:br}` | `nashab` | **Lime** (`text-lime-600 bg-lime-500/10`) |
| `hal` | Hal | `ح` | `bottom-right` | `{ح:br}` | `nashab` | **Gold** (`text-amber-500 bg-amber-500/5`) |
| `tamyiz` | Tamyiz | `تم` | `top-right` | `{تم:tr}` | `nashab` | **Orange-Red** (`text-orange-500 bg-orange-500/5`) |
| `ismu_inna` | Isim Inna | `اسم ان` | `bottom-right` | `{اسم ان:br}` | `nashab` | **Warm Amber** (`text-amber-700 bg-amber-500/15`) |
| `khabar_kana` | Khabar Kana | `خ ك` | `bottom-right` | `{خ ك:br}` | `nashab` | **Burnt Orange** (`text-orange-700 bg-orange-500/15`) |
| `mudhaf_ilaih` | Mudhaf Ilaih | `مض` | `bottom-right` | `{مض:br}` | `jar` | **Emerald** (`text-emerald-600 bg-emerald-500/10`) |
| `majrur_bil_harf` | Majrur Huruf Jar | `ج` / `مت` | `bottom-right` | `{ج:br}` | `jar` | **Green** (`text-green-600 bg-green-500/10`) |
| `naat` | Na'at / Sifat | `ص` | `top-right` | `{ص:tr}` | *Tawabi'* | **Purple / Violet** (`text-purple-600 bg-purple-500/10`) |
| `athaf` | Ma'thuf | `ع` | `top-right` | `{ع:tr}` | *Tawabi'* | **Fuchsia** (`text-fuchsia-600 bg-fuchsia-500/10`) |
| `taukid` | Taukid | `كد` | `top-right` | `{كد:tr}` | *Tawabi'* | **Pink** (`text-pink-600 bg-pink-500/10`) |
| `badal` | Badal | `بد` | `top-right` | `{بد:tr}` | *Tawabi'* | **Rose** (`text-rose-600 bg-rose-500/10`) |

---

## 5. Daftar Ceklis Implementasi Bertahap

### Tahap 1: Parser & Serializer Naskah Mentah Inline
- [ ] **1.1.** Buat fungsi helper `parseInlineLogatToken(rawWordString)` di `src/utils/studioUtils.js`:
  - Mendeteksi regex: `/^\{([^}:]+):([^}]+)\}(.+)$/` dan `/^(.+)\{([^}:]+):([^}]+)\}$/`
  - Mendukung fallback kurung siku: `/^\[([^\]:]+):([^\]]+)\](.+)$/`
  - Menghasilkan: `{ cleanArabic: string, symbol: string, position: string }`
- [ ] **1.2.** Buat fungsi serializer `formatInlineLogatToken(word)`:
  - Mengubah objek kata kembali menjadi teks ber-tag: misal `{ج:br}أُمُورِ`
- [ ] **1.3.** Perbarui fungsi `handleProcessRawText` di `src/pages/studio/StudioEditor.jsx`:
  - Saat mengonversi teks Arab mentah, jalankan parser inline agar tag `{simbol:posisi}` otomatis masuk ke `simbol_logat` dan teks Arab bersih dari kurung kurawal.

### Tahap 2: Penyempurnaan Mesin Pemetaan & Taksonomi (`logatMapping.js`)
- [ ] **2.1.** Perbarui `src/lib/erab/rules/logatMapping.js` agar mendukung pembacaan shorthand (`br` $\rightarrow$ `bottom-right`, `tr` $\rightarrow$ `top-right`).
- [ ] **2.2.** Tambahkan dictionary `ERAB_TO_LOGAT_MAP` untuk memetakan `kedudukanId` ke `{ symbol, position, shorthand }`.
- [ ] **2.3.** Tambahkan fungsi `extractGrammarTaxonomy(erabData)` yang mengembalikan `{ grammar_type, irab_status, irab_role }`.
- [ ] **2.4.** Tambahkan fungsi `getLogatFromErab(erabData)`.

### Tahap 3: Integrasi Dialog Wizard I'rab (`ErabComposerModal.jsx`)
- [ ] **3.1.** Tambahkan state `autoApplyLogat` (boolean, default: `true`).
- [ ] **3.2.** Hitung simbol logat kandidat secara reaktif dari pilihan kedudukan aktif.
- [ ] **3.3.** Tampilkan badge pratinjau simbol terdeteksi (lengkap dengan format internal `{simbol:posisi}`) dan checkbox toggle di footer modal.
- [ ] **3.4.** Perbarui `handleApply()` untuk mengirimkan `appliedLogat` dan objek `taxonomy`.

### Tahap 4: Integrasi Penanganan di Komponen Editor (`WordInspector.jsx` & `ZenWordDock.jsx`)
- [ ] **4.1.** Perbarui callback `onApply` di `WordInspector.jsx` untuk menyimpan `irab`, `erab_data`, `simbol_logat`, dan properti taksonomi.
- [ ] **4.2.** Terapkan hal serupa di `ZenWordDock.jsx`.
- [ ] **4.3.** Pastikan simbol logat manual tidak terhapus jika wizard i'rab tidak memiliki padanan logat.

### Tahap 5: Pengujian, Validasi & QA
- [ ] **5.1.** Uji coba Impor Naskah Mentah:
  - Masukkan teks mentah `عَلَى {ج:br}أُمُورِ` $\rightarrow$ pastikan kata `أُمُورِ` otomatis memiliki `simbol_logat: "bottom-right:ج"`.
- [ ] **5.2.** Uji coba Wizard I'rab pada kata hasil impor tersebut:
  - Buka Wizard I'rab pada kata `أُمُورِ` $\rightarrow$ pastikan wizard langsung merekomendasikan *Majrur bi Harf*.
- [ ] **5.3.** Uji coba arah sebaliknya (Wizard I'rab $\rightarrow$ Simbol Logat):
  - Buat kata baru tanpa logat $\rightarrow$ set I'rab menjadi *Fa'il* $\rightarrow$ pastikan `simbol_logat` otomatis terisi `{ف:tr}` / `top-right:ف`.
- [ ] **5.4.** Jalankan verifikasi build produksi (`npx vite build`).
