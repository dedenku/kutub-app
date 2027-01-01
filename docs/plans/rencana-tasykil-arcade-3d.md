# Rencana Implementasi: Kuis Tasykil Mode Arcade 3D (Gerbang Tasykil)

Dokumen ini merancang penerapan mode permainan 3D bergaya **Gerbang I'rab** (`GerbangIrabCanvas` + `GerbangIrabGame`) untuk **Kuis Tasykil** (tebak harakat kata gundul) dengan konsep ***running text* berurutan**.

---

## 1. Tujuan & Prinsip Desain

1. **Reuse Mesin 3D & Game Loop yang Sudah Ada:** Menggunakan kembali `GerbangIrabCanvas.jsx` (Three.js, siklus 5 waktu Pagi–Siang–Sore–Malam–Shubuh tiap 10 soal, karakter Putra/Putri, efek suara `gerbangSfx.js`) dan `GerbangIrabGame.jsx` (HUD ringkas, mode *Lari Terus / Skip Penjelasan*, rekap kesalahan, simpan ke Flashcard).
2. ***Running Text* Berurutan:** Soal berjalan berurutan mengikuti alur naskah (bukan acak), sehingga santri membaca teks kitab secara mengalir:
   - Kata sebelum target yang sudah dijawab tampil berharakat (ditandai hijau jika benar atau koreksi jika salah).
   - Kata target saat ini tampil **gundul** dengan sorotan kuning.
   - Kata setelah target tampil gundul menunggu giliran, dan jendela teks terus bergeser maju mengikuti jawaban santri.
3. **Akhir Permainan yang Jelas:** Game berakhir apabila **soal habis (Khatam / Selesai)** atau **nyawa habis (`lives <= 0`)**.
4. **3 Pilihan Cakupan Soal:**
   - **Bab Ini Saja (`chapter`)**: Hanya kata tasykil pada bab yang sedang aktif.
   - **Bab Ini → Akhir (`from_chapter`)**: Mulai dari bab yang sedang aktif/terpilih dan berlanjut berurutan hingga bab terakhir yang dapat diakses.
   - **Seluruh Kitab (`book`)**: Mulai dari bab pertama hingga bab terakhir yang dapat diakses.

---

## 2. Tahapan Implementasi

### Tahap 1: Adaptor Soal Tasykil Sekuensial (`src/utils/tasykilArcadeAdapter.js`)
1. **Penyaringan & Normalisasi Opsi (Konsisten dengan `TasykilMode.jsx`):**
   - Ekstrak `correctAnswer` dari `wordData.berharakat` (dibersihkan dari simbol logat internal).
   - Normalisasi `wordData.tasykil_options`, buang item yang sama persis dengan `correctAnswer`, dan deduplikasi antar-pengecoh.
   - Hanya kata yang menyisakan minimal `1` pengecoh yang masuk ke pool.
2. **Pembentukan Pool Berurutan (`buildTasykilArcadePoolFromLesson` & `buildTasykilArcadePoolFromBook`):**
   - **Urutan Tetap Naskah:** Iterasi paragraf `pIndex` dan kata `wIndex` secara berurutan (tanpa pengacakan urutan soal). Untuk `buildTasykilArcadePoolFromBook`, mendukung opsi `startChapterSlug` (untuk mode **`Bab Ini → Akhir`**) dan memfilter bab sesuai hak akses user.
   - **Data *Running Text*:** Simpan konteks jendela di sekitar kata target (`words`, `targetIdx`, `targetBerharakat`, `targetGundul`, serta metadata posisi/bab seperti `chapterTitle`, `pIndex`, `wIndex`) agar kartu soal bisa merender *running text* yang mengalir mengikuti progres.
   - **Opsi Gerbang (`opts`):** Ambil `correctAnswer` + maksimal `2` pengecoh acak dari `tasykil_options` yang tersisa (total **3 opsi** bila pengecoh `>= 2`, atau **2 opsi** bila pengecoh `1`), dengan format `{ l: '', a: optionText, ok: optionText === correctAnswer }`.
   - **Penjelasan Otomatis:** Jika `wordData.erab_data` tersedia, isi `explanation` & `explanationAr` melalui `resolveWordIrabDisplay()`.

### Tahap 2: Penyesuaian `GerbangIrabCanvas.jsx` & `GerbangIrabGame.jsx`
1. **Dukungan `gameMode = 'irab' | 'tasykil'`:**
   - **Urutan Sekuensial (`seqIndex`):** Pada mode `'tasykil'`, soal diambil berurutan `pool[seqIndex]` dari `0` sampai `pool.length - 1` (tanpa pengulangan acak).
   - **Kondisi Selesai:** Jika `seqIndex >= pool.length` dan nyawa masih ada, tampilkan layar **Selesai / Khatam** pada menu ringkasan (lengkap dengan skor akhir, akurasi, dan rekap kesalahan jika ada). Jika nyawa habis (`lives <= 0`), tampilkan layar **Game Over**.
   - **Papan Gerbang 3D & Tombol Jalur:** Jika `opt.l` kosong (mode Tasykil), tampilkan teks Arab (`opt.a`) berukuran besar di tengah papan gerbang 3D dan tombol jalur; dukung **2 atau 3 jalur gerbang** secara dinamis sesuai jumlah opsi.
   - **Kartu *Running Text*:** Tampilkan progres (`Soal X / Total` + nama bab), kata sebelum target yang sudah dijawab tampil berharakat, kata target tampil **gundul** disorot kuning, dan kata setelahnya tampil gundul.

### Tahap 3: Integrasi UI di `LearningToolbar.jsx` & `BookPage.jsx`
1. **`LearningToolbar.jsx` (Tab Latihan → Kartu Mode Latihan Tasykil):**
   - Tambahkan pemilih 3 cakupan (**Bab Ini**, **Bab Ini → Akhir**, **Seluruh Kitab**) bila kitab memiliki lebih dari 1 bab, serta tombol **"Arcade 3D (Tasykil)"** (aktif bila `enableArcadeQuiz !== false` dan `features.tasykil !== false`).
2. **`BookPage.jsx`:**
   - Perluas `arcadeLaunchConfig` untuk mendukung `mode: 'erab' | 'tasykil'` dan `scope: 'chapter' | 'from_chapter' | 'book'`.

### Tahap 4: Pengujian & Verifikasi
- Unit test Vitest untuk `tasykilArcadeAdapter.js` (penyaringan duplikat, urutan sekuensial, cakupan `chapter` / `from_chapter` / `book`, dan filter hak akses bab).
- Verifikasi `eslint`, `vitest run`, dan `npm run build`.
