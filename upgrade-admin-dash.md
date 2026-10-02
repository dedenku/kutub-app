# Saran Peningkatan Dashboard Admin (Sorogan Taqrib OS)

Dokumen ini merangkum hasil analisis 11 halaman admin: Dashboard, Access, Orders, Users, Books, Vouchers, Reports, Notifications, Team, Audit Log, dan Settings.

**Kekuatan saat ini:** gaya visual konsisten, ada loading dan empty state, aksi sensitif lewat RPC, ada audit trail, dan alur "transfer manual → konfirmasi → akses aktif" sudah benar secara konsep.

---

## 1. Bug dan Perbaikan Prioritas Tinggi

| # | File | Masalah | Perbaikan |
|---|------|---------|-----------|
| 1 | `AdminOrdersPage` | `pendingCount` dihitung dari `orders` yang sudah difilter, sehingga di tab selain "pending" badge selalu 0. | Hitung lewat query count terpisah, dan tampilkan juga di sidebar. |
| 2 | `AdminAccessPage` | Tipe `lifetime` berwarna ungu (seperti "Beli") tetapi labelnya jatuh ke "Hadiah / Beasiswa". | Tambahkan kasus `lifetime` pada label, atau samakan dengan `buy`. |
| 3 | `AdminAccessPage` | `availableBooks` di-hardcode ke Matan Taqrib; `fetchBooksFromSupabase` diimpor tetapi tidak dipanggil. | Panggil `fetchBooksFromSupabase()` seperti di `AdminUsersPage`. |
| 4 | `AdminAuditLogPage` | Semua aksi selain `GRANT` dan `EXTEND` berwarna merah, termasuk konfirmasi order dan pembuatan voucher. | Gunakan peta aksi → warna yang eksplisit. |
| 5 | `AdminAuditLogPage`, `AdminOrdersPage` | Kelas `py-0.2` tidak valid di Tailwind. | Ganti ke `py-0.5` atau `py-px`. |
| 6 | Hampir semua halaman | `isSuperAdmin` diambil tetapi tidak dipakai. Tombol Cabut, Buat Voucher, dan lainnya tampil untuk semua admin. | Terapkan pembatasan UI **dan** wajib di RLS/RPC sisi server. |
| 7 | `AdminSettingsPage` | Rekening bank dan nomor WA CS disimpan di `localStorage`: tidak sinkron antar admin atau perangkat, dan kemungkinan tidak terbaca halaman checkout santri. | Pindahkan ke tabel `app_settings` di Supabase, tulis lewat RPC khusus super admin, catat di audit log. |
| 8 | `AdminNotificationsPage` | `customDays` berubah menjadi string setelah diketik. Nomor WA tidak dinormalisasi. | Konversi ke angka. Normalisasi `08…` menjadi `628…` dan validasi format. |

---

## 2. Peningkatan Kemudahan Penggunaan

### 2.1 Dashboard: fokus pada "apa yang harus dikerjakan sekarang"

- Ganti kartu **Total Log Audit** (tidak actionable) dengan **Pesanan Menunggu Konfirmasi**, lengkap dengan tombol langsung ke tab pending.
- Tambahkan kartu **omzet bulan ini** dan **pesanan hari ini**.
- Tombol **Perpanjang** pada daftar santri hampir kedaluwarsa sebaiknya membuka modal perpanjangan untuk santri tersebut (misalnya `/admin/access?extend=<id>`), bukan sekadar membuka halaman Access.
- Verifikasi bahwa "Santri Memiliki Akses" menghitung santri unik, bukan jumlah baris entitlement.

### 2.2 Pemberian akses tanpa UUID

- Ganti input UUID dengan **pencarian email atau nama** (autocomplete dari `profiles`).
- Tambahkan tombol **"Beri Akses"** di setiap baris `AdminUsersPage` dengan `userId` sudah terisi.
- Jadikan satu komponen bersama `GrantAccessModal`. Saat ini kodenya digandakan di Access dan Users.

### 2.3 Alur Konfirmasi Order → WhatsApp

Sekarang admin harus pindah ke halaman Notifikasi dan mengisi ulang data. Usulan alur:

1. Admin menekan **Konfirmasi** pada pesanan.
2. Muncul dialog: "Pesanan dikonfirmasi. Kirim pesan aktivasi ke santri?"
3. Satu tombol membuka WhatsApp dengan template aktivasi yang sudah terisi (nama, email, kitab, nomor dari profil).
4. Pengiriman dicatat di audit log.

### 2.4 Interaksi sehari-hari

- Ganti `alert()` dan `window.confirm()` dengan **toast** dan **dialog konfirmasi** bawaan desain aplikasi.
- Tambahkan **debounce 300–400 ms** pada pencarian (Access, Orders), jangan hanya saat Enter.
- Tambahkan **pagination / muat lebih banyak** di semua tabel. Users dibatasi 200 profil dengan filter sisi klien, Audit Log dibatasi 50 baris.
- Tambahkan **notifikasi realtime** (Supabase Realtime) untuk pesanan baru.
- Tambahkan **aktifkan kembali** untuk akses yang dicabut, karena salah klik "Cabut" adalah kesalahan yang realistis.

---

## 3. Fitur yang Belum Sesuai Klaim Halaman

### Katalog Kitab
- Judul "Pengaturan Kitab", tetapi isinya hanya-baca. Tambahkan edit harga, status gratis/berbayar, dan paket sewa (durasi + harga).
- Fallback "Matan Taqrib" saat database kosong menyesatkan karena data itu tidak ada di database. Tampilkan empty state yang jelas.

### Tim Admin
- Judul "Kelola", tetapi tidak ada aksi. Tambahkan: undang admin, ubah peran, aktif/nonaktifkan (khusus super admin, dengan konfirmasi dan audit log).

### Voucher
- Tambahkan **tanggal mulai/berakhir**, **edit**, dan **hapus/arsip**.
- Ganti kolom "Kitab Khusus" (teks bebas, rawan salah ketik slug) dengan **dropdown kitab**.
- Batasi diskon maksimal (saat ini bisa 100%) dan beri konfirmasi saat menonaktifkan.
- Tampilkan spinner pada tombol submit saat `actionLoading`.

### Laporan
- Tambahkan **filter rentang tanggal** dan **grafik tren omzet per bulan**.
- Tampilkan **judul kitab**, bukan slug.
- Pisahkan **Beli vs Sewa**, dan tampilkan rasio pending → confirmed vs rejected.
- Ubah label tombol menjadi "Unduh CSV" (isinya bukan file Excel).
- Hapus pengambilan `entitlements` yang tidak dipakai.
- Pindahkan agregasi ke SQL/RPC, jangan menarik semua order ke browser.

### Audit Log
- Ubah JSON mentah menjadi kalimat yang mudah dibaca, misalnya: *"Budi memperpanjang sewa ahmad@… (Matan Taqrib) +30 hari"*. JSON mentah cukup di tombol "Detail".
- Tambahkan filter berdasarkan **aksi, admin, dan tanggal**, serta pagination.
- Perluas pencatatan ke: konfirmasi/tolak order, perubahan voucher, perubahan pengaturan, dan pengiriman WhatsApp.

### Pengguna
- Tambahkan filter (punya akses aktif / belum pernah beli / akses habis) dan pencarian di sisi server.

---

## 4. Kualitas Kode, Performa, dan Aksesibilitas

**Komponen bersama.** Buat `StatusBadge`, `DataTable` (dengan loading/empty/pagination), `Modal`, `PageHeader`, `ConfirmDialog`, dan `useToast`. Ini memangkas ratusan baris duplikat dan menjaga konsistensi.

**Pengambilan data.** Ganti pola `useEffect` + `useState` manual dengan **TanStack Query** atau SWR: caching, refetch otomatis setelah mutasi, penanganan race condition, dan state error yang seragam.

**Aksesibilitas.**
- Modal: dukung tombol Esc, jebakan fokus (focus trap), dan `role="dialog"`.
- Tombol ikon (refresh, dll.) wajib punya `aria-label`.
- Hindari teks `text-[10px]`; gunakan minimal 11–12px.
- Jangan membedakan status hanya lewat warna; sertakan teks atau ikon.

**Kebersihan.** Hapus impor tidak terpakai (`KeyRound`, `UserCheck`, `Calendar`, `ShieldCheck`, `Crown`, `CheckCircle2`, dan lainnya) dan aktifkan aturan ESLint `no-unused-vars`.

**Keamanan.**
- Semua RPC (`grant`, `extend`, `revoke`, `confirm`, `reject`) wajib memeriksa peran admin di sisi server.
- Batasi akses tulis ke pengaturan rekening dan tim admin hanya untuk super admin.
- Tinjau akses baca ke tabel `profiles` dan `orders` lewat RLS.
- Pastikan URL bukti pembayaran memakai signed URL berumur pendek.

---

## 5. Urutan Pengerjaan yang Disarankan

| Tahap | Estimasi | Isi |
|-------|----------|-----|
| **1. Perbaikan cepat** | < 1 hari | Bug #1–5 pada tabel bagian 1, ganti `alert` dengan toast, hapus impor tidak terpakai. |
| **2. Dampak terbesar** | 2–4 hari | Pindahkan Settings ke database, kartu "Pesanan Menunggu" di dashboard, alur Konfirmasi → WhatsApp, pembatasan peran di server. |
| **3. Kemudahan admin** | ~1 minggu | Pencarian santri berbasis email di form akses, tombol "Beri Akses" di Users, debounce, pagination, filter Audit Log, filter tanggal di Laporan. |
| **4. Pendalaman fitur** | 1–2 minggu | Edit kitab dan paket sewa, kelola tim, voucher lengkap, aktifkan kembali akses, notifikasi realtime. |
| **5. Fondasi jangka panjang** | Bertahap | Komponen bersama, TanStack Query, agregasi laporan di SQL, perbaikan aksesibilitas. |

---

## 6. Checklist Ringkas

- [ ] Perbaiki badge pending di Orders
- [ ] Perbaiki label tipe akses `lifetime`
- [ ] Muat daftar kitab dinamis di Access
- [ ] Peta warna aksi Audit Log yang eksplisit
- [ ] Ganti `py-0.2` dengan kelas valid
- [ ] Pindahkan Settings dari `localStorage` ke database
- [ ] Pembatasan peran super admin di UI dan server
- [ ] Kartu "Pesanan Menunggu" dan omzet di Dashboard
- [ ] Pencarian santri (email/nama) pada form beri akses
- [ ] Alur Konfirmasi Order → kirim WhatsApp
- [ ] Toast dan dialog konfirmasi menggantikan `alert`/`confirm`
- [ ] Pagination dan debounce pada tabel
- [ ] Voucher: kedaluwarsa, edit, dropdown kitab
- [ ] Laporan: filter tanggal, grafik, judul kitab
- [ ] Audit Log: kalimat manusiawi dan filter
- [ ] Kelola tim admin (undang, ubah peran, nonaktifkan)
- [ ] Komponen bersama dan TanStack Query