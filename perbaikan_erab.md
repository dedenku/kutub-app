# Review Tool I'rab (Kutub App)

Review atas: `engine.js`, `grammaticalData.js`, `jumlahRules.js`, `relationships.js`, `wujuhPresets.js`, `defaultProfiles.js`, `profileManager.js`, `segmenter.js`, `logatMapping.js`, `ErabWizardForm`, `ErabComposerModal`, `ErabPage`, `JumlahComposerSection`, `WujuhTabsHeader`, `ProfileManagerModal`, serta titik integrasinya di `WordInspector` dan `StudioEditor`.

---

## 1. Penilaian umum

### Yang sudah bagus
- **Pemisahan lapisan sudah benar arahnya**: data kaidah (`grammaticalData`), mesin (`engine`), profil gaya (template), dan UI terpisah. Menambah kedudukan baru cukup menambah data.
- **Profil gaya berbasis template** (Madrasah / Pesantren / Mufashshal) yang bisa diedit user adalah ide yang sangat tepat untuk domain ini, karena redaksi i'rab memang beda antar kitab.
- **Jejak kaidah ("Kenapa begini?")** punya nilai pedagogis tinggi dan jarang ada di tool serupa.
- **Matriks tanda i'rab** (`TANDA_IRAB_MATRIX`) sudah memuat kasus-kasus sulit: maqshur, manqush, mudhaf ke ya' mutakallim, af'alul khamsah, mu'tal akhir.
- **Fitur sudah berlapis**: klitik, wujuh, jumlah, ta'alluq, tabi', dan integrasi logat → saran i'rab.
- **Dua mode kerja** (mandiri dan kalimat) cocok untuk dua jenis pengguna: pembelajar dan penyusun kitab.

### Tiga masalah terbesar
1. **Ada beberapa crash/ReferenceError yang akan langsung terlihat** (bagian 2). Salah satunya membuat `ErabComposerModal` crash saat pertama dibuka.
2. **Relasi antarkata disimpan sebagai teks** (`targetText`), bukan referensi ke kata. Ini membatasi seluruh fitur relasi (ta'alluq, tabi', idhafah, jumlah) dan akan rapuh begitu naskah diedit.
3. **Model "satu kata = satu kategori bentuk"** terlalu sempit untuk nahwu yang sebenarnya (mutsanna yang mudhaf, jamak mudzakkar salim yang mudhaf, mamnu' min ash-sharf, dst.), dan tidak ada konsep *lafzhan vs mahallan*.

---

## 2. Bug yang harus diperbaiki dulu

### P0: crash / error runtime

| # | Lokasi | Masalah | Perbaikan |
|---|---|---|---|
| 1 | `ErabComposerModal.jsx` | `if (!isOpen) return null;` berada **sebelum** `React.useMemo(... combinedTargetWords ...)`. Modal selalu ter-mount di `WordInspector`, jadi jumlah hook berubah saat dibuka → React melempar *"Rendered more hooks than during the previous render"*. | Pindahkan `useMemo` ke atas, sebelum early return. |
| 2 | `ErabComposerModal.jsx` | Panel jejak memakai `result.jejak`, padahal variabelnya `activeResult`. `result` tidak ada. Error saat klik "Kenapa begini?". | Ganti ke `activeResult.jejak`. |
| 3 | `ErabPage.jsx` | Tombol ✕ pada input kata mandiri memanggil `setIsSegmented(false)`. State itu tidak ada (`isSegmented` hanya nilai turunan). | Ganti dengan `handleCancelSegmentation()`. |
| 4 | `engine.js` | `fillTemplate(...)` dipanggil di semua cabang, tetapi **tidak didefinisikan atau diimpor** di file yang dikirim. | Pastikan ada helper-nya (lihat bagian 4.4), atau semua i'rab gagal. |
| 5 | `StudioEditor.jsx` | `Loader2` dipakai di modal "belum disimpan" tapi tidak diimpor dari `lucide-react`. | Tambahkan ke import. |

> **Saran:** pasang ESLint (`eslint-plugin-react-hooks` + aturan `no-undef`). Kelima bug di atas akan tertangkap otomatis sebelum dijalankan.

### P1: logika salah, hasil i'rab keliru

| # | Lokasi | Masalah | Dampak |
|---|---|---|---|
| 6 | `ErabWizardForm` (kasus *fi'il mudhari' mabni*) | Dua `handleFieldChange` berurutan (`bina` lalu `sababBinaMudhari`) sama-sama menyalin `pilihan` lama, sehingga panggilan kedua menimpa yang pertama. | Pilihan "mabni sukun (nun niswah)" tidak pernah tersimpan; keluaran tetap fathah. |
| 7 | `ErabWizardForm` | Ganti `jenis` tidak mereset field turunan. Contoh: dari fi'il mudhari' (kategori `shahih_akhir`, status `jazm`) kembali ke isim → `shahih_akhir_jar` tidak ada di matriks, jatuh ke fallback. | Tanda i'rab salah tanpa peringatan. |
| 8 | `ErabWizardForm` | Status (rafa'/nashab/jar) bisa dipilih bebas, terlepas dari kedudukan. Fa'il + nashab dibolehkan tanpa peringatan. | Kombinasi mustahil secara nahwu bisa disimpan. |
| 9 | `ErabWizardForm` | Checkbox **Mudhaf** muncul dua kali untuk isim mu'rab (di dalam kasus A dan di blok generik di bawah). | UI duplikat dan membingungkan. |
| 10 | `defaultProfiles.js` profil **ringkas** | `بِـ{tanda_bi_ar}` padahal `tanda_bi_ar` sudah berawalan `بِـ` → hasil `بِـبِـ…`. Selain itu `getBiTandaAr` hanya membuang "ال" lalu menempel `بِـ`, jadi hasilnya `بِـضَّمَّةُ` (seharusnya `بِالضَّمَّةِ`). Harakat akhirnya juga masih bentuk marfu' (ـُ), bukan majrur (ـِ). | Profil Pesantren menghasilkan teks rusak. |
| 11 | `defaultProfiles.js` profil **ringkas** (muqaddarah) | Template menambah `الْمُقَدَّرَةِ`, padahal `tandaAr` untuk kasus muqaddarah sudah memuat "الْمُقَدَّرَةُ". | Kata "المقدرة" tercetak dua kali. |
| 12 | `engine.js` fi'il madhi, `bina: 'hadzf_harf'` | Menghasilkan "مبني على **حذف حرف العلة** لا محل له من الإعراب مقدرة". Yang benar untuk *دَعَا/سَعَى*: "مبني على **الفتح المقدر** على الألف منع من ظهوره التعذر". | Redaksi keliru. Fi'il madhi tidak mabni atas hadzf harf 'illat; itu cirinya fi'il amr/majzum. |
| 13 | `grammaticalData.js` `CONTOH_KALIMAT_LATIHAN` | Contoh harf memakai key `subHarf`, sedangkan engine dan wizard membaca `subJenis`. Semua contoh harf jatuh ke `SUB_HARF[0]` (harf jar), termasuk *إِنِّي*. | Contoh latihan menampilkan i'rab salah. |
| 14 | `grammaticalData.js` contoh *قَالَ إِنِّي…* | `kedudukan: 'khabar_inna'`, tetapi id di daftar adalah `khabaru_inna`. `find()` gagal dan jatuh ke `KEDUDUKAN_LIST[0]` (mubtada'). Selain itu *إِنِّي* adalah `إنّ + ي` dan seharusnya disegmentasi. | *عَبْدُ* di-i'rab sebagai mubtada'. |
| 15 | `wujuhPresets.js` preset `harf_jar_zaid` | Wajah ke-2 ("marfu' mahallan") dimodelkan sebagai `isim_mabni / dhamir_muttashil / mabni kasr`, sehingga keluaran: "ضمير متصل مبني على الكسر في محل رفع فاعل" untuk kata *أَحَدٍ* yang sebenarnya mu'rab. | Redaksi salah. Butuh konsep lafzhan/mahallan (bagian 3.3). |
| 16 | `WujuhTabsHeader` / `ErabComposerModal` | Label wajah (`الْوَجْهُ الْأَوَّلُ`) disimpan di data. Setelah "Jadikan Wajah Utama" atau hapus wajah, urutan berubah tapi label tidak, dan `formatMultiWujuhArab` mencetak label lama. Wajah ke-3 dst. memakai angka Latin (`الْوَجْهُ 3`). | Output multi-wajah bisa berlabel salah urutan. |
| 17 | `logatMapping.js` | Pemetaan tidak sadar posisi. `bottom:M` (muta'alliq) dan `top-right:M` (maf'ul muthlaq) sama-sama dipetakan ke maf'ul muthlaq. Parsing memakai regex yang juga menangkap kata "top", "right". Hanya simbol pertama yang dipakai. | Saran i'rab otomatis keliru. |
| 18 | `segmenter.js` | Prefiks `ال` dipetakan sebagai `harf_tahqiq` dan dipecah. Hampir semua kata ber-"ال" memicu banner "Terdeteksi Klitik". Pencocokan memakai teks **tanpa harakat**, sehingga *وَلَدَانِ*, *فَهْمٌ*, dst. ikut terdeteksi. Sufiks `تِ` mencocokkan *بَيْتِ*, `ي` mencocokkan *نَبِيّ*, dst. | Banyak false positive. Lihat bagian 5. |
| 19 | `ProfileManagerModal` | Profil sistem (`isSystem`) bisa diedit langsung (tidak ada pengecekan). `profiles` dan `selectedProfileId` hanya diinisialisasi sekali saat mount (modal selalu ter-mount), jadi tampilannya basi setelah user mengganti profil lewat dropdown header. | Perilaku tidak konsisten. |
| 20 | `ErabPage` | `handleUpdateSentence` men-tokenisasi ulang dan **menghapus semua i'rab** setiap kali satu huruf di textarea berubah. `handleSelectToken` juga membuang edit yang belum diklik "Simpan". | User kehilangan pekerjaan secara diam-diam. |
| 21 | `grammaticalData.js` | Typo `جَمْعُ تَاكْسِيرٍ` → `جَمْعُ تَكْسِيرٍ`. | Typo tampil di UI. |

### Temuan di luar tool i'rab (terlihat saat membaca `WordInspector`)
- Tombol **"+ Kanan"** memanggil `onAddWord(pIndex, wIndex)` dengan posisi bawaan `'after'`. Di RTL, "after" itu berada di **kiri**, jadi labelnya terbalik.
- Tombol **"+ Kiri"** memanggil `onAddWord(pIndex, wIndex + 1)`, sehingga menyisip **dua** kata ke kiri, atau ke akhir paragraf jika sudah di ujung.
- Setiap ketikan memanggil `pushSnapshot` yang melakukan `JSON.parse(JSON.stringify(...))` seluruh bab, dan membanjiri undo stack (maks 40) dengan satu huruf per entri. Gunakan *coalescing* (gabung perubahan field yang sama dalam ±800 ms) dan `immer`/structural sharing.
- `onUpdateWord('pegon_id', …)` lalu `onUpdateWord('pegon', …)` menghasilkan dua entri undo untuk satu aksi.

---

## 3. Arsitektur dan model data

### 3.1 Beri ID stabil pada kata, dan simpan relasi sebagai referensi
Sekarang ta'alluq/tabi' disimpan sebagai `targetText: 'أَحَدٌ'`. Akibatnya:
- Kata yang sama muncul dua kali (mis. dua *في*) menjadi ambigu.
- Teks kata diedit, atau kata disisip/dihapus → relasi basi diam-diam.
- Tidak bisa menurunkan relasi timbal balik (mudhaf ↔ mudhaf ilaih, matbu' ↔ tabi'), dan tidak bisa divalidasi.
- `surroundingWords` hanya mengambil ±6 kata dalam paragraf yang sama. Fi'il tujuan ta'alluq sering lebih jauh.

**Saran:** setiap kata punya `id` (uuid/nanoid) di `textData`; relasi memakai `refId`; teks hanya dirender dari kata yang dirujuk.

```js
// Per kata, tersimpan di word.erab_data (schema v2)
{
  version: 2,
  wujuh: [{
    id: 'wj_1',
    judul: 'البدلية',           // ordinal ("الأول") diturunkan dari indeks saat render
    catatan: '',
    analisis: {
      jenis: 'isim_murab',
      sifat: { bentuk: 'mufrad', akhir: 'shahih', sharaf: 'munsharif', keYaMutakallim: false },
      lafzhi:  { kedudukan: 'majrur_bil_harf', status: 'jar' },   // wajib
      mahalli: { kedudukan: 'fail',            status: 'rafa' },  // opsional (lafzhan vs mahallan)
      amil:    { refId: 'w_42', teks: 'مِنْ' },                    // opsional
      peran: [                                                    // peran ganda, lihat 3.3
        { relasi: 'simultan', kedudukan: 'mudhaf', refId: 'w_44' }
      ]
    },
    segmen: []                                                    // klitik, tiap segmen punya `analisis`
  }],
  primaryWajhId: 'wj_1'
}
```

Tambahkan fungsi `migrateErabData(raw)` yang membaca bentuk lama (pilihan datar + `wujuh`) dan mengembalikan v2. Sekarang `ErabComposerModal.handleApply` menyimpan `...pilihan` (datar) **dan** `wujuh` sekaligus. Dua sumber kebenaran yang akan tidak sinkron setelah "Jadikan Wajah Utama".

### 3.2 Jadikan frasa/jumlah sebagai node, bukan kata
Ta'alluq sekarang menempel pada kata majrur (`وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ…` ditambahkan di akhir i'rab kata). Dalam i'rab baku yang dijelaskan adalah **pasangan** jar-majrur ("جار ومجرور متعلقان بـ…"), lalu kedudukan frasa itu. Jika kedua kata mengaktifkan ta'alluq, teksnya muncul dua kali.

Demikian juga `JumlahComposerSection` memakai rentang indeks token (`startTokenIdx/endTokenIdx`) yang rusak saat kata disisip, dan tidak bisa bersarang (jumlah di dalam jumlah, misalnya khabar *inna* di dalam *maqul al-qaul*).

```js
// Anotasi tingkat bab, disimpan di lesson, bukan di kata
irab_frasa: [
  { id: 'ph_1', jenis: 'jar_majrur', anggota: ['w_3', 'w_4'],
    kedudukan: { kategori: 'muta_alliq', refId: 'w_2' } },
  { id: 'ph_2', jenis: 'jumlah_ismiyyah', dari: 'w_5', sampai: 'w_9', induk: 'ph_3',
    kedudukan: { id: 'khabar_inna', mahall: true } }
]
```
`dari/sampai` memakai id kata, `induk` memungkinkan pohon. Generator berjalan rekursif: anak dulu, lalu induk.

### 3.3 Dukung konsep *lafzhan / mahallan* dan peran ganda secara eksplisit
Ini kebutuhan inti yang kita bahas di awal (satu kata, dua lapis kedudukan). Saat ini wujuh hanya bisa menjadi *alternatif*, bukan *keterangan ganda yang benar sekaligus*. Tambahkan dua mekanisme terpisah:

- `mahalli` (lihat skema 3.1) untuk "مجرور لفظًا مرفوع محلًّا" (huruf jar zaidah, *لا النافية للجنس*, dll.), sehingga preset #15 tidak perlu trik `isim_mabni`.
- `peran[]` dengan `relasi: 'simultan'` untuk kasus seperti mubtada' sekaligus mudhaf. Generator menulis "…، وهو مضاف".

Saat ini "mudhaf" adalah checkbox boolean `isMudhaf` tanpa tahu mudhaf kepada siapa. Ubah jadi `peran` dengan `refId` ke mudhaf ilaih, agar *مضاف إليه* pada kata berikutnya bisa dibuat otomatis dan divalidasi.

### 3.4 Sifat kata harus berupa sumbu ortogonal, bukan satu `kategori`
`KATEGORI_BENTUK` memaksa satu pilihan: mufrad **atau** mutsanna **atau** maqshur **atau** mamnu' min ash-sharf. Padahal sifat-sifat itu independen, dan keluaran bergantung pada kombinasinya:

| Sumbu | Nilai |
|---|---|
| `bentuk` | mufrad, mutsanna, jamak mudzakkar salim, jamak muannats salim, jamak taksir, asma'ul khamsah |
| `akhir` | shahih, maqshur, manqush, mamdud |
| `sharaf` | munsharif, ghairu munsharif |
| `idhafah` | tanpa, mudhaf ke isim, mudhaf ke ya' mutakallim |
| `makrifat` | nakirah, ma'rifah (ال) |

Contoh yang sekarang tidak bisa diekspresikan: *مُسْلِمُو* (jamak mudzakkar salim **mudhaf**: nun gugur), *الطَّالِبَا* (mutsanna mudhaf), *أَبُو* tanpa idhafah (bukan asma'ul khamsah), *قَاضِيَّ* (manqush mudhaf ke ya').

Tanda i'rab diturunkan oleh fungsi murni, bukan dicari di tabel 50 baris:

```js
export function deriveTanda({ bentuk, akhir, sharaf, idhafah, status }) {
  if (idhafah === 'ya_mutakallim')           return muqaddar('isytighal', status);
  if (akhir === 'maqshur')                   return muqaddar('taadzdzur', status);
  if (akhir === 'manqush' && status !== 'nashab') return muqaddar('tsiql', status);
  if (bentuk === 'mutsanna')                 return niyabah(status === 'rafa' ? 'alif' : 'ya', status);
  if (bentuk === 'jamak_mudzakkar_salim')    return niyabah(status === 'rafa' ? 'waw' : 'ya', status);
  if (bentuk === 'jamak_muannats_salim' && status === 'nashab') return niyabah('kasrah', status);
  if (sharaf === 'ghairu_munsharif' && status === 'jar' && !idhafah && !ma'rifah) return niyabah('fathah', status);
  return asli(status);
}
```
Hasilnya: tabel data lebih kecil, kombinasi baru otomatis tertangani, dan aturan "ghairu munsharif tetap kasrah jika mudhaf atau ber-ال" bisa dimasukkan. Wizard juga hanya menampilkan sumbu yang relevan dengan `bentuk` yang dipilih.

### 3.5 Pisahkan `analisis` dari `penyajian`
`resolveIrab` sekarang melakukan tiga hal sekaligus dalam satu if/else raksasa: menentukan kebenaran gramatikal, menyusun teks Arab, dan menyusun teks Indonesia plus jejak. Pecah jadi pipeline:

```
pilihan ──► analyze(pilihan, kata)  ──► Analisis (data murni: jenis, status, tanda{ashli|niyabah|muqaddar, pengganti, sebab}, mahall, relasi, alasan[])
Analisis ──► renderArab(analisis, profil)
          ├─► renderIndo(analisis)
          └─► renderJejak(analisis)
```
Manfaat:
- `analyze` bisa diuji unit dengan *golden test* tanpa menyentuh template.
- Profil bisa mengubah redaksi tanpa menyentuh logika.
- Mudah menambah bahasa penjelas lain (Inggris, Jawa, dst.).
- `getActiveProfile()` yang kini dipanggil di dalam engine (membaca `localStorage`) cukup diinjeksi lewat argumen. Engine jadi murni.

### 3.6 Satu sumber kebenaran untuk redaksi
- `relationships.js` punya `templateAr` / `prefixAr` untuk `TAALLUQ_TYPES` / `TABI_TYPES`, tetapi `engine.js` menulis ulang string yang sama secara manual di if/else. Salah satunya tidak terpakai dan akan menyimpang.
- Redaksi ta'alluq, tabi', idhafah, dan jumlah **di-hardcode** di engine/jumlahRules, jadi **profil gaya tidak mengendalikannya**. Template profil hanya mencakup 11 jenis dasar. Masukkan semuanya ke `templates` profil (`taalluq.*`, `tabi.*`, `idhafah`, `jumlah.*`, `wujuh.intro/line`).
- Template jumlah rusak secara gramatikal pada beberapa entri, karena `{jenis_ar}` berbentuk marfu' dan sebagian berbentuk genitif: `وَجُمْلَةُ {jenis_ar} «…» صِلَةُ الْمَوْصُولِ` → "وجملةُ الفعليةُ …", dan untuk syibh jumlah menjadi "والجملة شبهِ الجملة". Pakai pola `وَجُمْلَةُ «{teks}» صِلَةُ الْمَوْصُولِ…`, dan jenis jumlah sebagai keterangan terpisah.

### 3.7 Kurangi duplikasi kode (±300 baris kembar)
`ErabPage` dan `ErabComposerModal` mengimplementasikan ulang state wujuh + segmen + handler yang hampir identik. Ekstrak:

- `useErabComposer(initialState)` memakai `useReducer`, dengan aksi `ADD_WAJH`, `REMOVE_WAJH`, `SET_PRIMARY`, `PATCH_ACTIVE`, `SEGMENT_*`, dst. Satu helper `updateActive(fn)` menggantikan belasan blok `setWujuh(prev => { const next=[...prev]; ... })`.
- `<ErabComposerPanel />` berisi wizard + wujuh + segmen + hasil. `ErabPage` dan modal hanya membungkusnya.

### 3.8 Profil gaya: migrasi dan penyimpanan
- `getErabProfiles()` mengembalikan data `localStorage` apa adanya. Jika Anda menambah kunci template baru di `DEFAULT_PROFILES`, profil lama tidak punya kunci itu dan engine diam-diam memakai string fallback. Gabungkan saat load:

```js
const withDefaults = (p) => {
  const base = DEFAULT_PROFILES.find(d => d.id === (p.basedOn || p.id)) || DEFAULT_PROFILES[0];
  return { ...p, templates: { ...base.templates, ...p.templates } };
};
```
- Tambahkan `basedOn` dan `version` pada profil kustom.
- Profil sistem dibuat **read-only**. Tombol "Duplikat untuk diedit" menggantikan edit langsung.
- Simpan profil di akun (Supabase) bukan hanya `localStorage`, karena aplikasi Anda sudah punya backend. Profil hilang saat ganti perangkat atau bersihkan cache.
- `getActiveProfile()` memanggil `localStorage.getItem` tanpa `try/catch` (berbeda dari fungsi lain di file yang sama).

---

## 4. Ketepatan konten nahwu

### 4.1 Hal paling krusial yang belum ada: **fa'il dhamir mustatir**
Hampir setiap i'rab fi'il dalam kitab diakhiri "…وَفَاعِلُهُ ضَمِيرٌ مُسْتَتِرٌ تَقْدِيرُهُ هُوَ". Tool belum punya cara menyatakannya. Tambahkan pada kata fi'il opsi:
- fa'il tersembunyi: `هو / هي / أنت / أنا / نحن`
- fa'il = kata lain dalam kalimat (`refId`)
- na'ibul fa'il tersembunyi (untuk fi'il majhul)

Ini juga mengubah *isim kana*, *khabar* tersembunyi, dan sebagainya. Dengan pola yang sama, "mubtada' mahdzuf" untuk preset *نِعْمَ الرَّجُلُ زَيْدٌ* menjadi data, bukan hanya catatan teks.

### 4.2 Amil
Kolom `sababMudhari` ada di `ErabWizardForm` (didestruktur) tetapi **tidak ada inputnya**. Padahal i'rab fi'il mudhari' manshub/majzum lazimnya menyebut amil: "مَنْصُوبٌ بِلَنْ". Hal serupa untuk isim: "مَنْصُوبٌ بِإِنَّ", "مَجْرُورٌ بِمِنْ". Tambahkan `amil: { refId }` (pilih dari kata lain, dengan chip seperti *matbu'*), dan token `{amil_ar}` di template. Ini sekaligus jadi cara validasi: status nashab/jazm pada mudhari' wajib punya amil.

### 4.3 Perbaikan kecil pada data
- **Bina fi'il madhi**: pisahkan opsi menjadi `fathah zhahirah`, `fathah muqaddarah (ta'adzdzur)`, `dhammah`, `sukun`. Hapus `hadzf_harf` dari fi'il madhi (butir 12).
- **Aturan kondisi** yang sebaiknya jadi validasi/peringatan: asma'ul khamsah hanya berlaku bila mudhaf (bukan ke ya' mutakallim); ghairu munsharif tidak berlaku bila mudhaf/ber-ال; mutsanna/jamak mudzakkar salim kehilangan nun saat mudhaf.
- **Kedudukan yang masih kosong** (sering muncul di teks kitab): khabar muqaddam / mubtada' muakhkhar, ism la nafiyah, munada (mufrad ma'rifah mabni dhammah fi mahall nashab), maf'ul ma'ah, ism/khabar kana dengan taqdir, mustatsna dengan beragam kasus, badal dengan jenis (kull/ba'dh/isytimal), taukid lafzhi/ma'nawi.
- **Jumlah yang belum ada**: fi'il syarth dan jumlah syarth (la mahall), jawab nida', jumlah *ma'thufah* dengan awalan fa'/wawu yang berbeda, jumlah shilah ya'ud yang ber-mahall.
- Daftar istilah di `STATUS_IRAB.namaId` seperti `Rafa' (Marfu')` ikut tertempel di kalimat penjelas Indonesia ("dengan tanda Rafa' (Marfu')-nya adalah…"). Tambahkan `labelPendek` untuk kalimat penjelas.

### 4.4 Helper `fillTemplate` dan validasi template
```js
export function fillTemplate(tpl, tokens) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => tokens[k] ?? '');
}
export function unknownPlaceholders(tpl, allowed) {
  return [...tpl.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(k => !allowed.includes(k));
}
```
Dipakai editor profil untuk memberi peringatan jika ada variabel yang salah ketik. Sekarang `{tanda_bi_arr}` akan hilang diam-diam menjadi string kosong.

### 4.5 Preset dan contoh
- Preset wujuh berisi `targetText: 'أَحَدٌ'` yang di-hardcode, sehingga saat dipakai pada kalimat lain, target salah. Preset sebaiknya berupa *template dengan slot* ("pilih kata matbu'") dan memunculkan form kecil sebelum diterapkan.
- `contohKalimat` dan `kataTarget` pada preset tidak dipakai. Gunakan untuk "Coba di kalimat contoh" supaya user paham kapan pola itu berlaku.
- `handleApplyPresetWujuh` **menimpa semua wajah** tanpa konfirmasi. Tambahkan konfirmasi atau opsi "tambahkan sebagai wajah baru".
- Buat satu **tes referensi silang**: seluruh `kedudukan`, `kategori`, `subJenis`, `bina` yang dipakai di preset, contoh, logat, dan segmenter harus ada di `grammaticalData`. Bug #13, #14 akan tertangkap otomatis.

---

## 5. Segmenter klitik

Heuristik sekarang terlalu longgar. Rekomendasi bertahap:

1. **Minimal (sekarang juga):**
   - Hapus `ال` dari `PREFIX_CLITICS`. *ال* adalah bagian dari isim dalam i'rab biasa, dan bukan `harf_tahqiq`.
   - Cocokkan prefiks/sufiks dengan **harakat**, bukan teks gundul. `بِ` (kasrah) dan `وَ` (fathah) sebagai huruf, bukan `بَيْت`.
   - Hanya sarankan jika kata tidak ada di kamus kata utuh yang pernah dikonfirmasi user.
   - Beri skor kepercayaan dan tampilkan sebagai saran lembut, bukan banner kuning yang tampil di hampir semua kata.
2. **Lebih baik:** gunakan analisis morfologi (CAMeL Tools, Farasa, atau Qalsadi) lewat endpoint server kecil. Hasilnya dapat mengisi segmen dan sekaligus `jenis` kata (isim/fi'il/harf, madhi/mudhari'/amr).
3. **Paling praktis di pesantren:** simpan hasil konfirmasi user sebagai kamus lokal (`gundul + harakat → segmentasi + analisis`) dan pakai sebagai saran di semua bab berikutnya.

Catatan lain:
- Segmentasi menambahkan `ـ` (tatwil) dan sukun ke teks segmen. Itu mengubah *teks* data, bukan hanya tampilan. Simpan teks apa adanya dan tambahkan tatwil saat render.
- Segmen yang jadi anggota **satu kata** sebaiknya punya `id` sendiri agar relasi seperti "fa'il = تُ" bisa dirujuk.
- Normalisasi teks Arab sebelum membandingkan: buang tatwil, samakan urutan harakat (NFC), dan untuk teks Qur'ani sertakan tanda `U+06D6–U+06ED` di `removeDiacritics`.

---

## 6. UI/UX

### 6.1 Alur dan struktur layar
- **Pratinjau hasil harus selalu terlihat.** Di `ErabComposerModal`, hasil ada di dasar area scroll; user mengubah dropdown di atas tanpa melihat efeknya. Jadikan hasil *sticky* (di atas atau di panel kanan seperti `ErabPage`) dengan jejak yang bisa dilipat.
- **Modal 90vh untuk pekerjaan 1000+ kata itu berat.** Pertimbangkan menaruh composer sebagai panel di samping editor (seperti Inspector), dan modal hanya untuk kasus kompleks (segmen, wujuh).
- **Tidak ada status "belum ditentukan".** Setiap kata baru langsung berisi *mubtada' / marfu' / mufrad*, sehingga user bisa menyimpan i'rab yang tidak pernah ia pilih. Di `ErabPage`, token berstatus "selesai" berdasarkan `hasilAr`, namun pratinjau sudah menampilkan teks default. Mulai dengan state kosong, tampilkan "Pilih jenis kata", dan nonaktifkan "Simpan" sampai kombinasi minimal valid.
- **Pilihan bertingkat nyata.** Urutan: jenis → (mabni/mu'rab) → kedudukan → *status diturunkan otomatis* → sifat kata → tanda otomatis. Status sebaiknya **dikunci/diturunkan** dari kedudukan (kecuali tabi', yang mengikuti matbu', dan mabni, yang berupa mahall). Override hanya lewat tombol "ubah manual" dengan peringatan.
- **Kedudukan ada ±40 opsi dalam satu `<select>`.** Ganti dengan *combobox* yang bisa dicari (ketik "fa" → Fa'il / Na'ibul fa'il), dikelompokkan, dan menampilkan `contohAr` sebagai petunjuk (data `contohAr` sudah ada di `jumlahRules`, tetapi belum ditampilkan).
- **Tabi' tumpang tindih.** User memilih kedudukan "Na'at lil-marfu'" **dan** mencentang "Tautkan ke matbu'" dengan jenis tabi' terpisah. Satukan: kedudukan = `tabi' → jenis → matbu' (refId)`; status diwarisi otomatis dari matbu'.
- **Wujuh:** pisahkan dengan jelas dua konsep di UI: *"Alternatif (ulama berbeda pendapat)"* vs *"Lafzhan & mahallan (keduanya benar sekaligus)"*. Tombol "Tambah Wajah" saat ini menyalin wajah aktif lalu user harus mengubahnya manual. Tawarkan "Wajah dari pola…" langsung di tombol tersebut.
- **Konfirmasi sebelum kehilangan data:** tutup modal (✕/Batal/klik latar), ganti kata, "Satukan Kembali" (menghapus semua segmen), terapkan preset, ganti kalimat. Semuanya sekarang membuang edit tanpa peringatan. Tambahkan indikator "perubahan belum disimpan" dan auto-simpan draf per kata.

### 6.2 Produktivitas penyusun kitab (nilai terbesar)
1. **Generate massal dari logat.** Anda sudah punya `simbol_logat` di tiap kata dan `LOGAT_TO_ERAB_MAP`. Tambahkan tombol **"Susun draf i'rab seluruh bab dari simbol logat"**, lalu tampilkan *daftar review* (kata → i'rab draf → ✓ / ✎ / ✕) dengan filter "perlu tinjau" (sifat kata belum diketahui, kata ber-klitik, dll.). Ini bisa memangkas pekerjaan dari jam ke menit.
2. **Auto-deteksi sifat kata.** Dari gundul/harakat, tebak: akhiran `ـانِ/ـيْنِ` (mutsanna), `ـونَ/ـينَ` (jamak mudzakkar salim), `ـات` (jamak muannats), alif maqshurah, `ـيّ`, dst. Tampilkan sebagai nilai awal yang terlihat dan bisa diubah, bukan keputusan diam-diam.
3. **Alur "Simpan & Berikutnya"** di modal dengan pintasan papan ketik (`Ctrl+Enter`), dan tombol "samakan dengan kata sebelumnya" / "salin i'rab dari kata ini".
4. **Riwayat dan favorit:** 5 kombinasi terakhir dipakai tampil sebagai chip satu klik. `PRESET_KAIDAH_CEPAT` hanya ada di `ErabPage`, belum di modal Studio.
5. **Pencarian lintas bab:** "tampilkan semua kata yang i'rab-nya sama dengan ini" untuk koreksi massal.

### 6.3 Konsistensi teks `irab` vs `erab_data`
Di `WordInspector` user bisa mengedit `word.irab` secara manual **di bawah** tombol wizard. Setelah itu `erab_data` basi dan modal membuka data lama. Simpan flag `manual: true` dan tampilkan lencana "teks diubah manual, wizard tidak sinkron" dengan tombol "regenerate". Hal yang sama jika `berharakat` diedit setelah i'rab dibuat (tandai "perlu ditinjau").

Hasil i'rab disimpan sebagai **satu string** (dengan bullet dan newline untuk multi-wajah). Pembaca (app santri) tidak bisa menata ulang, menyorot, atau menerjemahkan bagiannya. Simpan juga struktur (`erab_data`) dan render di pembaca; `irab` hanya sebagai cache.

### 6.4 Visual dan aksesibilitas
- **Ukuran teks 9–11px** (`text-[9px]`, `text-[10px]`) terlalu kecil untuk pembaca yang sering memakai ponsel. Naikkan minimal ke 12px untuk label, 11px hanya untuk metadata.
- `py-0.2` bukan kelas Tailwind valid (skala 0.5, 1, …) sehingga diabaikan diam-diam. Muncul di `WujuhTabsHeader`, `ErabPage`, `JumlahComposerSection`. Ganti ke `py-0.5`.
- Beri `lang="ar"` pada semua elemen teks Arab agar pembentukan huruf dan pembaca layar benar.
- Modal: tambahkan `role="dialog"`, `aria-modal`, *focus trap*, penutupan dengan `Esc`, dan kembalikan fokus ke pemicu.
- Tab (kata, wajah, segmen) pakai `role="tablist"/"tab"` dan `aria-selected`; tombol pilihan pakai `aria-pressed`. Beberapa `<label>` tidak terhubung ke input (`htmlFor`/`id`).
- Jangan mengandalkan warna saja untuk membedakan status (hijau = selesai). Tambahkan ikon/teks.
- Banyak panel berwarna (amber, indigo, emerald, purple, cyan) tampil bersamaan di modal. Batasi: satu warna per *jenis* informasi, dan pakai netral untuk yang lain.
- Ganti `window.confirm/alert` dengan dialog aplikasi (konsisten dan bisa di-*test*).
- `navigator.clipboard.writeText` tidak ditangani jika gagal (HTTP/izin). Tambahkan `try/catch` dan fallback.

### 6.5 Mode belajar
Jejak kaidah sudah ada. Tingkatkan menjadi nilai jual:
- Tiap langkah jejak menyebut **rujukan** (mis. bait Alfiyyah/Ajurrumiyyah dan nomor bab) yang bisa diisi per profil.
- **Mode kuis i'rab** (sesuai konsep Tasykil yang sudah ada): sembunyikan hasil, user menyusun sendiri, lalu bandingkan dengan kunci dan tunjukkan di mana berbeda.
- Tombol "Bandingkan dengan profil lain" menampilkan hasil Madrasah/Pesantren/Mufashshal berdampingan. Cocok untuk santri yang belajar dari beberapa kitab.

---

## 7. Kualitas kode, pengujian, keamanan data

1. **ESLint** dengan `react-hooks/rules-of-hooks`, `no-undef`, `no-unused-vars` (banyak impor tak terpakai: `HelpCircle`, `BookOpen`, `Copy`, `ChevronRight`, `Layers`, dll.).
2. **Tes unit untuk engine** (Vitest). Mulai dari "golden test": setiap entri `CONTOH_KALIMAT_LATIHAN` punya keluaran Arab yang diharapkan dan sudah diperiksa guru nahwu. Setiap bug i'rab selanjutnya ditambahkan sebagai kasus. Contoh:

```js
test('mutsanna marfu\' - madrasah', () => {
  const r = resolveIrab({ jenis:'isim_murab', kedudukan:'fail', kategori:'mutsanna', status:'rafa' }, 'الطَّالِبَانِ', madrasah);
  expect(r.arabText).toBe('فَاعِلٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الْأَلِفُ نِيَابَةً عَنِ الضَّمَّةِ؛ لِأَنَّهُ مُثَنًّى.');
});
```
3. **Skema data tervalidasi** (Zod atau TypeScript) untuk `erab_data`, profil, dan preset. Tolak/migrasi data yang tidak sesuai saat dibaca, bukan menebak di engine.
4. **Tes integritas data**: semua id yang dirujuk (preset, contoh, logat, segmenter) harus ada di `grammaticalData`.
5. **Perilaku engine yang ditetapkan:** saat `kedudukan`/`kategori` tidak ditemukan, sekarang engine diam-diam jatuh ke elemen pertama (`KEDUDUKAN_LIST[0]`, `KATEGORI_BENTUK[0]`). Itu menyembunyikan bug (#14). Kembalikan `{ error: 'kedudukan_tidak_dikenal', ... }` dan tampilkan di UI sebagai peringatan merah.
6. Gunakan `immer` untuk update bersarang (`wujuh → segments → pilihan`) agar tidak ada lagi salin-manual `[...prev]` berlapis.
7. Tanggung jawab file: `ErabPage` (±700 baris) dan `ErabComposerModal` (±600) terlalu besar. Pecah sesuai bagian 3.7.

---

## 8. Peta jalan yang disarankan

| Prioritas | Pekerjaan | Perkiraan |
|---|---|---|
| **Segera** | Perbaiki P0 (#1–#5) dan P1 yang mudah: #6, #9, #10, #11, #12, #16, #21 | 0,5–1 hari |
| **Segera** | Pasang ESLint + tes integritas data + 10–20 golden test engine | 1 hari |
| **Minggu ini** | Status turunan dari kedudukan + reset field saat ganti jenis; state kosong "belum ditentukan"; hasil sticky; konfirmasi sebelum buang data | 2 hari |
| **Minggu ini** | Perbaiki segmenter (hapus `ال`, cocokkan dengan harakat, skor kepercayaan); logat sadar posisi | 1 hari |
| **Berikutnya** | Skema v2 + migrasi, id kata, relasi `refId`, amil, fa'il mustatir | 3–5 hari |
| **Berikutnya** | Sumbu sifat kata ortogonal + `deriveTanda` + validasi aturan kondisi | 2–3 hari |
| **Berikutnya** | Pipeline `analyze → render`, seluruh redaksi masuk ke profil, hook `useErabComposer` | 3 hari |
| **Lalu** | Node frasa/jumlah bersarang tingkat bab, integrasi `JumlahComposer` ke Studio | 4–5 hari |
| **Lalu** | Generate massal dari logat + review list + auto-deteksi sifat kata | 3–4 hari |
| **Opsional** | Morfologi lewat server, kamus segmentasi pribadi, mode kuis i'rab, bandingkan profil | menyesuaikan |

---

## 9. Lampiran: potongan perbaikan siap pakai

**a. Hook order (`ErabComposerModal`)**
```jsx
// letakkan SEBELUM `if (!isOpen) return null;`
const combinedTargetWords = React.useMemo(() => { /* ... isi tetap ... */ },
  [isSegmented, segments, activeSegmentIndex, availableTargetWords]);

if (!isOpen) return null;
```

**b. Patch beberapa field sekaligus (`ErabWizardForm`)**
```jsx
const patch = (obj) => onChangePilihan({ ...pilihan, ...obj });

// fi'il mudhari' mabni:
onClick={() => patch({ bina: 'fath', sababBinaMudhari: 'نُونِ التَّوْكِيدِ' })}
```

**c. Reset field turunan saat jenis berubah**
```js
const DEFAULTS_BY_JENIS = {
  isim_murab:          { kategori: 'mufrad', kedudukan: 'mubtada', status: 'rafa' },
  isim_mabni:          { subJenis: 'dhamir_muttashil', bina: 'dhamm', kedudukan: 'fail', status: 'rafa' },
  fiil_madhi:          { bina: 'fath' },
  fiil_mudhari_murab:  { kategori: 'shahih_akhir', status: 'rafa' },
  fiil_mudhari_mabni:  { bina: 'sukun', sababBinaMudhari: 'نُونِ النِّسْوَةِ' },
  fiil_amr:            { bina: 'sukun' },
  harf:                { subJenis: 'harf_jar', bina: 'sukun' },
};
// ganti jenis = buang semua field lama kecuali yang netral (isMudhaf, taalluq, tabi) lalu isi default jenis baru
onChangePilihan({ jenis: val, ...DEFAULTS_BY_JENIS[val] });
```

**d. Label wajah diturunkan dari indeks**
```js
const ORDINAL_AR = ['الْأَوَّلُ','الثَّانِي','الثَّالِثُ','الرَّابِعُ','الْخَامِسُ','السَّادِسُ'];
const wajhLabel = (idx, judul) =>
  `الْوَجْهُ ${ORDINAL_AR[idx] ?? idx + 1}${judul ? ` (${judul})` : ''}`;
// simpan hanya `judul`; panggil wajhLabel(idx, w.judul) di UI dan di formatMultiWujuhArab
```

**e. Pemetaan logat sadar posisi**
```js
export const LOGAT_MAP = {
  'top-right:M':  { kedudukanId: 'maful_muthlaq', /* ... */ },
  'bottom:M':     { relasi: 'muta_alliq' },          // bukan kedudukan isim
  // ...
};
const key = (s) => `${s.position}:${s.symbol}`;
// pakai parseLogatSymbols() (sudah ada di WordInspector) dari satu util bersama; kembalikan SEMUA saran, bukan hanya yang pertama
```

**f. Merge profil lama dengan kunci template baru**
```js
export function getErabProfiles() {
  const stored = safeParse(localStorage.getItem(STORAGE_KEY));
  const list = Array.isArray(stored) && stored.length ? stored : DEFAULT_PROFILES;
  return list.map(withDefaults);          // lihat bagian 3.8
}
```

**g. Peringatan validasi (contoh)**
```js
export function validate(analisis) {
  const w = [];
  if (analisis.jenis === 'fiil_mudhari_murab' && analisis.status !== 'rafa' && !analisis.amil)
    w.push('Mudhari\' manshub/majzum perlu amil (mis. لَنْ / لَمْ).');
  if (analisis.sifat?.bentuk === 'asmaul_khamsah' && !analisis.mudhaf)
    w.push('Asma\'ul khamsah hanya memakai wawu/alif/ya\' bila mudhaf (bukan ke ya\' mutakallim).');
  if (analisis.lafzhi && analisis.mahalli && analisis.lafzhi.status === analisis.mahalli.status)
    w.push('Lafzhi dan mahalli memiliki status sama; cukup satu keterangan.');
  return w;
}
```

---

### Catatan penutup
Fondasi tool ini sudah kuat dan arah desainnya tepat. Hampir semua masalah serius ada di dua tempat: (1) **kebersihan implementasi** (beberapa crash dan data tidak sinkron) yang bisa diselesaikan cepat, dan (2) **model data yang masih "satu kata, satu kategori, relasi berupa teks"**, yang perlu ditingkatkan sebelum fitur jumlah/ta'alluq/wujuh dipakai pada ribuan kata. Sebaiknya perbaiki dulu bagian 2, lalu pasang pengujian (bagian 7) sebelum memulai refaktor skema (bagian 3). Dengan golden test, setiap perubahan struktur aman dilakukan.

Satu hal yang perlu diverifikasi manual: seluruh redaksi Arab di data (template, `TANDA_IRAB_MATRIX`, `jumlahRules`) sebaiknya ditinjau oleh ahli nahwu sebelum dipakai untuk pengajaran. Saya menandai yang jelas keliru secara gramatikal, tetapi pilihan redaksi per kitab adalah keputusan editorial Anda.