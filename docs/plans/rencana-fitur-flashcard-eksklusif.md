# Rencana Implementasi: Fitur Flashcard SRS Eksklusif (VIP & Sewa Kitab)

> **Status:** Draft Rencana Arsitektur & Implementasi  
> **Tanggal:** 2 Desember 2026  
> **Referensi Awal:** `flash-card-refs/FlashcardPage.jsx`, `flash-card-refs/LessonContent.jsx`  
> **Target File Utama:** `src/lib/srs.js`, `src/utils/flashcardAccess.js`, `src/utils/flashcardService.js`, `src/contexts/AppContext.jsx`, `src/pages/FlashcardPage.jsx`, `src/components/learning/Word.jsx`, `src/components/learning/LessonContent.jsx`, `src/components/learning/LearningToolbar.jsx`, `src/components/ui/BottomSlider.jsx`, `src/pages/BookPage.jsx`

---

## 1. Latar Belakang & Kesesuaian dengan Model Bisnis

Fitur **Flashcard Muroja'ah (*Spaced Repetition System* / SM-2)** memungkinkan santri menghafal kosakata kitab kuning yang ditandai langsung saat membaca teks Arab. Untuk meningkatkan nilai langganan pada `kutub-app`, fitur ini dirancang **eksklusif bagi pelanggan VIP dan penyewa/pemilik kitab**:

1. **Nilai Tambah Komersial yang Kuat:** Membaca kitab dapat dinikmati sesuai bab gratis/sewa, sementara fitur *muroja'ah* personal (SRS, konteks progresif, integrasi kamus/i'rab/pegon) menjadi keunggulan pembeda bagi pelanggan berbayar.
2. **Pembatasan Granular Berbasis Kepemilikan:**
   - **VIP Aktif (`isPro === true`):** Bebas menyimpan dan mempelajari flashcard dari **seluruh kitab**.
   - **Sewa / Kepemilikan Kitab Tertentu:** Hanya dapat menyimpan dan mempelajari flashcard dari **kitab yang status sewanya/kepemilikannya aktif**.
   - **Pengguna Gratis / Tamu:** Tidak dapat menggunakan flashcard, termasuk pada kitab yang gratis dibaca (`isFree === true`).
3. **Proteksi Data Saat Masa Aktif Habis (*Soft-Lock*, Bukan Hapus Data):**
   - Saat masa VIP atau sewa kitab berakhir, **kartu tidak dihapus** dari penyimpanan agar riwayat hafalan santri aman.
   - Kartu dari kitab yang masa sewanya habis otomatis berstatus **Terkunci (`locked`)**: tidak bisa dibuka untuk latihan muroja'ah dan tombol tambah kata di halaman baca terkunci hingga user memperpanjang sewa atau mengaktifkan VIP.

---

## 2. Matriks Hak Akses (`src/utils/flashcardAccess.js`)

Dibuat satu modul tunggal sebagai *Single Source of Truth* untuk otorisasi flashcard (terpisah dari `hasBookAccess(slug, isFree)` agar kitab gratis tidak otomatis membuka flashcard bagi non-pelanggan):

| Status Pengguna | Simpan Kata di Kitab `X` | Akses Halaman `/flashcard` | Kartu yang Bisa Dipelajari |
| :--- | :--- | :--- | :--- |
| **Tamu (Belum Login)** | ❌ Terkunci (Ajakan Login & VIP/Sewa) | ❌ Terkunci (Layar Eksklusif) | Tidak ada |
| **Login Gratis (Tanpa VIP & Tanpa Sewa)** | ❌ Terkunci (Ajakan VIP / Sewa Kitab `X`) | ❌ Terkunci (Layar Eksklusif) | Tidak ada |
| **Penyewa Kitab `X` (Aktif)** | ✅ Diizinkan untuk `X` saja | ✅ Terbuka | Hanya kartu milik kitab `X` |
| **Pembeli Kitab `X` (`buy` / `lifetime` / `gift`)** | ✅ Diizinkan untuk `X` saja (selamanya) | ✅ Terbuka | Hanya kartu milik kitab `X` |
| **Penyewa Kitab `X` (Kedaluwarsa)** | ❌ Terkunci (Ajakan Perpanjang) | ❌ Terkunci jika tidak ada kitab lain yang aktif | Kartu kitab `X` berstatus 🔒 Terkunci |
| **VIP Aktif (`isPro === true`)** | ✅ Diizinkan di semua kitab | ✅ Terbuka penuh | Semua kartu lintas kitab |
| **VIP Kedaluwarsa** | Mengikuti sewa per-kitab yang tersisa | ❌ Terkunci jika tidak punya sewa aktif | Hanya kitab yang masih punya sewa aktif (jika ada) |
| **Admin (`isAdmin === true`)** | ✅ Diizinkan penuh | ✅ Terbuka penuh | Semua kartu (untuk QA & redaksi) |

### Fungsi Helper Utama di `src/utils/flashcardAccess.js`
1. `canUseFlashcardForBook(bookSlug, auth)`:
   - Return `false` jika `!auth?.user` atau `!bookSlug`.
   - Return `true` jika `auth.isAdmin || auth.isPro`.
   - Cek `auth.userPurchases`: return `true` jika ada record dengan `p.book_slug === bookSlug` dan `(!p.expires_at || new Date(p.expires_at) > new Date())`.
   - *Catatan:* Tidak menerima parameter `isBookFree` agar kitab gratis tetap mewajibkan VIP/kepemilikan untuk akses flashcard.
2. `hasAnyFlashcardAccess(auth)`:
   - Return `true` jika user sudah login dan (`isAdmin || isPro || ada minimal 1 userPurchases yang masih aktif`).
3. `partitionFlashcardsByAccess(flashcards, auth)`:
   - Memisahkan daftar kartu menjadi:
     - `accessibleCards`: kartu yang `canUseFlashcardForBook(card.bookSlug, auth)` bernilai `true`.
     - `lockedCards`: kartu yang `canUseFlashcardForBook(card.bookSlug, auth)` bernilai `false`.
     - `lockedBookSlugs`: daftar unik `bookSlug` yang sedang terkunci.

---

## 3. Arsitektur Data Kartu & Algoritma SRS

### 3.1 Algoritma SM-2 (`src/lib/srs.js`)
Mengadopsi dan merapikan logika SM-2 dari referensi:
- `RATING`: `{ AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 }`
- `updateCardMetrics(card, rating)` menghitung `repetitions`, `interval`, `easeFactor` (minimal `1.3`), dan `nextReviewDate` (ISO timestamp).
- `createInitialFlashcardMetrics()` menyediakan nilai awal (`repetitions: 0`, `interval: 0`, `easeFactor: 2.5`, `nextReviewDate: now`).

### 3.2 Skema Pointer Kartu Flashcard (Hemat Kuota, Tanpa Duplikasi Teks)
Database dan penyimpanan lokal **hanya menyimpan pointer lokasi kata + metrik SRS** (~160 byte per kartu), tanpa menyimpan teks Arab, terjemahan, Pegon, I'rab, kamus, maupun array kalimat paragraf:

```json
{
  "id": "safinatun-najah::bab-wudhu::0-4",
  "bookSlug": "safinatun-najah",
  "chapterSlug": "bab-wudhu",
  "pIndex": 0,
  "wIndex": 4,
  "repetitions": 0,
  "interval": 0,
  "easeFactor": 2.5,
  "nextReviewDate": "2026-12-02T10:30:00.000Z",
  "createdAt": "2026-12-02T10:30:00.000Z"
}
```

#### Resolusi Konten Real-Time di Klien (`src/utils/flashcardService.js`)
Saat halaman `/flashcard` dibuka:
1. Kumpulkan daftar unik `bookSlug` dari kartu yang aktif/diizinkan (`accessibleCards`).
2. Ambil naskah bab menggunakan `fetchChaptersFromSupabase(bookSlug)` (dan metadata judul/fitur kitab dari `useLibrary()` / `books`), lalu cache di memori selama sesi agar tidak fetch berulang.
3. Hydrate setiap pointer `(bookSlug, chapterSlug, pIndex, wIndex)` dengan mencari bab melalui `matchChapter()` dan membaca langsung `chapter.textData[pIndex][wIndex]` serta daftar kata paragraf `chapter.textData[pIndex]` untuk fitur *Progressive Context Stepper*.
4. **Keuntungan Tambahan:** Bila admin memperbaiki harakat, terjemahan, Pegon, atau I'rab di Studio, flashcard santri **otomatis menampilkan versi terbaru** tanpa perlu sinkronisasi ulang.

### 3.3 Skema Database Supabase Paling Minimum (`user_flashcards`) & Cache Lokal
Untuk mendukung sinkronisasi lintas perangkat sekaligus menghemat kuota gratis Supabase secara ekstrem:
- **1 Baris per User (Bukan 1 Baris per Kata):**
  ```sql
  CREATE TABLE public.user_flashcards (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    cards JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  -- RLS: auth.uid() = user_id untuk SELECT, INSERT, UPDATE
  ```
- **Efisiensi Kuota:** 500 kartu hanya memakan ~80 KB dalam 1 baris tunggal (dan hanya 1 kali `SELECT` saat user login/membuka flashcard + 1 `UPSERT` ter-*debounce* saat ada perubahan).
- **Cache Lokal (`localStorage`) per Akun (`src/contexts/AppContext.jsx`):**
  - Disimpan di `kutubFlashcards_${user.id}` untuk respons UI instan (0 ms) dan tetap bisa diakses saat offline sementara, lalu disinkronkan ke `user_flashcards` di Supabase.
- Menyediakan helper konteks:
  - `flashcards`, `setFlashcards`
  - `addFlashcard(pointerPayload)` (mencegah duplikasi berdasar `id`)
  - `removeFlashcard(cardId)`
  - `updateFlashcard(cardId, metrics)`
  - `isWordInFlashcards(cardId)`
- Konfigurasi baru di `src/config/app-config.js`:
  - `defaultFeatures.enableFlashcardPopup: true` (opsi pop-up ikon flashcard di atas kata).
  - `flashcard: { maxContextLevel: 5 }`.

---

## 4. Desain UI/UX & Alur Interaksi

```mermaid
flowchart TD
    UserClick[User Ketuk / Klik Ganda Kata] --> CheckPopup{enableFlashcardPopup aktif?}
    CheckPopup -- Ya --> FloatingBtn[Tampil Pop-up Ikon Mengambang di Atas Kata]
    CheckPopup -- Tidak --> SliderOnly[Akses via BottomSlider saat I'rab/Kamus dibuka]
    FloatingBtn --> CheckAuth{VIP atau Sewa Kitab Aktif?}
    SliderOnly --> CheckAuth
    CheckAuth -- Ya --> SaveCard[Simpan / Hapus Kartu ke Koleksi User]
    CheckAuth -- Tidak --> PaywallModal[Tampilkan Ajakan Upgrade VIP / Sewa Kitab]
```

### 4.1 Pop-up Ikon di Atas Kata (`Word.jsx` & `LessonContent.jsx`)
- **Penempatan Non-Destruktif:** Ikon mengambang (`position: absolute`, melayang di atas `wordRef`, `z-30`, `pointer-events-auto`) sehingga **tidak memengaruhi kotak layout flex maupun pengukuran garis *hairline* `ResizeObserver`** di `ProseParagraphBlock`.
- **Visual Pop-up:** Pill kompak berisi ikon Bookmark/Flashcard:
  - Jika user punya akses (`canUseFlashcardForBook === true`):
    - Belum tersimpan: ikon tambah/bookmark (`+ Simpan` atau ikon bookmark garis) -> klik untuk menyimpan + efek visual/toast singkat.
    - Sudah tersimpan: ikon bookmark terisi (`Tersimpan`, warna `primary`) -> klik untuk melepas/hapus dari koleksi.
  - Jika user **belum** punya akses VIP/sewa kitab ini:
    - Tampilkan ikon kecil dengan simbol gembok/mahkota (opsional atau saat diklik membuka modal info *"Fitur Flashcard Eksklusif VIP / Penyewa Kitab"* beserta tombol ke Katalog/Checkout).
- **Auto-Close:** Klik di luar area kata (`!e.target.closest('.word-container')`) atau scroll/ganti bab menutup pop-up aktif.
- **Konfigurasi User di Sidebar Kanan (`LearningToolbar.jsx` & `DisplaySettings.jsx`):**
  - Pada tab **Tampilan -> Opsi Lanjutan & Preferensi**, tambahkan toggle checkbox:
    - **Label:** `Ikon Flashcard di Atas Kata`
    - **Sub-label:** `Tampilkan tombol cepat simpan kata saat teks diketuk`
    - **State:** `settings.enableFlashcardPopup !== false`
  - Jika user mematikan toggle ini, pop-up di atas kata tidak muncul saat mengetuk teks sehingga pembacaan lebih bersih, namun tombol simpan flashcard tetap tersedia di `BottomSlider.jsx`.

### 4.2 Integrasi di `BottomSlider.jsx`
- Di header atau di bawah judul kata `BottomSlider.jsx` (mode `irab` / kata), tambahkan tombol aksi cepat:
  - Status **Akses Aktif**: `"Simpan ke Flashcard"` / `"Tersimpan di Flashcard"` (toggle langsung).
  - Status **Akses Terkunci**: tombol bertanda gembok `"Flashcard (VIP / Sewa)"` yang mengarahkan atau membuka info berlangganan.

### 4.3 Redesign Halaman `/flashcard` (`src/pages/FlashcardPage.jsx`)
Menyelaraskan seluruh desain ke token tema dinamis Shadcn (`bg-card`, `text-foreground`, `text-primary`, `border-border`) dan memperbaiki *stale closure* pada *keyboard shortcuts*:

1. **Access Gate (Layar Terkunci Eksklusif):**
   - Jika `!user`: tampilkan halaman ajakan masuk akun Google + pengenalan fitur Flashcard Eksklusif.
   - Jika user login namun `!hasAnyFlashcardAccess`: tampilkan kartu **Eksklusif VIP & Sewa Kitab**:
     - Jika user pernah memiliki kartu yang tersimpan sebelumnya (dari VIP/sewa yang sudah habis): tampilkan info *"Anda memiliki **N kartu hafalan tersimpan** yang sedang terkunci. Aktifkan kembali VIP atau perpanjang sewa kitab untuk melanjutkan muroja'ah tanpa kehilangan progres."*
     - Tombol CTA langsung ke `/katalog` (untuk sewa kitab atau aktivasi VIP).

2. **Tab 1: Latihan Muroja'ah (*Study Mode*):**
   - Hanya memproses antrean jatuh tempo dari `accessibleCards` (kartu dari kitab yang aktif disewa atau semua kartu jika VIP).
   - **Toolbar Kontrol Sesi:**
     - Progress bar sesi + jumlah kartu jatuh tempo tersisa.
     - Tombol **Acak Urutan** (*Shuffle*).
     - Tombol **Toggle Harakat Sisi Depan** (`ح` / `حَ`).
     - **Progressive Context Stepper (`0` s.d. `+5` kata)** untuk memunculkan konteks kata sebelum/sesudah dalam paragraf.
     - **Filter Kitab Cepat** (opsional di atas sesi jika user VIP punya kartu dari banyak kitab).
   - **Sisi Depan Kartu:** Menampilkan kata Arab target (gundul/berharakat sesuai toggle) dan konteks kalimat sesuai stepper, plus badge nama Kitab & Bab.
   - **Sisi Belakang Kartu:**
     - Header: Tombol **"Lihat Konteks"** (`/book/${card.bookSlug}?bab=${card.chapterSlug}&focusWord=${card.pIndex}-${card.wIndex}`).
     - **Konten Utama (Selalu Tampil):** Lafaz Arab berharakat + **Terjemahan Bahasa Indonesia (Latin)** berukuran besar & jelas.
     - **Opsi Tombol Pengungkapan Tambahan (Pill Toggles):**
       - **`📖 Kamus`**: Membuka panel catatan `card.kamus` **dan** lookup `<DictionaryContent arabicWord={card.berharakat} bookFeatures={bookFeatures} />` (otomatis menghormati filter kamus global & per-kitab dari kitab asal kartu).
       - **`🏷️ I'rab`**: Membuka panel analisis tata bahasa Arab (`card.irab`) dengan font Arab RTL yang jelas.
       - **`✍️ Pegon`**: Membuka panel makna gandul Pegon (`pegon_id`, `pegon_su`, `pegon_jv`) lengkap dengan pemilih dialek kecil jika kartu memiliki lebih dari 1 dialek Pegon.
       - Setiap tombol hanya aktif jika data tersedia (atau menampilkan status *"Tidak ada data"* bila kosong) dan bisa di-toggle tanpa membuat tampilan belakang kartu penuh sesak secara default.
   - **Rating & Navigasi:** 4 tombol SM-2 (`Lagi`, `Sulit`, `Baik`, `Mudah`), *keyboard shortcut* (`Spasi` buka, `1–4` nilai) menggunakan ref state terbaru agar bebas *stale closure*, *touch swipe* mobile, serta animasi kartu keluar dan konfeti saat sesi tuntas.

3. **Tab 2: Koleksi Kata (*Manage Mode*):**
   - **Ringkasan Statistik (4 Kartu):** Total Kartu, Jatuh Tempo Aktif, Kartu Terkunci (jika ada sewa habis), dan Rata-rata *Ease Factor*.
   - **Filter & Pencarian:** Pencarian teks Arab/terjemahan, dropdown **Filter Kitab**, dropdown **Filter Bab/Pelajaran**, dan pengurutan kolom.
   - **Indikator Kartu Terkunci:** Jika sebagian sewa kitab sudah habis (sementara kitab lain masih aktif), baris kartu dari kitab kedaluwarsa ditandai lencana 🔒 `Sewa Berakhir` dengan tombol shortcut menuju `/katalog` (tombol *"Lihat Konteks"* dinonaktifkan sementara untuk kartu terkunci).
   - **Tanpa Ekspor/Impor JSON:** Tidak ada tombol Ekspor maupun Impor file JSON karena seluruh pointer & progres SRS tersinkron otomatis ke akun pengguna.

---

## 5. Deep-Link Konteks & Navigasi

### 5.1 Dukungan `?bab=...&focusWord=...` (`BookPage.jsx` & `LessonContent.jsx`)
- Di `BookPage.jsx`: saat URL memiliki query `?bab=...&focusWord=...`, pertahankan parameter `focusWord` saat `IntersectionObserver` melakukan sinkronisasi URL dan beri jeda aman agar scroll bab selesai lebih dulu.
- Di `Word.jsx` & `LessonContent.jsx`:
  - Berikan atribut DOM `id={`word-${pIndex}-${wIndex}`}` (atau scoped per bab) pada setiap `Word`.
  - Di `LessonContent.jsx`, baca `focusWord` dari query URL: scroll halus (`scrollIntoView({ behavior: 'smooth', block: 'center' })`) ke kata sasaran, nyalakan highlight kuning/aksen selama beberapa detik, dan buka *flashcard popup* jika aktif.

### 5.2 Titik Masuk ke Halaman `/flashcard`
1. **`src/App.jsx`:** Daftarkan lazy route `/flashcard` -> `<FlashcardPage />`.
2. **`src/components/layout/Header.jsx`:** Tambahkan link navigasi **"Flashcard"** (hanya tampil atau menampilkan ikon kunci jika belum berakses, beserta badge jumlah kartu jatuh tempo bila ada akses aktif).
3. **`src/components/profile/UserProfileDropdown.jsx`:** Tambahkan item menu **"Pusat Menghafal (Flashcard)"** dengan badge jumlah kartu jatuh tempo / status VIP.
4. **`src/components/learning/LearningToolbar.jsx` (Tab `Latihan`):** Tambahkan kartu aksi **"Flashcard Muroja'ah"** yang menampilkan jumlah kartu tersimpan/jatuh tempo dari kitab yang sedang dibaca (atau status kunci jika belum VIP/sewa kitab ini).

---

## 6. Tahapan Eksekusi Implementasi

```mermaid
flowchart LR
    T1[Tahap 1: SRS, Access Helper & AppContext] --> T2[Tahap 2: Integrasi Reader, BottomSlider & Toolbar]
    T2 --> T3[Tahap 3: Halaman FlashcardPage & Paywall]
    T3 --> T4[Tahap 4: Navigasi, Deep-Link focusWord & Uji Coba]
```

### Tahap 1: Fondasi Logika SRS, Otorisasi, Skema DB & State Global
- Siapkan migrasi SQL tabel `user_flashcards` (1 baris per user, kolom `user_id`, `cards` JSONB, `updated_at`, serta kebijakan RLS).
- Buat `src/lib/srs.js` (algoritma SM-2 & helper metrik).
- Buat `src/utils/flashcardAccess.js` (`canUseFlashcardForBook`, `hasAnyFlashcardAccess`, `partitionFlashcardsByAccess`).
- Buat `src/utils/flashcardService.js` (fetch/upsert `user_flashcards` + resolver konten pointer `(bookSlug, chapterSlug, pIndex, wIndex)` dari `fetchChaptersFromSupabase`).
- Perbarui `src/config/app-config.js` (tambah `enableFlashcardPopup: true` di `defaultFeatures` dan `flashcard.maxContextLevel`).
- Perbarui `src/contexts/AppContext.jsx` (sinkronisasi state `flashcards` per `user.id` dengan cache `localStorage` + *debounced* sync ke Supabase).

### Tahap 2: Integrasi di Reader Kitab & Pengaturan Sidebar Kanan
- Perbarui `src/components/learning/Word.jsx` untuk mendukung render pop-up ikon mengambang di atas kata dan `id` elemen DOM yang konsisten.
- Perbarui `src/components/learning/LessonContent.jsx` untuk manajemen `activeFlashcardWordId`, auto-close klik luar, pengiriman konteks paragraf, serta modal/prompt saat user tidak berhak menyimpan.
- Perbarui `src/components/learning/LearningToolbar.jsx` (dan `DisplaySettings.jsx`) untuk menambahkan toggle **"Ikon Flashcard di Atas Kata"** dan kartu akses di tab **Latihan**.
- Perbarui `src/components/ui/BottomSlider.jsx` untuk menambahkan tombol simpan/hapus flashcard (plus pengecekan akses VIP/Sewa).

### Tahap 3: Pembuatan Halaman `/flashcard` (`src/pages/FlashcardPage.jsx`)
- Implementasikan *Access Gate* / *Paywall* eksklusif VIP & Sewa Kitab.
- Implementasikan Tab **Latihan Muroja'ah** dengan terjemahan sebagai jawaban utama dan 3 tombol opsi (`Kamus`, `I'rab`, `Pegon`) serta `<DictionaryContent />` terintegrasi.
- Implementasikan Tab **Koleksi Kata** lengkap dengan filter per-kitab, status kartu terkunci saat sewa habis, dan statistik (tanpa ekspor/impor JSON).

### Tahap 4: Routing, Navigasi, Deep-Link & Verifikasi
- Daftarkan route `/flashcard` di `src/App.jsx`.
- Tambahkan pintasan navigasi di `src/components/layout/Header.jsx` dan `src/components/profile/UserProfileDropdown.jsx`.
- Implementasikan `?focusWord=` di `src/pages/BookPage.jsx` dan `src/components/learning/LessonContent.jsx`.
- Verifikasi skenario:
  1. **Tamu & User Gratis:** Membuka kitab gratis/preview -> ikon pop-up / tombol BottomSlider mengarah ke ajakan VIP/Sewa; akses `/flashcard` memunculkan layar eksklusif.
  2. **Penyewa Kitab A (Aktif):** Bisa simpan & muroja'ah kata dari Kitab A; tidak bisa simpan kata dari Kitab B (jika kitab B terbaca sebagian bab gratis).
  3. **Sewa Kitab A Habis:** Kartu Kitab A tersimpan aman tapi tidak dapat dibuka untuk muroja'ah; saat sewa diperpanjang atau naik ke VIP, seluruh kartu otomatis terbuka kembali.
  4. **Toggle Sidebar Kanan:** Mematikan *"Ikon Flashcard di Atas Kata"* menghilangkan pop-up mengambang di reader tanpa mengganggu garis *hairline*, sementara tombol di `BottomSlider` tetap berfungsi.
  5. **Sisi Belakang Flashcard:** Terjemahan langsung tampil; tombol `Kamus`, `I'rab`, dan `Pegon` bisa dibuka-tutup secara mandiri.
  6. **Build Produksi:** Jalankan `npm run build` dan pastikan zero error.
