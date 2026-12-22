# Saran Peningkatan Sistem Kuis I'rab Otomatis

Dokumen ini berisi hasil telaah 16 file: `engine.js`, `erabQuizGenerator.js`, `grammaticalData.js`, `logatMapping.js`, `relationships.js`, `Quiz.jsx`, `ErabQuizSetup.jsx`, `QuizContextBanner.jsx`, `ErabBuilderQuestion.jsx`, `ErabMultiSelectQuestion.jsx`, `jumlahRules.js`, `AppContext.jsx`, `profileManager.js`, `erabExcelUtils.js`, serta dua CSV materi (Muqaddimah dan Rukun Islam).

**Revisi 3 (Sinkronisasi dengan pembaruan Rumuz Logat & Mesin I'rab P0):** Rencana disesuaikan dengan kondisi kode terkini setelah implementasi `perbaikan-rumuz-logat.md` (Tahap 1–3) dan `upgrade-irab-prompt.md` (`T0–T7`). Bagian yang sudah berubah atau selesai sebagian ditandai **[diperbarui]**.

File yang belum ditelaah di dokumen ini: `adminService`, `flashcardService`, `appConfig`, `useSoundEffect`, dan `ConfirmationModal`. Bagian yang bergantung padanya tetap ditandai **perlu diverifikasi**.

---

## 1. Pemahaman Sistem

### 1.1 Alur data

```
CSV / editor materi
  └─ erab_data_json per kata  ──►  lessonData.text[paragraf][kata]
        {berharakat, gundul, erab_data{pilihan | segments | wujuh}}

Kamus & aturan
  grammaticalData.js  (jenis, status, kedudukan, tanda i'rab, kategori bentuk)
  lib/logat/index.js  (satu sumber kebenaran logat dari rumus-logat-unified.json / Supabase)
  logatMapping.js     (adapter kompatibilitas & ERAB_TO_LOGAT_MAP untuk kuis)
  relationships.js    (ta'alluq, tabi')
  engine.js           (resolveIrab / resolveSegmentedWord / formatMultiWujuhArab)

Pembuat soal
  erabQuizGenerator.js
    generateErabQuiz(lessonData, {level, subMode, useGundul, limit, ...})
      1. kumpulkan kandidat kata (punya erab_data)
      2. per kata pilih builder sesuai level/subMode
      3. kembalikan array soal

UI
  Quiz.jsx             -> state machine: setup | in_progress | finished | review
  ErabQuizSetup.jsx    -> pilih level, fokus, jumlah, urutan, gundul/berharakat
  QuizContextBanner.jsx-> menampilkan kalimat Arab + sorot kata target + badge logat
  ErabBuilderQuestion  -> soal bertahap (multi-step)
  ErabMultiSelectQuestion -> soal pilih banyak (multi-wajh)
```

### 1.2 Tiga level dan jenis soal

| Level | Sub-mode | Inti soal |
|---|---|---|
| Dasar | `jenis`, `status`, `tanda` | Jenis kata, status i'rab atau harakat bina, tanda i'rab beserta alasannya |
| Menengah | `kedudukan`, `logat`, `segment` | Kedudukan nahwu, simbol logat dua arah, bedah kata majemuk |
| Lanjut | `relation`, `builder`, `multi_wajh` | Dhamir mustatir, ta'alluq, tabi', idhafah, analisis bertahap, banyak wajah i'rab |

### 1.3 Kekuatan yang sudah ada

- Data kaidah terpusat (`grammaticalData.js`) dan mesin penjelasan template-driven, sehingga penjelasan Arab dan Indonesia dihasilkan dari data yang sama dengan soal.
- Konfigurasi admin per level dan sub-mode sudah ada.
- Pembatasan sub-mode berdasarkan ketersediaan data bab sudah ada ("Data belum cukup").
- Konteks kalimat bisa diperluas dengan tombol `+`, dan layout RTL-nya sudah dipikirkan.
- Logat dua arah menarik secara pedagogis.
- Ada mode review dan konfirmasi keluar.

### 1.4 Peran file tambahan **[baru]**

| File | Peran | Kaitan dengan kuis |
|---|---|---|
| `erabExcelUtils.js` | Impor `erab_data_json` dari Excel/CSV dan normalisasi ke bentuk `wujuh[]`; `resolveErabProfileForBook`; `resolveIrabFromData` dan `resolveWordIrabDisplay` (teks i'rab yang dilihat pembaca) | Generator memakai `resolveErabProfileForBook`, tetapi punya logika penjelasan sendiri (lihat A8) |
| `profileManager.js` | Profil gaya i'rab (`kutub_erab_profiles_v2`: profil sistem selalu dari `DEFAULT_PROFILES`, kustom di `localStorage`) | Menentukan template teks penjelasan |
| `jumlahRules.js` | Taksonomi i'rab klausul (mahall / la mahalla laha) untuk `resolveJumlahIrab` | **Belum dipakai kuis** (lihat 5.9) |
| `AppContext.jsx` | Tema, pengaturan tampilan, penyelesaian pelajaran, flashcard (localStorage + Supabase), `systemConfig` (konfigurasi kuis dari admin, dimuat async) | `toggleLessonComplete` dan `systemConfig.quizConfig` dipakai `Quiz.jsx` |

---

## 2. Ringkasan Prioritas

| # | Temuan | Dampak | Prioritas |
|---|---|---|---|
| A1 | Opsi jawaban benar bisa dikenali dari **format**-nya (ta'alluq, multi-wajh, tabi') | Soal bisa dijawab tanpa paham nahwu | **P0** |
| A2 | Soal "matbu'" membandingkan teks berharakat dengan teks gundul | Jawaban benar bisa muncul dua kali atau hilang | **P0** |
| A3 | Pemetaan logat tidak sama dengan data CSV, dan ada simbol+posisi ganda | Soal logat bisa salah atau berjawaban ganda | **P0** |
| A4 | `toggleLessonComplete` benar-benar toggle, dipanggil tanpa `bookSlug` sehingga jatuh ke `'matan-taqrib'`, dan dipanggil berapa pun skornya **[diperbarui]** | Status selesai bisa terbalik, palsu, atau tercatat di kitab yang salah | **P0** |
| A5 | Generator mengembalikan `[]` atau kurang dari `limit` tanpa pemberitahuan | Layar "Belum Ada Soal" dengan pesan yang salah | **P0** |
| A6 | Beberapa isi kaidah dan fallback diam-diam bisa membuat penjelasan keliru | Kesalahan konten yang tidak terdeteksi | **P0/P1** |
| A7 | Kata multi-wajh ikut soal berjawaban tunggal, jawaban sah dari wajh lain bisa jadi pengecoh **[baru]** | Siswa yang benar dinyatakan salah | **P0** |
| A8 | Penjelasan kuis memakai logika sendiri, berbeda dari `resolveIrabFromData` yang dilihat pembaca; gaya penjelasan bergantung pada profil lokal perangkat **[baru]** | Penjelasan tidak konsisten | **P1** |
| A9 | Engine menulis ulang string ta'alluq dengan status mahall yang di-hardcode; ID kedudukan tidak seragam antar file **[baru]** | Penjelasan keliru untuk kasus non-default | **P1** |
| B1 | Tidak ada penjelasan setelah menjawab; soal otomatis lanjut 2 detik | Nilai belajar terbesar terbuang | **P1** |
| B2 | Teks Arab di opsi tampil kecil dan tercampur dengan teks Latin | Sulit dibaca, bidi berantakan | **P1** |
| B3 | Soal didominasi kedudukan yang sering muncul (mis. Mudhaf Ilaih) | Variasi rendah | **P1** |
| C1 | Opsi dibandingkan lewat string dan `correctAnswer: 0` | Rawan bug saat ada teks kembar | **P1** |
| C2 | Logika "mixed" dan if/else diulang di tiga level | Sulit dirawat | **P2** |
| C3 | Tidak ada test dan validasi data | Bug konten baru muncul diam-diam | **P1** |

---

## 3. Temuan Kritis (P0)

### A1. Kebocoran format pada jawaban benar

Beberapa builder menyusun opsi benar dan pengecoh dengan format yang berbeda. Siswa bisa menebak jawaban dari bentuk teksnya.

| Soal | Opsi benar | Pengecoh | Kebocoran |
|---|---|---|---|
| Ta'alluq (`buildRelationQuestion`) | `labelId (<targetText>)` | `labelId` saja | Hanya satu opsi yang punya tanda kurung berisi kata Arab |
| Multi-wajh (`summarizeWajh`) | `Kedudukan (Status) — catatan` atau `a + b` | `Kedudukan (Status)` | Opsi benar yang punya catatan lebih panjang |
| Multi-select | Teks petunjuk "Pilih **N** jawaban" | n/a | Jumlah jawaban benar langsung terbuka |
| Idhafah (`isMudhaf`) | Opsi statis di urutan pertama | 3 opsi statis yang jelas keliru ("Bukan bagian dari idhafah", "Muta'alliq dengan huruf jar sebelumnya") | Pengecoh terlalu lemah |

**Saran perbaikan**

1. Buat satu fungsi format opsi yang dipakai oleh jawaban benar **dan** pengecoh, dan pisahkan "label" dari "detail".
2. Untuk ta'alluq, buat pengecoh dengan target yang berbeda juga. Ambil kata lain dari paragraf sebagai target palsu, supaya semua opsi punya struktur `tipe («kata»)`.
3. Untuk multi-wajh, jangan tampilkan `catatan` di opsi. Pindahkan catatan ke penjelasan setelah menjawab.
4. Jadikan petunjuk jumlah jawaban sebagai pengaturan tingkat kesulitan. Mudah: tampilkan "Pilih 2". Sulit: tulis "Pilih semua yang benar".
5. Untuk idhafah, buat pengecoh dari peran nyata lain yang masuk akal pada kata itu (mudhaf ilaih, na'at, khabar), bukan kalimat statis.

### A2. Soal "matbu'" membandingkan harakat dengan gundul

Pada `buildRelationQuestion` (cabang `tabi`):

- Jawaban benar adalah `p.tabi.targetText`. Dari CSV, **15 dari 15** `targetText` berharakat (contoh `اللّٰهِ`, `سَيِّدِنَا`).
- Pengecoh berasal dari `paragraphWords`, yang mengikuti pengaturan `useGundul`. Default `Quiz.jsx` adalah `useGundul: true`, jadi pengecoh berbentuk gundul.

Akibatnya:

- Jawaban benar satu-satunya opsi berharakat, sehingga **bocor** (lihat A1).
- Filter `w !== target` gagal karena bentuknya berbeda. Kata yang sama bisa muncul lagi sebagai pengecoh dalam versi gundul, sehingga ada **dua jawaban benar**.
- `paragraphWords` tidak disaring dari token pembatas (`isNewLine`, `isShatrDivider`, `[SYAIR]`) seperti yang dilakukan `isWordTokenValid`.

**Perbaikan**

```js
const normalizeForCompare = (s) =>
  stripEmbeddedSimbolLogat(s).replace(/[\u064B-\u0652\u0670\u0640]/g, ''); // hapus harakat & tatwil

const toDisplay = (s) => (useGundul ? stripHarakat(s) : s); // samakan bentuk tampilan

// pengecoh: kata lain di paragraf yang valid, unik, dan secara gundul berbeda dari target
const pool = paragraphTokens
  .filter(isRealWord)
  .map(toDisplay)
  .filter((w) => normalizeForCompare(w) !== normalizeForCompare(target));
```

Pertimbangkan juga mengecualikan kata yang secara nahwu masih mungkin menjadi matbu' (misalnya kata sebelumnya yang sama-sama marfu'), supaya tidak muncul jawaban kedua yang sebenarnya benar.

### A3. Pemetaan logat dan pengecoh simbol kembar **[diperbarui]**

Pemetaan logat kini sudah disatukan ke `src/lib/logat/index.js` (bersumber dari `rumus-logat-unified.json` / Supabase) dan `logatMapping.js` mendelegasikan ke indeks tersebut. Selain itu, entri `zharf_makan`, `majrur_bil_harf`, `mustatsna`, `munada`, dan `mudhari_*` sudah dihapus dari daftar simbol logat, dan `ن` (`rumuz-14`) sudah ditautkan ke `group_naat`.

Namun dua masalah di sisi kuis tetap ada:

1. **Ketidaksesuaian data CSV lama vs `rumus-logat-unified.json`:** kolom `Rumus Logat` pada CSV lama masih memakai variasi berbeda (mis. `mudhaf_ilaih` memakai `مإ:top-right`, `tabi_majrur_naat` memakai `ن:top-right`). Soal logat dari generator membaca `getLogatFromErab` (sumber kebenaran aplikasi), sehingga bisa berbeda dengan kolom `Rumus Logat` CSV jika CSV belum disinkronkan.
2. **Simbol+posisi kembar pada pengecoh `buildLogatQuestion`:** ada simbol+posisi yang dipakai lebih dari satu kedudukan:
   - `ن` kanan-bawah dipakai oleh `tabi_manshub_naat` dan `tabi_majrur_naat`.
   - Hal yang sama berlaku untuk `ع`, `بد`, `كد`, `خإ`, `خا`, dan `زم`.

`buildLogatQuestion` mengambil pengecoh secara acak dari `KEDUDUKAN_LIST` tanpa memeriksa apakah simbol+posisi pengecoh identik dengan jawaban benar. Soal "Simbol «ن» (kanan bawah) menandakan kedudukan apa?" bisa berisi dua opsi yang sama-sama benar.

**Perbaikan**

```js
const sameLogat = (a, b) => a && b && a.symbol === b.symbol && a.position === b.position;

const pool = KEDUDUKAN_LIST.filter((k) =>
  k.id !== kedudukanObj.id &&
  !sameLogat(getErabToLogatMap()[k.id], mapped)   // buang yang berlogat sama
);
```

Ubah juga `ERAB_TO_LOGAT_MAP` di `logatMapping.js` dari IIFE saat import menjadi fungsi `getErabToLogatMap()` agar selalu mengikuti data cloud terbaru. Arah sebaliknya (kedudukan → logat) sudah dideduplikasi lewat string, tetapi tetap perlu dicek terhadap pasangan simbol+posisi yang sama.

### A4. Penyelesaian pelajaran dan timer

Di `Quiz.jsx`:

- `toggleLessonComplete` di `AppContext.jsx` **terbukti toggle**: jika id sudah ada di daftar selesai, id itu dihapus. Menyelesaikan kuis untuk kedua kalinya **membatalkan** status selesai.
- `Quiz.jsx` memanggilnya dengan **satu argumen** (`toggleLessonComplete(lessonId)`). Di AppContext, satu argumen berarti `bookSlug = 'matan-taqrib'` (nilai bawaan yang ditulis langsung di kode). Untuk kitab lain, misalnya Muqaddimah atau Rukun Islam, penyelesaian tercatat di kitab yang salah, dan `isLessonCompleted(bookSlugAsli, lessonId)` tidak akan pernah melihatnya. `Quiz` belum menerima prop `bookSlug`.
- Pelajaran ditandai selesai bahkan dengan akurasi 0%.
- `setTimeout` 2000 ms di `handleAnswer` dan `handleInteractiveComplete` tidak dibersihkan. Jika pengguna menutup kuis di tengah jeda, state diubah setelah unmount dan `toggleLessonComplete` bisa ikut terpanggil. `ErabBuilderQuestion` punya timeout 650 ms dengan masalah yang sama.

**Perbaikan**

- Tambahkan `markLessonComplete(bookSlug, lessonId)` yang idempoten di AppContext (hanya menambah, tidak pernah menghapus), dan teruskan `bookSlug` ke `Quiz`. Beri syarat ambang (misalnya akurasi ≥ 70%) atau jadikan konfigurasi.
- Pertimbangkan menyimpan `{ completedAt, bestScore }` per pelajaran agar bisa dipakai untuk riwayat (5.5). Format saat ini berupa array id, jadi perlu migrasi dari `completedLessonsMap`.
- Simpan id timer di `useRef` dan bersihkan di `useEffect` cleanup.

```js
const timerRef = useRef(null);
useEffect(() => () => clearTimeout(timerRef.current), []);
const scheduleNext = (fn, ms) => { clearTimeout(timerRef.current); timerRef.current = setTimeout(fn, ms); };
```

### A5. Hasil kosong dan jumlah soal yang dijanjikan

- `ErabQuizSetup` memakai `maxQuestions = erabWordCount`, yaitu jumlah **kata**, bukan jumlah soal yang **bisa dibuat** untuk level dan sub-mode terpilih. Siswa bisa memilih 20 soal padahal hanya 4 yang bisa dibuat.
- Jika `generateErabQuiz` mengembalikan `[]`, `Quiz.jsx` masuk `in_progress` lalu menampilkan "Belum Ada Soal Kuis Valid... Tab 3: Soal & Kuis". Pesan itu untuk kuis manual dan menyesatkan untuk kuis i'rab.
- Jika hasil kurang dari `limit`, tidak ada pemberitahuan.

**Perbaikan**

1. Tambahkan fungsi dry-run `estimateAvailableQuestions(lessonData, {level, subMode})` yang hanya menghitung kelayakan (builder `canBuild`), lalu pakai untuk `maxQuestions` dan label per mode ("12 soal tersedia").
2. Di `handleStartErabQuiz`: bila `generated.length === 0`, tetap di layar setup dan tampilkan pesan khusus ("Belum ada kata yang cocok untuk mode ini, coba ubah fokus latihan"). Bila kurang dari `limit`, tampilkan info singkat di awal kuis ("Tersedia 7 dari 10 soal").

### A6. Kebenaran konten kaidah dan fallback diam-diam

1. **`ghairu_munsharif_jar`** di `TANDA_IRAB_MATRIX` selalu fathah (`niyabah`). Kaidah ini hanya berlaku jika isim tidak ber-`ال` dan tidak menjadi mudhaf. Jika ber-`ال` atau mudhaf, tandanya kasrah. Dengan data yang ada, soal tanda bisa menyalahkan jawaban yang benar. Tambahkan flag kondisi di data kata (`bersertaAl`, `isMudhaf`) atau beri catatan di soal.
2. **`asmaul_khamsah`** juga bersyarat (mudhaf, bukan ke ya' mutakallim). Pastikan pemilihan kategori di editor memeriksa syarat tersebut.
3. **Fallback diam-diam di `resolveIrab`**:
   - `jenis = 'isim_murab'` dan `kedudukan = 'mubtada'` sebagai default, lalu `KEDUDUKAN_LIST.find(...) || KEDUDUKAN_LIST[0]`. Data tidak lengkap atau ID salah ketik menghasilkan penjelasan seolah "Mubtada'" tanpa peringatan.
   - Perbaikan: kembalikan `{ error, missingFields }` atau log peringatan saat fallback dipakai, dan jadikan kata seperti itu **tidak layak** menjadi kandidat soal.
4. **Pengecoh lintas ranah di `buildTandaQuestion`**: pool pengecoh memakai seluruh `TANDA_IRAB_MATRIX`. Untuk isim yang marfu', pengecoh bisa berupa "ثبوت النون" (khusus af'alul khamsah). Itu terlalu mudah dieliminasi. Filter berdasarkan `KATEGORI_BENTUK.untuk` (isim atau fi'il).
5. **Pengecoh status di `buildStatusQuestion`**: dari empat status, tiga selalu dipakai sebagai pengecoh. Untuk isim, "Jazm" pasti salah, dan untuk fi'il mudhari', "Jar" pasti salah. Gunakan hanya status yang valid untuk jenis kata tersebut, lalu tambahkan variasi dari kategori lain bila kurang dari 3.

### A7. Kata multi-wajh dipakai di soal berjawaban tunggal **[baru]**

`parseStructuredErabFromExcel` selalu menormalkan data ke `wujuh[]`, dan `getActiveWajh` di generator hanya mengambil `wujuh[activeWajhIndex]`. Untuk kata dengan dua wajh sah atau lebih (di CSV ada 5 kata), soal jenis, status, tanda, kedudukan, builder, segmen, dan relasi hanya menguji wajh aktif.

Jawaban yang benar menurut wajh lain bisa muncul sebagai pengecoh, misalnya kedudukan wajh kedua terambil acak dari `KEDUDUKAN_LIST`. Siswa yang memilihnya dinyatakan salah padahal analisisnya sah.

**Perbaikan**

- Minimal: kata dengan `wujuh.length >= 2` hanya menjadi kandidat soal `multi_wajh`.
- Lebih baik: kumpulkan semua jawaban sah dari seluruh wajh, keluarkan dari pool pengecoh, dan terima semuanya sebagai jawaban benar (`gradeAnswer` pada 4.1 mendukung ini).

### A8. Penjelasan kuis berbeda dari yang dilihat pembaca **[baru]**

- `buildExplanation` di generator memiliki cabang sendiri (wajh aktif, segmen, pilihan langsung). Pembaca memakai `resolveIrabFromData`, yang memperhatikan `includeAllWujuhInIrab` (otomatis `true` bila ada lebih dari satu wajh). Untuk kata multi-wajh, kuis menampilkan satu wajh sedangkan pembaca menampilkan semuanya.
- Kuis hanya memakai teks hasil wizard. Teks manual (kolom "I'rab & Nahwu") diabaikan, padahal `resolveWordIrabDisplay` mendukung mode `manual` dan `both` per kitab. Kata tanpa `erab_data` tidak pernah menjadi kandidat.
- `resolveErabProfileForBook` **tidak pernah mengembalikan `null`** (selalu jatuh ke `getActiveProfile()`, lalu `DEFAULT_PROFILES[0]`). Namun untuk kitab tanpa `irabProfileId` atau `irabProfileData`, gaya penjelasan bergantung pada profil aktif di `localStorage` perangkat itu. Dua siswa bisa melihat penjelasan berbeda untuk soal yang sama.

**Perbaikan**

1. Ganti `buildExplanation` dengan pemanggilan `resolveIrabFromData(word.erab_data, rawArab, profile)`, supaya kuis dan pembaca memakai satu jalur.
2. Untuk kuis, selalu pakai profil kitab atau profil default sistem, bukan profil aktif lokal.
3. Sediakan teks manual kitab sebagai bagian tambahan di panel penjelasan (5.1), sesuai `irabDisplayMode`.

### A9. Isi aturan di engine, relationships, dan jumlahRules **[baru]**

1. **Duplikasi sumber.** `engine.js` menulis ulang kalimat ta'alluq dalam rantai `if / else if`, padahal `TAALLUQ_TYPES[].templateAr` sudah ada di `relationships.js`. `TABI_TYPES` tidak dipakai untuk tabi'. Dua sumber ini bisa saling bergeser.
2. **Status mahall yang di-hardcode** pada ta'alluq:
   - `mustaqarr_khabar` selalu "في محل رفع خبر المبتدأ". Untuk khabar kana mahall-nya nashab, dan untuk khabar inna rafa' tetapi bukan khabar mubtada'.
   - `mustaqarr_shifat` selalu "في محل جر نعت". Na'at untuk nakirah marfu' atau manshub semestinya berstatus rafa' atau nashab. Bandingkan dengan `naat_rafa`, `naat_nashab`, dan `naat_jar` di `jumlahRules.js`, yang sudah memisahkannya.
   
   Penjelasan yang tampil di kuis bisa keliru untuk kasus selain default.
3. **ID tidak seragam.** `jumlahRules.js` memakai `khabar_inna` dan `khabar_kaana`, sedangkan `KEDUDUKAN_LIST` memakai `khabaru_inna` dan `khabaru_kana`. Ini penyebab banyaknya alias di `ERAB_TO_LOGAT_MAP`. Satukan ID dalam satu kamus dan validasi saat build.
4. **Jejak jumlah janggal.** Di `resolveJumlahIrab`, untuk `tabiah_laha_mahall` nilai `statusMahallAr` kosong sehingga baris jejak menjadi "فِي مَحَلِّ  مَعْطُوفَةٌ…" (spasi ganda dan makna janggal). `KATEGORI_MAHALL_JUMLAH` juga diimpor tetapi tidak dipakai.

---

## 4. Perbaikan Kode

### 4.1 Model opsi dan soal yang eksplisit (P1)

Sekarang jawaban benar diwakili oleh string dan `correctAnswer: 0`, lalu dibandingkan dengan `===` setelah diacak. Ada juga sentinel `'__CORRECT__'` / `'__WRONG__'` untuk soal interaktif. Jika ada dua opsi bertulisan sama, penyorotan benar/salah bisa keliru.

Usulan skema:

```js
/** @typedef {{ id: string, text: string, ar?: string, isCorrect: boolean }} Option */
/** @typedef {{
 *   id: string, type: 'single'|'builder'|'multi',
 *   prompt: string, options?: Option[], steps?: Step[],
 *   target: { wordIndex: number, segmentText?: string },
 *   concept: 'jenis'|'status'|'tanda'|'kedudukan'|'logat'|'segment'|'relation'|'builder'|'multi_wajh',
 *   explanation: { ar: string, id: string }
 * }} Question */
```

- Bandingkan dengan `option.id`, bukan teks.
- Field `concept` memungkinkan statistik per topik (bagian 5.5).
- Satu fungsi `gradeAnswer(question, response)` mengembalikan `{ score: 0..1, isCorrect, feedback }`. Soal tunggal, builder, dan multi-select memakainya bersama, sehingga `handleAnswer` dan `handleInteractiveComplete` yang sekarang duplikat bisa digabung.

### 4.2 Registry builder (P2)

Logika "mixed" diulang di tiga level, masing-masing dengan `shuffle([...]).filter(Boolean)`, loop, dan `isAllowed`. Cukup satu registry:

```js
const BUILDERS = [
  { id: 'jenis',     level: 'basic',        canBuild: hasJenis,    build: buildJenisQuestion },
  { id: 'status',    level: 'basic',        canBuild: hasStatus,   build: buildStatusQuestion },
  { id: 'tanda',     level: 'basic',        canBuild: hasTanda,    build: buildTandaQuestion },
  { id: 'kedudukan', level: 'intermediate', canBuild: hasKed,      build: buildKedudukanQuestion },
  // ...
];

const pickBuilder = (item, { level, subMode, allowed }) => {
  const pool = BUILDERS.filter((b) => b.level === level && (subMode === 'mixed' || b.id === subMode) && allowed(b.id));
  return shuffle(pool).find((b) => b.canBuild(item));
};
```

Fungsi `canBuild` yang sama dipakai oleh `estimateAvailableQuestions` (A5) dan oleh pengecekan "data belum cukup" di setup. Sekarang pengecekan itu ditulis dua kali (di `countIntermediateCapabilities` dan `isSubModeDisabled`) dengan angka ambang yang tersebar (`>= 2`, `>= 1`).

Di `Quiz.jsx`, ganti rantai `?:` dengan peta renderer:

```jsx
const RENDERERS = { builder: ErabBuilderQuestion, multi: ErabMultiSelectQuestion, single: SingleChoiceQuestion };
const Renderer = RENDERERS[q.type] ?? SingleChoiceQuestion;
return <Renderer key={q.id} question={q} onComplete={handleComplete} />;
```

### 4.3 Satu kali analisis, bukan banyak kali (P1)

- `countErabWordsInLesson`, `countIntermediateCapabilities`, dan `countAdvancedCapabilities` masing-masing menelusuri seluruh bab dan memanggil `getTargetAnalysisUnit` dan `getLogatFromErab` berulang.
- `extractChapterTokens` dipanggil di `Quiz.jsx` dan lagi di generator.
- Generator menghitung `buildExplanation` (yang menjalankan `resolveIrab` penuh) untuk **semua** kandidat, padahal hanya `limit` kata yang dipakai.

Usulan: satu fungsi `analyzeLesson(lessonData, {useGundul})` di-`useMemo` sekali, menghasilkan `{ items, tokens, indexMap, counts }`. Selaraskan juga pemilihan segmen utama di `getTargetAnalysisUnit` dengan `getPrimaryPilihan` (`src/lib/erab/wizardHelpers.js`) yang mengecualikan `harf` dan `isim_mabni`. Generator menerima hasil analisis tersebut, memilih kandidat, dan menghitung penjelasan **setelah** soal terpilih (lazy).

### 4.4 Pengacakan (P1)

- Ada empat implementasi: `shuffle` di generator, `ErabBuilderQuestion`, dan `ErabMultiSelectQuestion` (Fisher–Yates), serta `shuffleArray` di `Quiz.jsx`.
- Versi di `Quiz.jsx` memakai `sort(() => Math.random() - 0.5)` yang hasilnya bias dan tidak seragam.
- Ekstrak ke `utils/shuffle.js` (Fisher–Yates), dan beri opsi RNG ber-seed agar test bisa deterministik.

### 4.5 React: reset state dan siklus hidup (P1)

- `ErabBuilderQuestion` dan `ErabMultiSelectQuestion` mereset state lewat `useEffect([question.id])`. Reset terjadi **setelah** render, jadi sempat tampil satu frame dengan state soal sebelumnya. Cukup beri `key={question.id}` pada komponen dan hapus `useEffect`.
- `shuffledOptions` di-memo dengan dependensi `[question]`. Bila objek soal dibuat ulang (misalnya `{...question}` di `Quiz.jsx`), opsi teracak ulang di tengah soal. Acak sekali saat soal dibuat (di generator), lalu tampilkan apa adanya.
- `currentQuestion` di `Quiz.jsx` menyalin seluruh soal dan menyimpannya di `userAnswers` (termasuk `shuffledOptions`). Simpan cukup `questionId`, jawaban, dan hasil.
- `Quiz.jsx` punya banyak `useState` yang saling bergantung (`mode`, `currentIndex`, `selectedAnswer`, `score`, `userAnswers`, ...). Pertimbangkan `useReducer` dengan aksi `START`, `ANSWER`, `NEXT`, `FINISH`, `REVIEW`. Itu menghapus kebutuhan mereset lima state di tiga tempat (`useEffect` awal, `handleStart*`, `handleRestart`).
- `QuizContextBanner` mengimpor `stripEmbeddedSimbolLogat` dari `erabQuizGenerator`, sehingga komponen UI bergantung pada modul generator yang berat. Pindahkan ke `utils/arabicText.js`.
- Hapus kode yang dikomentari (tombol "Kembali" di `Quiz.jsx` dan `ErabQuizSetup.jsx`) atau aktifkan kembali.
- **Konfigurasi admin dimuat async [baru].** `AppProvider` memanggil `fetchSystemConfig()` di `useEffect`, lalu mengganti `systemConfig`. Efek inisialisasi di `Quiz.jsx` bergantung pada `canUseErabQuiz` dan `hasManual`, yang diturunkan dari konfigurasi itu. Jika konfigurasi tiba saat kuis berjalan dan nilainya berubah, efek akan **mereset kuis**. Selain itu `ErabQuizSetup` menghitung `initialLevel` dan `subMode` hanya pada render pertama, sehingga pilihan awal bisa menunjuk level yang kini dinonaktifkan. Ambil snapshot konfigurasi saat kuis dimulai, dan di setup sinkronkan pilihan bila level terpilih tidak lagi diizinkan.
- **Context tidak di-memo [baru].** Objek `value` dan fungsi-fungsinya dibuat ulang di setiap render `AppProvider`, sehingga semua konsumen (termasuk `Quiz`) ikut render ulang. Bungkus dengan `useMemo` dan `useCallback`.

### 4.6 Lain-lain

- **ID soal**: `erab-${item.id}-${level}-${subMode}` sama untuk semua tipe soal pada kata yang sama dan sama di setiap sesi ulang. Tambahkan `type` dan nonce sesi agar `key` dan reset state tidak berbenturan.
- **Paritas logat**: `buildLogatQuestion(item, base, i)` memakai `i`, indeks kandidat, bukan jumlah soal logat yang sudah dibuat. Arah soal tidak benar-benar bergantian. Pakai penghitung khusus atau acak 50/50.
- **Deduplikasi soal**: kata yang berulang (misalnya `اللَّهِ` pada beberapa tempat) menghasilkan soal yang tampak sama. Dedup berdasarkan `(kata gundul, tipe soal, jawaban benar)`.
- **`getBiTandaAr`** di `engine.js`: `.replace(/ُ$/, 'ِ')` pada string yang sudah berawalan `بِ` bergantung pada harakat akhir tertentu. Cakup lewat test dengan semua tanda di matriks.
- **`resolveIrab` memanggil `getActiveProfile()`** sebagai fallback, sehingga mesin bergantung pada `localStorage`. Di generator profil selalu dilewatkan dan `resolveErabProfileForBook` terbukti tidak pernah `null` **[diperbarui]**, jadi risikonya ada di konsistensi antar perangkat (lihat A8). Beri `resolveIrab` parameter profil yang wajib, atau profil default sistem yang eksplisit.
- **Token `fathah_taqdir`** di `fiil_madhi` tidak dipakai template. Hapus, atau pakai untuk bina fathah muqaddarah.
- **Nama dan kamus**: `KEDUDUKAN_LIST` memuat label Indonesia dengan keterangan dalam kurung (misalnya "Maf'ul Ma'ah (Objek Kebersamaan, setelah واو المعية)"). Opsi yang panjang dan berisi Arab menyulitkan tata letak (lihat 5.2). Sediakan `namaIdShort` untuk opsi soal dan simpan keterangan panjang untuk penjelasan.

### 4.7 Impor Excel dan profil **[baru]**

- **Kegagalan parse diam-diam.** `parseStructuredErabFromExcel` mengembalikan `null` untuk JSON rusak atau bukan objek, tanpa pesan dan tanpa nomor baris. Kata itu kehilangan data i'rab dan kuis mendapat lebih sedikit kandidat. Kembalikan `{ data, error, rowRef }` dan tampilkan ringkasan hasil impor ("48 dari 50 kata berhasil, 2 gagal: baris 12, 31").
- **Data ganda.** Pada format ringkas, `pilihan` disalin ke `wujuh[0].pilihan` **dan** di-spread ke level atas (`...pilihan`). Dua salinan bisa berselisih bila salah satu diedit. Generator memprioritaskan `wujuh`. Tetapkan satu bentuk kanonik, atau tambahkan pemeriksaan konsistensi di validator (6.1).
- **Biaya per kata.** `resolveWordIrabDisplay` memanggil `resolveErabProfileForBook`, yang memanggil `getErabProfiles()`: `localStorage.getItem`, `JSON.parse`, lalu `map(withDefaults)`. Itu terjadi setiap kata. Simpan profil di cache modul dan hapus cache saat `saveErabProfiles` dipanggil. Generator hanya memanggilnya sekali per pembuatan kuis, jadi dampaknya terutama di halaman baca.

---

## 5. Perbaikan UI/UX

### 5.1 Umpan balik dan penjelasan setelah menjawab (B1, dampak terbesar)

Sekarang setelah memilih jawaban hanya ada warna, ikon ✓/✗, dan teks "Jawaban Benar!" selama 2 detik sebelum soal berpindah otomatis. Penjelasan i'rab (`explanationAr`, `explanation`) yang susah payah dibuat mesin baru terlihat di mode review.

**Usulan**

1. Setelah menjawab, tampilkan panel **Penjelasan** (komponen yang sama dengan review) dan tombol **Lanjut** yang manual. Jawaban salah wajib menunggu; jawaban benar boleh otomatis lanjut setelah 1,2 detik atau tombol Lanjut.
2. Pada jawaban salah, tampilkan ringkas "Kamu memilih X, yang tepat Y karena …" dengan satu kalimat.
3. Sediakan pengaturan "Lanjut otomatis" (default: hanya untuk jawaban benar).
4. Akhir sesi: tombol **Ulangi hanya yang salah**.

### 5.2 Keterbacaan teks Arab di opsi (B2)

- Opsi dirender dengan `text-xs md:text-sm` tanpa `font-arabic`. Harakat dan teks Arab di ukuran 12 px hampir tidak terbaca.
- Opsi yang mencampur Arab dan Latin (`الضَّمَّةُ — karena isim mufrad`, `«ن» (kanan atas)`) dirender LTR dalam satu string, sehingga urutan visual tanda kutip dan kurung bisa terbalik.

**Usulan**

- Strukturkan opsi (`{ ar, id }`, lihat 4.1). Tampilkan bagian Arab dengan `font-arabic text-lg md:text-xl` dan `dir="rtl"`, bagian Indonesia dengan teks biasa. Gunakan `<bdi>` bila tetap satu baris.
- Ukuran teks minimal 14 px untuk opsi, dan hindari `text-[10px]` / `text-[11px]` untuk informasi penting (deskripsi mode, hint, badge langkah).

### 5.3 Banner konteks

- Soal bedah segmen menanyakan "potongan «X» pada kata «Y»", tetapi yang disorot adalah **seluruh kata**. Sorot potongan yang ditanyakan di dalam kata (pisahkan teks token menjadi `[sebelum][segmen][sesudah]`).
- Tombol `+` berukuran 32–36 px, di bawah 44 px yang disarankan untuk sentuhan. Tambahkan label yang jelas ("+3 kata sebelumnya" / "+3 kata sesudahnya"), bukan hanya ikon.
- Jendela konteks bawaan berbasis **bab** (`DEFAULT_WINDOW = 4`), sedangkan `extractContextTokens` di generator berbasis **paragraf**. Kedua logika itu sebaiknya satu, supaya `contextTokens` bukan sekadar fallback.
- Badge logat selalu di posisi tetap di atas token. Pada layar kecil dengan `flex-wrap`, badge bisa terpotong. Uji di lebar 320 px.
- Tampilkan **nomor kata dan tombol "Buka di naskah"** agar siswa bisa melompat ke teks asli saat meninjau.

### 5.4 Soal builder dan multi-pilihan

**Builder (`ErabBuilderQuestion`)**

- Langkah pindah setelah 650 ms, sehingga siswa tidak sempat membaca koreksi pada langkah yang salah.
- Setelah selesai tidak ada ringkasan per langkah yang tetap tampil. Pil "Langkah 1/2/3" hanya berwarna.
- Skor bersifat semua-atau-tidak sama sekali, sehingga 3 benar dari 4 langkah sama nilainya dengan 0.
- Judul pendahuluan di setup menyebut "4 langkah", padahal jumlah langkah 2–4 tergantung data kata.

**Usulan**

- Tampilkan jalur yang sudah dipilih sebagai breadcrumb (Isim Mu'rab › Fa'il › Rafa' › …) menggantikan pil "Langkah N".
- Tahan 1,5–2 detik untuk jawaban salah (atau pakai tombol Lanjut), dengan satu baris alasan.
- Beri **skor parsial** (misalnya `benar / jumlahLangkah`) dan tampilkan di review.
- Ganti keterangan di setup menjadi "2–4 langkah bertahap".

**Multi-pilihan (`ErabMultiSelectQuestion`)**

- Skor semua-atau-tidak sama sekali. Beri skor parsial: `max(0, (benarDipilih − salahDipilih) / jumlahBenar)`.
- Di mode review, `explanationAr` untuk multi-wajh sudah berisi `\n` antar wajah (karena `cleanArabicText` di `engine.js` kini merapikan spasi per baris dan mempertahankan `\n`), tetapi jika dirender dalam `<p>` biasa tanpa `whitespace-pre-line` baris tetap menyatu. Tambahkan `whitespace-pre-line`.
- Tombol "Periksa Jawaban" tidak aktif sampai ada satu pilihan. Tambahkan pesan jelas bila jumlah pilihan tidak sama dengan jumlah jawaban benar.

### 5.5 Progres, hasil, dan motivasi

- Tambahkan **bar progres** dan skor berjalan (✓ n · ✗ n), bukan hanya "Pertanyaan 3 dari 10".
- Layar hasil: tampilkan rincian per topik (`concept`): "Jenis kata 4/4, Status 3/5, Logat 1/3". Beri saran satu kalimat ("Perdalam kedudukan majrur oleh huruf jar").
- Berikan teks yang berbeda per rentang skor, bukan "Kuis Selesai!" untuk semua.
- Simpan riwayat per kata dan per topik (localStorage atau akun). Dengan itu bisa dibuat **latihan titik lemah** dan pengulangan berjarak.
- Kini layar hasil menutup kartu pertanyaan dengan overlay penuh. Tambahkan tombol tutup (×) dan `Esc`, dan kembalikan fokus ke tombol terakhir.

### 5.6 Layar pengaturan

- Terlalu banyak pilihan di satu layar (level, fokus, tampilan teks, jumlah, urutan). Tambahkan tombol **"Mulai cepat"** dengan pengaturan rekomendasi berdasarkan data bab.
- Tampilkan jumlah soal yang tersedia di setiap mode (A5) dan sertakan contoh soal singkat saat mode dipilih.
- Input jumlah soal: `handleInputChange` langsung mengembalikan nilai minimum bila kolom dikosongkan, sehingga pengguna tidak bisa menghapus lalu mengetik angka baru. Pakai state string lokal, validasi saat blur. Batas bawah di `onChange` (`1`) dan di `blur` (`minQuestions`, biasanya 5) juga tidak sama.
- Kartu mode bertuliskan tetap "Latihan I'rab Dasar" meski level lain dipilih. Ubah jadi "Latihan I'rab Otomatis".
- Pengaturan "Urutan Soal" muncul di dua tab dengan satu state `isRandomOrder`. Pisahkan atau jadikan satu komponen bersama.
- Ingat pilihan terakhir pengguna per kitab.
- Enam kali pola tombol toggle (`py-2 px-3 rounded-xl border ...`) diulang. Jadikan komponen `SegmentedControl` dan `OptionCard`.

### 5.7 Aksesibilitas

- Beri `role="radiogroup"` / `radio` untuk soal pilihan tunggal dan `aria-pressed` / `checkbox` untuk multi-pilihan.
- Umumkan hasil jawaban dengan `aria-live="polite"` ("Jawaban benar" / "Jawaban kurang tepat").
- Dukungan papan ketik: tombol angka `1–4` memilih opsi, `Enter` untuk Lanjut atau Periksa.
- Kelola fokus: saat soal baru muncul, pindahkan fokus ke judul soal.
- Opsi nonaktif memakai `opacity-55` + `grayscale` + teks `muted`, sehingga kontras bisa di bawah 4,5:1. Cek di mode gelap.
- Hormati `prefers-reduced-motion` untuk `scale-[1.01]`, `animate-in`, dan transisi.
- Tombol tutup memakai karakter `&times;` tanpa area sentuh yang memadai (32 px).

### 5.8 Kualitas pedagogis soal (B3)

- **Distribusi data CSV** menunjukkan ketimpangan. Dari 50 kata ber-`erab_data`, 80 unit analisis, dan 50 kedudukan:
  - Status `jar` 32 dari 50 (64%); `rafa` 13; `nashab` 5.
  - Harf 27 dari 80 unit (34%).
  - `mudhaf_ilaih` 13 dari 50 kedudukan (26%); `majrur_bil_harf` 7; `tabi_majrur_naat` 6.
  - Hanya 1 fi'il mudhari', 3 fi'il madhi, 3 mustatir, 6 ta'alluq, 5 kata multi-wajh.
  - Di CSV ada 16 baris tanpa `erab_data_json` (tanda kurung dan penanda), yang wajar.
  
  Soal acak murni akan didominasi "Mudhaf Ilaih" dan "Jar". Mode lanjut sering terkunci karena data tidak cukup.
- **Stratifikasi**: saat memilih kandidat, bagi per `concept` atau kedudukan dan ambil secara bergilir, sehingga kedudukan langka tetap muncul.
- **Pengecoh bertingkat**: pilih pengecoh yang masuk akal (status sama, kategori dekat), bukan acak dari seluruh daftar. Soal "kedudukan" sekarang mengacak dari seluruh `KEDUDUKAN_LIST`. Karena `bolehJenis` hampir seragam untuk isim, tidak ada penyaringan nyata. Siswa bisa menyingkirkan pengecoh hanya dari harakat kata. Contoh pendekatan: 2 pengecoh dari status yang sama, 1 dari status berbeda; naikkan kesulitan dengan memperbanyak pengecoh sepadan.
- **Petunjuk bertahap**: tombol "Petunjuk" (mis. tampilkan harakat, tampilkan jenis kata, tampilkan kata sebelumnya) dengan pengurangan skor kecil.
- **Terjemahan kata** (kolom `Terjemahan Kata` di CSV) belum dipakai di kuis. Bisa dipakai sebagai petunjuk makna.
- **Jenis soal baru yang bernilai**: "temukan kesalahan i'rab" (tampilkan penjelasan yang diubah satu bagian), dan "susun kalimat i'rab" dengan menyusun potongan frasa menjadi `engine.arabText`.

### 5.9 Peluang pengembangan dari file tambahan **[baru]**

**Level baru: I'rab Jumlah (mahall)**

`jumlahRules.js`, `resolveJumlahIrab`, dan `CONTOH_KALIMAT_LATIHAN.jumlahContoh` (dengan `startTokenIdx` dan `endTokenIdx`) sudah menyediakan taksonomi dan mesin penjelasannya, tetapi kuis belum memakainya. Usulan tiga jenis soal:

1. "Apakah jumlah «…» memiliki mahall i'rab?" (dua kategori: `laha_mahall` dan `la_mahalla_laha`).
2. "Jumlah «…» berkedudukan sebagai apa?" dengan opsi dari `JUMLAH_LAHA_MAHALL` atau `JUMLAH_LA_MAHALLA_LAHA`. Kelompokkan pengecoh menurut `statusKey` supaya masuk akal.
3. "Jumlah «…» termasuk jenis apa?" (fi'liyyah, ismiyyah, syibh jumlah).

`QuizContextBanner` perlu mendukung sorotan **rentang** (`targetRange: [start, end]`), bukan hanya satu kata. Penjelasan bisa diambil dari `resolveJumlahIrab(...).arabText`. Dua CSV yang saya telaah tidak memuat data jumlah, jadi **lokasi penyimpanan data jumlah di `lessonData` perlu dipastikan**.

**Integrasi dengan flashcard**

`AppContext` sudah punya `addFlashcard(pointer)` yang butuh `bookSlug` dan `chapterSlug`. Di layar review, tambahkan tombol "Simpan kata ini ke flashcard" untuk soal yang dijawab salah. Prasyaratnya sama dengan perbaikan A4: `Quiz` harus menerima `bookSlug` dan `chapterSlug`.

**Riwayat kuis**

Infrastrukturnya sudah ada: `useLocalStorage` untuk cache lokal, dan pola sinkronisasi Supabase berdebounce 600 ms seperti pada flashcard. Riwayat per kata dan per topik (5.5) bisa mengikuti pola itu.

---

## 6. Data, Validasi, dan Pengujian

### 6.1 Validator data materi (P1)

Buat skrip (dijalankan di CI atau saat impor CSV) yang memeriksa setiap `erab_data_json`:

- Parsing JSON berhasil (saat ini 50 dari 50 valid, bagus).
- `jenis`, `kedudukan`, `status`, `kategori`, `bina`, `subJenis` ada di kamus `grammaticalData.js`. Kedudukan harus sesuai `bolehJenis`.
- Kombinasi `kategori` + `status` ada di `TANDA_IRAB_MATRIX`.
- `tabi.targetText` dan `taalluq.targetText` ada di paragraf yang sama (dibandingkan tanpa harakat).
- `Rumus Logat` konsisten dengan `ERAB_TO_LOGAT_MAP` (lihat A3).
- Kolom yang kosong seluruhnya (`Kamus`, `Makna Pegon (Jawa)`) dilaporkan sebagai peringatan.
- **[baru]** Baris dengan JSON rusak dilaporkan lengkap dengan nomor baris (lihat 4.7).
- **[baru]** Salinan data ganda (`wujuh[0].pilihan` dan level atas) harus konsisten.
- **[baru]** Semua ID kedudukan di `KEDUDUKAN_LIST`, `ERAB_TO_LOGAT_MAP`, `JUMLAH_LAHA_MAHALL`, dan `relationships.js` berasal dari satu kamus (lihat A9).
- **[baru]** Kata dengan `wujuh.length >= 2` ditandai sebagai khusus `multi_wajh` (lihat A7).

### 6.2 Unit test generator (P1)

`generateErabQuiz` hampir murni, jadi mudah diuji, terutama dengan RNG ber-seed. Pakai dua CSV sebagai fixture. Properti yang diuji untuk **setiap** soal:

1. Tepat satu opsi benar (kecuali multi), tidak ada teks opsi kembar.
2. Jumlah opsi 4 (atau minimal 3).
3. **Tidak ada kebocoran format**: semua opsi memiliki pola yang sama (kehadiran tanda kurung, panjang dalam rentang wajar, ada/tidak ada harakat).
4. Pengecoh logat tidak punya simbol+posisi sama dengan jawaban benar.
5. Pengecoh tidak berasal dari ranah yang mustahil (isim vs fi'il).
6. Jumlah soal tidak melebihi hasil `estimateAvailableQuestions`.
7. Test regresi untuk setiap baris tanda di matriks lewat `getBiTandaAr` dan `resolveIrab`.

### 6.3 Satu sumber kebenaran logat (P1) **[diperbarui — sebagian besar selesai]**

Fondasi satu sumber kebenaran logat sudah diimplementasikan di `src/lib/logat/index.js` (`buildLogatIndex`, `getActiveLogatIndex`) dan `src/lib/logat/positions.js` dengan `rumus-logat-unified.json` / Supabase sebagai acuan tunggal, sedangkan tabel statis `LOGAT_TO_ERAB_MAP` dan `POSITIONAL_LOGAT_MAP` di `logatMapping.js` sudah dihapus.

Yang masih tersisa:
- Ubah `ERAB_TO_LOGAT_MAP` di `logatMapping.js` dari IIFE saat import menjadi fungsi `getErabToLogatMap()` agar selalu sinkron ketika data Supabase dimuat asinkron.
- Tambahkan validasi konflik saat build/test untuk pasangan `(symbol, position)` yang berbagi lebih dari satu `kedudukanId`.

---

## 7. Peta Jalan yang Disarankan

**Tahap 1: Kebenaran dan kebocoran (1 sprint)**

- A1 format opsi seragam dan petunjuk jumlah jawaban.
- A2 perbaikan soal matbu'.
- A3 pastikan data CSV/materi selaras dengan `rumus-logat-unified.json`, ubah `ERAB_TO_LOGAT_MAP` jadi `getErabToLogatMap()`, dan saring pengecoh logat ambigu.
- A4 `markLessonComplete` idempoten dengan ambang skor dan bersihkan timer.
- A5 `estimateAvailableQuestions`, pesan hasil kosong, dan informasi jumlah soal.
- A6 audit matriks tanda dan fallback diam-diam (log peringatan).
- **[baru]** A7 kata multi-wajh hanya untuk soal multi-wajh (atau grading multi-jawaban).
- **[baru]** A4 diperluas: teruskan `bookSlug` ke `Quiz` dan buat `markLessonComplete` idempoten.
- **[baru]** Snapshot konfigurasi admin saat kuis dimulai (4.5).

**Tahap 2: Pengalaman belajar (1–2 sprint)**

- Panel penjelasan dan tombol Lanjut manual (5.1).
- Tampilan Arab yang benar di opsi (5.2).
- Sorot segmen pada banner (5.3).
- Skor parsial dan jalur builder (5.4).
- Progres, ringkasan per topik, dan "ulangi yang salah" (5.5).
- Perbaikan layar pengaturan dan input jumlah soal (5.6).

**Tahap 3: Fondasi kode (1–2 sprint)**

- Skema opsi dan soal, `gradeAnswer` (4.1).
- Registry builder dan peta renderer (4.2).
- `analyzeLesson` sekali jalan dan lazy explanation (4.3).
- `utils/shuffle.js`, `key={question.id}`, `useReducer` (4.4, 4.5).
- Validator data dan test generator (6.1, 6.2).

**Tahap 4: Pengembangan lanjutan**

- Stratifikasi dan pengecoh bertingkat (5.8).
- Riwayat belajar dan latihan titik lemah (5.5).
- Petunjuk bertahap dan jenis soal baru (5.8).
- Aksesibilitas penuh (5.7).
- **[baru]** Level I'rab Jumlah (5.9), tombol simpan ke flashcard, dan riwayat kuis tersinkron.
- **[baru]** Satu sumber penjelasan (A8) dan penyatuan template ta'alluq dan tabi' (A9) bila belum selesai di tahap 3.

---

## 8. Status Pertanyaan Konfirmasi **[diperbarui]**

**Sudah terjawab dari file tambahan**

1. *Apakah `toggleLessonComplete` benar-benar toggle?* Ya. Selain itu, pemanggilan satu argumen jatuh ke `bookSlug = 'matan-taqrib'` (A4).
2. *Apakah `resolveErabProfileForBook` bisa `null`?* Tidak. Namun untuk kitab tanpa `irabProfileId`/`irabProfileData`, ia jatuh ke `getActiveProfile()` yang bergantung pada `localStorage` perangkat (A8). `defaultProfiles.js` (`lengkap`, `ringkas`, `talil`) kini selalu dimuat dari kode via `kutub_erab_profiles_v2`.
3. *Apakah ada rencana penyimpanan riwayat?* Infrastruktur sudah ada (`useLocalStorage` dan sinkronisasi Supabase untuk flashcard). Yang perlu diputuskan adalah apakah riwayat kuis memakai pola yang sama (5.9).

**Masih terbuka**

1. Apakah materi CSV lama perlu diselaraskan dengan `rumus-logat-unified.json` (`mudhaf_ilaih`: `مض` bawah vs `مإ` atas pada CSV; `tabi_majrur_naat`: `ن` bawah vs atas pada CSV)? (A3)
2. Apakah data kata mencatat `ال` atau idhafah untuk isim ghairu munsharif? Di kode yang saya baca tidak ada penanda seperti itu, dan `kategori` tidak membawa kondisinya. (A6)
3. Di mana data jumlah (klausul) disimpan pada `lessonData`? (5.9)
4. Apakah kuis harus mengikuti `irabDisplayMode` per kitab (wizard, manual, atau keduanya), atau tetap hanya memakai teks wizard? (A8)
5. Isi `adminService`, `flashcardService`, dan `appConfig.quizConfig` masih perlu dilihat bila ingin memverifikasi bagian yang bergantung padanya.