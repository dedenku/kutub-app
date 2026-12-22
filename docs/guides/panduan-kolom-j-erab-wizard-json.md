# Panduan Pengisian Kolom J (`erab_data_json`) untuk Agen AI

Dokumen ini adalah spesifikasi resmi pengisian **Kolom J (`erab_data_json`)** pada file Excel materi kitab untuk aplikasi **Sorogan / Kutub**. Data JSON pada kolom ini diproses oleh parser `parseStructuredErabFromExcel` (`src/utils/erabExcelUtils.js`) dan dirender oleh mesin nahwu (`src/lib/erab/engine.js`) menjadi redaksi i'rab Arab secara otomatis sesuai profil gaya kitab (`lengkap` Standar Madrasah, `ringkas` Standar Pesantren, `talil` Mufashshal, atau profil kustom).

---

## 1. Posisi Kolom di Excel (Sheet `Materi`)

| Kolom | Header | Keterangan |
| :---: | :--- | :--- |
| A | `Teks Arab` | Kata Arab berharakat |
| B | `Terjemahan` | Terjemah Indonesia |
| C | `Simbol Logat` | Rumus / simbol logat |
| D | `Pegon Indonesia` | Makna gandul Pegon Indonesia |
| E | `I'rab` | Redaksi i'rab teks manual (opsional; tetap disimpan terpisah) |
| F | `Opsi Tasykil` | Pilihan harakat untuk mode kuis Tasykil |
| G | `Kamus` | Catatan kamus |
| H | `Pegon Sunda` | Makna gandul Pegon Sunda |
| I | `Pegon Jawa` | Makna gandul Pegon Jawa |
| **J** | **`erab_data_json`** | **Objek JSON terstruktur untuk I'rab Wizard (1 baris valid JSON per sel)** |

> **Catatan Penting:**
> - **Kosongkan sel kolom J** untuk tanda baca, token baris (`[BR]`, `[SYAIR]`, `[/SYAIR]`), atau kata yang tidak memerlukan i'rab.
> - **Jangan menulis field `taxonomy`** — parser akan menghitungnya otomatis saat impor.
> - **Jangan menulis kalimat Arab hasil jadi** di kolom J; cukup tulis struktur JSON-nya, karena kalimat Arab i'rab akan di-generate otomatis oleh mesin aplikasi.

---

## 2. Tiga Pola JSON yang Didukung

### Pola A: Kata Tunggal Ringkas (Paling Umum)
Gunakan format ini jika kata hanya memiliki 1 unit analisis dan 1 kemungkinan i'rab (*wajh*). Parser otomatis membungkusnya ke dalam `wujuh`.

```json
{"jenis":"isim_murab","kedudukan":"fail","status":"rafa","kategori":"mufrad"}
```

### Pola B: Kata Bersegmen (`isSegmented: true`)
Gunakan format ini untuk kata gabungan dalam satu token spasi, seperti:
- *Huruf Jar + Isim Majrur* (`بِسْمِ`, `لِلَّهِ`)
- *Isim + Dhamir Muttashil* (`كِتَابُهُ`, `رَبِّهِمْ`)
- *Fi'il + Dhamir Fa'il / Maf'ul* (`ضَرَبْتُ`, `كَتَبَهُ`)
- *Huruf 'Athaf / Istifham + Kata* (`وَكَتَبَ`, `فَقَالَ`)

> **Catatan Segmen Utama:** Urutan `segments` ditulis alami dari kanan ke kiri (prefiks dulu, lalu kata pokok, lalu sufiks). Wizard & parser otomatis menentukan **segmen utama** (segmen pertama dengan `jenis` selain `harf` dan `isim_mabni`, atau segmen pertama jika semuanya `harf`/`isim_mabni`) untuk menghitung `taxonomy` dan rekomendasi simbol logat.

Struktur:
```json
{
  "isSegmented": true,
  "segments": [
    {"text": "POTONGAN_1", "pilihan": { ... }},
    {"text": "POTONGAN_2", "pilihan": { ... }}
  ]
}
```

### Pola C: Multi-Wajh (`wujuh`)
Gunakan format ini jika satu kata memiliki **lebih dari satu kemungkinan i'rab** (misalnya boleh dibaca *na'at* atau *badal*, atau dua kedudukan berbeda).
- Jika `wujuh` berisi lebih dari 1 item, parser otomatis menyetel `includeAllWujuhInIrab: true` sehingga semua wajh ditampilkan, kecuali jika Anda secara eksplisit menulis `"includeAllWujuhInIrab": false`.
- Setiap item di dalam `wujuh` boleh berupa analisis tunggal (`pilihan`) maupun analisis bersegmen (`isSegmented: true`, `segments: [...]`).
- **`label` (opsional):** Jika dikosongkan atau hanya berisi ordinal generik (`"الْوَجْهُ الْأَوَّلُ"`, `"الْوَجْهُ الثَّانِي"`), engine otomatis menomori sesuai urutan. Jika diisi label bermakna seperti `"الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)"`, engine mempertahankan keterangan `(الْبَدَلِيَّةُ)` dan merender setiap wajh pada baris terpisah (`\n`).

```json
{
  "includeAllWujuhInIrab": true,
  "wujuh": [
    {
      "catatan": "jika dibaca sifat",
      "pilihan": {"jenis":"isim_murab","kedudukan":"tabi_majrur_naat","status":"jar","kategori":"mufrad"}
    },
    {
      "catatan": "jika dibaca badal",
      "pilihan": {"jenis":"isim_murab","kedudukan":"tabi_majrur_badal","status":"jar","kategori":"mufrad"}
    }
  ]
}
```

---

## 3. Kamus ID Valid (Single Source of Truth)

Semua nilai string di bawah ini **case-sensitive** dan wajib menggunakan ID persis seperti di tabel.

### 3.1. `jenis` (Wajib ada pada setiap `pilihan`)

| ID | Keterangan | Mu'rab / Mabni | Wajib Isi |
| :--- | :--- | :--- | :--- |
| `isim_murab` | Isim Mu'rab | Mu'rab | `kedudukan`, `status`, `kategori` |
| `isim_mabni` | Isim Mabni (Dhamir, Isyarah, Maushul, dll.) | Mabni | `subJenis`, `bina`, `kedudukan`, `status` (mahall) |
| `fiil_madhi` | Fi'il Madhi | Mabni | `bina` |
| `fiil_mudhari_murab` | Fi'il Mudhari' Mu'rab | Mu'rab | `kedudukan`, `status`, `kategori` |
| `fiil_mudhari_mabni` | Fi'il Mudhari' Mabni (Nun Taukid / Niswah) | Mabni | `bina` (opsional: `status` mahall, default `rafa`) |
| `fiil_amr` | Fi'il Amr | Mabni | `bina` |
| `harf` | Huruf (Mabni tanpa mahall i'rab) | Mabni | `subJenis`, `bina` |

### 3.2. `status` (Untuk kata Mu'rab & Mahall pada Isim Mabni)

| ID | Arti | Catatan Penulisan |
| :--- | :--- | :--- |
| `rafa` | Rafa' (Marfu') | |
| `nashab` | Nashab (Manshub) | |
| `jar` | Jar / Khafadh (Majrur) | **Perhatikan: `jar` (1 huruf `r`, bukan `jarr`)** |
| `jazm` | Jazm (Majzum) | Khusus `fiil_mudhari_murab` |

### 3.3. `bina` (Untuk kata Mabni: `isim_mabni`, `fiil_madhi`, `fiil_mudhari_mabni`, `fiil_amr`, `harf`)

| ID | Arti | Berlaku untuk `jenis` |
| :--- | :--- | :--- |
| `fath` | Mabni atas Fathah | `isim_mabni`, `harf`, `fiil_madhi`, `fiil_amr`, `fiil_mudhari_mabni` (otomatis sebab *Nun Taukid*) |
| `fath_muqaddar` | Mabni atas Fathah Muqaddarah (Mu'tal Akhir) | `fiil_madhi` |
| `dhamm` | Mabni atas Dhammah | `isim_mabni`, `harf`, `fiil_madhi` |
| `kasr` | Mabni atas Kasrah | `isim_mabni`, `harf` |
| `sukun` | Mabni atas Sukun | `isim_mabni`, `harf`, `fiil_madhi`, `fiil_amr`, `fiil_mudhari_mabni` (otomatis sebab *Nun Niswah*) |
| `hadzf_harf` | Mabni atas Hadzf Harf 'Illat (Fi'il Amr Mu'tal) | `fiil_amr` |
| `hadzf_nun` | Mabni atas Hadzf Nun (Fi'il Amr Af'alul Khamsah) | `fiil_amr` |

> **Catatan `BINA_OPTIONS_BY_JENIS` & `fiil_mudhari_mabni`:**
> - Untuk `isim_mabni` dan `harf`, wizard hanya mengizinkan 4 nilai `bina`: `fath`, `dhamm`, `kasr`, `sukun` (jangan pakai `fath_muqaddar` untuk huruf/isim mabni).
> - Untuk `fiil_mudhari_mabni`, jika `sababBinaMudhari` tidak diisi, engine otomatis menurunkan `نُونِ التَّوْكِيدِ` saat `bina: "fath"` dan `نُونِ النِّسْوَةِ` saat `bina: "sukun"`. Anda tetap boleh mengisi `sababBinaMudhari` secara eksplisit jika perlu.

### 3.4. `kategori` (Khusus `isim_murab` dan `fiil_mudhari_murab`)

**Untuk `isim_murab`:**
- `mufrad` — Isim Mufrad
- `mutsanna` — Mutsanna (Dual)
- `jamak_mudzakkar_salim` — Jamak Mudzakkar Salim
- `jamak_muannats_salim` — Jamak Muannats Salim
- `jamak_taksir` — Jamak Taksir
- `asmaul_khamsah` — Asma'ul Khamsah (`أبو، أخو، حم، فو، ذو`)
- `maqshur` — Isim Maqshur (akhir alif lazimah)
- `manqush` — Isim Manqush (akhir ya lazimah)
- `ghairu_munsharif` — Isim Ghairu Munsharif (Mamnu' minash Sharf)
- `mudhaf_ya_mutakallim` — Mudhaf ke Ya' Mutakallim (`كتابي`)

**Untuk `fiil_mudhari_murab`:**
- `shahih_akhir` — Shahih Akhir
- `afalul_khamsah` — Af'alul Khamsah (`يفعلان، يفعلون، تفعلين`, dll.)
- `mutal_alif` — Mu'tal Akhir Alif (`يخشى`)
- `mutal_waw_ya` — Mu'tal Akhir Waw/Ya (`يدعو، يرمي`)

### 3.5. `subJenis` (Khusus `isim_mabni` dan `harf`)

**Untuk `isim_mabni`:**
- `dhamir_muttashil` — Dhamir Muttashil
- `dhamir_munfashil` — Dhamir Munfashil
- `ism_isyarah` — Isim Isyarah
- `ism_maushul` — Isim Maushul
- `ism_istifham` — Isim Istifham
- `ism_syarth` — Isim Syarat
- `ism_fiil` — Isim Fi'il
- `murakkab_adadi` — Bilangan 11–19
- `zharf_mabni` — Zharf Mabni (`حيث، الآن، أمس، قط`)

**Untuk `harf`:** (Perhatikan: `harf_jar` memakai 1 huruf `r`)
- `harf_jar` — Huruf Jar (`بِـ، لِـ، مِنْ، إِلَى، عَلَى، فِي`, dll.)
- `harf_athaf` — Huruf 'Athaf (`وَ، فَ، ثُمَّ، أَوْ`, dll.)
- `harf_nashb` — Huruf Nashab Mudhari' (`أَنْ، لَنْ، كَيْ، إِذَنْ`)
- `harf_jazm` — Huruf Jazm (`لَمْ، لَمَّا، لَا النَّاهِيَة`)
- `harf_taukid` — Huruf Taukid (`إِنَّ، أَنَّ، كَأَنَّ، لَكِنَّ، لَيْتَ، لَعَلَّ`)
- `harf_istifham` — Huruf Istifham (`أَ، هَلْ`)
- `harf_nida` — Huruf Nida' (`يَا، أَيَا، هَيَا`)
- `harf_nafy` — Huruf Nafi (`مَا، لَا`)
- `harf_istitsna` — Huruf Istitsna (`إِلَّا`)
- `harf_tahqiq` — Huruf Tahqiq (`قَدْ`)
- `harf_istiqbal` — Huruf Istiqbal (`سَـ، سَوْفَ`)
- `harf_jawob` — Huruf Jawab (`نَعَمْ، بَلَى، أَجَلْ`)

### 3.6. `kedudukan` (Untuk `isim_murab`, `isim_mabni`, dan `fiil_mudhari_murab`)

**Marfu'at (`status: "rafa"`):**
- `mubtada`, `khabar`, `fail`, `naibul_fail`, `ismu_kana`, `khabaru_inna`
- `tabi_marfu_naat`, `tabi_marfu_athaf`, `tabi_marfu_taukid`, `tabi_marfu_badal`

**Manshubat (`status: "nashab"`):**
- `maful_bih`, `maful_muthlaq`, `zharf_zaman`, `zharf_makan`, `hal`, `tamyiz`, `maful_liahlih`, `maful_maah`, `ismu_inna`, `khabaru_kana`, `mustatsna`, `munada`
- `tabi_manshub_naat`, `tabi_manshub_athaf`, `tabi_manshub_taukid`, `tabi_manshub_badal`

**Majrurat (`status: "jar"`):**
- `majrur_bil_harf`, `mudhaf_ilaih`
- `tabi_majrur_naat`, `tabi_majrur_athaf`, `tabi_majrur_taukid`, `tabi_majrur_badal`

**Fi'il Mudhari' Mu'rab:**
- `mudhari_tajarrud` (`status: "rafa"`)
- `mudhari_manshub` (`status: "nashab"`)
- `mudhari_majzum` (`status: "jazm"`)

> **Penting untuk `tabi_*`:** Wajib gunakan awalan status `marfu` / `manshub` / `majrur` (mis. `tabi_manshub_naat`), **bukan** `tabi_nashab_naat` atau `tabi_jar_naat`.

---

## 4. Opsi Relasi Tambahan (Opsional di dalam `pilihan`)

Tambahkan properti berikut di dalam objek `pilihan` bila relevan:

1. **Idhafah (`isMudhaf`)** — menandai bahwa kata ini sekaligus menjadi *Mudhaf*:
   ```json
   "isMudhaf": true
   ```
2. **Dhamir Mustatir (`mustatir`)** — khusus untuk *Fi'il* yang memiliki pelaku tersembunyi:
   ```json
   "mustatir": {"ada": true, "tipe": "fail", "hukum": "jawaz", "dhamir": "هُوَ"}
   ```
   - `tipe`: `"fail"` atau `"naibul_fail"`
   - `hukum`: `"jawaz"` atau `"wujub"`
   - `dhamir`: `"هُوَ"`, `"هِيَ"`, `"أَنْتَ"`, `"أَنَا"`, `"نَحْنُ"`
3. **Ta'alluq Syibhul Jumlah (`taalluq`)** — khusus untuk *jar-majrur* atau *zharf*:
   ```json
   "taalluq": {"ada": true, "tipe": "mutaalliq_bil_fiil", "targetText": "أَبْدَأُ"}
   ```
   - `tipe` valid (`TAALLUQ_TYPES`):
     - `"mutaalliq_bil_fiil"` — Muta'alliq ke Fi'il (`targetText` diisi kata fi'il target)
     - `"mutaalliq_bis_shifah"` — Muta'alliq ke Isim Musytaq / Syibhul Fi'il (`targetText` diisi kata sifat/musytaq target)
     - `"mustaqarr_khabar"` — Sebagai Khabar Syibhul Jumlah (*taqdir*: `مُسْتَقِرٌّ`)
     - `"mustaqarr_hal"` — Sebagai Hal Syibhul Jumlah (*taqdir*: `مُسْتَقِرًّا`)
     - `"mustaqarr_shifat"` — Sebagai Na'at Syibhul Jumlah (*taqdir*: `مُسْتَقِرٌّ`)
     - `"shilah_maushul"` — Sebagai Shilah Maushul
4. **Target Tabi' (`tabi`)** — opsional untuk menyebut kata yang diikuti (*matbu'*). **Hanya diproses oleh engine jika `kedudukan` berawalan `tabi_`** (`tabi_marfu_*`, `tabi_manshub_*`, `tabi_majrur_*`):
   ```json
   "tabi": {"ada": true, "tipe": "naat", "targetText": "اللَّهِ"}
   ```
   - `tipe`: `"naat"`, `"athaf"`, `"taukid"`, atau `"badal"` (selaras dengan `kedudukan`).

---

## 5. Contoh Lengkap Siap Pakai

| Kata Arab | Isi Kolom J (`erab_data_json`) |
| :--- | :--- |
| `بِسْمِ` | `{"isSegmented":true,"segments":[{"text":"بِ","pilihan":{"jenis":"harf","subJenis":"harf_jar","bina":"kasr"}},{"text":"سْمِ","pilihan":{"jenis":"isim_murab","kedudukan":"majrur_bil_harf","status":"jar","kategori":"mufrad","isMudhaf":true}}]}` |
| `اللَّهِ` | `{"jenis":"isim_murab","kedudukan":"mudhaf_ilaih","status":"jar","kategori":"mufrad"}` |
| `الرَّحْمَٰنِ` | `{"jenis":"isim_murab","kedudukan":"tabi_majrur_naat","status":"jar","kategori":"mufrad"}` |
| `كِتَابُهُ` | `{"isSegmented":true,"segments":[{"text":"كِتَابُ","pilihan":{"jenis":"isim_murab","kedudukan":"mubtada","status":"rafa","kategori":"mufrad","isMudhaf":true}},{"text":"هُ","pilihan":{"jenis":"isim_mabni","subJenis":"dhamir_muttashil","bina":"dhamm","kedudukan":"mudhaf_ilaih","status":"jar"}}]}` |
| `يَكْتُبُ` | `{"jenis":"fiil_mudhari_murab","kedudukan":"mudhari_tajarrud","status":"rafa","kategori":"shahih_akhir","mustatir":{"ada":true,"tipe":"fail","hukum":"jawaz","dhamir":"هُوَ"}}` |
| `مِنَ` | `{"jenis":"harf","subJenis":"harf_jar","bina":"fath"}` |

---

## 6. Template Prompt untuk Agen AI

Anda dapat menyalin prompt berikut saat meminta AI mengisi kolom J Excel:

> Isi kolom J (`erab_data_json`) untuk setiap kata Arab pada kolom A berdasarkan konteks kalimatnya, mengikuti spesifikasi pada `docs/guides/panduan-kolom-j-erab-wizard-json.md`.
> Aturan wajib:
> 1. Output harus berupa JSON valid **satu baris** (minified, tanpa newline/markdown) per sel.
> 2. Gunakan hanya ID valid: `status` memakai `rafa|nashab|jar|jazm` (gunakan `jar`, bukan `jarr`); `harf` memakai `harf_jar` (bukan `harf_jarr`); `tabi_*` memakai `tabi_marfu_*|tabi_manshub_*|tabi_majrur_*`; `bina` untuk `isim_mabni`/`harf` hanya `fath|dhamm|kasr|sukun`; `taalluq.tipe` memakai `mutaalliq_bil_fiil|mutaalliq_bis_shifah|mustaqarr_khabar|mustaqarr_hal|mustaqarr_shifat|shilah_maushul`.
> 3. Untuk kata gabungan (seperti *jar+majrur*, *isim+dhamir muttashil*, *fi'il+dhamir*, *huruf athaf+kata*), wajib gunakan `"isSegmented":true` dengan array `"segments"`.
> 4. Untuk kata yang memiliki lebih dari satu kemungkinan i'rab yang kuat, gunakan array `"wujuh"` dengan `"includeAllWujuhInIrab":true` (dan isi `label` bermakna bila perlu, mis. `"الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)"`).
> 5. Jangan sertakan field `taxonomy`. Kosongkan sel untuk tanda baca atau token format.
