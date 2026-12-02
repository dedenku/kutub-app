# Review Fitur Flashcard (FlashcardPage.jsx)

Dokumen ini berisi hasil pembacaan `FlashcardPage.jsx`: (1) apakah jadwal spaced repetition sudah benar, (2) bug dan risiko yang ditemukan di halaman, dan (3) saran peningkatan sistem flashcard.

---

## 0. Catatan penting: batas review ini

Logika jadwal SRS **tidak ada di file yang diunggah**. Halaman hanya memanggil:

```js
import { updateCardMetrics, RATING } from '../lib/srs';
...
const newMetrics = updateCardMetrics(
  { repetitions, interval, easeFactor },
  rating
);
updateFlashcard(currentCard.id, newMetrics);
```

Rumus SM-2 yang sebenarnya (interval, perubahan ease factor, penentuan `nextReviewDate`) ada di `lib/srs.js`, yang belum saya lihat. Jadi saya **belum bisa memastikan jadwalnya benar**. Yang bisa saya nilai:

- cara halaman memakai hasil SRS (bagian 1 dan 2), dan
- daftar uji yang bisa Anda pakai untuk memeriksa `lib/srs.js` sendiri (bagian 3).

Kalau Anda unggah `lib/srs.js` (dan fungsi `updateFlashcard` di `AppContext`), saya bisa memberi verdict yang pasti.

---

## 1. Hal yang sudah baik

- Memakai SM-2 dengan 4 tombol (Lagi / Sulit / Baik / Mudah), pintasan keyboard 1–4, dan Spasi untuk membuka jawaban.
- Kartu jatuh tempo diurutkan dari `nextReviewDate` terlama (kartu paling terlambat dulu), dengan opsi acak.
- Hanya metrik minimal (`repetitions`, `interval`, `easeFactor`) yang dikirim ke fungsi SRS, jadi logika terpisah dari UI.
- Kartu yang terkunci (VIP/sewa habis) tidak ikut dipelajari, tetapi progresnya tidak dihapus.
- Konteks progresif (kata sekitar) adalah fitur khas yang sangat cocok untuk belajar kitab.

---

## 2. Temuan di halaman: yang berpengaruh pada jadwal

### 2.1 Kartu tanpa `nextReviewDate` tidak akan pernah muncul (kritis, perlu dicek)

Baris 309:

```js
return new Date(card.nextReviewDate) <= now;
```

Jika `nextReviewDate` kosong/`undefined`, `new Date(undefined)` menghasilkan *Invalid Date*, dan perbandingan `Invalid Date <= now` selalu `false`. Kartu baru yang dibuat dari pembaca kitab **tidak akan pernah jatuh tempo** kecuali saat dibuat sudah diberi `nextReviewDate = sekarang`.

**Periksa:** di tempat kartu dibuat (saat kata diketuk di pembaca kitab), pastikan default-nya:

```js
{ repetitions: 0, interval: 0, easeFactor: 2.5, nextReviewDate: new Date().toISOString() }
```

Di tab Koleksi (baris ~1182) kartu seperti itu juga akan tampil "Invalid Date".

### 2.2 Kartu "Lagi" bisa kembali di sesi yang sama, atau tidak. Progres sesi bergantung pada ini

- Jika `updateCardMetrics` untuk "Lagi" menjadwalkan **besok**, kartu langsung hilang dari antrean hari ini. Artinya Anda hanya melihat kartu yang lupa **satu kali** per sesi, tanpa kesempatan mengulang. Pada SM-2 klasik, kartu dengan nilai < 4 sebaiknya diulang di sesi yang sama sampai berhasil. Anki memakai *learning steps* (mis. 1 menit → 10 menit).
- Jika "Lagi" menjadwalkan beberapa menit lagi, ada dua masalah di halaman:
  1. `now` pada `dueCards` (baris 305) dihitung hanya saat `useMemo` dievaluasi ulang. Kartu yang jatuh tempo 10 menit lagi tidak akan muncul sampai ada perubahan state lain.
  2. `sessionCompleted` bertambah setiap penilaian (baris 353) dan `totalDueToday = dueCards.length + sessionCompleted` (baris 324). Kartu yang kembali akan **terhitung dua kali** sehingga bilah progres bisa melewati 100%.

### 2.3 Zona waktu dan batas hari

`nextReviewDate` dibandingkan dengan `new Date()` pada level jam-menit. Jika `lib/srs.js` menyimpan tanggal sebagai tengah malam UTC, kartu "jatuh tempo hari ini" baru muncul pukul 07.00 WIB. Sebaliknya, jika dihitung `now + interval hari` maka jam jatuh tempo bergeser mengikuti jam Anda belajar, sehingga belajar jam 20.00 lalu besok jam 07.00 membuat kartu belum muncul.

**Saran:** tetapkan aturan "hari" yang jelas, misalnya kartu jatuh tempo jika `nextReviewDate <= akhir hari ini (waktu lokal)`, dengan batas hari opsional (mis. rollover pukul 04.00 seperti Anki).

### 2.4 Swipe di mobile berisiko merusak data jadwal (baris 394–407)

Saat kartu terbuka: geser kiri = **Lagi**, geser kanan = **Baik**. Saat kartu belum terbuka: geser kiri = **buka jawaban**. Jadi kebiasaan "geser kiri, geser kiri" langsung menjadi **Lagi** tanpa disengaja, dan tidak ada tombol undo. Satu penilaian salah mengubah interval dan ease factor kartu tersebut selama berminggu-minggu.

**Saran:** (a) swipe hanya untuk membuka jawaban, penilaian lewat tombol; atau (b) swipe tetap ada tetapi dengan indikator visual saat digeser, ambang lebih besar, dan **undo** (lihat 4.1).

### 2.5 Apakah `updateFlashcard` bersifat optimistik?

Setelah `updateFlashcard(...)`, halaman langsung `setIsFlipped(false)` dan menganggap kartu itu hilang dari `dueCards`. Itu hanya benar jika state `flashcards` diperbarui **sinkron/optimistik**. Jika `updateFlashcard` menunggu respons Supabase sebelum mengubah state, kartu yang sama masih menjadi `currentCard` untuk beberapa saat, dan bisa dinilai dua kali (dua kali pengulangan dihitung dan `sessionCompleted` ikut bertambah dua kali).

**Periksa** implementasi `updateFlashcard` di `AppContext`; sebaiknya update state lokal dulu, lalu sinkronisasi ke server di belakang layar dengan penanganan gagal.

### 2.6 Konteks progresif tidak memengaruhi penilaian

`contextLevel` (0–5 kata sekitar) adalah pengaturan global. Menjawab "Baik" dengan +3 kata konteks jauh lebih mudah daripada kata sendirian, tetapi SRS memperlakukannya sama. Akibatnya interval bisa terlalu panjang untuk kata yang hanya diingat berkat konteks.

**Saran:** pilih salah satu: (a) hanya penilaian pada level 0 yang menaikkan interval penuh (level > 0 dibatasi, mis. maksimal "Baik" = interval tidak naik); atau (b) catat `contextLevel` ke log tinjauan (lihat 4.2) untuk analisis; atau (c) buat level konteks adaptif per kartu (mulai 0, naik otomatis setelah "Lagi").

### 2.7 Jadwal "membeku" saat akses terkunci

Kartu yang terkunci (VIP/sewa habis) tidak diperbarui. Saat akses diperpanjang, semua kartu yang jatuh tempo selama masa kunci muncul sekaligus sebagai tumpukan. Ini bisa mematahkan semangat pengguna yang baru kembali berlangganan.

**Saran:** saat akses aktif kembali, geser `nextReviewDate` kartu-kartu itu sebesar lama masa kunci (jeda), atau batasi tumpukan lewat batas harian (4.3).

---

## 3. Daftar uji untuk `lib/srs.js`

Bandingkan implementasi Anda dengan SM-2 standar. Peta nilai 4 tombol yang umum dipakai: Lagi = q1 (atau 0–2), Sulit = q3, Baik = q4, Mudah = q5.

**Rumus ease factor:**

```
EF' = EF + (0.1 − (5 − q) × (0.08 + (5 − q) × 0.02))
EF' tidak boleh < 1.3
```

| q | Perubahan EF |
|---|--------------|
| 5 (Mudah) | +0.10 |
| 4 (Baik) | 0.00 |
| 3 (Sulit) | −0.14 |
| 2 | −0.32 |
| 1 | −0.54 |

**Aturan interval (q ≥ 3):**

- pengulangan ke-1: 1 hari
- pengulangan ke-2: 6 hari
- sesudahnya: `round(intervalSebelumnya × EF)`; `repetitions` bertambah 1

**Aturan gagal (q < 3):** `repetitions = 0`, `interval = 1` (atau masuk learning step), EF tidak berubah pada SM-2 asli (Anki mengurangi EF 0.20, boleh dipilih asal konsisten).

**Uji cepat** (mulai dari kartu baru, EF 2.5, semua "Baik"):

| Penilaian ke- | Interval yang diharapkan |
|---|---|
| 1 | 1 hari |
| 2 | 6 hari |
| 3 | 15 hari |
| 4 | 38 hari |
| 5 | 95 hari |

EF tetap 2.5 di seluruh urutan itu karena q4 tidak mengubah EF.

**Ceklis bug yang sering muncul:**

- [ ] `easeFactor` bisa turun di bawah 1.3
- [ ] "Lagi" tidak mereset `repetitions` ke 0
- [ ] "Sulit" memberi interval yang sama dengan "Baik" (pada SM-2 murni q3 memang lolos, tetapi dengan 4 tombol sebaiknya interval "Sulit" lebih pendek: kisaran 1.2× interval lama, "Mudah" mendapat bonus ~1.3×)
- [ ] Interval disimpan sebagai pecahan (gunakan bilangan bulat hari, atau pilih satuan menit untuk learning steps)
- [ ] `nextReviewDate` dihitung dari `now` yang berbeda-beda (UTC vs lokal), lihat 2.3
- [ ] Kartu yang ditinjau **lebih awal** dari jadwal mendapat interval penuh (sebaiknya interval dihitung dari waktu aktual sejak tinjauan terakhir)
- [ ] Tidak ada batas interval maksimum (mis. 365 hari) atau ada tetapi tidak terdokumentasi
- [ ] Hasil fungsi tidak mengembalikan `nextReviewDate` (halaman hanya meneruskan `newMetrics` ke `updateFlashcard`, jadi tanggal harus ikut di dalamnya)
- [ ] Tidak ada unit test: tambahkan tabel di atas sebagai test supaya perubahan rumus tidak diam-diam merusak jadwal

---

## 4. Saran peningkatan

### 4.1 Prioritas tinggi

1. **Undo penilaian terakhir.** Simpan snapshot metrik sebelum `updateCardMetrics`, beri tombol "Urungkan" (dan pintasan `Z`/`Ctrl+Z`). Ini menyelesaikan masalah salah-tekan dan salah-geser sekaligus.
2. **Pratinjau interval pada tombol** (seperti Anki): tombol menampilkan "Lagi · <10m", "Sulit · 2h", "Baik · 6h", "Mudah · 15h". Pengguna jadi paham dampak tiap pilihan, dan Anda bisa memeriksa kebenaran jadwal secara visual.
3. **Learning steps** untuk kartu baru dan kartu yang gagal (mis. 1 menit → 10 menit → 1 hari), supaya kartu yang lupa benar-benar dipelajari ulang di sesi yang sama.
4. **Batas harian**: kartu baru per hari (mis. 10–20) dan maksimal tinjauan per hari (mis. 100–200), supaya pengguna yang kembali setelah libur tidak menghadapi tumpukan ratusan kartu.
5. **Perbaiki confetti** (lihat bagian 5).

### 4.2 Data yang perlu disimpan

Saat ini hanya `repetitions`, `interval`, `easeFactor`, `nextReviewDate`. Tambahkan:

- `lapses` (berapa kali dijawab "Lagi" setelah lulus), untuk deteksi *leech*
- `lastReviewedAt`
- **log tinjauan** append-only: `{cardId, ratedAt, rating, prevInterval, newInterval, durationMs, contextLevel}`

Log ini membuka statistik retensi, streak, peta aktivitas, prediksi beban tinjauan, dan memungkinkan Anda pindah ke algoritma lain nanti tanpa kehilangan riwayat. Log append-only juga lebih aman untuk sinkronisasi multi-perangkat daripada menimpa satu baris metrik (last-write-wins).

### 4.3 Pengalaman belajar

- **Deteksi leech:** kartu yang gagal ≥ 6–8 kali ditandai dan ditawari tindakan: tunda, tambahkan catatan/mnemonik, atau tampilkan konteks lebih banyak.
- **Hindari kartu bersaudara berurutan:** kata-kata dari kalimat/bab yang sama sebaiknya tidak muncul berdekatan (efek *burying*), karena kartu kedua bisa dijawab dari petunjuk kartu pertama.
- **Mode belajar per bab** (bukan hanya per kitab): saat ini filter hanya `studyBookFilter`. Santri biasanya mengaji per bab, jadi fasal tertentu perlu bisa diulang khusus.
- **Latihan ekstra** ("belajar meski belum jatuh tempo") yang tidak mengubah jadwal, untuk persiapan ujian.
- **Kartu dua arah:** Arab → arti (sekarang) dan arti → Arab (melatih produksi), opsional per kitab.
- **Latihan i'rab/sharaf terpisah:** kartu i'rab ("apa kedudukan kata ini?") dengan jawaban pilihan ganda atau cloze, supaya bukan sekadar makna kata.
- **Pelafalan (TTS)** untuk kata Arab, bila tersedia.
- **Mode jawab aktif:** untuk sebagian kartu, minta pengguna mengetik makna atau memilih dari opsi, supaya penilaian lebih objektif daripada menilai diri sendiri.
- **Pengingat harian** (PWA push / email) saat ada kartu jatuh tempo, plus **streak** yang ringan.
- **Dasbor statistik** di tab Koleksi: selain "rata-rata EF", tampilkan jumlah kartu baru/belajar/muda/matang, retensi 30 hari, dan grafik beban tinjauan 7–30 hari ke depan.

### 4.4 Algoritma (jangka menengah)

SM-2 sudah cukup untuk MVP, tetapi dikenal kurang efisien: ease factor cenderung "turun terus" pada kartu yang sulit (*ease hell*). Pertimbangkan **FSRS** (algoritma modern yang dipakai Anki versi baru; ada pustaka JavaScript `ts-fsrs`). Karena itu akan jauh lebih mudah jika log tinjauan (4.2) sudah disimpan dari sekarang.

### 4.5 Teknis dan performa

- **Hidrasi ulang setiap penilaian.** Efek di baris ~221 (`resolveFlashcardCards(accessiblePointers, books)`) bergantung pada `accessiblePointers`, yang identitasnya berubah setiap `flashcards` berubah, jadi **seluruh deck dihidrasi ulang setiap kali Anda menilai satu kartu**. Bergantung pada daftar `id` kartu dan slug kitab saja, atau hidrasi hanya kartu yang berubah/baru. Pada koleksi ribuan kartu ini terasa berat.
- **Acak ulang setiap penilaian.** Ketika `shuffleEnabled`, `dueCards` diacak ulang setiap kali metrik berubah. Aman, tetapi urutan jadi tidak stabil. Pertimbangkan mengacak sekali per sesi.
- **Filter kitab di tengah sesi.** Mengganti `studyBookFilter` tidak mereset `sessionCompleted`, sehingga bilah progres bisa menampilkan angka janggal (mis. 5/3).
- **Hapus massal.** `confirmClearAll` memakai `setFlashcards(prev => ...)` langsung. Pastikan perubahan ini juga menghapus baris di Supabase (seperti `removeFlashcard`), kalau tidak kartu bisa "hidup lagi" setelah sinkronisasi. Pertimbangkan *soft delete* dan konfirmasi dengan mengetik kata tertentu.
- **Aksesibilitas keyboard.** Handler `Enter` memanggil `preventDefault()` saat kartu terbuka, sehingga menekan Enter pada tombol penilaian yang sedang fokus tidak melakukan apa-apa. Beri `aria-live` untuk perpindahan kartu dan fokus ke tombol yang relevan.
- **Kartu hantu (`ghostCard`).** Elemen animasinya memakai `opacity-0` sejak awal (baris 993), jadi tidak pernah terlihat. Efeknya hanya kode yang dirender tanpa hasil. Hapus, atau terapkan animasi yang sebenarnya (mis. kartu meluncur keluar).

---

## 5. Bug confetti: berulang tanpa henti

Di `renderStudyMode` (baris ~805):

```js
if (sessionCompleted > 0 && !showConfetti) {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 4000);
}
```

Dua masalah:

1. `setState` dan `setTimeout` dipanggil **saat render**. Di React StrictMode (render ganda) timer bisa terdaftar lebih dari sekali.
2. Setelah 4 detik `showConfetti` kembali `false`, `sessionCompleted` masih > 0, sehingga kondisi terpenuhi lagi dan confetti **diputar ulang tiap 4 detik selama layar "Semua Kartu Tuntas" terbuka**.

Perbaikan:

```jsx
const celebratedRef = useRef(false);

useEffect(() => {
  if (!currentCard && sessionCompleted > 0 && !celebratedRef.current) {
    celebratedRef.current = true;
    setShowConfetti(true);
    const t = setTimeout(() => setShowConfetti(false), 4000);
    return () => clearTimeout(t);
  }
  if (currentCard) celebratedRef.current = false; // sesi baru -> boleh lagi
}, [currentCard, sessionCompleted]);
```

(Letakkan hook ini sebelum `return` dini di komponen, bersama hook lain, dan hapus blok `if` dari dalam `renderStudyMode`.)

---

## 6. Urutan pengerjaan yang saya sarankan

1. Pastikan kartu baru punya `nextReviewDate` valid (2.1) dan `updateFlashcard` optimistik (2.5).
2. Unggah `lib/srs.js` untuk diperiksa dengan daftar uji bagian 3, lalu tambahkan unit test.
3. Perbaiki confetti (bagian 5) dan swipe/undo (2.4 dan 4.1).
4. Tambahkan learning steps dan batas harian, sekaligus rapikan aturan zona waktu (2.2 dan 2.3).
5. Mulai menyimpan log tinjauan (4.2), lalu bangun statistik dan pertimbangkan FSRS.

---

# Addendum: hasil review `lib/srs.js`

Setelah `srs.js` diunggah, bagian 0 dan sebagian bagian 2 di atas bisa dipastikan. Secara umum implementasinya **adalah SM-2 yang benar dengan modifikasi 4 tombol**, dan tidak ada bug fatal pada rumus intinya. Namun ada beberapa keputusan desain yang membuat jadwal kurang ideal.

## A. Yang sudah benar

- Rumus perubahan EF sesuai SM-2 (q: Lagi=1, Sulit=3, Baik=4, Mudah=5) dengan batas bawah 1.3.
- Urutan interval "Baik" berturut-turut dari kartu baru: **1, 6, 15, 38, 95 hari**, sama persis dengan tabel uji di bagian 3.
- `createInitialFlashcardMetrics` memberi `nextReviewDate = sekarang`, jadi kekhawatiran 2.1 teratasi **asalkan** fungsi ini benar-benar dipakai di pembaca kitab saat kartu dibuat. Cari pemanggilnya dan pastikan tidak ada jalur pembuatan kartu lain yang melewatinya.
- Interval dihitung dengan EF **lama** sebelum EF diperbarui. Ini sah (sesuai deskripsi SM-2 asli), asal konsisten.

## B. Masalah yang ditemukan

### B1. Penalti EF pada "Lagi" terlalu keras (paling penting)
Untuk q=1, rumusnya memberi `0.1 − 4 × (0.08 + 4 × 0.02) = −0.54`. Satu kali "Lagi" menurunkan EF dari 2.5 menjadi 1.96, dua kali menjadi 1.42, tiga kali mentok di 1.3. SM-2 asli **tidak mengubah EF** saat gagal, dan Anki hanya mengurangi 0.20. Kartu yang sempat lupa dua atau tiga kali akan tumbuh sangat lambat selamanya (*ease hell*).

### B2. "Lagi" langsung dijadwalkan besok
`interval = 1` berarti kartu yang lupa **tidak kembali di sesi yang sama**. Pengguna hanya melihat jawabannya sekali, lalu baru diuji lagi besok. Ini mengonfirmasi sisi pertama temuan 2.2. Sisi kedua (progres sesi terhitung ganda) **tidak** terjadi dengan kode sekarang, karena kartu "Lagi" tidak kembali hari itu.

### B3. Di langkah pertama, Lagi, Sulit, Baik, dan Mudah hampir tidak dibedakan
Untuk kartu baru (`repetitions = 0`):

| Rating | Interval |
|---|---|
| Lagi | 1 hari |
| Sulit | `max(1, round(1 × 0.8))` = 1 hari |
| Baik | 1 hari |
| Mudah | `round(1 × 1.3)` = **1 hari** |

Tombol "Mudah" pada kartu pertama tidak memberi keuntungan apa pun. Di langkah kedua (`repetitions = 1`) hasilnya: Sulit 5, Baik 6, Mudah 8 hari, jadi bedanya baru terasa di sini.

### B4. "Sulit" masih tumbuh lebih dari dua kali lipat
Pada `repetitions ≥ 2`, interval Sulit = `interval × EF × 0.8`. Dengan EF 2.5 itu 2.0×, jadi kartu yang dirasa sulit tetap melipatgandakan intervalnya. Anki memakai kira-kira 1.2×. Perlu pengali tetap yang kecil untuk Sulit, bukan turunan dari EF.

### B5. Jam jatuh tempo bergeser
`nextDate = sekarang + interval hari`, lengkap dengan jam-menit-detik. Belajar pukul 20.00, lalu besok pagi pukul 07.00 kartu itu belum jatuh tempo. Ini membuat pengalaman "jadwal hari ini" tidak bisa diprediksi (lihat 2.3).

### B6. Hal kecil
- Tidak ada interval maksimum (kartu "Mudah" berkali-kali bisa berinterval bertahun-tahun, padahal ingatan kosakata kitab layak diuji ulang tiap ≤ 1 tahun).
- Tidak ada pelindung jika `repetitions ≥ 2` tetapi `interval` 0 (data rusak): kartu akan dijadwalkan "sekarang" terus. Beri `Math.max(1, ...)`.
- Hasil tidak menyertakan `lastReviewedAt` dan `lapses`.
- Tidak ada pelacakan waktu tinjau yang dipakai ulang jika kartu ditinjau terlambat (kartu telat 10 hari tetap mendapat interval dari interval sebelumnya).

## C. Usulan perbaikan `updateCardMetrics`

Mempertahankan gaya kode Anda; perubahannya: EF "Lagi" −0.20 (bukan −0.54), langkah pertama dan kedua dibedakan per tombol, "Sulit" dan "Mudah" memakai pengali tetap, interval dibatasi 365 hari, jatuh tempo dinormalkan ke batas hari, dan `lapses`/`lastReviewedAt` ikut disimpan.

```js
export const RATING = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 };

const MIN_EF = 1.3;
const MAX_INTERVAL_DAYS = 365;
const DAY_START_HOUR = 4; // kartu "hari X" jatuh tempo mulai pukul 04.00 waktu lokal

const EF_DELTA = {
    [RATING.AGAIN]: -0.2,
    [RATING.HARD]: -0.15,
    [RATING.GOOD]: 0,
    [RATING.EASY]: 0.15,
};

// Interval langkah pertama dan kedua (hari) per tombol
const FIRST_STEP = { [RATING.HARD]: 1, [RATING.GOOD]: 1, [RATING.EASY]: 3 };
const SECOND_STEP = { [RATING.HARD]: 3, [RATING.GOOD]: 6, [RATING.EASY]: 8 };

const HARD_MULT = 1.2;
const EASY_BONUS = 1.3;

const dueAt = (now, days) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(DAY_START_HOUR, 0, 0, 0);
    return d;
};

export const updateCardMetrics = (card, rating, now = new Date()) => {
    let repetitions = card?.repetitions || 0;
    let interval = card?.interval || 0;
    let easeFactor = card?.easeFactor || 2.5;
    let lapses = card?.lapses || 0;

    if (rating === RATING.AGAIN) {
        if (repetitions > 0) lapses += 1; // lupa setelah sempat lulus
        repetitions = 0;
        interval = 1;
    } else {
        if (repetitions === 0) {
            interval = FIRST_STEP[rating];
        } else if (repetitions === 1) {
            interval = SECOND_STEP[rating];
        } else if (rating === RATING.HARD) {
            interval = Math.round(interval * HARD_MULT);
        } else if (rating === RATING.GOOD) {
            interval = Math.round(interval * easeFactor);
        } else {
            interval = Math.round(interval * easeFactor * EASY_BONUS);
        }
        repetitions += 1;
    }

    interval = Math.min(MAX_INTERVAL_DAYS, Math.max(1, interval));

    easeFactor = Math.max(MIN_EF, easeFactor + (EF_DELTA[rating] ?? 0));

    return {
        repetitions,
        interval,
        lapses,
        easeFactor: Number(easeFactor.toFixed(2)),
        lastReviewedAt: now.toISOString(),
        nextReviewDate: dueAt(now, interval).toISOString(),
    };
};
```

Catatan:

- Karena `dueAt` menetapkan jam 04.00, kartu yang dinilai antara pukul 00.00 sampai 03.59 akan dijadwalkan relatif terhadap hari kalender berikutnya. Jika ingin aturan batas hari yang lebih tepat, kurangi `DAY_START_HOUR` jam dari `now` sebelum menghitung tanggal.
- Kolom `lapses` dan `lastReviewedAt` perlu ada di tabel Supabase (atau di JSON kartu) agar tersimpan oleh `updateFlashcard`.
- **Kartu yang sudah ada tidak perlu dimigrasi.** Interval lama tetap berlaku, dan hanya perhitungan berikutnya yang memakai aturan baru. Kartu yang EF-nya sudah terlanjur turun akibat B1 bisa dipulihkan sekali jalan (mis. `easeFactor = Math.max(easeFactor, 2.0)` untuk kartu dengan `repetitions > 0`) bila Anda mau.

## D. Tes unit yang disarankan

```js
import { updateCardMetrics, RATING, createInitialFlashcardMetrics } from './srs';

const fixed = new Date('2026-12-03T10:00:00+07:00');
const step = (c, r) => ({ ...c, ...updateCardMetrics(c, r, fixed) });

test('Baik berturut-turut: 1, 6, 15, 38, 95', () => {
    let c = createInitialFlashcardMetrics(fixed);
    const got = [];
    for (let i = 0; i < 5; i++) { c = step(c, RATING.GOOD); got.push(c.interval); }
    expect(got).toEqual([1, 6, 15, 38, 95]);
});

test('Lagi mereset repetitions dan tidak menurunkan EF terlalu jauh', () => {
    let c = step(createInitialFlashcardMetrics(fixed), RATING.GOOD);
    c = step(c, RATING.GOOD);
    const lagi = step(c, RATING.AGAIN);
    expect(lagi.repetitions).toBe(0);
    expect(lagi.interval).toBe(1);
    expect(lagi.easeFactor).toBeCloseTo(2.3, 2);
    expect(lagi.lapses).toBe(1);
});

test('EF tidak pernah di bawah 1.3', () => {
    let c = createInitialFlashcardMetrics(fixed);
    for (let i = 0; i < 20; i++) c = step(c, RATING.AGAIN);
    expect(c.easeFactor).toBe(1.3);
});

test('Mudah pada kartu baru lebih panjang dari Baik', () => {
    const base = createInitialFlashcardMetrics(fixed);
    expect(step(base, RATING.EASY).interval).toBeGreaterThan(step(base, RATING.GOOD).interval);
});

test('Interval dibatasi 365 hari', () => {
    const c = { repetitions: 9, interval: 300, easeFactor: 2.5 };
    expect(updateCardMetrics(c, RATING.EASY, fixed).interval).toBe(365);
});
```

(Tes pertama memakai kode usulan di bagian C. Dengan kode Anda yang sekarang tes tersebut juga lulus, sehingga Anda bisa memakainya sebagai *regression test* sebelum mengganti fungsinya.)

## E. Ringkasan verdict

| Aspek | Status |
|---|---|
| Rumus EF dan interval Baik | Benar (sesuai SM-2) |
| Nilai awal kartu baru | Benar, pastikan dipakai di semua jalur pembuatan |
| Penalti EF pada "Lagi" (−0.54) | Terlalu keras, ubah ke sekitar −0.20 |
| "Lagi" tanpa pengulangan di sesi yang sama | Perlu learning step (di sisi halaman) |
| Tombol Sulit/Mudah di langkah pertama | Tidak membedakan, perbaiki |
| Pertumbuhan interval "Sulit" | Terlalu besar, pakai pengali tetap |
| Jam jatuh tempo | Bergeser, normalkan ke batas hari |
| Interval maksimum | Belum ada |