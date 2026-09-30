# Menjaga Format Sub-bab dan Urutan Daftar Isi Saat Data Berasal dari Supabase

Dokumen ini menjelaskan penyebab sub-bab tidak berjalan dan urutan daftar isi berubah setelah data kitab dipindah dari folder lokal ke Supabase, serta solusi lengkapnya. Dasar analisis: `StudioPage.jsx` dan `StudioDashboard.jsx`.

> **Batasan:** saya belum melihat `supabaseBookService.js` maupun komponen daftar isi/pembaca. Bagian yang menyangkut keduanya adalah dugaan yang perlu dicek, dan potongan kode berupa sketsa yang harus disesuaikan dengan nama tabel, kolom, dan util Anda.

## Daftar Isi

1. [Ringkasan](#1-ringkasan)
2. [Penyebab masalah](#2-penyebab-masalah)
3. [Rancangan solusi](#3-rancangan-solusi)
4. [Skema database](#4-skema-database)
5. [Migrasi data lokal ke Supabase](#5-migrasi-data-lokal-ke-supabase)
6. [Membaca data: membangun pohon dan daftar isi](#6-membaca-data-membangun-pohon-dan-daftar-isi)
7. [Perubahan di Studio](#7-perubahan-di-studio)
8. [Perubahan di halaman pembaca](#8-perubahan-di-halaman-pembaca)
9. [Jebakan yang perlu dihindari](#9-jebakan-yang-perlu-dihindari)
10. [Langkah pengerjaan dan checklist](#10-langkah-pengerjaan-dan-checklist)

---

## 1. Ringkasan

Di sistem lokal, **struktur folder adalah struktur data**: folder menentukan siapa induk, siapa anak, dan urutannya. Saat bab dipublikasikan ke Supabase, hanya nama file dan nomor urut datar yang ikut terkirim, sehingga informasi hierarki hilang.

**Solusi inti:** jangan lagi menyimpan hierarki secara *implisit* (dari folder), tetapi secara *eksplisit* di database lewat `parent_id` dan `position`. Nomor bab seperti "2" dan "2.1" dihitung dari pohon tersebut, bukan disimpan atau ditebak dari nama file.

---

## 2. Penyebab masalah

### 2.1 Hierarki hanya "ditebak" dari path folder

Di `StudioPage.jsx`, sub-bab dideteksi dengan aturan berikut:

```js
const dirPath = chapter.path.substring(0, chapter.path.lastIndexOf('/'));
const isSubFolder = dirPath.split('/').length > 2;

// file PERTAMA di sebuah sub-folder  -> isParent = true
// file berikutnya di folder yang sama -> isSubChapter = true
// groupId = dirPath
```

Jadi induk dan anak ditentukan oleh posisi file di dalam folder. Tidak ada satu pun field di data bab yang menyatakan "bab ini anak dari bab itu".

### 2.2 Urutan berasal dari natural sort pada path

```js
generatedIndex.sort((a, b) =>
  a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' })
);
```

Urutan lokal benar karena nama file diawali angka dan disortir secara numerik (`2` sebelum `10`). Urutan ini juga bergantung pada path lengkap, termasuk nama folder.

### 2.3 Yang dikirim ke Supabase kehilangan informasi

Di modal publikasi (`StudioDashboard.jsx`), bab diubah menjadi:

```js
chapterIndex: index,                                              // urutan datar 0..n
chapterSlug: l.id?.split('/').pop()?.replace(/\.[^/.]+$/, '')     // hanya nama file
                 || `bab-${index + 1}`,
```

Akibatnya:

| Yang hilang / berubah | Dampak di Supabase |
|---|---|
| Folder (`groupId`, `dirPath`) | Semua bab tampak sejajar, tidak ada induk dan anak |
| `isParent` / `isSubChapter` | Format sub-bab (indentasi, lipat/buka, penomoran `2.1`) tidak berjalan |
| Slug hanya nama file | Bisa bentrok antar folder dan tidak bisa dipakai menebak induk |
| Urutan hanya `chapterIndex` datar | Penomoran menjadi "2, 3, 4" alih-alih "2, 2.1, 2.2" |

### 2.4 Dugaan penyebab urutan "sedikit berubah" (perlu dicek)

Jika pembaca atau query mengurutkan berdasarkan `chapterSlug`, `title`, atau `created_at` sebagai **teks**, hasilnya salah: `"10-..."` muncul sebelum `"2-..."`. Periksa `ORDER BY` di query daftar isi dan fungsi sort di komponen pembaca.

Selain itu, `chapterIndex` diberikan sekali saat publikasi berdasarkan urutan daftar saat itu. Bila bab ditambah atau diubah kemudian, indeks lama tidak ikut bergeser dan bisa bertabrakan atau berlubang.

---

## 3. Rancangan solusi

Gunakan model **daftar berinduk (adjacency list)**:

- Tiap bab punya `parent_id` (kosong untuk bab utama).
- Tiap bab punya `position` (bilangan bulat) yang mengurutkan bab **di antara saudaranya**.
- Nomor tampilan (`2`, `2.1`, `2.2`) **dihitung** dari pohon saat dirender.
- Induk adalah bab sungguhan yang punya isi sendiri (contoh: "Kitab Bersuci" di screenshot), sehingga `parent_id` menunjuk ke baris bab lain, bukan ke tabel terpisah.
- Kedalaman dibatasi dua tingkat (induk dan sub-bab), sesuai format sekarang.

Contoh hasil:

```
1  Pengantar Matan                 (parent_id = null, position = 1)
2  Kitab Bersuci                   (parent_id = null, position = 2)
   2.1  Bab Air                    (parent_id = <Kitab Bersuci>, position = 1)
   2.2  Bab Wudhu                  (parent_id = <Kitab Bersuci>, position = 2)
3  Kitab Shalat                    (parent_id = null, position = 3)
```

---

## 4. Skema database

Sesuaikan nama tabel dan kolom dengan yang sudah ada.

```sql
alter table chapters
  add column parent_id   uuid references chapters(id) on delete set null,
  add column position    int  not null default 0,   -- urutan di antara saudara
  add column source_path text;                      -- path lokal asli (migrasi & ekspor)

-- Satu path sumber hanya boleh menjadi satu bab per kitab (membuat migrasi idempoten)
create unique index chapters_book_path_uq on chapters (book_slug, source_path);

-- Mempercepat pengambilan pohon per kitab
create index chapters_tree_idx on chapters (book_slug, parent_id, position);
```

Catatan desain:

- `on delete set null` mencegah sub-bab ikut terhapus tanpa sengaja saat induk dihapus. Namun sub-bab jadi "yatim"; tampilkan peringatan di Studio (lihat bagian 9).
- Batas kedalaman dua tingkat cukup divalidasi di aplikasi (induk harus punya `parent_id` null). Jika ingin dijamin di database, gunakan trigger.
- Bila memakai *soft delete* (`deleted_at`), sertakan filter `deleted_at is null` di semua query pohon.

---

## 5. Migrasi data lokal ke Supabase

Studio sudah memegang semua data lokal beserta `isParent`, `isSubChapter`, dan `groupId` hasil pemindaian folder, jadi migrasi paling mudah dijalankan **dari Studio**.

### 5.1 Membangun baris dengan hierarki

```js
// utils/chapterHierarchy.js

/**
 * sortedIndex: daftar bab satu kitab, sudah natural-sort by path,
 * dan sudah memiliki isParent / isSubChapter / groupId dari StudioPage.
 */
export function buildChapterRows(bookSlug, sortedIndex) {
  const rows = [];
  const parentSlugByGroup = {};   // groupId -> slug induk
  const childPos = {};            // slug induk -> posisi anak terakhir
  let topPos = 0;

  for (const ch of sortedIndex) {
    // path relatif terhadap folder kitab, mis. "2-kitab-thaharah/2-0-bersuci.json"
    const sourcePath = ch.path.replace(new RegExp(`^.*?books/${bookSlug}/`), '');

    // slug unik per kitab: folder ikut dimasukkan agar tidak bentrok
    const slug = sourcePath.replace(/\.[^/.]+$/, '').replace(/\//g, '--');

    if (ch.isSubChapter) {
      const parentSlug = parentSlugByGroup[ch.groupId];
      childPos[parentSlug] = (childPos[parentSlug] ?? 0) + 1;
      rows.push({
        book_slug: bookSlug, slug, source_path: sourcePath,
        parent_slug: parentSlug, position: childPos[parentSlug],
      });
    } else {
      topPos += 1;
      if (ch.isParent) parentSlugByGroup[ch.groupId] = slug;
      rows.push({
        book_slug: bookSlug, slug, source_path: sourcePath,
        parent_slug: null, position: topPos,
      });
    }
  }
  return rows;
}
```

### 5.2 Menyimpan dalam dua tahap

`parent_id` membutuhkan ID baris induk, sehingga simpan dalam dua tahap:

```js
async function publishBookWithHierarchy(supabase, bookSlug, sortedIndex, contentBySlug) {
  const rows = buildChapterRows(bookSlug, sortedIndex);

  // Tahap 1: upsert semua bab TANPA parent_id (idempoten berkat unique index)
  const payload = rows.map(({ parent_slug, ...r }) => ({
    ...r,
    ...contentBySlug[r.slug],       // title, titleArabic, textData, quizData, isPremium, dst.
  }));
  const { data: saved, error } = await supabase
    .from('chapters')
    .upsert(payload, { onConflict: 'book_slug,source_path' })
    .select('id, slug');
  if (error) throw error;

  // Tahap 2: isi parent_id memakai peta slug -> id
  const idBySlug = Object.fromEntries(saved.map(s => [s.slug, s.id]));
  const updates = rows
    .filter(r => r.parent_slug)
    .map(r => ({ id: idBySlug[r.slug], parent_id: idBySlug[r.parent_slug] }));

  for (const u of updates) {
    const { error: e } = await supabase.from('chapters')
      .update({ parent_id: u.parent_id }).eq('id', u.id);
    if (e) throw e;
  }
}
```

Untuk kitab besar, pindahkan tahap 2 ke satu fungsi RPC (SQL) agar lebih cepat dan atomik.

### 5.3 Verifikasi setelah migrasi

Bandingkan hasil dengan folder lokal sebelum mengganti pembaca:

```js
// hasil flattenToc(buildTree(rowsDariSupabase)) harus identik dengan urutan lokal
const lokal    = sortedIndex.map(c => c.path);
const supabase = flat.map(c => c.source_path);
console.assert(JSON.stringify(lokal) === JSON.stringify(supabase), 'Urutan berbeda!');
```

Cek juga secara manual pada kitab yang punya sub-bab (mis. Matan Taqrib: "Kitab Bersuci" beserta anak-anaknya).

---

## 6. Membaca data: membangun pohon dan daftar isi

Ambil semua bab satu kitab dalam **satu query**, lalu susun pohonnya di klien.

### 6.1 Query ringan untuk daftar isi

Jangan ambil `textData` dan `quizData` untuk daftar isi. Ambil hanya kolom yang dibutuhkan:

```js
const { data: rows } = await supabase
  .from('chapters')
  .select('id, slug, title, title_arabic, parent_id, position, is_premium')
  .eq('book_slug', bookSlug)
  .order('position', { ascending: true });   // urutan akhir tetap ditentukan buildTree
```

Isi bab (`textData`, `quizData`) diambil terpisah saat bab dibuka.

### 6.2 Membangun pohon dan meratakannya

```js
export function buildTree(rows) {
  const nodes = new Map(rows.map(r => [r.id, { ...r, children: [] }]));
  const roots = [];

  for (const n of nodes.values()) {
    const parent = n.parent_id && nodes.get(n.parent_id);
    if (parent) parent.children.push(n);
    else roots.push(n);                 // termasuk bab yatim: tampil sebagai bab utama
  }

  const sortRec = (arr) => {
    arr.sort((a, b) => a.position - b.position);   // ANGKA, bukan teks
    arr.forEach(n => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}

// Daftar datar berurutan + nomor tampilan.
// Nama field sengaja sama dengan yang dipakai dashboard (isParent/isSubChapter/groupId).
export function flattenToc(roots) {
  const out = [];
  roots.forEach((p, i) => {
    out.push({ ...p, number: `${i + 1}`, depth: 0, isParent: p.children.length > 0 });
    p.children.forEach((c, j) => {
      out.push({
        ...c, number: `${i + 1}.${j + 1}`, depth: 1,
        isSubChapter: true, groupId: p.id,
      });
    });
  });
  return out;
}
```

Manfaat:

- `flattenToc` menghasilkan daftar berurutan yang bisa dipakai langsung untuk tombol **Sebelumnya/Berikutnya** di pembaca.
- Nomor bab dihitung, tidak disimpan, sehingga tidak bisa "meleset" saat bab digeser.
- Karena nama field sama, komponen `LessonRow` dan logika expand/collapse di dashboard bisa dipakai kembali tanpa banyak perubahan.

---

## 7. Perubahan di Studio

### 7.1 Sumber hierarki dashboard

Setelah Supabase menjadi sumber utama, ganti blok "Detect hierarchy inside sub-folders" di `StudioPage.jsx` dengan `buildTree` + `flattenToc`. Selama masa transisi, dua sumber bisa dipakai bersamaan lewat satu fungsi adaptor:

```js
const list = source === 'supabase'
  ? flattenToc(buildTree(rowsDariSupabase))
  : indexLokalDenganFlagFolder;      // perilaku lama
```

### 7.2 Tambah pilihan "Induk bab" di editor

Di tab Metadata (`StudioEditor.jsx`), tambahkan dropdown:

```jsx
<label className="text-xs font-bold ...">Induk bab</label>
<select
  value={lessonData.parentId ?? ''}
  onChange={(e) => handleChange('parentId', e.target.value || null)}
>
  <option value="">(Bab utama)</option>
  {parentCandidates.map(p => (
    <option key={p.id} value={p.id}>{p.number}. {p.title}</option>
  ))}
</select>
```

`parentCandidates` adalah bab utama (tanpa induk) dalam kitab yang sama, kecuali bab yang sedang diedit. Ini mencegah siklus dan kedalaman lebih dari dua tingkat.

### 7.3 Perbaiki penyimpanan bab baru

`handleSaveLesson` sekarang membuat path datar:

```js
path: updatedData.path || `data/books/${bookSlug}/${fileNumber}-${slugTitle}.json`
```

Sehingga bab baru selalu kehilangan induknya. Ubah agar `parent_id` dan `position` ikut dikirim ke `saveChapterToSupabase`. Untuk bab baru, isi `position` dengan (posisi tertinggi di antara saudara) + 1.

### 7.4 Ganti modal publikasi

Ganti `chapterIndex: index` dan `chapterSlug` dari nama file dengan keluaran `buildChapterRows` (bagian 5). Tampilkan pratinjau pohon di modal sebelum konfirmasi:

```
Matan Taqrib (3 bab utama, 15 sub-bab)
 1  Pengantar Matan
 2  Kitab Bersuci
    2.1 ...
```

### 7.5 Atur struktur lewat drag & drop (opsional, tahap lanjut)

Dengan model ini, memindahkan bab hanya mengubah `position` dan `parent_id`:

- Geser ke atas/bawah: renumber `position` saudara dalam satu batch.
- Geser ke kanan (indent): jadikan sub-bab dari bab utama di atasnya.
- Geser ke kiri (outdent): jadikan bab utama, tempatkan setelah induk lamanya.

Tanpa model ini, mengubah struktur berarti memindahkan file antar folder.

### 7.6 Ekspor dan backup

Sertakan `parent_slug` (atau `parent_id`), `position`, dan `source_path` di JSON backup agar struktur bisa dipulihkan penuh.

---

## 8. Perubahan di halaman pembaca

Perubahan yang perlu dicek pada komponen daftar isi dan pembaca (yang belum saya lihat):

- **Daftar isi:** gunakan `flattenToc(buildTree(rows))`; render `depth === 1` dengan indentasi, dan induk dengan tombol buka/lipat.
- **Navigasi Berikutnya/Sebelumnya:** pakai indeks pada hasil `flattenToc`, bukan `chapterIndex ± 1`.
- **URL bab:** jika URL memakai `chapterSlug`, gunakan slug baru yang unik (`folder--nama-file`), atau tetap pakai slug lama dan simpan kolom terpisah. Sediakan pengalihan dari slug lama agar tautan yang sudah dibagikan tidak rusak.
- **Bab Pro/terkunci:** tentukan aturannya untuk induk dan anak. Misalnya, induk Gratis tetapi sub-bab tertentu Pro, dan daftar isi tetap menampilkan seluruh sub-bab dengan ikon gembok.
- **Induk tanpa isi:** bila suatu induk hanya berfungsi sebagai judul kelompok, saat diklik cukup buka/lipat, atau langsung buka sub-bab pertama.

---

## 9. Jebakan yang perlu dihindari

| Jebakan | Pencegahan |
|---|---|
| Mengurutkan dengan slug, judul, atau `created_at` (teks) | Selalu `order by position` (angka) pada tiap tingkat |
| Slug hanya nama file, bentrok antar folder | Slug memuat folder (`folder--nama-file`) atau gunakan `source_path` sebagai kunci unik |
| Sub-bab jadi yatim saat induk dihapus | Konfirmasi hapus: "Induk ini punya N sub-bab"; tawarkan hapus semuanya atau naikkan jadi bab utama |
| Siklus (A induk B, B induk A) atau kedalaman >2 | Batasi pilihan induk di dropdown; validasi di server |
| `position` berlubang atau kembar setelah banyak edit | Renumber saudara dalam satu batch tiap kali ada perubahan urutan |
| Migrasi dijalankan dua kali dan menggandakan bab | Unique index `(book_slug, source_path)` + `upsert` |
| Daftar isi lambat karena ikut mengambil `textData` | Query kolom metadata saja; isi bab diambil saat dibuka |
| Data lokal dan Supabase berbeda diam-diam | Jadikan Supabase sumber utama; file lokal hanya untuk backup/ekspor |
| Format data kata berbeda antara import Excel dan editor | Satukan lewat fungsi normalisasi (lihat dokumen saran UI/UX bagian 1.5) |

---

## 10. Langkah pengerjaan dan checklist

1. **Database:** tambah kolom `parent_id`, `position`, `source_path` dan indeksnya (bagian 4).
2. **Migrasi:** tambahkan `buildChapterRows` dan publikasi dua tahap; jalankan per kitab, mulai dari kitab yang punya sub-bab (bagian 5).
3. **Verifikasi:** bandingkan urutan hasil pohon dengan urutan folder lokal (bagian 5.3).
4. **Pembaca:** ganti pengambilan daftar isi dengan `buildTree` + `flattenToc` dan `order by position` (bagian 6 dan 8).
5. **Studio:** dropdown induk, perbaikan `handleSaveLesson`, dan pratinjau pohon di modal publikasi (bagian 7).
6. **Lanjutan:** drag & drop struktur dan pemulihan bab terhapus (bagian 7.5).

Checklist:

- [ ] Kolom `parent_id`, `position`, `source_path` dan indeks sudah ditambahkan
- [ ] `buildChapterRows` menghasilkan induk dan posisi yang benar untuk semua kitab
- [ ] Publikasi dua tahap berjalan dan bisa diulang tanpa duplikasi
- [ ] Urutan hasil `flattenToc` identik dengan urutan folder lokal
- [ ] Query daftar isi memakai `order by position` dan tidak mengambil `textData`
- [ ] Daftar isi menampilkan indentasi, penomoran `2.1`, dan tombol buka/lipat
- [ ] Tombol Sebelumnya/Berikutnya mengikuti urutan pohon
- [ ] Dropdown "Induk bab" tersedia di editor dan bab baru tidak kehilangan induknya
- [ ] Aturan hapus induk (sub-bab yatim) sudah ditangani
- [ ] Tautan lama tetap berfungsi (slug lama dialihkan) bila URL memakai slug

---

*Bila `supabaseBookService.js`, query daftar isi, dan komponen pembaca dibagikan, bagian 6 dan 8 bisa disesuaikan langsung dengan kode aslinya, termasuk menemukan penyebab pasti urutan yang berubah.*