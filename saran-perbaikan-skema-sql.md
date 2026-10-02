# Saran Perbaikan Skema SQL Supabase (Sorogan Taqrib OS)

Dokumen ini merangkum hasil analisis skema: `books`, `chapters`, `book_chapters`, `profiles`, `user_book_access`, `entitlements`, `orders`, `vouchers`, `admin_users`, dan `audit_log`.

> **Catatan cakupan:** analisis hanya berdasarkan definisi tabel. RLS policy, fungsi RPC (`grant_access`, `confirm_order`, dll.), dan view belum diperiksa. Poin keamanan di bawah perlu diverifikasi terhadap hal-hal tersebut.
>
> **Peringatan migrasi:** sebelum menambah FK atau constraint, cek dulu data yang sudah ada (slug yang tidak cocok, tanggal tidak valid, duplikat). Jalankan di staging atau dalam transaksi terlebih dahulu.

**Yang sudah baik:** semua timestamp memakai `timestamptz`; ada `CHECK` pada `role`, `access_type`, dan `status`; pencabutan akses memakai `is_revoked` (bukan hapus baris); `audit_log` menyimpan snapshot `actor_email` dan `actor_role`.

---

## Ringkasan Prioritas

| Prioritas | Masalah | Dampak |
|-----------|---------|--------|
| 🔴 Kritis | `profiles.is_admin` bersaing dengan `admin_users` | Potensi eskalasi hak admin |
| 🔴 Kritis | Tiga sistem hak akses sekaligus (`entitlements`, `user_book_access`, `profiles.is_pro`) | Akses tidak konsisten antara panel admin dan aplikasi pembaca |
| 🔴 Kritis | Order/amount bisa dimanipulasi jika dibuat langsung dari klien | Kerugian finansial |
| 🔴 Kritis | `audit_log` belum dipastikan append-only | Jejak audit bisa diubah |
| 🟠 Tinggi | Tidak ada FK `book_slug`, tidak ada `order_id` di `entitlements` | Data menggantung, refund tidak bisa otomatis |
| 🟠 Tinggi | Aturan bisnis belum dikunci (CHECK/UNIQUE) | Konfirmasi ganda, akses ganda |
| 🟡 Sedang | Indeks belum ada | Panel admin melambat saat data bertambah |
| 🟢 Rapi | Dua tabel bab, `updated_at` tanpa trigger, tipe uang tidak seragam | Perawatan jangka panjang |

---

## 1. Kritis: Keamanan dan Konsistensi Akses

### 1.1 `profiles.is_admin` vs `admin_users`

Ada dua sumber kebenaran untuk status admin. Jika policy `UPDATE` di `profiles` mengizinkan pengguna mengubah barisnya sendiri, maka santri bisa menjalankan `update profiles set is_admin = true`. Hal yang sama berlaku untuk `is_pro` dan `pro_expires_at`.

**Saran:**
- Hapus `profiles.is_admin`, gunakan `admin_users` sebagai satu-satunya sumber.
- Blokir perubahan kolom sensitif (`is_pro`, `pro_expires_at`) oleh pengguna biasa.
- Gunakan satu fungsi pemeriksa peran untuk semua policy dan RPC:

```sql
create or replace function public.is_admin(required_role text default null)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
      and a.is_active
      and (required_role is null or a.role = required_role)
  );
$$;

-- contoh policy
-- using ((select public.is_admin()))
-- using ((select public.is_admin('super_admin')))
```

### 1.2 Tiga sistem hak akses sekaligus

| Sumber | Kolom |
|--------|-------|
| `entitlements` | `access_type`, `starts_at`, `ends_at`, `is_revoked` |
| `user_book_access` | `rental_plan`, `expires_at`, `payment_status` (default `'success'`) |
| `profiles` | `is_pro`, `pro_expires_at` |

Jika aplikasi pembaca memeriksa tabel yang berbeda dari yang diubah panel admin, santri bisa tetap membaca setelah akses dicabut, atau sebaliknya. Default `payment_status = 'success'` juga berbahaya jika tabel itu masih dipakai.

**Saran:**
1. Tetapkan `entitlements` sebagai satu-satunya sumber kebenaran.
2. Migrasikan data dari `user_book_access` dan `is_pro` ke `entitlements`.
3. Ubah semua pemeriksaan akses di aplikasi pembaca dan RLS konten agar membaca `entitlements`.
4. Hapus tabel/kolom lama setelah migrasi terverifikasi.

### 1.3 Pembuatan order dan nominal

Santri tidak boleh bisa mengirim `status = 'confirmed'` atau `amount` sendiri.

**Saran:**
- Buat order **hanya lewat RPC** yang menghitung `amount` di server dari `books.price` / paket sewa dikurangi voucher, dan memaksa `status = 'pending'`.
- Santri hanya punya policy `SELECT` pada order miliknya sendiri. Tanpa `INSERT`/`UPDATE` langsung.
- Santri tidak punya akses tulis ke `entitlements` sama sekali.
- RPC konfirmasi order harus mengunci baris dan memeriksa status:

```sql
-- di dalam confirm_order(p_order_id uuid)
select * into v_order from public.orders where id = p_order_id for update;
if v_order.status <> 'pending' then
  raise exception 'Order sudah diproses';
end if;
```

### 1.4 `audit_log` harus append-only

- Cabut hak `UPDATE` dan `DELETE` dari semua role (termasuk `authenticated`).
- Batasi `INSERT` hanya lewat fungsi `SECURITY DEFINER` di dalam transaksi yang sama dengan aksi yang dicatat.
- `ip_address` dari klien tidak bisa dipercaya. Ambil dari header request di sisi server atau biarkan kosong.
- Ubah FK `actor_id` menjadi `ON DELETE SET NULL` (email sudah tersimpan sebagai snapshot), supaya akun admin tetap bisa dihapus.

```sql
revoke update, delete on public.audit_log from anon, authenticated;

alter table public.audit_log
  drop constraint audit_log_actor_id_fkey,
  add constraint audit_log_actor_id_fkey
    foreign key (actor_id) references auth.users(id) on delete set null;
```

### 1.5 Bukti pembayaran

- Simpan **path** file di Supabase Storage (bukan URL publik) pada `payment_proof_url`.
- Gunakan bucket **privat**, policy folder per pengguna (`{user_id}/...`), dan tampilkan lewat **signed URL** berumur pendek di panel admin.

### 1.6 Semua RPC `SECURITY DEFINER`

Fungsi `grant`, `extend`, `revoke`, `confirm`, dan `reject` harus:
- memakai `set search_path = ''`,
- memeriksa `public.is_admin()` di dalam fungsi (jangan hanya mengandalkan UI),
- menulis audit log dalam transaksi yang sama,
- membatasi aksi sensitif (cabut akses, ubah tim admin, pengaturan) ke `is_admin('super_admin')`.

---

## 2. Integritas Data

### 2.1 Foreign key `book_slug`

`book_slug` di `entitlements`, `orders`, `vouchers`, `user_book_access`, dan `chapters` bertipe teks bebas tanpa FK. Salah ketik slug menghasilkan akses atau voucher yang menggantung.

```sql
-- cek data bermasalah dulu
select distinct e.book_slug from public.entitlements e
left join public.books b on b.slug = e.book_slug
where b.slug is null;

alter table public.entitlements
  add constraint entitlements_book_slug_fkey
  foreign key (book_slug) references public.books(slug) on update cascade;

alter table public.orders
  add constraint orders_book_slug_fkey
  foreign key (book_slug) references public.books(slug) on update cascade;

-- voucher: book_slug boleh NULL (berlaku global)
alter table public.vouchers
  add constraint vouchers_book_slug_fkey
  foreign key (book_slug) references public.books(slug) on update cascade;
```

### 2.2 Hubungan order ↔ entitlement dan aturan bisnis

Saat ini tidak ada hubungan antara order dan akses yang dihasilkannya, sehingga refund (status `refunded` sudah ada) tidak bisa mencabut akses yang tepat, dan konfirmasi ganda bisa membuat akses ganda.

```sql
alter table public.entitlements
  add column order_id    uuid references public.orders(id),
  add column revoked_at  timestamptz,
  add column revoked_by  uuid references auth.users(id);

alter table public.entitlements
  add constraint ent_dates check (ends_at is null or ends_at > starts_at),
  add constraint ent_rent_needs_end
    check (access_type <> 'rent' or ends_at is not null),
  add constraint ent_perm_no_end
    check (access_type not in ('buy','lifetime') or ends_at is null);

-- satu order hanya boleh menghasilkan satu entitlement
create unique index ent_one_per_order
  on public.entitlements(order_id) where order_id is not null;

-- tidak ada dua akses permanen aktif untuk user + kitab yang sama
create unique index ent_one_permanent
  on public.entitlements(user_id, book_slug)
  where not is_revoked and ends_at is null;

alter table public.orders
  add constraint ord_amount check (amount >= 0),
  add constraint ord_rent_days
    check ((order_type = 'rent') = (duration_days is not null)),
  add constraint ord_confirmed
    check (status <> 'confirmed' or (confirmed_by is not null and confirmed_at is not null));
```

Tambahan: `refunded_at` dan `refunded_by` di `orders`, atau tabel `order_events (order_id, from_status, to_status, actor_id, note, created_at)` agar riwayat status tersimpan.

### 2.3 Voucher

| Masalah | Perbaikan |
|---------|-----------|
| `discount_percent` dan `discount_amount` bisa terisi bersamaan atau keduanya 0 | `CHECK` agar tepat salah satu yang terisi |
| `used_count` bisa melebihi `max_uses` | `CHECK` + pemakaian atomik |
| Kode belum unik tanpa memandang huruf besar/kecil | Indeks unik pada `upper(code)` |
| Tidak ada catatan siapa memakai voucher mana | Tabel `voucher_redemptions` |
| Diskon di order tidak tercatat | Kolom `voucher_id`, `original_amount`, `discount_amount` di `orders` |

```sql
alter table public.vouchers
  add constraint v_discount_one check (
    (discount_percent > 0 and discount_percent <= 100 and coalesce(discount_amount,0) = 0)
    or (coalesce(discount_percent,0) = 0 and discount_amount > 0)
  ),
  add constraint v_usage check (used_count >= 0 and used_count <= max_uses);

create unique index vouchers_code_upper_uidx on public.vouchers (upper(code));

create table public.voucher_redemptions (
  id               uuid primary key default gen_random_uuid(),
  voucher_id       uuid not null references public.vouchers(id),
  order_id         uuid not null unique references public.orders(id),
  user_id          uuid not null references auth.users(id),
  discount_applied numeric not null,
  created_at       timestamptz not null default now()
);

-- pemakaian atomik di dalam RPC
update public.vouchers
   set used_count = used_count + 1
 where id = $1 and is_active
   and used_count < max_uses
   and (expires_at is null or expires_at > now());
-- jika 0 baris terpengaruh → voucher tidak valid / kuota habis
```

Kolom `expires_at` sudah ada di skema, jadi UI voucher tinggal menambahkan input tanggal. Pengembangan lanjutan: `min_purchase` dan batas pemakaian per pengguna.

### 2.4 Dua tabel bab

`chapters` (FK ke `books.id`, plus `book_slug` tanpa FK) dan `book_chapters` (FK ke `books.slug`) menyimpan hal yang sama dengan format berbeda. Pilih satu (disarankan `book_chapters`), migrasikan, lalu hapus yang lain. Pada tabel yang dipertahankan:

```sql
alter table public.book_chapters
  add constraint bc_unique_index unique (book_slug, chapter_index),
  add constraint bc_unique_slug  unique (book_slug, chapter_slug);
```

### 2.5 Tabel `books`

- **Tipe uang tidak seragam:** `books.price` bertipe `integer`, sedangkan `orders.amount` dan `vouchers.discount_amount` bertipe `numeric`. Seragamkan ke `bigint` (rupiah tanpa desimal).
- **`pricing_data jsonb`** untuk paket sewa tidak bisa divalidasi atau diedit mudah dari panel admin. Pindahkan ke tabel:

```sql
create table public.book_rental_plans (
  id            uuid primary key default gen_random_uuid(),
  book_slug     text not null references public.books(slug) on update cascade,
  duration_days integer not null check (duration_days > 0),
  price         bigint  not null check (price >= 0),
  is_active     boolean not null default true,
  unique (book_slug, duration_days)
);
```

- **Kombinasi flag belum dikunci:** contohnya `check (not is_free or price = 0)`. Tentukan juga aturan untuk `is_rental_only` dan `is_coming_soon`.
- **`total_chapters`** mudah melenceng dari jumlah bab sebenarnya. Hitung lewat view atau trigger.
- **`fan` dan `fan_category`** tampak duplikat; pertimbangkan tabel rujukan atau satu kolom saja.
- **Jangan hapus kitab** yang sudah punya akses. Gunakan flag `is_archived`.

---

## 3. Performa: Indeks yang Belum Ada

Postgres tidak membuat indeks otomatis untuk foreign key. Berdasarkan pola query panel admin:

```sql
create index on public.entitlements (user_id, book_slug);
create index on public.entitlements (ends_at)
  where not is_revoked and ends_at is not null;       -- daftar "segera berakhir"
create index on public.orders (status, created_at desc);
create index on public.orders (user_id);
create index on public.orders (book_slug, status);
create index on public.audit_log (created_at desc);
create index on public.audit_log (actor_id);
create index on public.audit_log (target_type, target_id);
create index on public.book_chapters (book_slug, chapter_index);

-- pencarian santri (ilike email / nama)
create extension if not exists pg_trgm;
create index on public.profiles using gin (email gin_trgm_ops);
create index on public.profiles using gin (full_name gin_trgm_ops);
```

---

## 4. Konsistensi dan Kerapian

### 4.1 Arah FK `user_id` seragam

`entitlements` dan `orders` mengarah ke `auth.users`, sedangkan `user_book_access` ke `profiles`. Karena `profiles.id` identik dengan `auth.users.id`, arahkan semuanya ke `profiles(id)`. Dengan begitu PostgREST dapat meng-embed `profiles(email, full_name)` langsung dari `entitlements`/`orders` tanpa join manual di klien.

### 4.2 Trigger `updated_at`

Kolom `updated_at` ada di banyak tabel, tetapi tidak akan berubah otomatis.

```sql
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_entitlements_updated before update on public.entitlements
  for each row execute function public.set_updated_at();
-- ulangi untuk: orders, books, profiles, admin_users, book_chapters
```

### 4.3 View status entitlement

Hitung status di satu tempat, jangan di klien:

```sql
create or replace view public.entitlements_with_status
with (security_invoker = true) as
select
  e.*,
  p.email     as user_email,
  p.full_name as user_name,
  case
    when e.is_revoked then 'revoked'
    when e.ends_at is null then 'active'
    when e.ends_at <= now() then 'expired'
    when e.ends_at <= now() + interval '7 days' then 'expiring_soon'
    else 'active'
  end as status,
  case when e.ends_at is null then null
       else greatest(0, ceil(extract(epoch from (e.ends_at - now())) / 86400))::int
  end as remaining_days
from public.entitlements e
left join public.profiles p on p.id = e.user_id;
```

### 4.4 `admin_users`

- `email` menduplikasi `auth.users.email`. Sinkronkan lewat trigger.
- Tambahkan trigger pencegah agar **super admin aktif terakhir** tidak bisa dinonaktifkan atau diturunkan perannya.
- Pencatatan perubahan peran dan status wajib masuk `audit_log`.

### 4.5 Tabel baru untuk fitur panel admin

```sql
create table public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
-- isi: bank_name, account_number, account_holder, admin_wa_number, support_email
-- RLS: baca publik hanya untuk key tertentu; tulis hanya is_admin('super_admin')

create table public.notification_log (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid references public.orders(id),
  user_id    uuid references auth.users(id),
  template   text not null,           -- reminder | activation | extension
  channel    text not null default 'whatsapp',
  sent_by    uuid references auth.users(id),
  created_at timestamptz not null default now()
);
```

---

## 5. Urutan Pengerjaan

| Tahap | Isi |
|-------|-----|
| **1. Keamanan (segera)** | Periksa RLS `profiles` (`is_admin`, `is_pro`), `orders`, `entitlements`; jadikan `audit_log` append-only; terapkan `is_admin()`; amankan bucket bukti bayar |
| **2. Konsolidasi akses** | Pilih `entitlements` sebagai sumber tunggal; migrasi `user_book_access` dan `is_pro`; hapus yang lama |
| **3. Integritas** | FK `book_slug`; kolom `order_id`; CHECK dan indeks unik pada entitlements/orders/vouchers |
| **4. Voucher** | `voucher_redemptions`; kolom diskon di `orders`; pemakaian atomik di RPC |
| **5. Performa dan kerapian** | Indeks; trigger `updated_at`; view `entitlements_with_status`; satu tabel bab; seragamkan tipe uang |
| **6. Fitur baru** | `app_settings`; `book_rental_plans`; `order_events`; `notification_log` |

---

## 6. Checklist

- [ ] Audit RLS `profiles`: `is_admin`, `is_pro`, `pro_expires_at` tidak bisa diubah pengguna
- [ ] Buat fungsi `is_admin(required_role)` dan pakai di semua policy/RPC
- [ ] Hapus `profiles.is_admin`
- [ ] Tetapkan `entitlements` sebagai sumber akses tunggal, migrasi data lama
- [ ] Pembuatan order hanya lewat RPC (nominal dihitung server, status dipaksa `pending`)
- [ ] `audit_log` append-only, `actor_id` `ON DELETE SET NULL`
- [ ] Bucket bukti pembayaran privat + signed URL
- [ ] Semua RPC: `SECURITY DEFINER`, `search_path = ''`, cek peran, tulis audit log
- [ ] FK `book_slug` di entitlements, orders, vouchers
- [ ] Kolom `entitlements.order_id` + indeks unik per order
- [ ] CHECK pada entitlements dan orders
- [ ] Perbaikan voucher + tabel `voucher_redemptions`
- [ ] Indeks performa dan `pg_trgm` untuk pencarian
- [ ] Trigger `updated_at`
- [ ] View `entitlements_with_status`
- [ ] Gabungkan `chapters` dan `book_chapters`
- [ ] Seragamkan tipe uang ke `bigint`
- [ ] Tabel `app_settings` dan `book_rental_plans`