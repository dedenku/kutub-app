# Saran UI/UX Sorogan Studio (CMS Pengelola Kitab)

Dokumen ini merangkum seluruh saran beserta solusi konkretnya, berdasarkan screenshot dashboard dan kode `StudioPage.jsx`, `StudioDashboard.jsx`, dan `StudioEditor.jsx`.

**Ringkasan diagnosis:** fondasinya sudah baik (statistik, filter, pengelompokan per kitab, preview BookPage), tetapi CMS ini masih terasa seperti *alat developer*, belum *alat kerja editor konten*. Tiga masalah utamanya: (1) aksi berisiko dan kegagalan yang tidak terlihat, (2) antarmuka terlalu padat dan penuh informasi teknis, (3) editor per-kata terlalu panjang dan belum membantu mengisi data.

## Daftar Isi

1. [Bug dan risiko yang harus diperbaiki dulu](#1-bug-dan-risiko-yang-harus-diperbaiki-dulu)
2. [Dashboard](#2-dashboard)
3. [Editor](#3-editor)
4. [Keputusan arsitektur](#4-keputusan-arsitektur)
5. [Roadmap pengerjaan](#5-roadmap-pengerjaan)

---

## 1. Bug dan risiko yang harus diperbaiki dulu

### 1.1 Aksi kitab jatuh ke kitab pertama saat "Semua Kitab" aktif

**Masalah.** Tombol Publikasikan, Edit Manifest, dan Tambah Bab memakai `availableBooks[0]?.slug || 'matan-taqrib'` bila `selectedBookSlug === 'all'`. Editor bisa mengira sedang mempublikasikan semua kitab, padahal hanya satu (dan bukan yang dimaksud).

**Solusi.** Nonaktifkan aksi tersebut sampai satu kitab dipilih, atau munculkan dialog "Pilih kitab".

```jsx
const activeBook = selectedBookSlug !== 'all'
  ? availableBooks.find(b => b.slug === selectedBookSlug)
  : null;

<button
  disabled={!activeBook}
  title={activeBook ? `Publikasikan ${activeBook.title}` : 'Pilih satu kitab dulu'}
  className="... disabled:opacity-40 disabled:cursor-not-allowed"
>
  Publikasikan
</button>
```

Alternatif yang lebih ramah: pindahkan aksi khusus kitab (Manifest, Publikasikan, Tambah Bab) ke **header kartu kitab**, sehingga targetnya selalu jelas (lihat bagian 2.1).

### 1.2 Kegagalan simpan ke Supabase tidak terlihat

**Masalah.** `handleSaveLesson` dan `handleSaveManifest` menelan error dengan `console.warn`, lalu toast tetap "berhasil". Editor mengira data aman padahal belum tersimpan di server.

**Solusi.** Lacak status sinkronisasi dan tampilkan secara jujur.

```jsx
const handleSaveLesson = async (lessonId, updatedData) => {
  let synced = true;
  try {
    await saveChapterToSupabase(updatedData);
  } catch (err) {
    synced = false;
    console.error('Gagal menyimpan bab ke Supabase:', err);
  }

  // ...update localMasterIndex seperti sebelumnya, tambahkan:
  // metadata.syncStatus = synced ? 'synced' : 'error';

  setToast({
    show: true,
    type: synced ? 'success' : 'error',
    message: synced
      ? 'Bab tersimpan dan tersinkron.'
      : 'Tersimpan lokal, tetapi gagal sinkron ke Supabase. Coba lagi.',
  });
};
```

Lalu tampilkan lencana "Gagal sinkron" di baris bab yang bermasalah, lengkap dengan tombol **Coba lagi**.

### 1.3 Toast bertipe `error` tampil biru

**Masalah.** Styling toast hanya menangani `success` dan `warning`; `error` (dipakai oleh Backup) jatuh ke `bg-blue-600`.

**Solusi.**

```jsx
const TOAST_STYLE = {
  success: 'bg-emerald-600',
  warning: 'bg-amber-600',
  error:   'bg-red-600',
  info:    'bg-blue-600',
};

<div className={`... text-white ${TOAST_STYLE[toast.type] ?? TOAST_STYLE.info}`}>
```

Sekalian, ganti ikon `CheckCircle2` menjadi ikon sesuai tipe (`AlertTriangle`, `XCircle`), dan ekstrak logika toast ke hook `useToast` agar tidak ada `setTimeout` manual yang berulang.

### 1.4 "Hapus bab" hanya menghapus dari state lokal

**Masalah.** `handleDeleteLesson` hanya memfilter `localMasterIndex`. Setelah refresh, bab muncul lagi karena data dibaca dari `import.meta.glob`. Pesan "dihapus sementara" belum cukup jelas.

**Solusi (pilih salah satu):**

- **Terbaik:** jadikan Supabase sumber utama (bagian 4), lalu gunakan *soft delete* (`deleted_at`) dengan fitur **Pulihkan** selama 30 hari.
- **Sementara:** ubah teks dialog menjadi jelas ("Bab hanya disembunyikan sampai halaman dimuat ulang"), atau simpan daftar bab tersembunyi di `localStorage`.

### 1.5 Format data kata tidak konsisten

**Masalah.** Import Excel menghasilkan `simbol_logat` dan `tasykil_options` sebagai **array**, sedangkan `handleProcessText` di editor membuatnya **string kosong** (`''`).

**Solusi.** Satukan formatnya di satu fungsi normalisasi (periksa apakah `normalizeLessonData` sudah menangani ini).

```js
export const normalizeWord = (w) => ({
  ...w,
  simbol_logat: Array.isArray(w.simbol_logat) ? w.simbol_logat : [],
  tasykil_options: Array.isArray(w.tasykil_options)
    ? w.tasykil_options
    : (w.tasykil_options ? String(w.tasykil_options).split(',').map(s => s.trim()).filter(Boolean) : []),
});
```

Dan ubah `handleProcessText` agar membuat `simbol_logat: []` dan `tasykil_options: []`.

---

## 2. Dashboard

### 2.1 Rapikan toolbar (paling terlihat dampaknya)

**Masalah.** Ada 8 kontrol dengan bobot visual sama dan 4 warna tombol solid. Di screenshot, kolom pencarian menyusut jadi ikon kecil dan "Tambah Bab Baru" turun baris. Aksi *Manifest* muncul tiga kali (link kecil, tombol indigo, tombol per kitab).

**Solusi: hierarki aksi.**

| Level | Isi | Bentuk |
|---|---|---|
| Utama | **+ Tambah Bab** | Tombol solid hijau (satu-satunya) |
| Sekunder | Import Excel | Tombol outline |
| Global (menu) | Backup JSON, Panduan Import, Buka/Ciutkan Sub-bab | Menu "⋯ Lainnya" |
| Per kitab | Manifest, Publikasikan, Tambah Bab | Di header kartu kitab |

Susunan baris toolbar: `[ 🔍 Pencarian lebar (flex-1) ] [ Filter status ] [ Import ] [ + Tambah Bab ] [ ⋯ ]`. Beri `min-w-[240px]` pada pencarian agar tidak menyusut.

Di header kartu kitab: tombol **Publikasikan** (dengan penanda jumlah perubahan yang belum terbit, mis. "Publikasikan · 3"), **Manifest**, dan **+ Bab**. Karena berada di kartu kitab, masalah 1.1 otomatis hilang.

### 2.2 Ganti path file dengan informasi untuk editor

**Masalah.** Baris bab menampilkan `../../data/books/.../1-mukadimah.json`, informasi developer yang mengambil ruang utama.

**Solusi.** Tampilkan kelengkapan, jumlah kuis, dan waktu edit; path pindah ke tooltip atau menu ⋯ ("Salin path").

```
[1] Mukadimah Nadhom  [Gratis]  [Terbit]
    مقدمة المنظومة
    Terjemahan ███████░░ 82%  ·  Pegon ████░░░░░ 40%  ·  5 kuis  ·  diedit 2 jam lalu
```

Fungsi bantu penghitung kelengkapan:

```js
export function getCompleteness(lesson) {
  const words = (lesson.textData || [])
    .flat()
    .filter(w => w.berharakat && !w.isNewLine && !w.isShatrDivider && !w.isBaitDivider);
  const total = words.length;
  const pct = (pred) => (total ? Math.round((words.filter(pred).length / total) * 100) : 0);

  return {
    totalWords: total,
    translation: pct(w => w.terjemahan?.trim()),
    pegon: pct(w => w.pegon_id || w.pegon),
    quizCount: lesson.quizData?.length ?? 0,
  };
}
```

> Catatan: item di `lessons` (indeks) kemungkinan tidak memuat `textData`. Hitung dari `lessonsMap[lesson.id]` dan simpan hasilnya di `useMemo`.

### 2.3 Tambahkan status siklus hidup

Tambahkan status yang eksplisit pada tiap bab:

| Status | Arti | Warna lencana |
|---|---|---|
| `Draf` | Belum lengkap / belum pernah diterbitkan | Abu-abu |
| `Siap terbit` | Lulus checklist kesiapan | Biru |
| `Terbit` | Sudah ada di Supabase dan identik | Hijau |
| `Berubah` | Diedit setelah terbit | Kuning |
| `Gagal sinkron` | Simpan ke server gagal | Merah |

Tambahkan filter status ini di toolbar, dan pada header kitab tampilkan ringkasan seperti "18 bab · 15 terbit · 3 draf". Ini menjawab pertanyaan utama editor: *"Apa yang belum dipublikasikan?"*

### 2.4 Statistik yang bisa ditindaklanjuti

Kartu "Bab Pro" dan "Bab Gratis" bersifat informatif saja. Ganti atau tambahkan kartu yang mengarah ke tindakan, dan buat kartu bisa diklik sebagai filter:

- **Perlu perhatian:** "3 bab belum lengkap" → klik untuk menyaring.
- **Belum dipublikasikan:** "2 perubahan" → klik untuk menyaring, atau langsung publikasikan.
- **Kitab kosong:** "Al-Ajurrumiyah belum punya bab" (kasus 0 bab di screenshot) → beri *empty state* dengan tombol "Tambah bab pertama" / "Import dari Excel".

### 2.5 Aksi baris: kurangi risiko salah klik

- Pertahankan **Edit** sebagai satu-satunya aksi terlihat.
- Pindahkan **XLSX**, **Duplikat**, **Salin path**, dan **Hapus** ke menu ⋯.
- Ubah chevron ekspansi menjadi kontrol yang jelas (mis. "3 sub-bab ▾") supaya fungsinya tidak ambigu.
- Kartu "2 Bab Terdaftar" tampak seperti tombol (gaya chip sama dengan Manifest). Jadikan teks biasa agar tidak menyesatkan.

### 2.6 Urutan bab dengan drag & drop

`handleUpdateOrder` sudah ada di `StudioPage`, tetapi belum ada pegangan drag di UI. Gunakan `@dnd-kit/sortable`:

```jsx
<SortableContext items={bookLessons.map(l => l.id)} strategy={verticalListSortingStrategy}>
  {bookLessons.map(lesson => <SortableLessonRow key={lesson.id} lesson={lesson} />)}
</SortableContext>
```

Tambahkan ikon pegangan `GripVertical` di kiri nomor, dan renumber otomatis setelah drop. Sediakan juga alternatif keyboard (aksesibilitas bawaan dnd-kit).

### 2.7 Pencarian global dan command palette

Tambahkan `Ctrl/⌘+K` (mis. pustaka `cmdk`) yang mencari judul, teks Arab, dan nama kitab, lalu lompat langsung ke bab. Perbesar cakupan pencarian dashboard agar juga mencocokkan isi teks (bukan hanya `title`, `titleArabic`, `path`), dengan indeks yang dibuat sekali di `useMemo`.

### 2.8 Import Excel dengan pratinjau dan laporan error

**Masalah.** `handleImportExcel` langsung membuat bab dan membuka editor; error hanya lewat `alert()`. Hasil yang salah baru terlihat setelah masuk editor.

**Solusi.** Pisahkan parsing dari efek samping, lalu tampilkan dialog pratinjau.

```js
// utils/importLesson.js
export function parseLessonWorkbook(workbook, defaults) {
  const warnings = [];
  const lesson = { /* ...hasil parsing yang sekarang ada di handleImportExcel... */ };

  if (!lesson.title || lesson.title === 'Imported Lesson') warnings.push('Judul latin tidak ditemukan di sheet Info.');
  if (!lesson.textData.length) warnings.push('Sheet Materi kosong.');
  // contoh: jawaban kuis di luar rentang opsi
  lesson.quizData.forEach((q, i) => {
    if (q.correctAnswer >= q.options.length) warnings.push(`Kuis #${i + 1}: kunci jawaban di luar pilihan.`);
  });

  return { lesson, warnings };
}
```

Dialog pratinjau menampilkan: *"Ditemukan 1 bab · 214 kata · 8 soal · 3 peringatan"*, daftar peringatan, dan tombol **Lanjut ke editor** / **Batal**. Tambahkan juga **tautan unduh templat Excel** kosong di dialog yang sama, sehingga panduan format tidak perlu dicari terpisah.

### 2.9 Perbaikan kecil lainnya

- Ganti emoji 📖 di header kitab dengan sampul kitab atau ikon `BookOpen`.
- Tambahkan *skeleton loading* saat manifest dan data dimuat.
- Tambahkan sortir (urutan manual, terakhir diedit, judul) dan pengelompokan sub-bab yang lebih tegas (indentasi + garis penghubung).
- Pastikan target sentuh minimal 40 px dan kontras teks abu-abu kecil (`text-[11px] text-slate-400`) cukup, terutama untuk mode gelap.

---

## 3. Editor

### 3.1 Simpan otomatis, peringatan keluar, dan pintasan keyboard

**Masalah.** Hanya ada `handleSave` manual dan tidak ada penanda perubahan belum tersimpan. Editor bisa mengerjakan bab berjam-jam; kehilangan pekerjaan adalah risiko terbesar.

**Solusi.**

```jsx
// 1. Dirty state
const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(lessonData));
const isDirty = useMemo(() => JSON.stringify(lessonData) !== savedSnapshot, [lessonData, savedSnapshot]);
// (untuk bab besar, ganti dengan penghitung versi yang naik di setiap handleChange)

// 2. Peringatan saat menutup tab
useEffect(() => {
  if (!isDirty) return;
  const handler = (e) => { e.preventDefault(); e.returnValue = ''; };
  window.addEventListener('beforeunload', handler);
  return () => window.removeEventListener('beforeunload', handler);
}, [isDirty]);

// 3. Draf otomatis ke localStorage (debounce)
useEffect(() => {
  const t = setTimeout(() => {
    try { localStorage.setItem(`studio-draft:${draftKey}`, JSON.stringify(lessonData)); } catch {}
  }, 1500);
  return () => clearTimeout(t);
}, [lessonData, draftKey]);

// 4. Ctrl/Cmd+S
useEffect(() => {
  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); handleSave(); }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}, [handleSave]);
```

Saat editor dibuka, jika ada draf yang lebih baru dari data tersimpan, tampilkan banner: *"Ada draf yang belum disimpan dari 14:32. Pulihkan? [Pulihkan] [Buang]"*.

Tampilkan indikator di bilah atas: `● Belum tersimpan` / `✓ Tersimpan · 2 menit lalu` / `⚠ Gagal sinkron`. Tambahkan **undo/redo** (`Ctrl+Z` / `Ctrl+Shift+Z`) dengan tumpukan riwayat pada `lessonData`, atau pustaka seperti `use-undo`.

### 3.2 Bilah atas menempel (sticky) dengan checklist kesiapan

Ganti tab bernomor "1. / 2. / 3." (mengesankan wizard linear) dengan tab biasa, dan buat bilah atas yang selalu terlihat berisi: judul bab, indikator simpan, tombol **Preview**, **Simpan**, dan **Checklist**.

```js
export function getReadiness(lesson) {
  const c = getCompleteness(lesson);
  return [
    { ok: !!lesson.title?.trim(),        label: 'Judul latin terisi' },
    { ok: !!lesson.titleArabic?.trim(),  label: 'Judul Arab terisi' },
    { ok: c.totalWords > 0,              label: 'Teks Arab tersedia' },
    { ok: c.translation === 100,         label: `Terjemahan kata lengkap (${c.translation}%)` },
    { ok: !!lesson.fullTranslation?.trim(), label: 'Terjemahan lengkap bab terisi' },
    { ok: c.quizCount > 0,               label: 'Minimal 1 soal kuis' },
  ];
}
```

Tombol **Tandai siap terbit** hanya aktif jika semua item hijau (atau boleh dilewati dengan konfirmasi untuk item non-wajib seperti Pegon).

### 3.3 Editor teks: dua mode, bukan satu daftar panjang

**Masalah.** `handleProcessText` memecah teks per spasi dan tiap kata menjadi baris berkolom 12. Bab 300 kata berarti scroll sangat panjang dan semua kolom terbuka sekaligus.

**Solusi: dua mode yang bisa dialihkan.**

1. **Mode Teks + Inspector (untuk pengerjaan utama).** Teks Arab tampil seperti tampilan pembaca (RTL, per paragraf). Klik satu kata untuk memilihnya; panel samping menampilkan semua kolom kata itu (terjemahan, i'rab, kamus, logat, pegon ID/SU/JV, tasykil, format). Warna kata menandakan status: abu = kosong, kuning = sebagian, hijau = lengkap.
2. **Mode Tabel (untuk isi massal).** Grid ala spreadsheet dengan navigasi `Tab` / `Enter` / panah, dan virtualisasi baris agar tetap ringan.

```jsx
import { useVirtualizer } from '@tanstack/react-virtual';

const rowVirtualizer = useVirtualizer({
  count: flatWords.length,
  getScrollElement: () => scrollRef.current,
  estimateSize: () => 52,
  overscan: 10,
});
```

Tambahkan juga:

- Filter **"Tampilkan hanya kata yang belum diterjemahkan"** dan tombol **"Lompat ke kata kosong berikutnya"** (`Alt+↓`).
- Indikator kelengkapan per paragraf dan per bab di header ("Paragraf #2 · 41/60 kata terisi").
- Aksi massal: pilih beberapa kata, lalu terapkan format (judul, baris baru) atau hapus.

### 3.4 Bantuan pengisian data

Ini fitur dengan nilai terbesar bagi kecepatan kerja.

**a. Memori terjemahan.** Bila kata yang sama sudah diterjemahkan di bab lain (atau di paragraf sebelumnya), sarankan otomatis.

```js
// Bangun sekali dari seluruh lessonsMap
function buildTranslationMemory(allLessons) {
  const counts = new Map(); // gundul -> Map(terjemahan -> jumlah)
  for (const lesson of allLessons) {
    for (const w of (lesson.textData || []).flat()) {
      if (!w.gundul || !w.terjemahan?.trim()) continue;
      const inner = counts.get(w.gundul) ?? new Map();
      inner.set(w.terjemahan, (inner.get(w.terjemahan) ?? 0) + 1);
      counts.set(w.gundul, inner);
    }
  }
  const memory = new Map();
  for (const [gundul, inner] of counts) {
    memory.set(gundul, [...inner.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t));
  }
  return memory; // gundul -> [terjemahan tersering, ...]
}
```

Di UI: saat kolom terjemahan kosong dan fokus, tampilkan chip saran ("mengetahui", "kabar"). Setelah mengisi satu kata, tawarkan **"Terapkan ke 6 kemunculan lain di bab ini"**.

**b. Saran AI (opsional, tetap dikontrol editor).** Tombol "Sarankan" per paragraf untuk terjemahan, i'rab, atau pegon. Catatan penting untuk konten kitab:

- Panggil lewat **backend** (mis. Supabase Edge Function), jangan taruh API key di sisi klien.
- Tandai hasilnya `verified: false` dan tampilkan dengan gaya berbeda (mis. teks miring/latar kuning) sampai editor menekan **Terima**.
- Jangan pernah menerbitkan bab yang masih berisi saran belum terverifikasi (masukkan ke checklist kesiapan).

**c. Draf kuis otomatis.** Tombol "Buat draf soal dari teks bab" pada tab Kuis, dengan pola yang sama: hasil berupa draf yang harus ditinjau.

### 3.5 Preview berdampingan

**Masalah.** Preview BookPage berupa modal layar penuh, sehingga editor harus bolak-balik.

**Solusi.** Di layar lebar (≥1280 px), tampilkan layout dua kolom: editor di kiri, `BookPage` langsung di kanan yang diperbarui dengan debounce. Klik kata di preview akan memilih kata itu di editor (dan sebaliknya). Pada layar kecil, pertahankan modal yang sekarang.

### 3.6 Tab Metadata: sembunyikan detail teknis

Nama file, path, dan tombol salin (`handleCopyFilenameOnly`, `handleCopyFullPath`, `handleCopyJSON`) berguna, tetapi bukan alur utama.

- Buat nama file dan slug **otomatis** dari nomor urut + judul.
- Kumpulkan semua opsi teknis di panel lipat **"Lanjutan"** (path, salin JSON, unduh JSON/XLSX).
- Tampilkan status akses (Gratis/Pro) sebagai toggle yang jelas dengan penjelasan singkat dampaknya bagi pembaca (teks yang sekarang sudah ada dapat dipertahankan).

### 3.7 Tab Kuis

- Pratinjau soal seperti tampilan pembaca, tepat di samping form.
- Validasi langsung: kunci jawaban harus ada di antara opsi, tidak ada opsi kembar, dan penjelasan tidak kosong.
- Duplikat soal, urutkan dengan drag & drop, dan acak urutan opsi.

---

## 4. Keputusan arsitektur

**Temuan.** Dari kode, daftar bab dibaca dari file lokal lewat `import.meta.glob('../../data/**/*.{json,mdx}')`, sedangkan penyimpanan ke Supabase berjalan terpisah (`saveChapterToSupabase`, `saveBookToSupabase`). Hasilnya ada **dua sumber kebenaran**, yang menjadi penyebab kebingungan seperti "hapus yang kembali", "publikasi manual", dan "tersimpan di mana?".

**Rekomendasi.** Jadikan **Supabase sumber utama** untuk CMS; file JSON hanya untuk backup/ekspor. Dengan begitu banyak fitur di atas menjadi lebih mudah dibangun.

Kolom yang disarankan pada tabel bab:

| Kolom | Fungsi |
|---|---|
| `status` | draft / ready / published |
| `updated_at`, `updated_by` | "diedit 2 jam lalu oleh ..." |
| `published_at`, `published_version` | Mendeteksi status "Berubah" |
| `deleted_at` | Soft delete + pemulihan |
| `sort_order` | Urutan hasil drag & drop |
| `completeness` (jsonb) | Cache persentase untuk dashboard cepat |

Tabel tambahan `chapter_versions (chapter_id, snapshot, created_at, created_by)` memungkinkan **riwayat versi** dan tombol "Kembalikan ke versi ini". Bila kelak ada lebih dari satu editor, tambahkan *optimistic locking* (`updated_at` dibandingkan saat menyimpan) agar tidak saling menimpa.

---

## 5. Roadmap pengerjaan

### Tahap 1: Cepat (sekitar 1–2 hari)

- [ ] Nonaktifkan aksi kitab saat "Semua Kitab" (1.1)
- [ ] Tampilkan kegagalan simpan dan perbaiki warna toast `error` (1.2, 1.3)
- [ ] Perjelas pesan hapus bab (1.4)
- [ ] Satukan format `simbol_logat` / `tasykil_options` (1.5)
- [ ] Rapikan toolbar + menu "⋯ Lainnya" (2.1)
- [ ] Baris bab menampilkan kelengkapan, bukan path (2.2)
- [ ] `Ctrl+S` dan peringatan `beforeunload` (3.1)

### Tahap 2: Menengah

- [ ] Status siklus hidup dan filternya (2.3)
- [ ] Kartu statistik yang bisa diklik + empty state (2.4)
- [ ] Pratinjau Import Excel dan templat unduhan (2.8)
- [ ] Autosave draf + pemulihan + indikator simpan (3.1)
- [ ] Bilah atas sticky + checklist kesiapan (3.2)
- [ ] Filter kata kosong + indikator kelengkapan (3.3)
- [ ] Preview berdampingan (3.5)
- [ ] Drag & drop urutan bab (2.6), menu aksi baris (2.5)

### Tahap 3: Lanjutan

- [ ] Mode Teks + Inspector dan Mode Tabel tervirtualisasi (3.3)
- [ ] Memori terjemahan (3.4a)
- [ ] Saran AI dan draf kuis dengan verifikasi (3.4b, 3.4c)
- [ ] Command palette `Ctrl+K` (2.7)
- [ ] Supabase sebagai sumber utama, riwayat versi, soft delete (4)

---

*Catatan: beberapa potongan kode di atas berupa sketsa yang perlu disesuaikan dengan struktur data dan util yang sudah ada (mis. `normalizeLessonData`, `lessonsMap`, `studioUtils`). Bagian yang saya tidak lihat langsung (komponen modal dan util pendukung) belum dinilai.*