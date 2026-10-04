# Rencana Pengembangan Aplikasi Penyusun I'rab

Dokumen ini adalah rencana kerja untuk mengubah prototipe penyusun i'rab menjadi aplikasi yang siap dipakai, dengan syarat utama: **aturan nahwu bisa dibaca, diperiksa, dan diubah oleh ahli nahwu tanpa menyentuh kode.**

---

## 1. Tujuan dan prinsip

### Tujuan
1. Pengguna memilih properti kata melalui klik-klik, lalu mendapat penjelasan i'rab lengkap dalam bahasa Arab dan terjemahan/penjelasan dalam bahasa Indonesia.
2. Hasil mengikuti pola i'rab baku (jenis kata, kedudukan, status i'rab, tanda, zhahirah/muqaddarah, alasan, mahall).
3. Ahli nahwu dapat menambah, mengoreksi, dan menguji aturan lewat antarmuka sendiri.
4. Aplikasi bisa dipakai pelajar, guru, dan penulis materi (ekspor ke dokumen).

### Prinsip rancangan
| Prinsip | Artinya dalam praktik |
|---|---|
| **Aturan adalah data, bukan kode** | Semua rumusan nahwu berada di tabel/berkas data yang punya editor sendiri. Kode hanya "membaca" aturan. |
| **Hasil bisa dilacak** | Setiap kalimat i'rab yang dihasilkan bisa ditelusuri ke aturan mana yang membentuknya. |
| **Ahli bisa menguji sebelum menerbitkan** | Perubahan aturan masuk status "draf", diuji dengan contoh kalimat, baru "diterbitkan". |
| **Ragam pendapat didukung** | Perbedaan pendapat ulama (khilaf) disimpan sebagai pilihan, bukan dipaksa jadi satu jawaban. |
| **Tidak menebak diam-diam** | Jika pilihan pengguna belum lengkap atau kombinasinya tidak valid, aplikasi menjelaskan, bukan menghasilkan i'rab sembarang. |
| **Mulai kecil, tumbuh bertahap** | Setiap tahap menghasilkan aplikasi yang sudah berguna. |

---

## 2. Pengguna dan kebutuhan

| Peran | Kebutuhan utama |
|---|---|
| **Pelajar** | Menyusun i'rab langkah demi langkah, melihat alasan tiap pilihan, belajar dari contoh. |
| **Guru/dosen** | Menyiapkan kunci jawaban, mengekspor ke Word/PDF, menyetel gaya i'rab sesuai kurikulum. |
| **Ahli nahwu (editor aturan)** | Mengubah rumusan, menambah kategori, menulis contoh uji, tanpa coding. |
| **Pemeriksa (reviewer)** | Menyetujui perubahan aturan sebelum dipakai umum. |
| **Admin** | Mengelola akun, peran, dan versi aturan. |

---

## 3. Arsitektur tingkat tinggi

```
┌────────────────────────────┐
│  A. PAKET ATURAN (data)    │  ← diedit ahli nahwu lewat Editor Aturan
│  kedudukan, kategori,      │
│  tanda, templat kalimat,   │
│  pohon pertanyaan, contoh  │
└─────────────┬──────────────┘
              │ dibaca
┌─────────────▼──────────────┐
│  B. MESIN I'RAB (kode)     │  validasi → pilih aturan → isi templat
└─────────────┬──────────────┘
              │ dipakai
┌─────────────▼──────────────┐
│  C. ANTARMUKA              │
│  C1. Penyusun I'rab (user) │
│  C2. Editor Aturan (ahli)  │
│  C3. Ekspor & Riwayat      │
└────────────────────────────┘
```

Tiga bagian ini sengaja dipisah. Editor Aturan (C2) hanya menulis ke Paket Aturan (A). Mesin (B) tidak berisi satu pun kata nahwu yang di-hardcode.

---

## 4. Model data

### 4.1 Kalimat, token, segmen

Satu kata tertulis bisa terdiri dari beberapa unit i'rab (misalnya *ضَرَبْتُ* = fi'il + dhamir). Karena itu:

```
Kalimat
 └─ Token (kata tertulis)           ← yang diklik pengguna
     └─ Segmen (unit i'rab)         ← yang punya properti
         └─ Analisis (satu atau lebih wajah i'rab; satu aktif)
```

```json
{
  "kalimat": "ضَرَبْتُ زَيْدًا",
  "token": [
    {
      "teks": "ضَرَبْتُ",
      "segmen": [
        { "teks": "ضَرَبْ", "analisis": [ { "aktif": true, "pilihan": { "jenis": "fiil", "zaman": "madhi", "mabni_atas": "sukun", "sebab": "ittishal_dhamir_rafa_mutaharrik" } } ] },
        { "teks": "تُ",    "analisis": [ { "aktif": true, "pilihan": { "jenis": "isim", "sub": "dhamir_muttashil", "mabni_atas": "dhamm", "kedudukan": "fail" } } ] }
      ]
    }
  ]
}
```

### 4.2 Hubungan antar-kata
Properti rujukan pada segmen: `merujuk_ke` (id segmen lain) dengan `jenis_hubungan`:
- *na't–man'ut*, *mudhaf–mudhaf ilaih*, *ma'thuf–ma'thuf 'alaih*, *badal*, *taukid*
- *muta'alliq* (untuk jar majrur dan zharf)
- *tabi'iyyah* mengikuti i'rab matbu' (pilihan dihitung otomatis dari kata yang dirujuk)

### 4.3 Jumlah (pohon)
```json
{ "jenis": "jumlah", "anak": ["t3","t4","t5"], "tipe": "fi3liyyah",
  "mahall": { "ada": true, "kedudukan": "khabar", "status": "rafa" } }
```
Jumlah punya mahall i'rab sendiri ("لا محل لها" atau "في محل ..."), dan penjelasannya ditulis setelah anak-anaknya.

---

## 5. Format Paket Aturan (inti dari kemudahan edit)

Paket Aturan terdiri dari **tabel-tabel kecil** yang masing-masing bisa diedit sebagai lembar, formulir, atau spreadsheet. Penyimpanan internalnya JSON/YAML, tetapi ahli tidak perlu melihatnya.

### 5.1 Daftar tabel

| # | Tabel | Isi | Contoh baris |
|---|---|---|---|
| 1 | **Jenis kata** | isim, fi'il, huruf, dan subjenisnya | isim → mu'rab/mabni; fi'il → madhi/mudhari'/amr |
| 2 | **Kedudukan** | nama Arab/Indonesia, status i'rab otomatis, jenis kata yang boleh | fa'il → rafa', isim |
| 3 | **Status i'rab** | rafa', nashab, jar, jazm + kata sifat dan kata benda | rafa' → مرفوع / رفعه |
| 4 | **Kategori bentuk** | mufrad, mutsanna, jamak, maqshur, dst | mutsanna |
| 5 | **Tanda i'rab** | kategori × status → tanda, jenis tanda, alasan | mutsanna × rafa' → alif, pengganti dhammah, "لأنه مثنى" |
| 6 | **Alasan muqaddarah** | ta'adzdzur, tsiql, munasabah, isytighal mahall | maqshur → ta'adzdzur |
| 7 | **Mabni** | jenis, mabni atas apa, sebab | madhi + dhamir rafa' mutaharrik → sukun |
| 8 | **Huruf** | jenis huruf, amalnya, mabni atas apa | huruf jar → mabni sukun, tidak punya mahall |
| 9 | **Amil** | huruf/kata yang mengubah i'rab (inna, kana, lam, lan, kay, dst) | lam → menjazmkan mudhari' |
| 10 | **Templat kalimat** | rumusan hasil Arab dan Indonesia per kasus | lihat 5.3 |
| 11 | **Pohon pertanyaan** | urutan dan syarat munculnya pilihan di wizard | lihat 5.4 |
| 12 | **Contoh uji** | kalimat berharakat + hasil yang diharapkan | lihat 8 |
| 13 | **Pustaka istilah** | glosarium singkat dan rujukan kitab | tooltip di aplikasi |

### 5.2 Contoh: Tabel "Tanda i'rab"

Tampil di editor sebagai tabel biasa:

| Kategori | Status | Tanda (Arab) | Tanda (Indonesia) | Jenis | Pengganti dari | Alasan (Arab) | Alasan (Indonesia) |
|---|---|---|---|---|---|---|---|
| mufrad | rafa' | الضمة | dhammah | asli | | | |
| mutsanna | rafa' | الألف | alif | pengganti | الضمة | لأنه مثنى | karena mutsanna |
| jamak muannats salim | nashab | الكسرة | kasrah | pengganti | الفتحة | لأنه جمع مؤنث سالم | karena jamak muannats salim |
| maqshur | rafa' | الضمة | dhammah | muqaddarah | | التعذر | ta'adzdzur |

Kolom **Jenis** adalah daftar pilihan (dropdown): `asli`, `pengganti`, `muqaddarah`. Dengan begitu mesin tahu bentuk kalimat mana yang dipakai.

### 5.3 Templat kalimat dengan "kolom isian"

Ahli menulis rumusan seperti menulis kalimat biasa dan menyisipkan **kolom isian** dalam kurung kurawal. Daftar kolom yang tersedia tampil sebagai tombol di editor, jadi tidak perlu menghafal.

```
Nama templat : Isim mu'rab, tanda pengganti
Berlaku jika : jenis = isim  DAN  status = mu'rab  DAN  jenis_tanda = pengganti

Arab      : {kata}: {kedudukan_ar} {status_ar} وعلامة {nama_i3rab_ar} {tanda_ar} نيابة عن {pengganti_dari_ar} {alasan_ar}.
Indonesia : {kata}: {kedudukan_id} {status_id}, tanda {nama_i3rab_id}-nya {tanda_id} sebagai pengganti {pengganti_dari_id} {alasan_id}.
```

Prinsip templat:
- **Satu templat per kasus**, dengan syarat "Berlaku jika" yang dipilih dari dropdown (bukan ditulis sebagai rumus).
- Jika dua templat sama-sama cocok, aplikasi memperingatkan di editor dan memakai yang **prioritasnya** lebih tinggi (angka prioritas bisa diatur).
- Ada **gaya penulisan**: *ringkas*, *standar*, *lengkap dengan alasan*. Tiap templat boleh punya tiga varian.
- Bagian opsional ditulis `[ ... ]` dan hanya muncul jika kolomnya terisi, misalnya `[والفاعل ضمير مستتر تقديره {taqdir_ar}]`.
- Pratinjau langsung di samping editor: ahli mengetik, hasil contoh langsung berubah.

### 5.4 Pohon pertanyaan (wizard) yang bisa diedit

Alur klik-klik di aplikasi tidak ditulis dalam kode, melainkan dibaca dari tabel **langkah**:

| Urutan | Pertanyaan | Isi pilihan dari | Muncul jika | Disimpan ke |
|---|---|---|---|---|
| 1 | Jenis kata? | tabel Jenis kata | selalu | jenis |
| 2 | Kedudukan? | tabel Kedudukan, disaring sesuai jenis | jenis = isim | kedudukan |
| 3 | Mu'rab atau mabni? | tetap | jenis = isim | status |
| 4 | Kategori bentuk? | tabel Kategori bentuk | status = mu'rab | kategori |
| 5 | Jenis isim mabni? | tabel Mabni | status = mabni | jenis_mabni |
| 6 | Mabni atas apa? | tabel Mabni | status = mabni | mabni_atas |

Dengan model ini, menambah pertanyaan baru (misalnya "apakah isim ini munsharif?") cukup dengan menambah satu baris.

### 5.5 Aturan turunan otomatis (tanpa klik)

Ahli bisa mendefinisikan aturan "jika ... maka ...", yang diisi lewat formulir, bukan kode:

| Jika | Maka |
|---|---|
| kedudukan = fa'il | status i'rab = rafa' |
| kategori = maqshur | tanda = muqaddarah, alasan = ta'adzdzur |
| fi'il madhi + bertemu wawu jamaah | mabni atas dhammah |
| mudhari' didahului lam | status i'rab = jazm, sebutkan amil |
| kata mengikuti (tabi') | status i'rab sama dengan kata yang diikuti |

---

## 6. Editor Aturan untuk ahli nahwu (tanpa coding)

### 6.1 Fitur wajib
1. **Tampilan lembar (tabel)** untuk setiap tabel di 5.1, dengan pencarian, filter, tambah baris, salin baris.
2. **Formulir sederhana** untuk membuat aturan baru: dropdown, kotak centang, kolom teks Arab dengan papan ketik Arab/harakat bawaan.
3. **Editor templat** dengan tombol penyisip kolom isian dan pratinjau langsung.
4. **Pemeriksa otomatis** yang memberi peringatan berbahasa Indonesia sederhana, misalnya:
   - "Belum ada tanda untuk kategori *mutsanna* pada status *jazm*."
   - "Dua templat bertabrakan untuk kasus yang sama."
   - "Templat memakai kolom `{alasan_ar}` tetapi kategori ini tidak punya alasan."
   - "Teks Arab di baris ini tidak berharakat."
5. **Uji cepat**: kotak "coba kalimat ini" yang menjalankan aturan draf dan menunjukkan hasilnya, termasuk aturan mana yang dipakai.
6. **Riwayat perubahan**: siapa mengubah apa, kapan, dan alasannya; bisa dibatalkan (revert).
7. **Alur draf → tinjau → terbit**: perubahan tidak langsung berlaku bagi pengguna umum.
8. **Impor/ekspor spreadsheet** (CSV/XLSX), agar ahli yang lebih nyaman bekerja di Excel/Google Sheets bisa mengedit di sana lalu mengunggah kembali (dengan pemeriksaan otomatis saat impor).
9. **Catatan dan rujukan per aturan**: kolom "sumber" (nama kitab, bab, halaman) dan "catatan khilaf".
10. **Mode bandingkan**: menampilkan hasil versi aturan lama dan baru untuk kalimat uji yang sama.

### 6.2 Contoh alur kerja ahli
1. Ahli membuka tabel *Tanda i'rab*, menambah baris "isim manqush × jar → kasrah muqaddarah, alasan: tsiql".
2. Pemeriksa otomatis mengecek kelengkapan baris.
3. Ahli mengetik *جاءَ القاضِي* di kotak uji, lalu memeriksa hasilnya.
4. Ahli menyimpan sebagai draf dengan catatan sumber.
5. Pemeriksa meninjau, membandingkan hasil lama dan baru pada 50 contoh uji, lalu menerbitkan.
6. Semua pengguna otomatis memakai versi baru; riwayat tersimpan.

### 6.3 Pedoman antarmuka editor
- Seluruh istilah memakai istilah nahwu yang biasa dipakai ahli, bukan istilah teknis pemrograman. Kata seperti "variabel", "JSON", "parsing" tidak muncul.
- Teks Arab selalu RTL dengan font berharakat jelas (misalnya Amiri atau Scheherazade New).
- Setiap kolom punya tombol "?" berisi penjelasan singkat dan contoh.
- Semua aksi berbahaya (hapus aturan, terbitkan) meminta konfirmasi.

---

## 7. Mesin I'rab (bagian kode)

### 7.1 Tahapan pemrosesan
1. **Normalisasi teks**: bersihkan spasi, pisahkan token, kenali harakat.
2. **Segmentasi** (opsional): usul pemisahan klitik (*بِـ*, *وَـ*, *الـ*, *ـهُ*, *ـتُ*, *ـكَ*) yang bisa dikoreksi pengguna.
3. **Pengumpulan pilihan**: wizard dibangun dari tabel langkah.
4. **Penurunan otomatis**: terapkan aturan "jika ... maka ..." (5.5).
5. **Validasi**: cek kombinasi (misalnya jar tidak boleh untuk fa'il).
6. **Pemilihan templat**: cari templat yang syaratnya cocok, urutkan menurut prioritas.
7. **Pengisian templat**: gabungkan kolom isian, lalu rapikan spasi dan tanda baca Arab.
8. **Perakitan**: gabungkan hasil segmen → token → jumlah (pohon), dari anak ke induk.
9. **Jejak**: simpan daftar aturan yang dipakai agar bisa ditampilkan sebagai "Kenapa hasilnya begini?".

### 7.2 Penanganan ketidaklengkapan dan ambiguitas
- Pilihan belum lengkap → tampilkan kata sebagai "belum lengkap" beserta pertanyaan yang masih kosong.
- Kombinasi tidak valid → tampilkan alasan dan sarankan perbaikan.
- Kasus khilaf → tampilkan pilihan "wajh" beserta rujukan; wajh yang aktif dipakai dalam hasil, wajh lain muncul sebagai catatan.

---

## 8. Kasus uji ("contoh emas") sebagai pengaman mutu

Setiap aturan penting dijaga oleh contoh uji yang ditulis ahli:

| Kalimat | Kata | Pilihan | Hasil yang diharapkan (Arab) | Hasil (Indonesia) |
|---|---|---|---|---|
| الطَّالِبُ يَقْرَأُ | الطَّالِبُ | isim, mubtada', mu'rab, mufrad | الطَّالِبُ: مبتدأ مرفوع وعلامة رفعه الضمة الظاهرة. | ... |

Cara kerjanya:
- Contoh uji dibuat langsung dari layar Penyusun I'rab dengan tombol **"Simpan sebagai contoh uji"**, lalu ahli menandai hasilnya sudah benar.
- Setiap kali aturan diubah, **semua contoh uji dijalankan ulang otomatis**. Jika ada hasil yang berbeda, editor menampilkan perbandingan "sebelum dan sesudah" dan ahli memutuskan apakah perubahan itu disengaja.
- Target awal: minimal **200 contoh uji** yang mencakup tiap kategori, lalu bertambah seiring fitur.
- Sumber contoh: kalimat latihan dari kitab pelajaran dasar (misalnya *al-Ajurrumiyyah*, *Jami' ad-Durus al-'Arabiyyah*, *an-Nahw al-Wadhih*) dan ayat-ayat Al-Qur'an. Rujukan i'rab Al-Qur'an (misalnya *I'rab al-Qur'an wa Bayanuh* karya Darwish atau *at-Tibyan fi I'rab al-Qur'an* karya al-'Ukbari) dipakai sebagai pembanding, dengan pemeriksaan oleh ahli.

---

## 9. Fitur aplikasi untuk pengguna

### 9.1 Penyusun I'rab
- Input teks Arab (tempel, ketik, atau pilih ayat dari data Al-Qur'an).
- Kata-kata menjadi chip yang bisa diklik; penanda titik/centang menunjukkan kata yang sudah lengkap.
- Panel properti dinamis dari pohon pertanyaan.
- Hasil Arab dan Indonesia tampil langsung, bisa disalin per kata atau seluruhnya.
- Tombol **"Kenapa begini?"** menampilkan aturan dan rujukan di balik tiap kalimat.
- Saran cerdas: setelah memilih kedudukan, pilihan yang tidak mungkin diredupkan; jika ada satu pilihan saja yang valid, dipilih otomatis.

### 9.2 Mode belajar
- **Mode latihan**: aplikasi menyembunyikan hasil, pengguna menyusun sendiri, lalu dicocokkan dengan kunci dari contoh uji.
- **Tooltip istilah** dari pustaka istilah.
- **Kartu ringkas** tanda-tanda i'rab.

### 9.3 Pengaturan gaya
- Bahasa hasil: Arab saja, Indonesia saja, atau dua-duanya.
- Tingkat detail: ringkas, standar, lengkap.
- Gaya lembaga: kumpulan templat alternatif (mis. gaya buku pelajaran A atau B) yang bisa dipilih. Ahli dapat membuat "profil gaya" baru lewat Editor Aturan.
- Transliterasi: pilihan penulisan istilah Latin (*i'rab*/*irab*, *fa'il*/*fail*).

### 9.4 Ekspor dan riwayat
- Salin teks, ekspor ke **Word**, **PDF**, dan **Markdown**.
- Tata letak ekspor: kalimat Arab di atas, i'rab per kata di bawah, dengan opsi tabel.
- Simpan dan buka kembali analisis (riwayat per akun).
- Bagikan lewat tautan (opsional, hanya baca).

---

## 10. Teknologi yang disarankan

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Antarmuka | React + Vite + TypeScript | Sesuai prototipe, tipe data membantu menjaga skema aturan. |
| Gaya | Tailwind CSS atau CSS Modules, font Amiri/Scheherazade New | Dukungan RTL dan harakat. |
| State | Zustand atau Redux Toolkit | Sederhana dan mudah diuji. |
| Skema aturan | JSON Schema atau Zod | Validasi otomatis saat impor/simpan. |
| Tabel/editor | TanStack Table, React Hook Form | Pengeditan tabel dan formulir nyaman. |
| Uji otomatis | Vitest + Playwright | Uji mesin dan uji antarmuka. |
| Backend (tahap lanjut) | Supabase atau Firebase | Akun, peran, riwayat, penyimpanan paket aturan. |
| Penyimpanan aturan | Basis data dengan versi, ekspor ke JSON/CSV | Mudah dilacak dan dikembalikan. |
| Ekspor dokumen | docx (library), pdf-lib atau cetak dari HTML | Output Word/PDF. |
| Hosting | Vercel/Netlify/Cloudflare Pages | Rilis cepat. |

Pada Tahap 1 aplikasi cukup berjalan di peramban, dengan aturan tersimpan sebagai berkas dan hasil editor disimpan di penyimpanan lokal. Backend baru ditambahkan saat butuh kolaborasi banyak ahli.

---

## 11. Tahapan pengembangan

Perkiraan untuk satu pengembang penuh waktu ditambah satu ahli nahwu paruh waktu sebagai pemeriksa isi. Angka ini kasar dan perlu dikoreksi setelah Tahap 0.

### Tahap 0: Fondasi (±1–2 minggu)
- Menetapkan ruang lingkup nahwu versi 1 bersama ahli: kalimat apa saja yang harus bisa di-i'rab.
- Menetapkan skema Paket Aturan (tabel di 5.1).
- Memindahkan data prototipe ke format Paket Aturan.
- Menyusun 50 contoh uji pertama.
- **Selesai jika:** prototipe lama menghasilkan hasil yang sama, tetapi sepenuhnya dibaca dari Paket Aturan.

### Tahap 1: Mesin dan Penyusun I'rab inti (±3–4 minggu)
- Mesin: validasi, pemilihan templat, pengisian templat, jejak aturan.
- Wizard dibangun dari tabel langkah.
- Cakupan: *jumlah ismiyyah* dan *fi'liyyah* sederhana, isim mu'rab dan mabni, fi'il madhi/mudhari', huruf, jar majrur.
- Hasil Arab dan Indonesia, tombol "Kenapa begini?".
- **Selesai jika:** 100 contoh uji lolos dan ahli bisa mengoreksi hasil lewat berkas aturan.

### Tahap 2: Editor Aturan v1 (±3–4 minggu)
- Editor tabel dan formulir, editor templat dengan pratinjau.
- Pemeriksa otomatis, kotak uji cepat.
- Alur draf → terbit (lokal), impor/ekspor CSV/XLSX.
- **Selesai jika:** seorang ahli nahwu tanpa pelatihan teknis dapat menambah satu kategori baru (misalnya isim manqush) dan mengujinya sendiri dalam satu sesi.

### Tahap 3: Segmen dan hubungan antar-kata (±3–4 minggu)
- Pemisahan klitik dan segmen.
- Na'at, mudhaf–mudhaf ilaih, ma'thuf, badal, taukid.
- Ta'alluq jar majrur dan zharf.
- Aturan turunan "tabi'" (mengikuti i'rab matbu').
- **Selesai jika:** kalimat dengan dhamir muttashil, jar majrur, dan idhafah di-i'rab dengan benar pada contoh uji.

### Tahap 4: Jumlah dan mahall (±3–4 minggu)
- Struktur pohon jumlah dengan kedudukan mahall.
- Jumlah khabar, hal, na't, shilah, jawab, isti'naf, i'tiradh, dan lainnya (disesuaikan ruang lingkup).
- Huruf amil: *inna* dan saudaranya, *kana* dan saudaranya, huruf nashab/jazm.
- **Selesai jika:** kalimat majemuk sederhana dapat disusun lengkap, termasuk "جملة ... في محل ...".

### Tahap 5: Kasus lanjutan (±4–6 minggu, bertahap)
- *Af'alul khamsah*, fi'il mu'tal (hadzf huruf 'illat), asmaul khamsah, isim mamnu' minash-sharf, "kam/kaifa/man" dan isim mabni lain.
- Analisis alternatif (*wujuh*) dengan rujukan.
- Fitur syarat, istitsna', tamyiz, ihtishash, nida', dll. sesuai prioritas ahli.
- **Selesai jika:** cakupan sesuai silabus yang disepakati di Tahap 0.

### Tahap 6: Akun, kolaborasi, ekspor (±3–4 minggu)
- Login, peran (pengguna, editor, pemeriksa, admin).
- Basis data aturan berversi, peninjauan multi-ahli, komentar pada aturan.
- Riwayat analisis pengguna, bagikan tautan, ekspor Word/PDF.
- **Selesai jika:** dua ahli dapat bekerja bergantian pada aturan yang sama tanpa saling menimpa, dan guru dapat mengekspor lembar i'rab.

### Tahap 7: Mode belajar dan penyempurnaan (±3–4 minggu)
- Mode latihan dan kunci jawaban.
- Ayat Al-Qur'an sebagai sumber teks (lisensi dan sumber data diperiksa dulu).
- Profil gaya lembaga, aksesibilitas, performa, dukungan layar kecil.
- **Selesai jika:** uji coba dengan pengguna nyata (guru dan pelajar) selesai dan masukan utama sudah ditangani.

---

## 12. Tata kelola isi aturan

- **Peran:** *Editor* mengusulkan perubahan, *Pemeriksa* menyetujui; pembuat dan penyetuju sebaiknya orang berbeda.
- **Sumber rujukan:** tiap aturan penting mencantumkan sumber (kitab, bab). Untuk perbedaan pendapat, cantumkan pendapat yang dipakai sebagai default dan alternatifnya.
- **Penomoran versi paket aturan:** `1.0.0`, `1.1.0`, dan seterusnya, dengan catatan perubahan berbahasa manusia ("Menambah isim manqush; memperbaiki alasan pada mutsanna").
- **Tanggung jawab isi:** aplikasi menampilkan versi aturan yang dipakai pada setiap hasil/ekspor agar bisa dipertanggungjawabkan.
- **Kebijakan khilaf:** ditetapkan sejak awal apakah aplikasi mengikuti satu pendekatan (mis. gaya buku tertentu) atau menyediakan beberapa profil.

---

## 13. Kualitas, uji, dan keamanan

| Bidang | Rencana |
|---|---|
| **Uji mesin** | Uji unit untuk tiap tahapan 7.1 dan uji "contoh emas" otomatis di setiap perubahan. |
| **Uji antarmuka** | Uji alur utama: menyusun i'rab, mengubah aturan, menjalankan uji. |
| **Uji pengguna** | Sesi dengan 3–5 ahli nahwu dan 5–10 pelajar di akhir Tahap 2, 4, dan 7. |
| **Teks Arab** | Uji khusus RTL, harakat bertumpuk, tatwil, hamzah, dan variasi Unicode (misalnya *ي*/*ى*, *ك*/*ک*). |
| **Keamanan** | Peran dan izin pada backend, validasi masukan, pencadangan berkala, tidak menyimpan data pribadi yang tidak perlu. |
| **Aksesibilitas** | Kontras warna, ukuran huruf Arab yang dapat diperbesar, navigasi papan ketik. |

---

## 14. Risiko dan penanganannya

| Risiko | Dampak | Penanganan |
|---|---|---|
| Ruang lingkup nahwu terlalu luas | Proyek molor | Tetapkan silabus per tahap; tambah bertahap. |
| Ahli berbeda pendapat tentang rumusan | Aturan tidak konsisten | Profil gaya dan catatan khilaf; satu pemeriksa utama. |
| Editor terlalu rumit bagi ahli | Aturan tidak pernah diperbarui | Uji kegunaan sejak Tahap 2; sediakan jalur kerja lewat spreadsheet. |
| Templat bertabrakan atau tidak lengkap | Hasil salah atau kosong | Pemeriksa otomatis dan contoh emas. |
| Perubahan aturan merusak hasil lama | Hasil sebelumnya berubah diam-diam | Aturan berversi, bandingkan sebelum dan sesudah, catat versi di tiap hasil. |
| Hasil dianggap otoritatif padahal otomatis | Salah paham pengguna | Tampilkan versi aturan dan rujukan; beri catatan bahwa aplikasi alat bantu, bukan pengganti guru. |
| Lisensi data (teks Al-Qur'an, kutipan kitab) | Masalah hukum | Gunakan sumber berlisensi terbuka; kutip secukupnya dan sebutkan sumber. |
| Teks Arab bermasalah di berbagai perangkat | Tampilan rusak | Sertakan font sendiri; uji lintas peramban dan perangkat. |

---

## 15. Ukuran keberhasilan

- **Ketepatan:** ≥ 95% contoh uji sesuai kunci ahli pada cakupan yang dinyatakan selesai.
- **Kemudahan edit:** ahli tanpa pelatihan teknis dapat menambah dan menguji satu aturan baru ≤ 30 menit.
- **Kecepatan kerja pengguna:** menyusun i'rab satu kalimat 5 kata ≤ 3 menit setelah terbiasa.
- **Kepercayaan:** setiap hasil punya jejak aturan dan versi.
- **Pemakaian:** jumlah analisis yang disusun dan diekspor, serta kepuasan guru dan pelajar pada survei sederhana.

---

## 16. Pertanyaan yang perlu diputuskan sebelum Tahap 0

1. **Silabus awal:** tingkat apa yang dituju (pemula, menengah, Al-Qur'an)? Kitab rujukan mana?
2. **Gaya i'rab:** ikut satu gaya buku, atau menyediakan beberapa profil?
3. **Bahasa hasil:** Arab + Indonesia saja, atau perlu Inggris?
4. **Siapa ahli dan pemeriksa**, dan berapa jam seminggu yang tersedia?
5. **Model penggunaan:** gratis publik, internal lembaga, atau berlangganan?
6. **Sumber teks Al-Qur'an dan lisensinya**, jika fitur impor ayat diinginkan.
7. **Perangkat utama:** ponsel, laptop, atau keduanya?
8. **Kebutuhan luring:** perlukah aplikasi bekerja tanpa internet?

---

## 17. Langkah berikutnya yang disarankan

1. Pilih silabus dan gaya i'rab (pertanyaan 1–2).
2. Kumpulkan 50 kalimat contoh dengan i'rab versi ahli.
3. Finalisasi skema tabel di bagian 5 bersama ahli, lalu pindahkan data prototipe ke format itu.
4. Mulai Tahap 1.