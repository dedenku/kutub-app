# Rancangan Aplikasi Kamus: Mukhtar al-Sihah & al-Misbah al-Munir

Dokumen ini adalah rencana kerja untuk aplikasi kamus Arab-Arab yang **datanya disusun bertahap** (entri manual satu per satu atau batch), dan datanya nantinya dipakai juga oleh aplikasi lain.

> **Catatan hak cipta:** teks asli kedua kitab berstatus domain publik, tetapi edisi tahqiq dan file digital tertentu bisa memiliki hak tersendiri. Simpan field `source_edition` dan `source_note` pada setiap entri untuk melacak asal data, dan verifikasi lisensi sumber sebelum rilis publik.

---

## 1. Tujuan dan Ruang Lingkup

### Tujuan
1. Menyediakan basis data terstruktur untuk dua kamus: Mukhtar al-Sihah (MS) dan al-Misbah al-Munir (MM).
2. Menyediakan **alat input** (admin) yang nyaman untuk entri manual dan impor batch, dengan alur draf, tinjau, lalu terbit.
3. Menyediakan **aplikasi pencarian publik** yang sederhana.
4. Menyediakan **API baca** yang stabil agar aplikasi lain bisa memakai data yang sama.

### Di luar lingkup (versi 1)
- Terjemahan Indonesia (bisa ditambahkan nanti lewat tabel terpisah, lihat bagian 12).
- Parsing otomatis penuh dari teks mentah. Versi 1 hanya menyimpan `raw_text` dan struktur yang diisi manusia atau batch.
- Mode offline/PWA (fase lanjutan).

### Prinsip desain
- **`raw_text` adalah sumber kebenaran.** Field terstruktur boleh kosong atau diperbaiki kemudian.
- **Bertahap.** Entri minimal hanya butuh: kamus, kata kunci, dan teks mentah.
- **Idempoten.** Impor ulang batch yang sama tidak membuat duplikat (pakai `entry_key`).
- **Terlacak.** Setiap perubahan tercatat (revisi).

---

## 2. Stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend | React + Vite + JavaScript | Ringan, cocok untuk Cloudflare Pages |
| Routing | React Router | Admin dan publik dalam satu aplikasi |
| Styling | Tailwind CSS | Utilitas logical (`ms-*`, `ps-*`, `text-start`) memudahkan RTL |
| Data fetching | TanStack Query | Cache, status loading, invalidasi |
| Form | react-hook-form + zod | Validasi form dan skema impor dari satu sumber |
| Impor file | PapaParse (CSV), JSON/NDJSON bawaan | Impor batch |
| Backend | Supabase (Postgres, Auth, RLS) | Tanpa server sendiri |
| Hosting | Cloudflare Pages | Deploy dari Git |
| API ekspor (opsional) | Cloudflare Pages Functions | Ekspor JSON ter-cache untuk aplikasi lain |
| Font | Noto Naskh Arabic / Amiri | Harakat terbaca jelas |

Pilihan opsional: Dexie (IndexedDB) untuk offline di fase lanjutan.

---

## 3. Arsitektur

```
┌────────────────────────── Cloudflare Pages ──────────────────────────┐
│  React SPA                                                           │
│   ├─ /            Publik: cari & baca entri                          │
│   ├─ /entri/:key  Detail entri                                       │
│   └─ /admin/*     Admin: entri manual, impor batch, tinjau, revisi   │
│  Pages Functions (opsional): /api/export/*  (JSON ter-cache)         │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ supabase-js (anon key / user JWT)
┌───────────────────────────────▼──────────────────────────────────────┐
│ Supabase                                                             │
│  Auth (editor/admin) · Postgres + RLS · RPC search_entries           │
└──────────────────────────────────────────────────────────────────────┘
        ▲
        └── Aplikasi lain Anda: baca via REST/RPC (anon, read-only)
            atau via ekspor JSON
```

---

## 4. Model Data

Dua kitab punya konvensi berbeda, sehingga skema dibuat **seragam di inti** dan **fleksibel di detail**:

| Aspek | Mukhtar al-Sihah | al-Misbah al-Munir |
|---|---|---|
| Kepala entri | Akar `(ك ت ب)` | Fi'il, misal `(كَتَبْتُ)` |
| Penanda pola fi'il | `وبابه X` | `من باب X` |
| Pembagian kitab | Per huruf pertama | Per huruf, lalu "X مع Y وما يثلثهما" |

### 4.1 SQL (Supabase)

```sql
-- Ekstensi
create extension if not exists pg_trgm;

-- ===== Fungsi normalisasi Arab =====
-- Hapus harakat, tatwil, tanda Qur'an kecil; samakan alif, ya/alif maqsurah, ta marbutah.
create or replace function normalize_arabic(t text)
returns text
language sql
immutable
as $$
  select translate(
    regexp_replace(coalesce(t, ''), '[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]', '', 'g'),
    'أإآٱىة',
    'اااايه'
  );
$$;

-- ===== Referensi =====
create table dictionaries (
  id          smallint primary key,
  code        text unique not null,           -- 'MS' | 'MM'
  title_ar    text not null,
  title_id    text not null,
  author      text,
  source_edition text,                         -- edisi/sumber digital yang dipakai
  license_note   text
);

insert into dictionaries (id, code, title_ar, title_id, author) values
 (1, 'MS', 'مختار الصحاح', 'Mukhtar al-Sihah', 'Muhammad bin Abi Bakr al-Razi'),
 (2, 'MM', 'المصباح المنير', 'al-Misbah al-Munir', 'Ahmad bin Muhammad al-Fayyumi');

-- Kode pola fi'il (data referensi, bukan hardcode di aplikasi)
create table verb_patterns (
  code        text primary key,                -- 'nasara', 'daraba', ...
  marker_words text[] not null,                -- kata contoh di kitab: {'نصر','قتل','قعد'}
  madhi       text not null,                   -- فَعَلَ
  mudhari     text not null                    -- يَفْعُلُ
);

insert into verb_patterns (code, marker_words, madhi, mudhari) values
 ('nasara',  '{نصر,قتل,قعد}', 'فَعَلَ', 'يَفْعُلُ'),
 ('daraba',  '{ضرب}',         'فَعَلَ', 'يَفْعِلُ'),
 ('fataha',  '{فتح,نفع}',     'فَعَلَ', 'يَفْعَلُ'),
 ('sami''a', '{سمع,تعب}',     'فَعِلَ', 'يَفْعَلُ'),
 ('hasiba',  '{حسب}',         'فَعِلَ', 'يَفْعِلُ'),
 ('karuma',  '{كرم}',         'فَعُلَ', 'يَفْعُلُ');

-- Otoritas yang dikutip (الأصمعي, الأزهري, ...)
create table authorities (
  id        serial primary key,
  name_ar   text unique not null,
  name_id   text,
  death_year_h int
);

-- Struktur kitab (kitab huruf, pasal pasangan huruf)
create table book_sections (
  id            serial primary key,
  dictionary_id smallint not null references dictionaries(id),
  parent_id     int references book_sections(id),
  title_ar      text not null,                  -- "كتاب الكاف" / "الكاف مع التاء وما يثلثهما"
  sort_order    int not null default 0
);

-- ===== Entri =====
create type entry_status as enum ('draft', 'review', 'published', 'archived');

create table entries (
  id               bigserial primary key,
  entry_key        text unique not null,        -- idempoten, mis. 'MS:كتب' atau 'MM:كتب#1'
  dictionary_id    smallint not null references dictionaries(id),
  section_id       int references book_sections(id),

  headword         text not null,               -- apa adanya (boleh berharakat)
  headword_norm    text generated always as (normalize_arabic(headword)) stored,
  root             text,                        -- 'ك ت ب' (opsional)
  root_norm        text generated always as (normalize_arabic(root)) stored,
  pos              text,                        -- fi'il | isim | harf | (bebas)

  verb_pattern     text references verb_patterns(code),
  bab_marker_raw   text,                        -- "وبابه نصر" / "من باب ضرب"
  harakat_notes    text,                        -- "بالفتح", "بضمتين", ...

  raw_text         text not null,               -- teks asli entri (sumber kebenaran)
  body_norm        text generated always as (normalize_arabic(raw_text)) stored,

  page_ref         text,                        -- halaman/volume di edisi sumber
  source_note      text,
  sort_order       int,                         -- urutan dalam kitab

  status           entry_status not null default 'draft',
  import_batch_id  uuid,                        -- null jika entri manual
  created_by       uuid references auth.users(id),
  updated_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index entries_headword_trgm on entries using gin (headword_norm gin_trgm_ops);
create index entries_root_trgm     on entries using gin (root_norm gin_trgm_ops);
create index entries_body_trgm     on entries using gin (body_norm gin_trgm_ops);
create index entries_dict_status   on entries (dictionary_id, status, sort_order);
create index entries_batch         on entries (import_batch_id);

-- Bentuk turunan yang bisa dicari (jamak, masdar, isim fa'il, dst.)
create table entry_forms (
  id         bigserial primary key,
  entry_id   bigint not null references entries(id) on delete cascade,
  form       text not null,
  form_norm  text generated always as (normalize_arabic(form)) stored,
  kind       text                               -- plural | masdar | active_participle | variant | ...
);
create index entry_forms_trgm on entry_forms using gin (form_norm gin_trgm_ops);
create index entry_forms_entry on entry_forms (entry_id);

-- Pecahan makna (opsional; boleh diisi bertahap)
create table senses (
  id           bigserial primary key,
  entry_id     bigint not null references entries(id) on delete cascade,
  sense_order  int not null default 0,
  text         text not null,
  register     text,                             -- hissi | majazi | fiqh
  authority_id int references authorities(id)
);
create index senses_entry on senses (entry_id, sense_order);

-- Rujukan silang antar entri
create table entry_links (
  from_entry bigint not null references entries(id) on delete cascade,
  to_entry   bigint not null references entries(id) on delete cascade,
  kind       text not null default 'see_also',
  primary key (from_entry, to_entry, kind)
);

-- ===== Riwayat revisi =====
create table entry_revisions (
  id         bigserial primary key,
  entry_id   bigint not null references entries(id) on delete cascade,
  snapshot   jsonb not null,                     -- entri + forms + senses saat itu
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now(),
  note       text
);

-- ===== Batch impor =====
create table import_batches (
  id          uuid primary key default gen_random_uuid(),
  dictionary_id smallint references dictionaries(id),
  filename    text,
  format      text,                              -- json | ndjson | csv
  total_rows  int,
  inserted    int default 0,
  updated     int default 0,
  failed      int default 0,
  errors      jsonb,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now()
);

-- ===== Trigger updated_at =====
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger entries_updated_at before update on entries
for each row execute function set_updated_at();
```

### 4.2 Aturan `entry_key`
Format: `{KODE}:{headword_tanpa_harakat}` ditambah `#n` bila ada homograf.
- `MS:كتب`
- `MM:كتب#1`, `MM:كتب#2`

Dengan kunci ini, impor ulang akan **memperbarui** entri yang sudah ada, bukan membuat entri ganda.

### 4.3 Status
`draft` (baru masuk) → `review` (siap dicek) → `published` (tampil publik) → `archived`.
Semua hasil impor batch masuk sebagai `draft` secara bawaan.

---

## 5. Keamanan (RLS)

- **Publik (anon):** hanya boleh `select` entri berstatus `published` beserta tabel turunannya.
- **Editor:** boleh membuat/mengubah entri (`draft`, `review`), tidak boleh menerbitkan.
- **Admin:** semua hak, termasuk publish dan hapus.

Peran disimpan di tabel `profiles` (`user_id`, `role`), dengan fungsi bantu `is_editor()` dan `is_admin()`.

```sql
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role    text not null check (role in ('editor','admin'))
);

create or replace function is_editor() returns boolean language sql stable security definer as $$
  select exists (select 1 from profiles where user_id = auth.uid() and role in ('editor','admin'));
$$;
create or replace function is_admin() returns boolean language sql stable security definer as $$
  select exists (select 1 from profiles where user_id = auth.uid() and role = 'admin');
$$;

alter table entries enable row level security;

create policy "publik baca terbit" on entries
  for select using (status = 'published' or is_editor());

create policy "editor tulis" on entries
  for insert with check (is_editor());

create policy "editor ubah" on entries
  for update using (is_editor())
  with check (is_editor() and (status <> 'published' or is_admin()));

create policy "admin hapus" on entries
  for delete using (is_admin());
```

Ulangi pola serupa untuk `entry_forms`, `senses`, `entry_links` (baca mengikuti status entri induk). Kunci `service_role` **tidak boleh** ada di frontend.

---

## 6. Alur Input Data

### 6.1 Entri manual (satu per satu)

Halaman `/admin/entri/baru`, form bertahap:

**Wajib**
- Kamus (MS/MM)
- Kata kunci (`headword`)
- Teks mentah (`raw_text`)

**Opsional (diisi kapan saja)**
- Akar, kelas kata, pola fi'il (dropdown dari `verb_patterns`), penanda bab mentah
- Bentuk turunan (daftar dinamis: bentuk plus jenis)
- Makna terpisah (senses), otoritas, register
- Posisi dalam kitab (section), halaman, catatan sumber
- Rujukan silang ke entri lain (pencarian entri)

**Fitur kenyamanan**
- Papan ketik Arab di layar (komponen kecil) untuk pengguna tanpa keyboard Arab.
- Tombol **"Deteksi otomatis"**: dari `raw_text` mengusulkan `bab_marker_raw` (regex `وبابه\s+\S+` atau `من باب\s+\S+`), `verb_pattern` (cocokkan ke `marker_words`), dan kandidat `headword`. Hasilnya **hanya usulan**, editor tetap mengonfirmasi.
- **Simpan & tambah berikutnya**: tetap di kamus dan section yang sama, form dikosongkan.
- **Autosave draf** di sisi server (status `draft`).
- Pratinjau tampilan publik di sisi kanan.
- Peringatan duplikat: cek `entry_key` dan kemiripan `headword_norm` saat mengetik.

### 6.2 Impor batch

Halaman `/admin/impor`, alur tiga langkah:

1. **Unggah** file `.json`, `.ndjson`, atau `.csv`; pilih kamus; pilih mode (`insert saja`, `upsert`).
2. **Validasi di browser** (zod): tampilkan tabel ringkas jumlah baris valid/tidak valid, daftar galat per baris (nomor baris, field, pesan), dan peringatan (duplikat, kunci sudah ada). **Tidak ada yang tersimpan** sampai pengguna menekan "Lanjut".
3. **Impor** per potongan (misalnya 200 baris per permintaan) dengan progress bar. Hasil dicatat di `import_batches`. Semua baris masuk sebagai `draft` dan diberi `import_batch_id`.

**Pembatalan:** tombol "Batalkan batch ini" menghapus (atau mengarsipkan) semua entri dengan `import_batch_id` tersebut yang belum diubah manual.

### 6.3 Format berkas impor

**JSON/NDJSON** (disarankan; satu objek per entri):

```json
{
  "entry_key": "MS:كتب",
  "headword": "كَتَبَ",
  "root": "ك ت ب",
  "pos": "fi'il",
  "bab_marker_raw": "وَبَابُهُ نَصَرَ",
  "verb_pattern": "nasara",
  "harakat_notes": "",
  "raw_text": "…teks asli entri…",
  "page_ref": "hlm. 543",
  "source_note": "Edisi X",
  "forms": [
    { "form": "كِتَابٌ", "kind": "masdar" },
    { "form": "كُتُبٌ", "kind": "plural" }
  ],
  "senses": [
    { "order": 1, "text": "…", "register": "hissi" }
  ],
  "status": "draft"
}
```

Aturan:
- Wajib: `entry_key`, `headword`, `raw_text`.
- `forms` dan `senses` opsional.
- Untuk `verb_pattern`, nilainya harus ada di `verb_patterns.code`.
- `entry_key` harus diawali kode kamus yang dipilih (`MS:` atau `MM:`).

**CSV** (untuk data sederhana, tanpa forms/senses bersarang):

```csv
entry_key,headword,root,pos,verb_pattern,bab_marker_raw,raw_text,page_ref
MS:كتب,كَتَبَ,ك ت ب,fi'il,nasara,وبابه نصر,"…teks…",543
```

Untuk `forms`/`senses` di CSV, gunakan file terpisah (`forms.csv` dengan kolom `entry_key,form,kind`) atau pakai JSON.

### 6.4 Validasi (zod, satu skema untuk form dan impor)

```js
import { z } from "zod";

export const entrySchema = z.object({
  entry_key: z.string().min(3),
  headword: z.string().min(1),
  root: z.string().optional().nullable(),
  pos: z.string().optional().nullable(),
  verb_pattern: z.string().optional().nullable(),
  bab_marker_raw: z.string().optional().nullable(),
  harakat_notes: z.string().optional().nullable(),
  raw_text: z.string().min(1),
  page_ref: z.string().optional().nullable(),
  source_note: z.string().optional().nullable(),
  status: z.enum(["draft", "review"]).default("draft"),
  forms: z.array(z.object({ form: z.string().min(1), kind: z.string().optional() })).default([]),
  senses: z.array(z.object({
    order: z.number().int().default(0),
    text: z.string().min(1),
    register: z.string().optional().nullable(),
  })).default([]),
});
```

Pemeriksaan tambahan: entri harus mengandung huruf Arab, tidak boleh ada kunci ganda dalam satu berkas, dan karakter kontrol dibuang.

### 6.5 Menyimpan batch secara atomik (RPC)

Agar entri dan anak-anaknya (forms, senses) konsisten, buat fungsi Postgres `import_entries(batch_id uuid, rows jsonb, mode text)` yang melakukan upsert berdasarkan `entry_key`, menulis ulang `entry_forms` dan `senses` milik entri itu, menyimpan snapshot ke `entry_revisions`, dan mengembalikan ringkasan `{inserted, updated, failed, errors[]}`. Frontend memanggil fungsi ini per potongan 100 sampai 200 baris. Fungsi ini hanya boleh dipanggil oleh `is_editor()`.

---

## 7. Pencarian

### 7.1 Normalisasi (dua sisi harus identik)
- SQL: `normalize_arabic()` (bagian 4.1).
- JavaScript: fungsi padanan di `src/lib/arabic.js`.

```js
export function normalizeArabic(s = "") {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, "") // harakat, tatwil
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}
```

Buat **berkas uji bersama** (daftar pasangan input → keluaran) dan jalankan terhadap kedua implementasi agar tidak pernah berbeda.

### 7.2 RPC pencarian

```sql
create or replace function search_entries(q text, dict smallint default null, lim int default 30)
returns table (id bigint, entry_key text, dictionary_id smallint, headword text, root text, snippet text, score real)
language sql stable as $$
  with nq as (select normalize_arabic(q) as t)
  select e.id, e.entry_key, e.dictionary_id, e.headword, e.root,
         left(e.raw_text, 160) as snippet,
         greatest(
           similarity(e.headword_norm, nq.t) * 3,
           similarity(coalesce(e.root_norm, ''), nq.t) * 2,
           coalesce((select max(similarity(f.form_norm, nq.t)) from entry_forms f where f.entry_id = e.id), 0) * 2,
           similarity(e.body_norm, nq.t)
         ) as score
  from entries e, nq
  where e.status = 'published'
    and (dict is null or e.dictionary_id = dict)
    and (
      e.headword_norm like nq.t || '%'
      or e.headword_norm % nq.t
      or e.root_norm = nq.t
      or exists (select 1 from entry_forms f where f.entry_id = e.id and f.form_norm like nq.t || '%')
      or e.body_norm like '%' || nq.t || '%'
    )
  order by (e.headword_norm = nq.t) desc, score desc
  limit lim;
$$;
```

Urutan hasil: kecocokan tepat pada kata kunci dahulu, lalu skor kemiripan. Jika data membesar dan kueri `body_norm like '%…%'` terasa lambat, batasi pencarian isi teks menjadi opsi terpisah ("cari di dalam teks").

---

## 8. Antarmuka

### 8.1 Halaman publik
| Rute | Isi |
|---|---|
| `/` | Kolom cari, pilihan kamus (Semua/MS/MM), hasil langsung (debounce 250 ms) |
| `/entri/:key` | Detail entri: kata kunci, akar, pola fi'il (dengan tooltip madhi/mudhari'), bentuk turunan, teks, rujukan silang |
| `/telusuri/:dict` | Telusuri per kitab/huruf/pasal (dari `book_sections`) |

Detail entri:
- `dir="rtl"` pada konten Arab, `<bdi>` untuk teks campuran.
- Tombol "Teks asli" untuk memastikan `raw_text` selalu terlihat.
- Tampilkan sumber (kamus, halaman, edisi).

### 8.2 Halaman admin
| Rute | Isi |
|---|---|
| `/admin` | Ringkasan: jumlah entri per kamus dan status, batch terakhir |
| `/admin/entri` | Tabel entri: filter (kamus, status, batch, belum-terstruktur), cari, aksi massal (ubah status) |
| `/admin/entri/baru`, `/admin/entri/:id` | Form entri (bagian 6.1) |
| `/admin/impor` | Wizard impor (bagian 6.2) |
| `/admin/batch` | Riwayat batch dan pembatalan |
| `/admin/referensi` | Kelola pola fi'il, otoritas, struktur kitab |
| `/admin/revisi/:id` | Riwayat revisi dan diff |

**Penanda kelengkapan** per entri (membantu penyusunan bertahap): `raw_text` saja, plus akar, plus pola, plus forms, plus senses. Tampilkan sebagai lencana agar mudah menyaring "entri yang belum diberi pola fi'il".

---

## 9. Akses oleh Aplikasi Lain

Pilihan, dari termudah:

1. **REST/RPC Supabase (anon key, read-only).** Cukup untuk aplikasi web/mobile Anda. RLS sudah membatasi hanya entri `published`.
2. **Ekspor JSON via Pages Functions**, misalnya `/api/export/MS.json`: membaca entri terbit, menyajikan JSON dengan `Cache-Control` agar murah dan cepat. Cocok untuk aplikasi yang ingin mengunduh seluruh kamus.
3. **Skrip ekspor offline** (Node) untuk membuat berkas `.json`/`.sqlite` yang dibundel ke aplikasi lain.

Tetapkan **versi skema** (`schema_version`) dalam respons agar aplikasi lain tahan terhadap perubahan.

---

## 10. Struktur Proyek

```
kamus/
├─ src/
│  ├─ main.jsx
│  ├─ App.jsx
│  ├─ routes/
│  │  ├─ public/        (Home, EntryDetail, Browse)
│  │  └─ admin/         (Dashboard, EntryList, EntryForm, Import, Batches, Reference, Revisions)
│  ├─ components/       (ArabicText, ArabicKeyboard, EntryCard, StatusBadge, Dropzone, ...)
│  ├─ lib/
│  │  ├─ supabase.js
│  │  ├─ arabic.js      (normalizeArabic, detectBabMarker, ...)
│  │  ├─ schemas.js     (zod)
│  │  └─ importers.js   (parse json/ndjson/csv → rows)
│  ├─ hooks/            (useSearch, useEntry, useAuth, ...)
│  └─ styles/
├─ functions/
│  └─ api/export/[dict].js    (Cloudflare Pages Function, opsional)
├─ supabase/
│  ├─ migrations/       (SQL bagian 4–7)
│  └─ seed.sql
├─ tests/
│  └─ normalize.cases.json    (kasus uji bersama SQL & JS)
├─ .env.example
└─ package.json
```

Variabel lingkungan (Cloudflare Pages): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

---

## 11. Peta Jalan

### Fase 0, Persiapan (1 sampai 2 hari)
- Buat proyek Supabase (pilih region Singapura), repo, deploy kosong ke Cloudflare Pages.
- Jalankan migrasi skema, RLS, data referensi.
- Buat akun admin pertama.

### Fase 1, Inti & Entri Manual (1 minggu)
- Auth dan peran, layout admin.
- Form entri manual, daftar entri, revisi dasar.
- Fungsi normalisasi plus berkas uji.

### Fase 2, Impor Batch (3 sampai 5 hari)
- Parser JSON/NDJSON/CSV, validasi zod, wizard 3 langkah.
- RPC `import_entries`, riwayat dan pembatalan batch.
- Templat berkas unduhan (contoh JSON/CSV) di halaman impor.

### Fase 3, Pencarian & Tampilan Publik (1 minggu)
- RPC `search_entries`, halaman cari dan detail.
- Telusur per kitab/pasal.
- Penyetelan font, RTL, dan bidi.

### Fase 4, API untuk Aplikasi Lain (2 sampai 3 hari)
- Dokumentasi endpoint, ekspor JSON ter-cache, `schema_version`.

### Fase 5, Penyempurnaan (berkelanjutan)
- Pembantu parsing (deteksi pola/otoritas dari `raw_text`).
- Papan ketik Arab, tooltip singkatan, diff revisi.
- PWA/offline (Dexie), prerender untuk SEO bila diperlukan.
- Lapisan terjemahan Indonesia (bagian 12).

---

## 12. Pengembangan Lanjutan

**Terjemahan Indonesia:** tambahkan tabel `translations (id, entry_id, sense_id null, lang, text, translator, source)` tanpa mengubah tabel inti. Pisahkan jelas mana teks sumber dan mana terjemahan buatan Anda sendiri (penting untuk hak cipta).

**Pembantu parsing semi-otomatis:** skrip yang memecah teks kitab per entri (kurung akar di MS, kurung fi'il di MM), mengekstrak `bab_marker_raw` dan `verb_pattern`, lalu menghasilkan berkas NDJSON siap impor sebagai `draft` untuk ditinjau manusia.

**Kualitas data:** laporan otomatis entri tanpa pola fi'il, entri tanpa akar, duplikat `headword_norm`, dan `raw_text` yang terlalu pendek.

---

## 13. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Lisensi edisi digital tidak jelas | Catat `source_edition`/`source_note`; verifikasi sebelum publikasi; simpan batch per sumber |
| Normalisasi SQL dan JS tidak sinkron | Satu berkas kasus uji bersama, dijalankan di CI |
| Impor besar lambat atau gagal sebagian | Potongan 100–200 baris, RPC atomik per potongan, log galat per baris |
| Homograf dan kunci bentrok | Aturan `#n` pada `entry_key`; peringatan duplikat saat input |
| Struktur kitab berbeda antar edisi | Struktur fleksibel (`book_sections`), field terstruktur opsional, `raw_text` wajib |
| Free tier Supabase menjeda proyek tidak aktif | Pantau; naikkan paket atau jadwalkan permintaan ringan bila perlu |
| Kebocoran kunci | Hanya anon key di frontend; `service_role` hanya untuk skrip lokal |

---

## 14. Daftar Periksa Sebelum Rilis Publik

- [ ] Lisensi/izin sumber teks diverifikasi dan dicatat
- [ ] RLS diuji (anon tidak bisa menulis atau melihat draft)
- [ ] Kasus uji normalisasi lulus di SQL dan JS
- [ ] Pencadangan basis data berkala
- [ ] Font Arab dan harakat diuji di perangkat Android, iOS, dan desktop
- [ ] Dokumentasi API untuk aplikasi lain