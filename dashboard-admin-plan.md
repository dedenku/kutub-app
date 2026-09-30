# Rencana Pembuatan Dashboard Admin Sorogan

Dokumen ini merangkum rencana pembuatan dashboard admin untuk aplikasi perpustakaan kitab digital Sorogan: statistik pengguna dan kitab, pemberian akses kitab (beli dan sewa), serta pembagian peran **Super Admin** dan **Admin**.

> **Catatan:** nama tabel, kolom, dan rute di bawah adalah usulan. Sesuaikan dengan skema dan struktur proyek yang sudah ada. Potongan SQL dan kode berupa sketsa yang perlu diuji di lingkungan Anda sebelum dipakai.

## Daftar Isi

1. [Tujuan dan ruang lingkup](#1-tujuan-dan-ruang-lingkup)
2. [Prinsip desain](#2-prinsip-desain)
3. [Peran dan hak akses](#3-peran-dan-hak-akses)
4. [Arsitektur](#4-arsitektur)
5. [Model data](#5-model-data)
6. [Keamanan dan penegakan peran](#6-keamanan-dan-penegakan-peran)
7. [Struktur menu dan halaman](#7-struktur-menu-dan-halaman)
8. [Alur kunci](#8-alur-kunci)
9. [Fase pengerjaan](#9-fase-pengerjaan)
10. [Strategi pengujian](#10-strategi-pengujian)
11. [Risiko dan mitigasi](#11-risiko-dan-mitigasi)
12. [Keputusan yang perlu ditetapkan](#12-keputusan-yang-perlu-ditetapkan)
13. [Checklist keseluruhan](#13-checklist-keseluruhan)

---

## 1. Tujuan dan ruang lingkup

### Tujuan

Memberi tim pengelola satu tempat untuk:

1. **Memberi dan mengelola akses kitab** (beli selamanya, sewa berdurasi, hadiah) dengan cepat dan tanpa salah.
2. **Memantau kondisi** pengguna, kitab, dan pendapatan, terutama hal yang butuh tindakan (pembayaran menunggu, sewa segera habis).
3. **Mengelola tim admin** dengan tingkat akses yang berbeda dan aman.

### Termasuk (in scope)

- Dashboard ringkasan dan statistik.
- Manajemen pengguna dan hak akses kitab (beli, sewa, hadiah).
- Katalog kitab: harga beli, paket sewa, promo, statistik per kitab.
- Pesanan dan konfirmasi pembayaran manual.
- Peran Super Admin dan Admin, halaman Tim Admin, log audit.
- Pengingat sewa berakhir dan notifikasi ke pengguna.

### Di luar cakupan awal (out of scope)

- Pengeditan isi kitab (tetap di Sorogan Studio; dashboard hanya menautkan ke sana).
- Integrasi payment gateway otomatis (disiapkan strukturnya, dikerjakan setelah fase inti).
- Aplikasi mobile khusus admin (cukup web responsif).

---

## 2. Prinsip desain

1. **Berorientasi tugas.** Layar pertama menampilkan apa yang perlu dikerjakan hari ini, bukan hanya grafik.
2. **Database sebagai penjaga.** Aturan peran ditegakkan lewat RLS, trigger, dan fungsi server. Menyembunyikan menu di frontend hanya untuk kenyamanan.
3. **Satu sumber kebenaran untuk akses.** Semua hak akses berada di satu tabel dan statusnya dihitung, tidak disimpan ganda.
4. **Bisa dibatalkan dan terlacak.** Aksi berisiko punya konfirmasi, alasan, dan tercatat di log audit.
5. **Konsisten dengan Sorogan Studio.** Palet emerald, kartu putih bersudut membulat, mode gelap, istilah dan warna status yang sama.
6. **Nyaman di ponsel.** Admin dan CS sering bekerja dari ponsel; alur "Beri Akses" harus singkat.

---

## 3. Peran dan hak akses

### 3.1 Aturan utama

1. Super Admin **hanya** dapat dibuat lewat **SQL Editor** database. Tidak ada tombol, endpoint, atau pengecualian di aplikasi.
2. Hanya Super Admin yang dapat menambah, menonaktifkan, dan menghapus Admin biasa.
3. Admin tidak dapat mengubah perannya sendiri atau menyentuh baris Super Admin.
4. Super Admin tidak dapat dihapus atau diturunkan lewat aplikasi.
5. Tindakan sensitif selalu tercatat di log audit.

### 3.2 Matriks izin (usulan awal)

| Area | Admin | Super Admin |
|---|---|---|
| Ringkasan dan statistik | ✓ | ✓ |
| Lihat daftar dan detail pengguna | ✓ | ✓ |
| Beri atau perpanjang akses | ✓ (alasan wajib) | ✓ |
| Cabut akses sewa/hadiah | ✓ | ✓ |
| Cabut akses pembelian | ✗ | ✓ |
| Konfirmasi pembayaran manual | ✓ | ✓ |
| Refund | ✗ (bisa mengajukan) | ✓ |
| Kelola konten kitab (Studio) | ✓ | ✓ |
| Ubah harga, paket sewa, promo | ✗ | ✓ |
| Laporan pendapatan dan ekspor data pengguna | ✗ | ✓ |
| Log aktivitas | hanya miliknya | semua |
| Tim Admin (tambah, nonaktifkan, hapus) | ✗ | ✓ |
| Pengaturan sistem | ✗ | ✓ |

Mulai dari dua tingkat tetap. Di tahap lanjut, tambahkan kolom `permissions` (jsonb) untuk mengaktifkan atau mematikan izin tertentu per admin (mis. `can_refund`) tanpa menambah peran baru. Matriks di atas perlu dikonfirmasi oleh pemilik produk (lihat bagian 12).

---

## 4. Arsitektur

| Lapisan | Pilihan (sesuaikan) |
|---|---|
| Frontend | React + Vite + Tailwind (selaras dengan Studio); rute `/admin/*` terpisah dari aplikasi pembaca |
| Autentikasi | Supabase Auth; MFA (TOTP) wajib untuk admin dan super admin |
| Data | Supabase Postgres dengan RLS |
| Logika sensitif | RPC `security definer` dan Edge Function |
| Statistik | View, materialized view, atau tabel agregat harian (bukan hitung di klien) |
| Notifikasi | Email (undangan admin, pengingat sewa) lewat Edge Function/penjadwal |

Struktur folder yang disarankan:

```
src/admin/
  layout/         AdminLayout, Sidebar, Topbar, RequireRole
  hooks/          useAdminRole, useEntitlements, useStats
  pages/
    Overview/  Users/  Books/  Access/  Orders/  Reports/  AuditLog/  Settings/ (Tim Admin)
  components/     KpiCard, DataTable, StatusBadge, GrantAccessModal, EmptyState
  lib/            adminApi.js (pemanggil RPC), formatters (rupiah, tanggal WIB)
```

---

## 5. Model data

### 5.1 Tabel inti

| Tabel | Fungsi | Kolom penting |
|---|---|---|
| `admin_users` | Daftar admin dan peran | `user_id`, `role` (`admin`/`super_admin`), `permissions`, `is_active`, `created_by`, `disabled_at` |
| `entitlements` | Hak akses kitab | `user_id`, `book_id`, `type` (`purchase`/`rental`/`gift`), `starts_at`, `ends_at`, `source`, `order_id`, `granted_by`, `note`, `revoked_at`, `revoked_reason` |
| `orders` | Pesanan dan pembayaran | `user_id`, `items`, `amount`, `status` (`pending`/`paid`/`failed`/`refunded`), `method`, `proof_url`, `confirmed_by` |
| `rental_plans` | Paket sewa per kitab | `book_id`, `duration_days`, `price`, `is_active` |
| `promos` / `vouchers` | Diskon dan kode tebus | `code`, `book_id`, `discount`, `valid_from`, `valid_until`, `max_uses`, `used_count` |
| `audit_log` | Jejak tindakan (tidak dapat diubah) | `actor_id`, `action`, `target_type`, `target_id`, `note`, `created_at` |
| `daily_stats` | Agregat harian untuk KPI | `date`, `active_users`, `new_users`, `revenue`, `active_entitlements` |

### 5.2 Status akses (dihitung, tidak disimpan)

| Status | Aturan | Warna |
|---|---|---|
| Aktif | `revoked_at` kosong, sudah mulai, dan (`ends_at` kosong atau di masa depan) | Hijau |
| Segera berakhir | Aktif dan `ends_at` ≤ 7 hari lagi | Kuning |
| Kedaluwarsa | `ends_at` sudah lewat | Abu-abu |
| Dicabut | `revoked_at` terisi | Merah |

Gunakan view `entitlements_with_status` agar semua halaman memakai definisi yang sama.

### 5.3 Aturan bisnis akses

- **Perpanjangan** dihitung dari `max(sekarang, ends_at)`.
- **Beli mengalahkan sewa:** jika penyewa membeli, sewa lama ditutup dan akses menjadi selamanya (`ends_at` kosong).
- **Deteksi duplikat:** memberi akses pada pengguna yang sudah punya akses aktif ke kitab yang sama menawarkan "Perpanjang", bukan membuat baris baru.
- **Setelah sewa berakhir:** penanda baca, catatan, dan progres tetap tersimpan; pengguna diajak memperpanjang.
- **Masa tenggang** singkat (opsional, 1–3 hari) agar pengguna tidak terkunci di tengah bab.

---

## 6. Keamanan dan penegakan peran

### 6.1 Tabel admin dan fungsi pengecekan

```sql
create type public.admin_role as enum ('admin', 'super_admin');

create table public.admin_users (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  role        public.admin_role not null default 'admin',
  permissions jsonb not null default '{}',
  is_active   boolean not null default true,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  disabled_at timestamptz
);
alter table public.admin_users enable row level security;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users
                 where user_id = auth.uid() and is_active);
$$;

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users
                 where user_id = auth.uid() and is_active and role = 'super_admin');
$$;
```

Peran dicek langsung ke tabel pada setiap query (bukan dari klaim JWT), sehingga penonaktifan admin berlaku seketika.

### 6.2 Policy: hanya Super Admin mengelola Admin biasa

```sql
create policy admin_users_select on public.admin_users for select
  using (user_id = auth.uid() or public.is_super_admin());

create policy admin_users_insert on public.admin_users for insert
  with check (public.is_super_admin() and role = 'admin');

create policy admin_users_update on public.admin_users for update
  using (public.is_super_admin() and role = 'admin')
  with check (role = 'admin');

create policy admin_users_delete on public.admin_users for delete
  using (public.is_super_admin() and role = 'admin');
```

### 6.3 Trigger pengaman: Super Admin hanya dari SQL Editor

```sql
create function public.guard_super_admin() returns trigger
language plpgsql as $$   -- sengaja SECURITY INVOKER agar current_user = peran sesi sebenarnya
begin
  if current_user <> 'postgres' then   -- SQL Editor berjalan sebagai postgres
    if tg_op = 'INSERT' and new.role = 'super_admin' then
      raise exception 'Super admin hanya dapat dibuat lewat SQL Editor';
    elsif tg_op = 'UPDATE' and (old.role = 'super_admin' or new.role = 'super_admin') then
      raise exception 'Peran super admin tidak dapat diubah dari aplikasi';
    elsif tg_op = 'DELETE' and old.role = 'super_admin' then
      raise exception 'Super admin tidak dapat dihapus dari aplikasi';
    end if;
  end if;
  return coalesce(new, old);
end $$;

create trigger trg_guard_super_admin
before insert or update or delete on public.admin_users
for each row execute function public.guard_super_admin();
```

Uji pada project Anda: insert dari SQL Editor harus berhasil, sedangkan lewat client (anon/authenticated) maupun `service_role` harus gagal.

### 6.4 Membuat Super Admin pertama

```sql
insert into public.admin_users (user_id, role)
select id, 'super_admin' from auth.users where email = 'anda@contoh.com';
```

Pengguna harus sudah terdaftar (login sekali) agar ada di `auth.users`.

### 6.5 Menambah Admin dari UI (Edge Function)

Client tidak dapat membuat akun auth baru, sehingga penambahan admin memakai Edge Function `add-admin` yang:

1. Memverifikasi pemanggil dari token: harus `super_admin` aktif, jika tidak balas 403.
2. Menangani dua kasus: email **sudah punya akun** (promosikan) dan **belum ada** (undang lewat `inviteUserByEmail`, bukan membuatkan password).
3. Menyisipkan baris `admin_users` dengan `role = 'admin'` dan `created_by`.
4. Menulis `audit_log` (`admin.add`).

### 6.6 Tindakan sensitif lewat RPC

Pemberian akses, pencabutan, konfirmasi pembayaran, dan refund dijalankan lewat fungsi `security definer` yang:

- Memeriksa `is_admin()` atau `is_super_admin()` sesuai matriks izin.
- Mewajibkan alasan untuk pemberian dan pencabutan.
- Menulis `audit_log` dalam **satu transaksi** yang sama dengan perubahan data.

```sql
create function public.revoke_entitlement(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_type text;
begin
  if not public.is_admin() then raise exception 'Tidak diizinkan'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Alasan wajib diisi'; end if;

  select type into v_type from public.entitlements where id = p_id;
  if v_type = 'purchase' and not public.is_super_admin() then
    raise exception 'Mencabut akses pembelian hanya untuk super admin';
  end if;

  update public.entitlements set revoked_at = now(), revoked_reason = p_reason where id = p_id;
  insert into public.audit_log (actor_id, action, target_id, note)
  values (auth.uid(), 'entitlement.revoke', p_id, p_reason);
end $$;
```

### 6.7 Pengamanan tambahan

- **MFA (TOTP) wajib** untuk semua admin; cek `auth.jwt() ->> 'aal' = 'aal2'` pada policy atau fungsi sensitif.
- **Log audit tidak dapat diubah:** tanpa policy update/delete, hanya diisi lewat fungsi.
- **Jangan simpan peran di `user_metadata`** yang bisa diubah pengguna sendiri.
- **Batasi data pribadi:** peran yang tidak membutuhkannya tidak melihat bukti pembayaran atau kontak lengkap.
- **Tulis ulang RLS tabel pengguna biasa** agar admin dapat membaca data yang dibutuhkan dashboard tanpa membuka akses ke pengguna lain.

---

## 7. Struktur menu dan halaman

### 7.1 Sidebar

| Menu | Admin | Super Admin |
|---|---|---|
| Ringkasan | ✓ | ✓ |
| Pengguna | ✓ | ✓ |
| Kitab | ✓ (harga hanya lihat) | ✓ |
| Akses | ✓ | ✓ |
| Pesanan | ✓ | ✓ |
| Laporan | ✗ | ✓ |
| Log Aktivitas | ✓ (miliknya) | ✓ (semua) |
| Pengaturan › Tim Admin | ✗ | ✓ |

Tambahkan pencarian global `Ctrl/⌘+K` (pengguna: nama, email, HP; kitab; nomor pesanan) dan tautan "Kelola isi di Studio".

### 7.2 Ringkasan

- **KPI:** pengguna aktif, pengguna baru, pendapatan, akses aktif. Semua dengan pembanding periode sebelumnya (▲/▼) dan bisa diklik.
- **Panel "Perlu tindakan":** pembayaran menunggu, sewa habis ≤ 7 hari, permintaan akses; tiap baris punya tombol aksi langsung.
- **Grafik:** pengguna dan pendapatan (garis), kitab terpopuler (batang), corong daftar → baca → lihat harga → beli/sewa.
- **Selektor periode:** 7/30/90 hari, bulan ini, kustom. Zona waktu WIB.
- **Definisi "pengguna aktif"** ditetapkan dan ditampilkan di tooltip (mis. membuka minimal satu bab dalam 30 hari).

### 7.3 Pengguna

- Tabel: nama, email/HP, tanggal daftar, aktivitas terakhir, lencana jumlah akses aktif. Filter: status akses, rentang daftar; filter dapat disimpan.
- Klik baris membuka **drawer** berisi profil, daftar akses (Perpanjang/Cabut per baris), riwayat pesanan, progres baca, dan tombol **+ Beri akses**.

### 7.4 Kitab

- Kartu/tabel: sampul, status, harga beli, harga sewa, pemilik dan penyewa aktif, pendapatan, pembaca aktif.
- Detail kitab (tab): Ringkasan, Harga & Paket, Pemegang Akses, Statistik Bab (bab terpopuler, penyelesaian, titik berhenti pembaca, pengaturan Gratis/Pro).
- Perubahan harga dan promo hanya untuk Super Admin.

### 7.5 Akses

Semua hak akses lintas pengguna dengan filter status, jenis, kitab, dan tanggal berakhir. Tindakan massal: perpanjang, cabut, kirim pengingat. Tersedia kode voucher dan pemberian massal (pilih banyak pengguna atau unggah CSV).

### 7.6 Pesanan

Daftar pesanan dengan status. Pesanan **Menunggu** dapat dibuka bukti pembayarannya, lalu **Konfirmasi** memberi akses otomatis sesuai isi pesanan dan mengirim notifikasi. Refund hanya untuk Super Admin; Admin dapat **Mengajukan**.

### 7.7 Laporan (Super Admin)

Pendapatan per periode/kitab, konversi, retensi sewa (berapa yang diperpanjang), engagement. Semua dapat diekspor CSV.

### 7.8 Log Aktivitas

Tabel tidak dapat diubah: waktu, pelaku, aksi, target, catatan. Filter per admin, jenis aksi, tanggal. Admin melihat miliknya, Super Admin melihat semua.

### 7.9 Tim Admin (Super Admin)

```
┌ Pengaturan › Tim Admin ─────────────────────── [+ Tambah Admin] ┐
│ 🔍 Cari nama / email          Peran: Semua ▾   Status: Semua ▾  │
├─────────────────────────────────────────────────────────────────┤
│ Nama / Email         Peran         Status    Aktif terakhir  ⋯  │
│ Budi  budi@…         Super Admin🔒 Aktif     Hari ini         —  │
│ Sari  sari@…         Admin         Aktif     2 jam lalu       ⋯  │
│ Dina  dina@…         Admin         Diundang  —      [Kirim ulang]│
│ Rudi  rudi@…         Admin         Nonaktif  3 minggu lalu    ⋯  │
└─────────────────────────────────────────────────────────────────┘
ⓘ Super admin hanya dapat ditambah atau diubah lewat database.
```

- Baris Super Admin baca-saja (gembok, tanpa menu ⋯).
- Status: Diundang, Aktif, Nonaktif; undangan bisa Kirim ulang/Batalkan.
- Menu ⋯: lihat aktivitas, ubah izin (tahap lanjut), nonaktifkan/aktifkan, hapus.
- **Nonaktifkan** bersifat instan dan dapat dibatalkan (toast "Batalkan"). **Hapus** meminta ketik email untuk konfirmasi dan menjelaskan bahwa riwayat log tetap ada.
- Modal **Tambah Admin**: email, nama (opsional), peran tetap "Admin" 🔒, ringkasan hal yang boleh dan tidak boleh dilakukan, dan opsi kirim undangan email.

### 7.10 Perilaku UI menurut peran

- Menu yang tidak relevan **disembunyikan**; di dalam halaman, aksi terlarang **tampil nonaktif dengan tooltip** ("Hanya super admin. Ajukan ke super admin") agar admin tidak mengira fiturnya hilang.
- Lencana peran di menu profil (`Super Admin` ungu, `Admin` biru).
- Halaman terlarang menampilkan "Anda tidak memiliki akses", bukan layar kosong.
- Pesan error database diterjemahkan menjadi kalimat ramah.

---

## 8. Alur kunci

### 8.1 Beri Akses (modal tunggal, dapat dipanggil dari mana saja)

```
┌ Beri Akses ───────────────────────────────────────────┐
│ Pengguna  [ ahmad@…  ▾ ]   cari nama / email / HP     │
│ Kitab     [ Matan Taqrib ✕ ]  [+ tambah kitab]         │
│ Jenis     (•) Sewa   ( ) Beli selamanya   ( ) Hadiah   │
│ Durasi    [7 hari] [30 hari] [90 hari] [1 thn] [Tgl…]  │
│ Sumber    [ Transfer manual ▾ ]                        │
│ Catatan*  [ Bukti transfer 30/9, via WhatsApp      ]   │
│ ☑ Kirim notifikasi ke pengguna                         │
│ Ringkasan: Ahmad akan mendapat akses Matan Taqrib      │
│ sampai 30 Okt 2026 (30 hari).                          │
│                              [Batal]  [Beri Akses]     │
└───────────────────────────────────────────────────────┘
```

- Bagian modal terisi otomatis sesuai konteks pemanggil (drawer pengguna, halaman kitab, panel "Perlu tindakan").
- Kalimat ringkasan otomatis, preset durasi, catatan wajib, deteksi duplikat, dan toast **Batalkan** ±10 detik setelah memberi/mencabut.

### 8.2 Konfirmasi pembayaran manual

1. Admin membuka pesanan **Menunggu** dan bukti pembayaran.
2. Tekan **Konfirmasi**: status pesanan menjadi `paid`, akses dibuat, notifikasi terkirim, log audit tertulis (satu transaksi).
3. Bila pembayaran tidak valid: **Tolak** dengan alasan; pengguna diberi tahu.

### 8.3 Pengingat sewa berakhir

Penjadwal harian mencari sewa yang berakhir dalam 7 hari dan 1 hari, mengirim email pengingat, dan menampilkannya di panel "Perlu tindakan". Admin dapat memperpanjang langsung dari panel.

### 8.4 Menambah Admin baru

Super Admin mengisi email di modal → Edge Function memverifikasi peran → undangan dikirim → admin menerima email, menyetel akun dan MFA → status berubah dari **Diundang** menjadi **Aktif**.

---

## 9. Fase pengerjaan

Estimasi bersifat kasar untuk satu developer dan perlu disesuaikan dengan kondisi sebenarnya.

### Fase 0: Fondasi keamanan dan kerangka (± 3–5 hari)

**Tugas**
- Tabel `admin_users`, fungsi `is_admin`/`is_super_admin`, policy, trigger pengaman.
- Masukkan Super Admin pertama lewat SQL Editor.
- Tabel `audit_log` (tanpa policy update/delete) dan pola RPC yang menulis log.
- Kerangka `/admin`: `AdminLayout`, sidebar menurut peran, `useAdminRole`, `RequireRole`, halaman "tidak berwenang".
- Wajibkan MFA untuk admin.

**Selesai bila (acceptance)**
- Insert `super_admin` dari client atau `service_role` **gagal**; dari SQL Editor **berhasil**.
- Admin biasa tidak dapat mengubah `admin_users` lewat API.
- Pengguna non-admin tidak dapat membuka `/admin/*` maupun membaca data admin lewat API.

### Fase 1: Inti pengelolaan akses (± 1–2 minggu)

**Tugas**
- Tabel `entitlements` dan view `entitlements_with_status`.
- Halaman Pengguna (tabel, filter, pencarian) + drawer detail.
- Modal **Beri Akses** (beli/sewa/hadiah), Perpanjang, Cabut, deteksi duplikat, undo.
- RPC `grant_entitlement`, `extend_entitlement`, `revoke_entitlement` dengan log audit.
- Ringkasan sederhana: 4 KPI dan panel "Perlu tindakan" (sewa segera habis).
- Halaman Log Aktivitas.

**Selesai bila**
- Admin dapat memberi, memperpanjang, dan mencabut akses; semuanya tercatat di log dengan alasan.
- Pencabutan akses pembelian ditolak untuk Admin, diterima untuk Super Admin.
- Pengguna melihat perubahan akses di aplikasi pembaca tanpa harus keluar-masuk.

### Fase 2: Tim Admin dan katalog (± 1 minggu)

**Tugas**
- Halaman **Tim Admin**, Edge Function `add-admin`, undangan email, nonaktifkan, aktifkan, hapus.
- Halaman Kitab: kartu/tabel, detail, harga beli, `rental_plans`, promo (edit hanya Super Admin).
- Statistik per kitab (pemilik, penyewa, pembaca aktif).

**Selesai bila**
- Hanya Super Admin yang bisa menambah atau menonaktifkan Admin; Admin yang dinonaktifkan langsung kehilangan akses.
- Perubahan harga oleh Admin ditolak di database, bukan hanya disembunyikan di UI.

### Fase 3: Pesanan dan pengingat (± 1–2 minggu)

**Tugas**
- Tabel `orders`, halaman Pesanan, konfirmasi/tolak pembayaran manual yang otomatis memberi akses.
- Alur ajukan refund (Admin) dan setujui (Super Admin).
- Pengingat sewa berakhir (H-7, H-1) lewat penjadwal + email.
- Halaman Akses (tindakan massal, voucher, pemberian massal via CSV).

**Selesai bila**
- Satu klik **Konfirmasi** menyelesaikan pembayaran, pemberian akses, notifikasi, dan log.
- Pengingat terkirim tepat waktu dan tidak terkirim dua kali.

### Fase 4: Analitik dan laporan (± 1–2 minggu)

**Tugas**
- `daily_stats` (job harian) atau materialized view; grafik tren.
- Corong konversi dan analitik bab (titik berhenti pembaca).
- Halaman Laporan (Super Admin) dan ekspor CSV.
- Definisi metrik ditetapkan dan didokumentasikan.

**Selesai bila**
- Ringkasan memuat dalam waktu wajar tanpa menarik banyak baris ke klien.
- Angka KPI cocok dengan hitungan manual pada sampel data.

### Fase 5: Penyempurnaan (berkelanjutan)

- Izin per admin (`permissions`), payment gateway otomatis (webhook), notifikasi WhatsApp.
- Responsif ponsel yang matang, aksesibilitas, mode gelap, skeleton loading dan empty state di semua halaman.
- Otomasi pemulihan akses (masa tenggang, pembelian ulang), tinjauan berkala akun admin tidak aktif.

---

## 10. Strategi pengujian

### 10.1 Keamanan (paling penting)

| Skenario | Hasil yang diharapkan |
|---|---|
| Insert `super_admin` dari client (authenticated) | Ditolak |
| Insert `super_admin` dari `service_role` | Ditolak oleh trigger |
| Insert `super_admin` dari SQL Editor | Berhasil |
| Admin biasa menambah admin lewat API langsung | Ditolak oleh RLS |
| Admin mengubah perannya sendiri atau baris super admin | Ditolak |
| Admin mencabut akses pembelian | Ditolak oleh RPC |
| Admin mengubah harga kitab | Ditolak oleh RLS |
| Admin dinonaktifkan lalu memanggil API | Ditolak seketika |
| Pengguna biasa membaca `admin_users`, `audit_log`, atau data pengguna lain | Ditolak |
| Aksi sensitif tanpa MFA (aal1) | Ditolak |

Otomatisasi skenario ini sebagai tes SQL (mis. `pgTAP`) atau skrip yang berjalan tiap perubahan skema.

### 10.2 Fungsional

- Perhitungan status akses (aktif, segera berakhir, kedaluwarsa, dicabut) termasuk batas waktu.
- Perpanjangan dari `max(sekarang, ends_at)`, beli mengalahkan sewa, deteksi duplikat.
- Konfirmasi pembayaran bersifat atomik: gagal di tengah tidak meninggalkan akses tanpa pesanan atau sebaliknya.
- Pengingat tidak terkirim ganda; zona waktu WIB benar di sekitar pergantian hari.

### 10.3 UX

- Uji dengan 2–3 orang yang benar-benar akan memakai dashboard: waktu untuk memberi akses (target beberapa ketukan), dan kemampuan menemukan "apa yang perlu dikerjakan hari ini".
- Uji di ponsel untuk alur Beri Akses dan konfirmasi pembayaran.

---

## 11. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Akun admin diretas | Akses dan data pengguna bocor | MFA wajib, log audit, nonaktifkan instan, tinjau akun tidak aktif |
| Salah memberi atau mencabut akses | Pengguna kesal atau kerugian | Ringkasan sebelum konfirmasi, alasan wajib, undo, log audit |
| Aturan peran hanya di frontend | Bypass lewat API | Semua aturan di RLS/RPC/trigger; uji keamanan otomatis |
| Statistik lambat atau salah | Keputusan keliru | Agregat harian di database, definisi metrik tertulis, cocokkan dengan sampel |
| Dua sumber kebenaran akses | Data tidak sinkron | Satu tabel `entitlements`, status dihitung lewat view |
| Pembayaran manual rawan salah | Selisih catatan | Konfirmasi yang otomatis memberi akses, bukti pembayaran tersimpan |
| Super Admin kehilangan akses akun | Tidak ada yang bisa mengelola tim | Sediakan minimal dua Super Admin lewat SQL Editor; simpan prosedur pemulihan |
| Sewa berakhir mendadak di tengah membaca | Keluhan pengguna | Masa tenggang dan pengingat H-7/H-1 |

---

## 12. Keputusan yang perlu ditetapkan

Tetapkan sebelum atau selama Fase 0–1 agar tidak ada pengerjaan ulang:

1. **Matriks izin final** Admin vs Super Admin (bagian 3.2), termasuk apakah Admin boleh mencabut akses pembelian dan mengedit harga.
2. **Definisi "pengguna aktif"** dan metrik utama lain.
3. **Paket sewa:** durasi apa saja (7/30/90/365 hari), harga, dan apakah ada paket bundel.
4. **Masa tenggang** setelah sewa berakhir, dan apa yang dipertahankan (catatan, progres).
5. **Metode pembayaran** saat ini dan rencana payment gateway.
6. **Kanal notifikasi:** email saja, atau juga WhatsApp.
7. **Aturan Pro per bab** untuk induk dan sub-bab bila kitab dibeli/disewa.
8. **Kebijakan refund** dan siapa yang berwenang menyetujui.
9. **Berapa Super Admin** yang disiapkan dan prosedur pemulihan bila salah satunya kehilangan akses.
10. **Kebutuhan hukum/privasi** (persetujuan data pengguna, retensi log dan bukti pembayaran).

---

## 13. Checklist keseluruhan

### Fase 0: Fondasi
- [ ] `admin_users`, `is_admin()`, `is_super_admin()`, policy, dan trigger pengaman dibuat
- [ ] Super Admin pertama (dan cadangan) dimasukkan lewat SQL Editor
- [ ] `audit_log` dan pola RPC dengan log siap
- [ ] Kerangka `/admin`, sidebar per peran, `RequireRole`, dan MFA aktif
- [ ] Tes keamanan bagian 10.1 lulus

### Fase 1: Akses
- [ ] `entitlements` dan view status
- [ ] Halaman Pengguna + drawer detail
- [ ] Modal Beri Akses, Perpanjang, Cabut (RPC + log + undo)
- [ ] Ringkasan awal dan panel "Perlu tindakan"
- [ ] Halaman Log Aktivitas

### Fase 2: Tim Admin dan katalog
- [ ] Halaman Tim Admin + Edge Function `add-admin`
- [ ] Nonaktifkan, aktifkan, hapus admin
- [ ] Halaman Kitab, `rental_plans`, promo (Super Admin)

### Fase 3: Pesanan dan pengingat
- [ ] Halaman Pesanan dan konfirmasi/tolak pembayaran
- [ ] Alur ajukan dan setujui refund
- [ ] Pengingat sewa berakhir H-7/H-1
- [ ] Halaman Akses, voucher, pemberian massal

### Fase 4: Analitik
- [ ] `daily_stats` atau materialized view
- [ ] Corong konversi dan analitik bab
- [ ] Laporan dan ekspor CSV

### Fase 5: Penyempurnaan
- [ ] Izin per admin
- [ ] Payment gateway otomatis
- [ ] Responsif ponsel, aksesibilitas, mode gelap

---

*Dokumen ini adalah rencana awal. Bagian yang bergantung pada skema dan kode yang sudah ada (nama tabel pengguna, alur pembayaran, struktur pembaca) sebaiknya diperiksa ulang setelah struktur proyek dibagikan.*