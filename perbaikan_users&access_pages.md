# Saran Perbaikan UI/UX: Halaman Hak Akses & Halaman Santri

Cakupan: `AdminAccessPage.jsx` dan `AdminUsersPage.jsx` (keduanya memakai `GrantAccessModal` bersama).

**Kesimpulan singkat:** kedua halaman sudah matang secara fungsi. Masalah utamanya ada di **pembagian peran halaman** (fitur tumpang tindih) dan **kepadatan antarmuka**, bukan di fungsi dasarnya.

---

## 1. Di Mana Fitur Saling Tumpang Tindih

| Hal | Halaman Access | Halaman Users | Masalah |
|-----|----------------|---------------|---------|
| Header | Refresh + "Beri Akses / Hibah" | Refresh + "Beri Hak Akses / Hibah" | Tombol dan modal sama, hanya beda label |
| Kartu statistik | "Beli Permanen", "Sewa Aktif" | "Pemilik Kitab Mandiri", "VIP Aktif" | Konsep sama, nama dan warna berbeda |
| Daftar akses kitab | Tabel entitlement per baris | Kolom "Kitab Milik" dan "Sewa Aktif" per santri | Dua tampilan untuk data yang sama |
| Pemberian akses | Satu tombol lewat modal | Header, tombol "Beri Kitab" per baris, bar massal, tombol cepat VIP | **Empat jalur masuk**; VIP bisa diberikan lewat tombol cepat (`window.confirm`) maupun modal mode `vip` |
| Pencabutan | "Cabut" per entitlement (ada alasan) | "Cabut VIP" (alasan dikunci otomatis) | Kata sama, alurnya berbeda |
| Perpanjangan | Ada, hanya untuk sewa | Tidak ada untuk VIP berwaktu | VIP berwaktu hanya bisa diberi ulang atau dicabut |

**Akar masalah:** Access adalah daftar *hak akses*, Users adalah daftar *orang*, tetapi Users juga menjadi tempat mengelola hak akses. Akibatnya dua halaman mengerjakan hal yang sama.

---

## 2. Pembagian Peran yang Disarankan

### Users = "Siapa santri ini dan apa statusnya?"

- Tabel ringkas: avatar, nama + email, **satu** kolom status ringkas (badge VIP + teks "3 kitab · 1 sewa"), dan satu tombol **Kelola**.
- Tombol Kelola membuka **drawer (panel samping)** dengan tab:
  - **Ringkasan**: profil, tanggal daftar, perangkat terakhir
  - **Akses Kitab**: daftar entitlement santri itu, dengan Perpanjang/Cabut langsung di dalamnya
  - **VIP**: aktifkan, perpanjang, cabut
  - **Riwayat**: audit log santri tersebut
- Pemberian akses hanya dari **drawer** dan **bar aksi massal**. Hapus tombol "Beri Hak Akses" di header dan dua tombol VIP cepat di setiap baris.

### Access = "Hak akses mana yang perlu ditindak?"

- Buku besar semua entitlement, berfokus pada antrean tindakan: segera berakhir, kedaluwarsa, dicabut.
- Satu tombol utama di header: **Beri Akses** (dengan pencarian santri di dalam modal).
- Nama santri di tabel menjadi tautan ke `/admin/users?focus=<id>` yang membuka drawer santri itu. Sebaliknya, tab "Akses Kitab" di drawer punya tautan "Lihat di Hak Akses".

### Satu kamus istilah

Saat ini ada VIP, Pro, Hak Akses, Hibah, Beli Permanen, Mandiri, dan Sewa. Sederhanakan menjadi dua konsep dan pakai di semua halaman:

| Konsep | Arti | Varian |
|--------|------|--------|
| **Langganan Perpustakaan (VIP)** | Akses ke seluruh kitab | Permanen / Berwaktu |
| **Akses Kitab** | Akses per kitab | Beli / Sewa / Hibah |

Ganti nama tombol "Hak Akses / Hibah" menjadi cukup **"Beri Akses"**.

---

## 3. Perbaikan Tampilan: Halaman Access

### Struktur tabel
- **Gabungkan kolom "Skema Akses" dan "Status & Masa Berlaku" menjadi satu kolom "Akses"**: badge tipe di atas, status dan tanggal di bawah. Tabel turun dari 6 ke 5 kolom.
- Kolom "Catatan" dijadikan baris kecil di bawah nama kitab atau tooltip. Untuk baris yang dicabut, tampilkan `revocation_reason`.

### Filter
- Ganti dua baris filter (segmen skema + chip status beremoji) dengan:
  - **Tab status berhitungan:** `Semua 120 · Aktif 80 · Segera berakhir 6 · Kedaluwarsa 20 · Dicabut 4`
  - Satu **dropdown tipe:** Semua / Beli / Sewa / Hibah
  - Kolom pencarian dengan **debounce 300 ms** (komentar di kode menyebut debounce, tetapi belum diterapkan)

### Aksi per baris
- **Satu aksi utama** yang kontekstual, sisanya di menu "⋯":

| Kondisi baris | Aksi utama | Di menu "⋯" |
|---------------|-----------|-------------|
| Sewa segera berakhir / habis | **Perpanjang** | Cabut |
| Akses aktif lainnya | (tidak ada) | Cabut |
| Akses dicabut | **Aktifkan kembali** | (tidak ada) |

### Modal
- **Perpanjang:** input durasi bebas, **pratinjau tanggal baru** (misalnya "30 Okt → 29 Nov 2026"), dan kolom alasan (jangan di-hardcode). Tampilkan aturan hitung: dari `ends_at` jika masih aktif, atau dari hari ini jika sudah habis.
- **Cabut:** wajibkan alasan, dengan pilihan cepat ("Refund", "Pelanggaran", "Salah input") plus teks bebas. Ini data penting untuk audit.

---

## 4. Perbaikan Tampilan: Halaman Users

### Padatkan baris tabel
Lima kolom saat ini (profil, VIP, kitab milik, sewa, aksi) menumpuk banyak badge. Jadikan tiga bagian: **profil**, **status ringkas**, **tombol Kelola**. Daftar slug kitab pindah ke drawer. Jika tetap ditampilkan di tabel, batasi 2 badge dan sisanya "+3".

### Filter
- Ringkas menjadi satu segmen: `Semua · VIP · Pemilik kitab · Penyewa · Reguler`, dengan jenis VIP (permanen / berwaktu / kedaluwarsa) sebagai dropdown tambahan.
- Tambahkan filter yang belum ada tetapi perlu ditindaklanjuti: **VIP kedaluwarsa** dan **Penyewa**.

### Aksi berisiko
- Tombol **"👑 Selamanya"** dengan sekali klik dan `window.confirm` terlalu berisiko untuk aksi permanen. Pindahkan ke drawer, dengan dialog konfirmasi yang menyebut nama santri dan efeknya.

### Seleksi massal
- Jika Anda mencentang lalu mengganti filter, santri terpilih yang tidak terlihat tetap ikut diproses, sementara bar hanya menampilkan angka. Pilih salah satu:
  - tampilkan "12 dipilih (4 tersembunyi oleh filter)", atau
  - kosongkan seleksi saat filter berubah.
- Tampilkan **pratinjau daftar penerima** di modal massal sebelum konfirmasi.

### Skala data
- Pencarian dan filter berjalan di sisi klien atas seluruh data santri. Pindahkan ke server dengan pagination sebelum jumlah santri mencapai ribuan.

### Kerapian
- Hapus catatan italik "*Tercatat permanen (mandiri)". Maknanya tidak jelas.

---

## 5. Perbaikan di Kedua Halaman

| Area | Saran |
|------|-------|
| **Kartu statistik** | Jadikan bisa diklik untuk memfilter tabel (klik "Segera Berakhir" → tabel tersaring). Jangan hanya hiasan. |
| **Warna** | Sekarang ada kartu bergradasi primer, biru, amber, emerald, ditambah emoji 💎👑🌟⏱️. Pakai kartu netral; warna hanya untuk makna status (hijau = aktif, kuning = peringatan, merah = habis/dicabut). |
| **Ikon** | Ganti emoji dengan ikon Lucide agar konsisten. |
| **Umpan balik** | Ganti `alert()` dan `window.confirm()` dengan toast dan `ConfirmDialog`. Tampilkan state loading pada tombol tiap baris. |
| **Mobile** | Tabel 6 kolom dengan `overflow-x-auto` sulit dipakai di ponsel. Di bawah breakpoint `md`, tampilkan sebagai kartu per baris dengan aksi di bawahnya. |
| **Aksesibilitas** | Tombol checkbox butuh `aria-label` dan `aria-checked`; modal perlu mendukung Esc dan penguncian fokus; hindari `text-[10px]` untuk informasi penting. |
| **Peran** | `isSuperAdmin` diambil tetapi tidak dipakai. Batasi tombol Cabut dan aksi destruktif untuk super admin (dan tetap wajib dicek di server). |

---

## 6. Bug yang Ditemukan di Kode

| # | File | Masalah | Perbaikan |
|---|------|---------|-----------|
| 1 | `AdminAccessPage` | **Akses beli yang dicabut tampil "Aktif Selamanya".** Cabang `isBuy` diperiksa lebih dulu daripada `is_revoked`/`status`, sehingga entitlement beli yang dicabut tetap berlabel hijau dan tombol Cabut hilang. | Periksa `is_revoked` / `status` **sebelum** `isBuy`. |
| 2 | `AdminAccessPage` | `isBuy = access_type === 'buy' \|\| !ends_at` terlalu kasar. Hibah tanpa batas dan `lifetime` tampil "Beli Permanen"; hibah berwaktu tampil "Sewa Waktu". Skema punya 4 tipe (`buy`, `rent`, `gift`, `lifetime`). | Tampilkan badge sesuai `access_type` asli; pisahkan "tipe" dari "ada tidaknya batas waktu". |
| 3 | `AdminAccessPage` | **Statistik dihitung dari data yang sudah difilter.** Saat filter "Dicabut" aktif, "Total Hak Akses: Tercatat di sistem" hanya menunjukkan baris yang dicabut. Kartu "Habis / Dicabut" juga bersubjudul "Perlu perpanjangan", padahal akses yang dicabut tidak perlu diperpanjang. | Ambil angka dari query hitung terpisah; perbaiki subjudul. |
| 4 | Access vs Dashboard | Ambang "segera berakhir" tidak konsisten: filter Access "< 3 Hari", Dashboard "≤ 7 Hari". | Tetapkan satu angka, ambil dari satu tempat (idealnya view database `entitlements_with_status`). |
| 5 | `AdminAccessPage` | Kolom `notes` tidak ada di tabel `entitlements` yang Anda kirim (hanya `revocation_reason`). Kolom "Catatan" bisa selalu menampilkan "-". | Pastikan view/RPC memang menyediakan `notes`, atau ganti ke `revocation_reason`. |
| 6 | Kedua file | Impor tidak terpakai: `UserCheck`, `Sparkles`, `Calendar`, `Crown`, `Filter`, `Shield`, `KeyRound`, `Check`, `Layers`, `Award`, dan lainnya. | Bersihkan; aktifkan ESLint `no-unused-vars`. |
| 7 | `AdminUsersPage` | Seleksi massal tetap menyimpan santri yang tersembunyi oleh filter. | Lihat bagian 4. |

Contoh pemisahan logika status agar bug #1 dan #2 tidak muncul lagi:

```js
// utils/accessMeta.js
export function getAccessMeta(item) {
  const typeLabel = {
    buy: 'Beli', rent: 'Sewa', gift: 'Hibah', lifetime: 'Seumur Hidup'
  }[item.access_type] ?? item.access_type;

  // Urutan penting: dicabut > kedaluwarsa > segera berakhir > aktif
  let statusKey = 'active';
  if (item.is_revoked) statusKey = 'revoked';
  else if (item.ends_at && new Date(item.ends_at) <= new Date()) statusKey = 'expired';
  else if (item.status === 'expiring_soon') statusKey = 'expiring_soon';

  const statusLabel = {
    active: item.ends_at ? `Aktif (${item.remaining_days} hari lagi)` : 'Aktif selamanya',
    expiring_soon: `Segera habis (${item.remaining_days} hari)`,
    expired: 'Kedaluwarsa',
    revoked: 'Dicabut'
  }[statusKey];

  const tone = {
    active: 'success', expiring_soon: 'warning', expired: 'danger', revoked: 'muted'
  }[statusKey];

  return { typeLabel, statusKey, statusLabel, tone, hasEnd: !!item.ends_at };
}
```

---

## 7. Struktur Komponen yang Disarankan

Pindahkan ke `components/admin/` agar tidak ada lagi duplikasi kode antar halaman:

| Komponen | Fungsi |
|----------|--------|
| `StatCard` | Kartu statistik netral, bisa diklik untuk memfilter |
| `StatusBadge` | Satu sumber tampilan tipe dan status akses, serta VIP |
| `FilterTabs` | Tab dengan hitungan |
| `ExtendAccessModal` | Perpanjang sewa (dipakai Access **dan** drawer Users) |
| `RevokeAccessModal` | Cabut akses dengan alasan wajib (dipakai Access dan drawer Users) |
| `UserDrawer` | Drawer santri dengan tab Ringkasan, Akses Kitab, VIP, Riwayat |
| `ConfirmDialog` | Pengganti `window.confirm` |
| `useToast` | Pengganti `alert()` |
| `getAccessMeta(item)` | Helper logika tipe/status/warna (lihat contoh di atas) |

---

## 8. Urutan Pengerjaan

| Tahap | Isi |
|-------|-----|
| **1. Bug cepat** | Status "dicabut" didahulukan, label tipe akses, statistik dari query terpisah, ambang H-3/H-7 diseragamkan, impor dibersihkan |
| **2. Pembagian peran** | Hapus tombol grant ganda di Users, jadikan VIP satu jalur lewat modal, nama santri di Access menjadi tautan ke Users |
| **3. Kerapian tampilan** | Gabung kolom Access, tab status berhitungan, kartu statistik netral dan bisa diklik, badge tanpa emoji, tampilan kartu di mobile |
| **4. Drawer santri** | `UserDrawer` dengan tab Akses Kitab dan VIP, memakai ulang modal Perpanjang/Cabut |
| **5. Skala dan keamanan** | Pencarian dan pagination di server, alasan pencabutan wajib, pembatasan aksi destruktif untuk super admin, "Aktifkan kembali" |

---

## 9. Checklist

- [ ] Periksa `is_revoked`/status sebelum `isBuy` di tabel Access
- [ ] Badge tipe akses sesuai `access_type` (buy/rent/gift/lifetime)
- [ ] Statistik Access dari query hitung terpisah, bukan dari data terfilter
- [ ] Seragamkan ambang "segera berakhir" (satu sumber)
- [ ] Verifikasi sumber kolom `notes` (atau pakai `revocation_reason`)
- [ ] Bersihkan impor tidak terpakai
- [ ] Hapus tombol "Beri Hak Akses" ganda di Users; satukan jalur pemberian VIP
- [ ] Ganti nama tombol menjadi "Beri Akses"; seragamkan istilah (VIP vs Akses Kitab)
- [ ] Gabungkan kolom Skema + Status di tabel Access
- [ ] Tab status berhitungan + dropdown tipe + debounce pencarian
- [ ] Aksi utama kontekstual + menu "⋯" + "Aktifkan kembali"
- [ ] Modal Perpanjang: durasi bebas, pratinjau tanggal, alasan
- [ ] Modal Cabut: alasan wajib dengan pilihan cepat
- [ ] Padatkan baris Users + tombol Kelola + `UserDrawer`
- [ ] Pindahkan aksi "VIP Selamanya" ke drawer dengan konfirmasi jelas
- [ ] Perbaiki perilaku seleksi massal terhadap filter; pratinjau penerima
- [ ] Pencarian dan pagination di sisi server untuk Users
- [ ] Kartu statistik netral dan bisa diklik; ikon Lucide menggantikan emoji
- [ ] Ganti `alert`/`confirm` dengan toast dan `ConfirmDialog`
- [ ] Tampilan kartu untuk mobile
- [ ] Aksesibilitas: `aria-label`, Esc, fokus modal
- [ ] Batasi aksi destruktif untuk super admin (UI dan server)