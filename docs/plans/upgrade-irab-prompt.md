# TUGAS AGEN: Perbaikan P0 Mesin I'rab Kutub App

Dokumen ini adalah instruksi kerja. Alasan dan konteks lengkap setiap temuan ada di `Saran-Perbaikan-dan-Peningkatan-Cakupan-Irab.md` (rujukan bagian ditulis di tiap tugas). Kerjakan **hanya** tugas di dokumen ini.

## 0. Aturan kerja

1. **Tes dulu.** Untuk setiap tugas: tulis tes yang **gagal** pada kode sekarang, perbaiki, lalu pastikan tes lulus. Jangan ubah tes agar sesuai dengan kode yang salah.
2. **Jangan ubah data nahwu** di `grammaticalData.js`, `jumlahRules.js`, `wujuhPresets.js`, `defaultProfiles.js`, kecuali yang disebut eksplisit pada tugas.
3. **Perubahan kecil dan terfokus.** Satu commit per tugas, dengan pesan `fix(erab): T<n> <ringkasan>`. Jangan merapikan kode, mengganti nama, atau menata ulang berkas di luar tugas.
4. **Jangan mengubah perilaku di luar kriteria selesai.** Bila ada keraguan nahwu, hentikan tugas itu, catat di laporan akhir, dan lanjut ke tugas berikutnya.
5. **Infrastruktur tes.** Baca `package.json`. Jika sudah ada test runner, pakai itu. Jika belum, tambahkan `vitest` sebagai devDependency (lingkungan `node`; untuk tes yang memakai `localStorage`, stub sederhana atau `jsdom`). Letakkan tes di samping modul (`*.test.js`).
6. **Tes komponen React tidak wajib.** Bila logika perlu diuji, ekstrak ke fungsi murni di `src/lib/erab/` (disebut per tugas) lalu uji fungsi itu; komponen hanya memanggilnya.
7. Teks Arab dalam tes harus berharakat persis seperti ditulis di sini. Salin langsung.

## 1. Peta berkas

```
src/lib/erab/
  engine.js  profileManager.js  segmenter.js  validator.js
  rules/  defaultProfiles.js  grammaticalData.js  jumlahRules.js
          logatMapping.js  relationships.js  wujuhPresets.js
src/lib/logat/  adapter.js  index.js  positions.js
src/components/erab/
  ErabWizardForm.jsx  WujuhTabsHeader.jsx  ProfileManagerModal.jsx
  JumlahComposerSection.jsx
src/components/<folder lain>/ErabComposerModal.jsx
  (mengimpor '../erab/ErabWizardForm', jadi sejajar dengan folder erab; cari dengan grep)
```
Komponen ada di `src/components/erab/` (dari jalur impor `../../lib/erab/...`). Pastikan jalur sebenarnya dengan pencarian sebelum mengubah.

## 2. Urutan pengerjaan

`T0` → `T1` → `T2` → `T3` → `T4` → `T5` → `T6` → `T7`

Tugas T1–T3 saling bebas, tetapi kerjakan berurutan. T4 sebaiknya sebelum T5 hanya bila Anda menyentuh `ProfileManagerModal` pada keduanya.

---

## T0. Siapkan infrastruktur tes

- Pastikan `npx vitest run` (atau runner yang sudah ada) berjalan untuk modul ESM di `src/lib/erab`.
- Buat satu tes contoh yang lulus (`engine.test.js`: `resolveIrab` untuk `{jenis:'isim_murab',kedudukan:'mubtada',status:'rafa',kategori:'mufrad'}` mengandung `الضَّمَّةُ`).
- Catatan: `engine.js` memanggil `getActiveProfile()` yang memakai `localStorage`. Di Node itu melempar galat yang ditangkap (hanya `console.warn`) lalu memakai profil bawaan, jadi tes tetap jalan. Untuk tes yang menguji storage (T4), sediakan stub `localStorage`.

**Selesai bila:** runner berjalan dan tes contoh lulus.

---

## T1. `segmenter.js`: hentikan pemecahan klitik yang salah  (laporan 2.1)

**Masalah:** pada teks berharakat, `suggestSegmentation` memecah kata biasa.

**Tes yang harus GAGAL sekarang, lalu LULUS (harus mengembalikan `null`):**
`اللَّهُ`, `وَلَدٌ`, `سَمِعَ`, `كَتَبَ`, `بِنْتٌ`, `سَلَامٌ`, `وَجْهٌ`, `الْقَاضِي`, `قَاضِي`

**Tes yang HARUS TETAP LULUS (hasil sekarang, jangan berubah):**

| Kata | Hasil teks segmen |
|---|---|
| `بِالْقَلَمِ` | `بِـ` , `الْقَلَمِ` |
| `وَالشَّمْسِ` | `وَـ` , `الشَّمْسِ` |
| `ضَرَبْتُ` | `ضَرَبْ` , `تُ` |
| `كِتَابُهُ` | `كِتَابُ` , `هُ` |
| `كِتَابُكَ` | `كِتَابُ` , `كَ` |
| `مَلِكٌ`, `أَنَا` | `null` |
| `بِالْقَلَم` (tanpa harakat akhir) dan `والشمس` (gundul) | tetap terpecah seperti sekarang |

`لِلَّهِ` sekarang menjadi `لِـ` + `لَّهِ`. Itu tidak diwajibkan diperbaiki; boleh tetap.

**Petunjuk implementasi (boleh memilih cara lain asal tes lulus):**
- Prefiks `بِ/لِ/كَ/وَ/فَ/سَ` pada kata berharakat: wajibkan sisa kata berawalan `ال` (atau `لل`), kecuali `سَ` yang butuh sisa berpola fi'il mudhari' (huruf awal `يَ/تَ/نَ/أَ`).
- Suffix `هُ/كَ/ي/نَا/...`: tolak bila kata utuh adalah lafzhul jalalah (tanpa harakat `الله`), atau isim manqush (berakhir `ِي` tanpa tanda lain), atau panjang batang tanpa harakat < 3 huruf.
- Jangan menambah segmen ketiga. Itu di luar lingkup.

**Selesai bila:** semua tes di atas lulus dan tes lain di repo tidak rusak.

---

## T2. `validator.js`: kurangi false positive `detectMorphologicalHints`  (laporan 2.2)

**Tes yang harus GAGAL sekarang, lalu LULUS:**

| Kata | Hasil sekarang | Hasil yang diharapkan |
|---|---|---|
| `الْإِنْسَانِ` | `mutsanna` | bukan `mutsanna` (boleh `null`) |
| `هَذَا` | `maqshur` | `null` |
| `لَنَا` | `maqshur` | `null` |
| `أَصْوَاتٌ` | `jamak_muannats_salim` | bukan `jamak_muannats_salim` (boleh `null`) |
| `يَكْتُبُونَ` | `jamak_mudzakkar_salim` | `null` |
| `قَاضٍ` | `null` | `manqush` |

**Tes yang HARUS TETAP LULUS:**

| Kata | Hasil |
|---|---|
| `الْمُسْلِمُونَ`, `الْمُسْلِمِينَ` | `jamak_mudzakkar_salim` |
| `الطَّالِبَانِ`, `الْكِتَابَيْنِ` | `mutsanna` |
| `مُسْلِمَاتٌ` | `jamak_muannats_salim` |
| `الْفَتَى` | `maqshur` |
| `الْقَاضِي` | `manqush` |
| `كِتَابٌ`, `رَجُلٌ` | `null` |

**Petunjuk:**
- Daftar pengecualian kecil untuk akhiran `ان/ين` asli (`إِنْسَان`, `رَمَضَان`, `عُثْمَان`, `سُلْطَان`, `الْقُرْآن`, dst.). Cukup contoh yang ada di tes + beberapa tambahan umum; jangan mencoba lengkap.
- Kata berawalan `يَ/تَ/نَ/أَ` dengan akhiran `ُونَ/َانِ` diperlakukan sebagai bentuk fi'il, kembalikan `null`.
- Kata dengan harakat akhir `ـَا`/`ـَى` hanya dianggap maqshur bila bukan dhamir/isyarah umum (`هَذَا، ذَا، لَنَا، مَا، إِلَى، عَلَى، حَتَّى`...). Gunakan daftar penolakan singkat.
- `ـَاتٌ/ـَاتٍ`: jangan putuskan jamak muannats salim secara pasti untuk pola jamak taksir yang diketahui (contoh `أَصْوَات`); cukup `null` bila mencurigakan.
- Tanda tangan fungsi tidak boleh berubah (`detectMorphologicalHints(word)` mengembalikan satu objek atau `null`).

**Selesai bila:** semua tes lulus.

---

## T3. `ErabWizardForm.jsx` dan engine: tiga bug P0  (laporan 7.8 a, b, c)

Ekstrak logika ke berkas baru `src/lib/erab/wizardHelpers.js` (fungsi murni) agar bisa diuji.

### T3a. ID kedudukan tabi' salah saat status diubah

**Masalah:** `handleFieldChange('status')` membangun `tabi_${status}_${subType}` → `tabi_rafa_naat`, dll., padahal id valid adalah `tabi_marfu_naat`, `tabi_manshub_naat`, `tabi_majrur_naat`.

**Buat** `nextKedudukanOnStatusChange(kedudukan, status)` di `wizardHelpers.js`:
- Jika `kedudukan` berawalan `tabi_`: kembalikan hasil `resolveKedudukanFromGroup(<group id>, status)` dari `grammaticalData.js` (group id: `group_naat|group_athaf|group_badal|group_taukid`).
- Jika berawalan `mudhari_`: `rafa→mudhari_tajarrud`, `nashab→mudhari_manshub`, `jazm→mudhari_majzum`.
- Selain itu kembalikan `kedudukan` tanpa perubahan.

**Tes:** 
- `('tabi_marfu_naat','nashab')` → `'tabi_manshub_naat'`
- `('tabi_marfu_badal','jar')` → `'tabi_majrur_badal'`
- `('tabi_manshub_athaf','rafa')` → `'tabi_marfu_athaf'`
- `('tabi_marfu_taukid','nashab')` → `'tabi_manshub_taukid'`
- `('mudhari_tajarrud','jazm')` → `'mudhari_majzum'`
- `('mubtada','nashab')` → `'mubtada'`
- Invarian: setiap hasil untuk masukan di atas ada di `KEDUDUKAN_LIST` (cek `id`).

Pakai fungsi ini di `handleFieldChange`.

### T3b. Opsi bina' tidak memuat sukun

**Masalah:** `HARAKAT_BINA.slice(0, 4)` untuk isim mabni dan huruf membuang `sukun`. Default huruf adalah `bina:'sukun'`, jadi dropdown menampilkan nilai yang tidak ada di opsinya.

**Ubah:** tambah ekspor `BINA_OPTIONS_BY_JENIS` di `grammaticalData.js` (satu-satunya perubahan data yang diizinkan):
```js
export const BINA_OPTIONS_BY_JENIS = {
  isim_mabni: ['fath', 'dhamm', 'kasr', 'sukun'],
  harf:       ['fath', 'dhamm', 'kasr', 'sukun'],
};
```
Di `ErabWizardForm.jsx`, ganti dua pemakaian `HARAKAT_BINA.slice(0, 4)` (isim mabni dan huruf) dengan daftar dari konstanta ini (`HARAKAT_BINA.filter(b => opsi.includes(b.id))`, urutan mengikuti `HARAKAT_BINA`).

**Tes (invarian):** untuk tiap jenis di `DEFAULTS_BY_JENIS` yang punya `bina` dan terdaftar di `BINA_OPTIONS_BY_JENIS`, nilai `bina` default ada di daftar opsinya. Pindahkan `DEFAULTS_BY_JENIS` ke modul (mis. `wizardHelpers.js`) agar bisa diimpor oleh tes. Ekspor juga `getBinaOptions(jenis)`.

### T3c. Tabi' basi menimpa kedudukan lain

**Masalah:** setelah memilih kedudukan tabi' lalu kedudukan lain, `pilihan.tabi.ada` tetap `true`, sehingga `engine.js` tetap menimpa nama kedudukan.

**Ubah (dua tempat):**
1. `engine.js`, blok "Penyesuaian frasa kedudukan jika merupakan Tabi'": jalankan hanya bila `pilihan.tabi?.ada && pilihan.tabi?.targetText && kedudukan.startsWith('tabi_')`.
2. `handleFieldChange('kedudukan')`: bila nilai baru tidak berawalan `tabi_`, setel `next.tabi = { ada: false, tipe: 'naat', targetText: '' }`.

**Tes engine:**
- `resolveIrab({jenis:'isim_murab',kedudukan:'mubtada',status:'rafa',kategori:'mufrad',tabi:{ada:true,tipe:'naat',targetText:'زَيْدٌ'}},'الْعِلْمُ')` → `arabText` **tidak** mengandung `نَعْتٌ لِـ`, dan mengandung `مُبْتَدَأٌ`.
- `resolveIrab({... kedudukan:'tabi_marfu_naat', status:'rafa', tabi:{ada:true,tipe:'naat',targetText:'زَيْدٌ'}}, 'الْعَاقِلُ')` → mengandung `نَعْتٌ لِـ«زَيْدٌ»` (perilaku sekarang, harus tetap).
- Preset `istitsna_manfi_tam` dari `wujuhPresets.js`, wajah 1 (`tabi_marfu_badal`, `tabi.ada: true`, `targetText: 'أَحَدٌ'`) → mengandung `بَدَلٌ مِنْ «أَحَدٌ»`.

**Selesai T3 bila:** semua tes T3a–T3c lulus, dan di UI dropdown bina' untuk huruf menampilkan sukun sebagai terpilih saat default.

---

## T4. Profil: jangan bekukan profil sistem ke storage; perbaiki `ProfileManagerModal`  (laporan 2.4, 7.10 butir 1–3)

### T4a. `profileManager.js`

**Masalah:** `addErabProfile`/`saveErabProfiles` menyimpan seluruh daftar (termasuk profil sistem) ke `localStorage`, sehingga pembaruan template di kode tidak sampai ke pengguna lama.

**Ubah:**
- Simpan di kunci **baru** `kutub_erab_profiles_v2` objek `{ schemaVersion: 2, custom: [ ...hanya profil !isSystem ] }`.
- `getErabProfiles()` mengembalikan `[...DEFAULT_PROFILES, ...custom.map(withDefaults)]`, selalu dari kode untuk bagian sistem.
- **Migrasi:** bila kunci v2 belum ada tetapi kunci lama `kutub_erab_profiles_v1` ada, ambil dari larik lama hanya item dengan `isSystem !== true`, simpan ke v2, jangan hapus kunci lama.
- `saveErabProfiles(profiles)` tetap menerima daftar penuh (kompatibilitas), tetapi hanya menyimpan item `!isSystem`.
- `resetProfilesToDefault({ removeCustom = false } = {})`: selalu menyetel profil aktif ke `DEFAULT_PROFILES[0].id`; bila `removeCustom` true, kosongkan `custom`. Kembalikan `getErabProfiles()`.
- `ProfileManagerModal.handleResetAll` memanggil `resetProfilesToDefault({ removeCustom: true })` (perilaku UI tetap sama dengan teks konfirmasinya).
- `updateErabProfile`, `deleteErabProfile`, `getActiveProfile`, `setActiveProfileId`: tanda tangan dan perilaku tetap.

**Tes (stub `localStorage` di memori):**
1. Setelah `addErabProfile({name:'X', templates:{harf:'A'}})`, payload di kunci v2 tidak memuat profil dengan `isSystem: true`.
2. Ubah (di tes) `DEFAULT_PROFILES[0].templates.harf`; `getErabProfiles()` mengembalikan profil sistem dengan nilai baru, walau profil kustom sudah pernah dibuat.
3. Migrasi: isi kunci v1 dengan larik berisi satu profil sistem + satu kustom → `getErabProfiles()` memuat profil kustom itu, dan kunci v2 tidak memuat profil sistem.
4. `deleteErabProfile` pada profil sistem mengembalikan `false`.
5. `resetProfilesToDefault()` tanpa argumen mempertahankan profil kustom; dengan `{removeCustom:true}` menghapusnya.

### T4b. `ProfileManagerModal.jsx`

1. **Jangan menulis ke storage pada setiap ketikan.** Simpan draf template di state lokal per kunci; tulis ke storage saat `onBlur` dan lewat debounce 600 ms. Hentikan penulisan bila nilai tidak berubah.
2. **Hapus profil tidak boleh mengganti profil aktif** bila profil yang dihapus bukan yang aktif. Setelah hapus: ubah hanya `selectedProfileId` (ke profil aktif saat ini, atau profil pertama bila yang dihapus ialah aktif; `deleteErabProfile` sudah menangani pergantian aktif di storage). Panggil `onProfileChange` hanya bila profil aktif berubah.
3. Tambah prop opsional `onProfilesChanged` yang dipanggil setiap daftar profil berubah (tambah, duplikat, hapus). Di `ErabComposerModal`, teruskan `() => setProfiles(getErabProfiles())`. Pastikan dropdown "Gaya" di komposer ikut ter-refresh.

**Selesai T4 bila:** tes T4a lulus; secara manual, membuat profil kustom lalu mengubah template sistem di kode tampak di profil sistem setelah muat ulang.

---

## T5. Multi-wujuh: baris tidak boleh diratakan, label bermakna tidak boleh hilang  (laporan 7.11 butir 1–2)

**Masalah:**
1. `cleanArabicText` di `engine.js` mengganti `\s+` jadi satu spasi, jadi `formatMultiWujuhArab` yang disusun dengan `\n` menjadi satu baris.
2. Label seperti `الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)` dianggap "generik" oleh `/^الْوَجْهُ\s/`, sehingga bagian `(الْبَدَلِيَّةُ)` hilang di keluaran dan di tab.

### T5a. `cleanArabicText`
Ubah agar merapikan **per baris**: ganti `[ \t]+` jadi satu spasi, rapikan spasi sebelum tanda baca, pangkas tiap baris, pertahankan `\n`. Perilaku untuk teks satu baris harus tidak berubah.

### T5b. Pembantu label (satu sumber untuk engine dan tab)
Tambah di `engine.js` dan ekspor:
- `isGenericWajhLabel(label)`: true hanya bila label (setelah menghapus harakat dan menyamakan hamzah `أ/إ/آ→ا`) persis salah satu: kosong; `الوجه الاول|الثاني|الثالث|الرابع|الخامس`; `الوجه <angka>`; `wajah #<angka>` / `wajah utama` (tanpa tambahan apa pun).
- `getWajhDisplayLabel(label, idx)`: bila generik → `getWajhOrdinalAr(idx)`. Bila tidak generik, buang awalan ordinal bila ada (`الْوَجْهُ <ordinal>` di awal) dan kembalikan `getWajhOrdinalAr(idx)` + spasi + sisanya. Contoh: `('الْوَجْهُ الثَّانِي (الِاسْتِثْنَاءُ)', 0)` → `الْوَجْهُ الْأَوَّلُ (الِاسْتِثْنَاءُ)`. Label tanpa awalan ordinal (mis. `الْبَدَلِيَّةُ`) dikembalikan apa adanya.
- `formatMultiWujuhArab` memakai `getWajhDisplayLabel`. `WujuhTabsHeader` memakai fungsi yang sama untuk deteksi generik (untuk tampilan tab pertahankan teks "Wajah Utama"/"Wajah #n" bagi label generik, dan tampilkan hasil `getWajhDisplayLabel` bagi yang tidak).

**Tes:**
- `isGenericWajhLabel('الْوَجْهُ الْأَوَّلُ')` true; `('الْوَجْهُ الثَّانِي')` true; `('الْوَجْهُ 3')` true; `('الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)')` **false**.
- `formatMultiWujuhArab([{label:'الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)',catatan:'عَلَى لُغَةِ تَمِيمٍ',arabText:'بَدَلٌ مَرْفُوعٌ.'},{label:'الْوَجْهُ الثَّانِي (الِاسْتِثْنَاءُ)',catatan:'',arabText:'مُسْتَثْنًى مَنْصُوبٌ.'}],'زَيْدٌ')`:
  - hasil mengandung `الْبَدَلِيَّةُ` dan `الِاسْتِثْنَاءُ`;
  - hasil terdiri dari **3 baris** (judul + 2 wajah) bila dipisah `\n`.
- Tes baris tunggal: `cleanArabicText` (ekspor bila perlu) pada `'a  b ،  c .'`-sejenis Arab tetap menghasilkan satu baris rapi seperti sebelumnya.

**Selesai bila:** semua tes lulus.

---

## T6. `engine.js`: sebab bina' fi'il mudhari' mengikuti bina'  (laporan 2.5)

**Masalah:** `sababBinaMudhari` default `نُونِ النِّسْوَةِ` tanpa memperhatikan `bina`.

**Ubah:** di `resolveIrab`, jangan beri nilai default di destruktur. Setelah itu, bila `sababBinaMudhari` kosong, turunkan dari `bina`: `fath` → `نُونِ التَّوْكِيدِ`; `sukun` → `نُونِ النِّسْوَةِ`; selain itu `نُونِ النِّسْوَةِ`. Nilai yang diberikan pemanggil harus tetap dipakai.

**Tes:**
- `{jenis:'fiil_mudhari_mabni', bina:'fath', status:'rafa'}` → `arabText` mengandung `نُونِ التَّوْكِيدِ` dan tidak mengandung `نُونِ النِّسْوَةِ`.
- `{jenis:'fiil_mudhari_mabni', bina:'sukun'}` → mengandung `نُونِ النِّسْوَةِ`.
- `{jenis:'fiil_mudhari_mabni', bina:'fath', sababBinaMudhari:'XYZ'}` → mengandung `XYZ`.

---

## T7. `ErabComposerModal.jsx`: taksonomi dan simbol logat untuk kata bersegmen  (laporan 7.1a)

**Masalah:** `handleApply` memanggil `extractGrammarTaxonomy({wujuh, activeWajhIndex, pilihan, ...pilihan})`, tetapi `pilihan` adalah milik wajah, sedangkan pada wajah bersegmen pilihan sebenarnya ada di `segments[i].pilihan`. Simbol logat (`suggestedLogat`) juga dihitung dari `currentWajh.pilihan`.

**Ubah:** tambah di `wizardHelpers.js` fungsi murni `getPrimaryPilihan(wajh)`:
- Bila `wajh.isSegmented` dan `wajh.segments` berisi elemen: pilih **segmen utama** = segmen pertama yang `pilihan.jenis` bukan `harf` dan bukan `isim_mabni`; bila tidak ada, segmen pertama. Kembalikan `pilihan`-nya.
- Selain itu kembalikan `wajh.pilihan || {}`.

Pakai fungsi ini untuk: (1) `extractGrammarTaxonomy`, (2) `getLogatFromErab` (`suggestedLogat`), (3) nilai `pilihan` yang disebar ke `dataToSave`.

**Tes `getPrimaryPilihan`:**
- Wajah tak bersegmen → `wajh.pilihan`.
- Segmen `[ {harf_jar}, {isim_murab, majrur_bil_harf} ]` → pilihan isim_murab.
- Segmen `[ {fiil_madhi}, {isim_mabni dhamir fail} ]` → pilihan `fiil_madhi`.
- Segmen semuanya harf → segmen pertama.

**Selesai bila:** tes lulus; menyimpan kata bersegmen `ضَرَبْتُ` menghasilkan `taxonomy.grammar_type = 'fiil'`.

---

## 3. Di luar lingkup (JANGAN dikerjakan)

- Bagian 3 laporan (perluasan cakupan i'rab, kedudukan/atribut baru, `SUB_HARF`, mashdar mu'awwal, preset wujuh baru).
- Bagian 4 (format keluaran/profil gaya baru).
- Bagian 7.1 selain T7, 7.2–7.7, 7.9 (`JumlahComposerSection`), dan sisa 7.8 (d–m).
- Perubahan antarmuka visual, penamaan ulang, migrasi ke TypeScript, atau memindahkan berkas.
- Segmenter tiga segmen atau penambahan suffix baru.

## 4. Laporan akhir yang harus diberikan agen

Buat ringkasan berisi:
1. Daftar tugas dengan status (selesai / sebagian / dilewati) dan alasannya.
2. Berkas yang diubah/ditambah, per tugas.
3. Daftar tes yang ditambahkan dan hasil `run` lengkap.
4. Setiap keputusan yang menyimpang dari petunjuk, atau keraguan nahwu yang ditemukan.
5. Hal yang tidak bisa diverifikasi tanpa menjalankan UI di peramban.