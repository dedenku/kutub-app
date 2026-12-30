# Rencana Integrasi Bertahap: Game 3D "Gerbang I'rab"

Dokumen ini merangkum rencana integrasi game arcade **Gerbang I'rab** (`arcade-game/gerbang_i_rab (1).html`) ke dalam **Kutub App** secara modular, aman terhadap ukuran *bundle*, dan terhubung langsung dengan data Wizard I'rab (`erab_data`) serta sistem belajar yang sudah ada.

---

## Tujuan Arsitektur

1. **Zero Bloat pada Bundle Utama:** Library `three` di-isolasi dalam *chunk* terpisah (`vendor-three`) dan hanya dimuat via `React.lazy()` saat pengguna membuka mode *Gerbang I'rab*.
2. **Satu Sumber Soal & Kamus:**
   - **Halaman Arcade Mandiri (`/arcade`):** Fitur **gratis untuk semua user yang sudah login** (*login-gated*, tanpa syarat PRO/beli kitab) yang memuat bank soal khusus arcade hasil kurasi/kelolaan admin di Studio (dengan fallback 12 kalimat bawaan).
   - **Mode Bab Kitab (`ErabQuizSetup.jsx`):** Memakai data `erab_data` bab kitab melalui adaptor `gerbangIrabAdapter.js` (mendukung cakupan **Bab Ini Saja** maupun **Seluruh Kitab** dengan filter hak akses bab dan pointer `bookSlug`/`chapterSlug` asli).
3. **Pengelolaan Soal via Studio (`/studio/arcade`):** Admin/penyusun dapat menambah, mengedit, mengaktifkan/menonaktifkan, mengimpor dari bank bawaan atau dari bab kitab, serta menyinkronkan soal halaman arcade mandiri ke Supabase.
4. **Terintegrasi dengan Ekosistem Belajar:** Mendukung pencatatan ke `quizHistory.js`, penyimpanan kata salah ke **Flashcard**, dan kontrol aktif/nonaktif dari `/admin/settings`.

---

## Tahap 1: Fondasi Teknis, Adaptor Soal, & Mesin 3D Modular

**Fokus:** Memindahkan kode game standalone menjadi modul React + Three.js yang bersih dari *memory leak* serta memiliki adaptor soal 3-jalur.

1. **Instalasi & Isolasi Chunk (`package.json`, `vite.config.js`)**
   - Pasang `three` sebagai dependency (`npm install three`).
   - Tambahkan aturan `manualChunks` di `vite.config.js` agar `three` masuk ke chunk `vendor-three` tersendiri dan tidak membebani halaman baca/katalog.
2. **Adaptor Bank Soal 3-Gerbang (`src/utils/gerbangIrabAdapter.js`)**
   - **Sumber A (Bank Kurasi Bawaan):** Memindahkan 12 kalimat dasar + metadata level dari file HTML standalone sebagai fallback & mode latihan bebas tanpa kitab.
   - **Sumber B (Data `erab_data` Bab / Seluruh Kitab):** Menggunakan `analyzeLesson()` dari `erabQuizGenerator.js` untuk satu bab (`buildGerbangPoolFromLesson`) maupun gabungan banyak bab dalam satu kitab (`buildGerbangPoolFromBook`) dengan filter hak akses bab, stratifikasi lintas bab, serta tetap menyimpan `bookSlug`, `chapterSlug`, `pIndex`, dan `wIndex` asli. Menghasilkan soal **tepat 3 opsi** (sesuai 3 jalur gerbang `LX = [-3.2, 0, 3.2]`):
     - **Level 1 (Jenis Kata):** Isim, Fi'il, Harf (`JENIS_KATA`).
     - **Level 2 (Kedudukan):** 1 kedudukan benar + 2 pengecoh berbeda grup dari `KEDUDUKAN_LIST` (dengan pengecoh bertingkat sesuai `defaultStatus`).
     - **Level 3 (Status I'rab):** Rafa', Nashab, Jar (atau Rafa', Nashab, Jazm untuk *fi'il mudhari'*), diambil langsung dari `pilihan.status` — bukan menebak harakat akhir agar akurat untuk tanda *niyabah* & *muqaddarah*.
   - **Konteks Kalimat Ringkas:** Memotong konteks menjadi jendela `contextTokens` (maks. 3–4 kata sebelum & sesudah kata target) agar kartu soal `#q` tetap ringkas di layar HP.
   - **Penjelasan & Harakat:** Mengambil penjelasan Arab (`arabText`) & Indonesia (`indoText`) dari `resolveIrab()` / `buildExplanation()`.
3. **Engine Audio & Canvas 3D Terpisah**
   - `src/components/arcade/gerbangSfx.js`: Helper Web Audio API (`sfxMove`, `sfxOk`, `sfxBad`, `sfxPhase`) dengan dukungan mute (`gi-muted`).
   - `src/components/arcade/GerbangIrabCanvas.jsx`: Komponen pembungkus Three.js (*scene*, siklus Siang/Senja/Malam, karakter Santri Putra/Putri, gerbang berlabel kanvas, mode High vs Low-Poly) dengan **cleanup penuh** saat unmount (`cancelAnimationFrame`, `removeEventListener`, `dispose` geometri/material/tekstur/renderer).

---

## Tahap 2: Komponen Game Lengkap & Jalur Akses Aplikasi

**Fokus:** Menyediakan UI game lengkap (HUD, menu pilih karakter/kualitas/level, feedback, rekap kesalahan) dan menghubungkannya ke rute serta menu belajar.

1. **Komponen Utama Game (`src/components/arcade/GerbangIrabGame.jsx`)**
   - Mengelola state permainan (`menu` | `play` | `fb`), skor, beruntun (*streak*), nyawa (`3`), naik level otomatis tiap 6 benar, antrean *spaced repetition* soal salah (`gi-missed`), mode santai (`prefers-reduced-motion`), mode gundul, dan kontrol sentuh/keyboard (`ArrowLeft/Right`, `A/D`, `1/2/3`, `Enter/Space`).
   - **Layar Rekap Kesalahan:** Menampilkan daftar kalimat yang dijawab keliru beserta penjelasan dari `engine.js`. Jika dimainkan dari bab kitab, tampilkan tombol **"Simpan ke Flashcard"** (`addFlashcard`).
2. **Halaman Arcade Mandiri (`/arcade`) — Gratis untuk User Login (`src/pages/ArcadePage.jsx` + `App.jsx`)**
   - Dilindungi oleh pemeriksaan login (`useAuth()` / `ProtectedRoute`): **semua user yang sudah login bisa bermain gratis** tanpa langganan PRO maupun pembelian kitab; user yang belum login diarahkan/diminta masuk terlebih dahulu dengan ajakan login yang jelas.
   - Memuat `GerbangIrabGame` secara `React.lazy()` menggunakan bank soal arcade aktif dari Supabase (hasil kelolaan Studio `/studio/arcade`), dengan fallback ke 12 kalimat bawaan jika database belum diisi.
   - Tambahkan tautan/akses di navigasi utama (mis. menu/kartu Arcade di Beranda) yang dapat disembunyikan otomatis bila `enableArcadeQuiz === false`.
3. **Integrasi ke Halaman Kuis Bab (`ErabQuizSetup.jsx` & `Quiz.jsx`)**
   - Tambahkan opsi/tombol **"Mainkan Mode Arcade (Gerbang I'rab 3D)"** di layar setup kuis bab (aktif jika `erabWordCount >= MIN_ERAB_QUIZ_WORDS`), dengan pemilih cakupan **`Bab Ini Saja`** vs **`Seluruh Kitab`** (hanya bab yang dapat diakses user), sehingga santri bisa memilih antara **Kuis Formal (Analisis Mendalam)** atau **Arcade 3D (Refleks Cepat)** langsung dari kitab yang sedang dibaca.

---

## Tahap 3: Studio Pengelola Soal Arcade, Sinkronisasi, & Pengujian

**Fokus:** Fitur Studio untuk mengelola soal halaman arcade mandiri, sinkronisasi riwayat belajar, kontrol admin, dan verifikasi kualitas.

1. **Service & Skema Penyimpanan Soal Arcade (`src/services/arcadeQuestionService.js`)**
   - Menyimpan daftar soal halaman `/arcade` secara terpusat di Supabase (mis. melalui `system_settings` / `arcade_questions` atau key khusus dengan pola serupa `rumusLogatService.js`), lengkap dengan cache lokal dan fallback ke 12 kalimat bawaan (`DEFAULT_ARCADE_SENTENCES`).
   - Struktur tiap entri kalimat mendukung: `id`, `words` (teks Arab berharakat), `targets` (indeks kata, `jenis`: isim/fiil/harf, `kedudukan`, `status` i'rab, dan `explanation`), `isActive`, serta `source` (`builtin` | `manual` | `imported`).
2. **Halaman Studio Pengelola Soal Arcade (`src/pages/studio/StudioArcadePage.jsx` + rute `/studio/arcade`)**
   - Dilindungi `<AdminRoute>` di `App.jsx` dan diberi tombol akses cepat di `StudioDashboard.jsx` (sejajar dengan tombol **Editor Rumus Logat**).
   - Fitur utama di Studio:
     - **Daftar & Filter Kalimat Soal:** Cari kalimat, filter berdasarkan level/status aktif, dan toggle aktif/nonaktif per soal.
     - **Editor Kalimat & Kata Target:** Tambah/edit kalimat Arab berharakat, klik kata untuk menandai target uji (Jenis Kata, Kedudukan dari `KEDUDUKAN_LIST`, Status I'rab, serta catatan penjelasan), lengkap dengan pratinjau tampilan gundul vs berharakat.
     - **Impor Cepat dari Bab Kitab (`erab_data`):** Pilih kitab & bab yang sudah ber-`erab_data`, lalu tarik kalimat/kata target ke bank soal `/arcade` agar penyusun tidak perlu mengetik ulang dari nol.
     - **Reset / Muat Bank Bawaan:** Tombol untuk memulihkan 12 kalimat bawaan dari *Gerbang I'rab*.
     - **Simpan ke Cloud (Supabase):** Menyimpan perubahan sehingga langsung tersedia bagi seluruh user di `/arcade`.
3. **Integrasi Riwayat Kuis (`quizHistory.js`)**
   - Catat hasil jawaban mode bab dari *Gerbang I'rab* ke `recordQuizAnswers()` agar kata yang sering salah di game juga terdeteksi pada **"Latihan Titik Lemah"** di kuis utama.
4. **Pengaturan Global Admin (`app-config.js`, `IdentitySettingsTab.jsx`, `AdminSettingsPage.jsx`, `AppContext.jsx`)**
   - Tambahkan flag `enableArcadeQuiz: true` di `quizConfig` agar admin dapat mengaktifkan atau menonaktifkan mode game *Gerbang I'rab* secara global (baik di `/arcade` maupun di `ErabQuizSetup`).
5. **Pengujian & Verifikasi**
   - Unit test Vitest untuk `gerbangIrabAdapter.js` (memastikan selalu menghasilkan 3 opsi unik, 1 benar, tidak ada duplikat, konteks ringkas, dan dukungan mode Gundul) serta validasi struktur soal dari `arcadeQuestionService.js`.
   - Verifikasi `eslint`, `vitest`, dan `npm run build` (memastikan `vendor-three` terpisah sebagai chunk lazy-loaded dan tidak membengkakkan bundle awal).
