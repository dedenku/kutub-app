# Rencana Perbaikan Fitur Tanda `||` (Pemisah Sub-kata Internal)

**Berkas yang dianalisis:** `Word.jsx`, JSON `Mukadimah` (Matan Safinatun Najah), screenshot hasil render.
**Catatan metode:** analisis berdasarkan pembacaan kode dan data, belum dijalankan di aplikasi. Temuan dibagi menjadi **pasti** (terbaca langsung dari kode) dan **hipotesis** (perlu diverifikasi lewat debug overlay di Fase 0).

---

## 1. Ringkasan

Jarak internal (antar sub-kata dalam satu kelompok) dan eksternal (antar kata) tidak natural karena kode menghitung spasi dengan model yang tidak sesuai geometri sebenarnya:

1. Margin eksternal dihitung dari seberapa jauh teks pegon **melewati** lebar kata Arab (`rawOverflow`), padahal panjang teks tidak berpengaruh pada tabrakan antar garis miring yang sejajar.
2. Gap internal hanya memperhitungkan 1 baris per segmen dan selalu diselesaikan dengan merenggangkan teks Arab.
3. Lebar sub-kata Arab diukur dari teks mentah yang masih mengandung markup (`{ج:br}`, `[نف:br]`), sehingga posisi jangkar pegon melenceng.
4. Aturan internal dan eksternal berbeda (clearance 0 vs +8px), sehingga terasa tidak konsisten.

Solusi yang diusulkan: **model "slot"**, yaitu satu aturan geometri tunggal untuk semua baris pegon, ditambah solver hibrida yang menyerap kekurangan jarak dengan menggeser kepala pegon terlebih dahulu, baru merenggangkan teks Arab.

---

## 2. Kunci masalah: model geometri

Semua baris pegon dirotasi pada sudut yang sama (±35°) dan berpangkal di satu garis dasar horizontal di atas kata Arab. Tiap baris punya **titik jangkar** di tepi kanan kata atau sub-kata.

Dua garis miring sejajar tidak akan pernah bertabrakan selama jarak horizontal antar jangkarnya minimal:

```
P = h / sin(θ)        (h = tinggi 1 baris; contoh h≈18px, θ=35° → P≈31px)
```

Konsekuensinya:

- **Panjang teks pegon tidak relevan** untuk tabrakan. Yang menentukan hanya posisi jangkar.
- Baris wrap (`li`), tingkat `|`, dan segmen `||` semuanya setara dengan **menggeser jangkar sejauh kelipatan P ke kiri**. Rumus `localRight = li*h/tan(θ)` dan `localTop = -li*h` di kode identik dengan pergeseran horizontal murni sebesar `li*P` pada layar.
- Aturan non-tabrakan:
  - Jangkar berurutan: jarak ≥ P (+ε).
  - Antar kata A dan B: jarak tepi kanan A ke tepi kanan B ≥ (posisi jangkar terakhir A) + P.

Kode sekarang memakai prinsip ini hanya untuk gap internal (`lineStepX`) dan tidak memakainya untuk jarak eksternal.

---

## 3. Penyebab spesifik di kode

### Pasti (dari pembacaan kode)

| # | Lokasi | Masalah | Dampak |
|---|---|---|---|
| 1 | L1047–1073 | Margin eksternal dari `rawOverflow`: `rawOverflow + (P+8) − wordSpacing`. | **Terlalu lebar.** Makin panjang pegon, makin lebar celah, padahal kata Arab selebar ≥ P biasanya tidak butuh margin ekstra. |
| 2 | L1070–1073 | Cabang tanpa `\|\|` memakai `rawOverflow × pegonSpacingScale (0.5)`, heuristik tanpa dasar geometri. | Hasil tidak konsisten antar kata. |
| 3 | L1066 | Jika `rawOverflow ≤ 0`, margin = 0, termasuk untuk pegon yang wrap ≥ 2 baris. | **Terlalu rapat.** Jangkar baris ke-2 melewati jangkar kata berikutnya, pegon saling menimpa (terlihat di sekitar "مࣤمبريكان / كࣤسࣤلاماتان / اللّٰه"). |
| 4 | L976–985 | Gap internal hanya memperhitungkan 1 baris per segmen: `gap = max(6, P − arabicW)`. | Segmen yang wrap 2 baris menabrak segmen berikutnya. |
| 5 | L949–952 | Lebar sub-kata diukur dari `textContent` mentah, markup `{ج:br}` ikut terukur sebagai huruf. | Lebar terlalu besar → gap terlalu kecil; selisih menumpuk di `screenOffsets`, jangkar pegon melenceng dari kata Arab. |
| 6 | L927–1007 | Segmen dan sub-kata dipetakan 1:1 berdasarkan indeks. `"وَ [نف:br]لَا حَوْلَ"` punya 3 sub-kata tapi 2 segmen. | "حول" tidak punya kepala pegon dan menerima gap tidak perlu. |
| 7 | L976–982 | Untuk sub-kata sempit ("و", "لا"), gap diperlebar sampai `P − W` (≈17–20px). | **Celah internal lebih lebar dari celah antar-kata**, hierarki pengelompokan terbalik ("وَ    صَلَّى"). |
| 8 | L979 vs L1065 | Clearance internal = 0, eksternal = +8px. | Dua jarak setara memakai aturan berbeda. |
| 9 | L857 vs L1193 | Pengukuran: `Math.abs(angle \|\| 35)`; rotasi: `angle \|\| -35`. Nilai `0` dianggap falsy; sudut positif memutar searah jarum jam padahal matematikanya mengasumsikan berlawanan. | Geometri rusak pada pengaturan non-default. |

### Hipotesis (verifikasi di Fase 0)

- **Pengukur salah konteks:** `tempMeasurer` ditempel di `document.body`, tidak mewarisi `font-family` pegon/Arab yang sebenarnya dan tidak menghitung `<span>` simbol berskala 0,72. Jumlah baris wrap (n) bisa meleset.
- **Font belum siap:** `useLayoutEffect` dapat berjalan sebelum font Arab termuat; tidak ada pemicu ulang (`document.fonts.ready` / `ResizeObserver`).
- **`--word-spacing`** hanya terbaca jika berakhiran `rem`/`px`; selain itu diam-diam jatuh ke 8px.
- **`px-1` (8px total)** tidak diperhitungkan, dan `arabicTextWidth` diasumsikan sama dengan lebar kontainer jangkar (padahal `items-center` dan `min-width` tooltip bisa membuatnya berbeda).
- **Margin dipasang pada kata A tanpa melihat tetangga:** jika B tanda baca ("،", "."), celah tetap ditambahkan.

---

## 4. Audit data JSON (Mukadimah)

| Arab | Segmen / Sub-kata | Catatan |
|---|---|---|
| عَلَى {ج:br}أُمُورِ | 2 / 2 | Terkena bug markup (#5). |
| وَ {د:br}صَلَّى | 2 / 2 | "و" sangat sempit (#7) + bug markup. |
| وَ {د:br}سَلَّمَ | 2 / 2 | Segmen ke-2 panjang, kemungkinan wrap 2 baris (#3, #4). |
| عَلَى سَيِّدِنَا | 2 / 2 | Pegon ke-2 panjang → `rawOverflow` besar → celah eksternal melebar. |
| وَ آلِهِ, وَ صَحْبِهِ | 2 / 2 | "و" sempit (#7). |
| وَ [نف:br]لَا حَوْلَ | **2 / 3** | Tidak cocok (#6). Maksud data kemungkinan: "و" → "dan", "لا حول" → "tidak ada daya". |

---

## 5. Desain solusi: model "slot"

### 5.1 Konsep

Setiap baris pegon (baris wrap, tingkat `|`, atau segmen `||`) menempati satu **slot** di garis dasar: posisi `x` (px dari tepi kanan kata) dengan pitch minimum `P + ε`. Satu fungsi konversi menggantikan semua perhitungan sudut yang tersebar:

```js
const toFrame = (dx, θ) => ({ right: dx * Math.cos(θ), top: -dx * Math.sin(θ) });
// untuk dx = li*P hasilnya identik dengan
// localRight = li*h/tan(θ), localTop = -li*h
```

### 5.2 Solver internal (hibrida)

Daripada selalu merenggangkan teks Arab, kekurangan jarak diserap berurutan:

1. **Geser kepala pegon** ke kiri, tetap di bawah kata Arabnya sendiri: `shift ≤ maxShiftRatio × lebarSubkata` (default 0,5).
2. **Sisanya** baru melebarkan gap Arab.

```js
// pegonLayout.js (fungsi murni, mudah diuji)
export function solveInternal(groups, { P, eps, g0, maxShiftRatio }) {
  const pitch = P + eps;
  let offset = 0, prevLast = -Infinity;
  const out = [];
  groups.forEach((g, i) => {                  // g = { width, lines }
    let gap = i === 0 ? 0 : g0;               // g0 = lebar spasi alami Arab
    let natural = offset + gap;
    const required = i === 0 ? 0 : prevLast + pitch;
    const deficit = required - natural;
    let shift = 0;
    if (deficit > 0) {
      shift = Math.min(deficit, g.width * maxShiftRatio);
      gap += deficit - shift;                 // sisa baru melebarkan Arab
      natural = offset + gap;
    }
    const anchor = natural + shift;
    out.push({ gap, shift, anchor });
    prevLast = anchor + (g.lines - 1) * pitch;
    offset = natural + g.width;
  });
  return { slots: out, tail: prevLast, arabicWidth: offset };
}
```

### 5.3 Margin eksternal (satu rumus)

Tanpa `rawOverflow`, tanpa `spacingScale`:

```js
extra = nextHasPegon
  ? Math.max(0, tail + pitch - (arabicWidth + padX + wordSpacingPx))
  : 0;
// marginLeft = var(--word-spacing) + extra
```

Contoh: kata Arab 60px dengan pegon 1 baris → `extra = max(0, 0+33−(60+8+8)) = 0`. Kata "و" (12px) → `33−28 = 5px`. Jauh lebih kecil dari hasil rumus lama.

### 5.4 Pemetaan segmen ↔ sub-kata

- Jumlah sama → 1:1.
- Sub-kata lebih banyak → sisa sub-kata digabung ke segmen terakhir (otomatis benar untuk "و | لا حول").
- Segmen lebih banyak → kelebihan menjadi slot tambahan (perilaku sekarang).
- Opsional: sub-kata yang diikat NBSP (`\u00A0`) di teks Arab dianggap satu grup, untuk kasus yang tidak bisa ditebak otomatis.

---

## 6. Rencana implementasi bertahap

### Fase 0: Baseline dan alat bantu (±½ hari)
- Mode debug (`?pegonDebug`): tampilkan titik jangkar, kotak slot, dan tabel `W_i, n_i, P, gap, shift, extra` per kata.
- Simpan screenshot acuan Mukadimah: 3 ukuran Arab × 2 sudut (mis. 25° dan 35°).
- **Selesai bila:** hipotesis pada bagian 3 terkonfirmasi atau terbantahkan.

### Fase 1: Perbaiki input pengukuran (±1 hari)
- `getPegonAngle(settings)`: `Number(angle ?? -35)`, ambil `|θ|`, batasi 10°–80°; satu sumber untuk pengukuran dan transform (#9).
- Render `<span>` sub-kata **setiap kali** `||` ada dan sub-kata > 1, tidak menunggu `subWordGaps` dari state. Ukur lewat `getBoundingClientRect` pada span itu, bukan `textContent` (#5).
- Pindahkan pengukur ke dalam pohon DOM komponen (span tersembunyi di kontainer pegon) agar mewarisi font; atau salin `font-family`, `font-size`, `letter-spacing` dari elemen baris pegon sebenarnya.
- Pasang `document.fonts.ready.then(recompute)` dan `ResizeObserver` pada `wordRef`.
- Baca `--word-spacing` lewat elemen probe (`width: var(--word-spacing)` → `offsetWidth`), bukan parsing string. Ukur juga `padX` dan selisih tepi kanan kontainer jangkar vs `wordRef`.
- Ukur lebar satu spasi Arab sebagai `g0`, dan pakai juga saat pegon nonaktif agar tidak ada layout shift.
- **Selesai bila:** lebar sub-kata di tabel debug sama dengan yang tampak, dan hasil identik antara muat pertama dan muat ulang.

### Fase 2: Modul `pegonLayout.js` + tes unit (±1 hari)
- Implementasi `solveInternal`, `externalMargin`, `toFrame`, `assignGroups` (aturan pemetaan).
- Tes tabel: kata sempit, kata lebar, segmen wrap 2 dan 3 baris, 3 sub-kata dengan 2 segmen, `maxShiftRatio` 0 dan 1.
- Tes properti: untuk sembarang input, jarak antar jangkar berurutan ≥ pitch dan margin ≥ 0.
- **Selesai bila:** semua tes lulus tanpa DOM.

### Fase 3: Integrasi ke `Word.jsx` (±1 hari)
- Ganti blok L966–1083: hapus `rawOverflow`, `needsFullClearance`, `pegonSpacingScale`, dan peran `maxUnrotatedX` sebagai penentu margin. `maxUnrotatedX/Y` tetap dipakai untuk `containerWidth/Height`.
- Render tiap baris pegon dengan `toFrame(slot.x)`.
- Satukan ε internal dan eksternal ke satu pengaturan `pegonSlotClearance` (default 0–2px).
- Pertahankan jalur lama di balik flag `pegonLayoutV2` sampai verifikasi selesai.
- **Selesai bila:** Mukadimah memenuhi kriteria penerimaan (bagian 7).

### Fase 4: Data dan sintaks (±½ hari)
- Skrip lint JSON: laporkan entri dengan jumlah `||` tidak cocok dengan sub-kata; `console.warn` di mode dev.
- Putuskan kebijakan kasus 2/3 dan NBSP (lihat bagian 8).

### Fase 5: Kesadaran tetangga dan ujung baris (±1 hari)
- Kirim prop `nextHasPegon` dari komponen induk (cukup dari `textData[i][j+1]`). Tanda baca dan kata tanpa pegon tidak menerima margin ekstra.
- Uji kata paling kiri pada satu baris: pegon panjang dapat keluar dari kontainer. Opsi: padding kiri pada baris, atau perhitungkan lebar pegon saat memutuskan pemenggalan baris. *Butuh berkas komponen induk.*

### Fase 6: Performa dan pengaturan (±½–1 hari)
- Pisahkan fase baca dan tulis (semua pengukuran dulu, satu `setState` sesudahnya) agar tidak terjadi layout thrashing pada ratusan `Word`.
- Cache lebar teks per kunci `font|teks`; pertimbangkan `canvas.measureText` untuk pemenggalan baris menggantikan uji `offsetHeight > h*1.5` yang mahal.
- Pengaturan baru: `pegonSlotClearance`, `pegonHeadMaxShiftRatio`, `pegonInternalGapScale`. Tandai `pegonSpacingScale` deprecated.

---

## 7. Kriteria penerimaan

1. **Tanpa tabrakan:** uji SAT pada poligon kotak baris yang dirotasi; nol irisan untuk seluruh Mukadimah.
2. **Konsisten:** jarak perpendikular antar baris pegon bertetangga sama, baik di dalam kata maupun antar kata.
3. **Tidak terlalu longgar:** gap Arab internal ≤ 1,5× `g0` kecuali saat `maxShiftRatio` terlampaui; `extra` margin eksternal bernilai 0 untuk sebagian besar kata selebar ≥ P.
4. **Stabil:** hasil sama pada sudut 20°–45° dan 3 ukuran Arab, sebelum dan sesudah font termuat.
5. **Tanpa pergeseran** teks Arab saat pegon dinyalakan/dimatikan (selain margin ekstra yang memang perlu).

---

## 8. Keputusan yang perlu diambil

1. **Titik jangkar:** tepi kanan sub-kata (sekarang) atau sedikit ke dalam? Tepi kanan paling tegas tetapi paling memaksa pelebaran.
2. **Preferensi penyerapan:** geser kepala pegon (rapat, kepala bergeser) atau renggangkan Arab (rapi, renggang)? Rasio 0,5 adalah titik awal; sesuaikan setelah melihat hasil.
3. **Kebijakan kasus 2/3:** gabung sisa sub-kata ke segmen terakhir secara otomatis, atau wajibkan sintaks eksplisit?
4. **Layout shift** saat pegon dinyalakan/dimatikan: boleh, atau harus 100% stabil? Jika harus stabil, margin ekstra perlu dicadangkan di kedua mode.

---

## 9. Risiko

- Menggeser kepala pegon mengurangi keterikatan visual dengan kata Arabnya; batasi lewat `maxShiftRatio`.
- Perubahan lebar kata memengaruhi pemenggalan baris; uji pada beberapa lebar viewport.
- Pengukuran DOM pada ratusan kata berat; Fase 6 bukan opsional bila dokumen panjang.
- Fase 5 bergantung pada berkas komponen induk yang belum dianalisis.