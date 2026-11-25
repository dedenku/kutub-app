# Saran Peningkatan Akurasi Ekstraksi Lema

Ditinjau dari: `localDictionaryService.js` dan `DictionaryContent.jsx`
Konteks: ekstraksi lema otomatis dari teks kitab (mis. Safinatun Najah) untuk pencarian kamus Arab-Arab lokal.

---

## Ringkasan Alur Saat Ini

1. Teks Arab dibersihkan dari markup (`stripArabicMarkup`) dan dipecah per spasi (`extractArabicWords`).
2. Setiap token menjadi pill. Token pertama yang punya lebih dari satu huruf dipilih otomatis sebagai lema default.
3. `lookupWord` bekerja dengan urutan: exact match, kandidat stem (kandidat pertama yang ada di kamus langsung dipakai), lalu saran berdasarkan prefix.
4. Jika editor mengisi `explicitLexicon`, hasil otomatis tidak dipakai.

---

## Daftar Prioritas

| No | Saran | Dampak | Usaha |
|----|-------|--------|-------|
| 1 | Saring kata fungsi dan bersihkan token | Tinggi | Rendah |
| 2 | Skoring kandidat dan tampilkan alternatif | Tinggi | Sedang |
| 3 | Perbaiki aturan stemming | Tinggi | Sedang |
| 4 | Wazan dan indeks akar (field `r`) | Tinggi | Sedang-Tinggi |
| 5 | Manfaatkan harakat | Sedang | Sedang |
| 6 | Prakomputasi offline dan memori koreksi editor | Sangat tinggi | Sedang |
| 7 | Evaluasi dengan gold set | Tinggi (untuk mengukur) | Rendah-Sedang |
| 8 | Perbaikan kecil (performa dan bug) | Sedang | Rendah |

---

## 1. Saring Kata Fungsi dan Bersihkan Token

### Masalah

- `defaultSelectedWord` memilih token pertama yang panjangnya lebih dari satu huruf. Akibatnya `فِي`, `مِنْ`, `عَلَى`, `الَّذِي` dan sejenisnya sering terpilih sebagai lema utama.
- Token masih membawa tanda baca (`،` `؟` `«»` `()`) dan angka.

### Saran

Buat daftar kata fungsi **dalam bentuk ternormalisasi**. Catatan: `على` menjadi `علي` setelah normalisasi (sama dengan nama Ali), dan `إلى` menjadi `الي`.

```js
const FUNCTION_WORDS = new Set([
  'في','من','الي','علي','عن','ان','ما','لا','لم','لن','قد','ثم','او','ام',
  'هو','هي','هم','هذا','هذه','ذلك','تلك','الذي','التي','الذين','اذا','كل',
  'مع','بين','حتي','الا'
]);
const JUNK = /[\u060C\u061B\u061F\u06D4\u0660-\u0669\d.,;:!?()[\]«»"'“”\-–—…]/g;

export function extractArabicWords(rawText = '') {
  const clean = stripArabicMarkup(rawText).normalize('NFKC').replace(JUNK, ' ');
  return clean.split(/\s+/).filter(w => normalizeArabic(w).length > 1);
}
export const isFunctionWord = w => FUNCTION_WORDS.has(normalizeArabic(w));
```

Di komponen:

- Pilih lema default dengan `subwords.find(w => !isFunctionWord(w))`.
- Tampilkan pill kata fungsi dengan gaya redup, jangan dihapus, agar santri tetap bisa mengkliknya.

`normalize('NFKC')` juga mengubah ligatur seperti `ﷲ` (lafaz Allah) dan `ﻻ` menjadi huruf biasa. Saat ini keduanya terbuang oleh filter `[^\u0621-\u064A]`.

---

## 2. Skoring Kandidat dan Tampilkan Alternatif

### Masalah

`lookupWord` mengembalikan kandidat pertama yang ditemukan di kamus, tanpa skor. Contoh: `حَسَنَات` bisa langsung menjadi `حسن`, padahal `حسنة` mungkin lebih tepat. Pengguna tidak tahu ada kemungkinan lain.

### Saran

1. Hasilkan semua kandidat beserta biaya (cost) dan jejak aturan (`trail`).
2. Ambil yang ada di kamus, urutkan berdasarkan cost lalu panjang lema (lebih panjang berarti lebih sedikit over-stripping).
3. Kembalikan `hits[0]` sebagai lema utama dan `hits.slice(1, 4)` sebagai alternatif.
4. UI menampilkan chip "Lema lain yang mungkin" dan penjelasan seperti `ال + مسلم + ون`.

Exact match tetap berbiaya 0 sehingga selalu di urutan pertama, tetapi alternatifnya tetap terlihat.

---

## 3. Perbaiki Aturan Stemming

### Celah yang ditemukan

| Masalah | Contoh | Penyebab |
|---------|--------|----------|
| Klitik bertingkat gagal | `لِلْمُسْلِمِينَ`, `وَبِالْمُسْلِمِينَ` tidak sampai ke `مسلم` | Hanya satu awalan yang dibuang; `لل` (lam jar + ال) tidak ditangani |
| Akhiran kurang lengkap | `ذَهَبَتْ`, `كَتَبُوا`, `عَلَّمَنِي`, `كِتَابُكَ` | Belum ada `ت`, `وا`, `ني`, `ك`, `تم`, `كما`, `ن` |
| Pola mudhari' terlalu kasar | `يُرِيدُ` menjadi `ريد` | Hanya melepas huruf pertama untuk kata 4 huruf |
| Fi'il mu'tal | `قال`, `دعا`, `رمى` | Tidak ada variasi huruf `ا` ke `و` / `ي` |
| Jamak taksir terbatas | `رجال`, `علماء`, `رسائل`, `مفاعيل` | Hanya dua pola (فعول, أفعال) |
| ة dan ه menyatu terlalu dini | `ة` (ta marbuthah) vs `ه` (dhamir) | Normalisasi `ة → ه` dilakukan sebelum analisis |

### Rancangan: aturan berbiaya yang dirangkai maksimal 3 langkah

Sketsa berikut belum final dan perlu disesuaikan serta diuji.

```js
const SUFFIXES = ['نا','هم','هن','كم','كما','هما','ها','ني','وا','تم','ان','ين','ون','ات','ت','ك','ه','ي','ن'];

const RULES = [
  { name: 'ال',      cost: 1, apply: f => f.startsWith('ال') ? [f.slice(2)] : [] },
  { name: 'لل',      cost: 1, apply: f => f.startsWith('لل') ? ['ال' + f.slice(2), f.slice(2)] : [] },
  { name: 'klitik',  cost: 2, apply: f => /^[وفبكلس]/.test(f) ? [f.slice(1)] : [] },
  { name: 'sufiks',  cost: 1, apply: f => SUFFIXES.filter(s => f.endsWith(s)).map(s => f.slice(0, -s.length)) },
  { name: 'ات→ة',    cost: 1, apply: f => f.endsWith('ات') ? [f.slice(0, -2) + 'ه'] : [] },
  { name: 'mudhari', cost: 2, apply: f => /^[ينت]/.test(f) ? [f.slice(1)] : [] },
  { name: 'wazan',   cost: 2, apply: rootsFromWazan },
  { name: "mu'tal",  cost: 1, apply: weakVariants },
];

function expand(form, cost = 0, trail = [], out = new Map()) {
  const seen = out.get(form);
  if (seen && seen.cost <= cost) return out;
  out.set(form, { form, cost, trail });
  if (trail.length >= 3) return out;
  for (const r of RULES)
    for (const next of r.apply(form))
      if (next.length >= 2) expand(next, cost + r.cost, [...trail, r.name], out);
  return out;
}
```

Pemakaian di `lookupWord`:

```js
const cands = [...expand(norm).values()]
  .sort((a, b) => a.cost - b.cost || b.form.length - a.form.length);

// prefetch semua chunk yang diperlukan secara paralel
await Promise.all([...new Set(cands.map(c => c.form[0]))].map(loadLetterChunk));

const hits = [];
for (const c of cands) {
  const entries = (await loadLetterChunk(c.form[0]))?.[c.form];
  if (entries?.length) hits.push({ ...c, entries });
}
```

Catatan:

- Awalan `ا` / `أ` (fi'il mudhari' mutakallim, mis. `أَكْتُبُ`) sengaja belum dimasukkan karena banyak kata berawalan alif dan berisiko over-generation. Tambahkan dengan cost lebih tinggi bila diperlukan.
- Batasi total cost (mis. maksimal 5) agar jumlah kandidat tidak membengkak.
- Prefetch paralel juga memperbaiki masalah `await` berurutan di dalam loop kandidat pada kode saat ini.

---

## 4. Wazan dan Indeks Akar (memanfaatkan field `r`)

Entri kamus sudah memiliki akar (`r`). Ubah pola jamak dan wazan menjadi akar, lalu cari lewat indeks `root → daftar lema` yang dibangun sekali saat build (bukan di browser).

```js
const WAZAN = ['فاعل','مفعول','تفعيل','تفاعل','انفعال','افتعال','استفعال','مفاعله',
               'فعلاء','فعائل','مفاعيل','فواعل','افعال','فعول','فعال','فعيل'];
const WAZAN_RE = WAZAN.map(t =>
  new RegExp('^' + t.replace('ف','(.)').replace('ع','(.)').replace('ل','(.)') + '$'));

function rootsFromWazan(f) {
  return WAZAN_RE.flatMap(re => { const m = f.match(re); return m ? [m[1]+m[2]+m[3]] : []; });
}

function weakVariants(f) {            // قال → قول / قيل ، دعا → دعو / دعي
  const out = [];
  if (f.length === 3 && f[1] === 'ا') out.push(f[0] + 'و' + f[2], f[0] + 'ي' + f[2]);
  if (f.length === 3 && f[2] === 'ا') out.push(f.slice(0, 2) + 'و', f.slice(0, 2) + 'ي');
  return out;
}
```

Tambahan yang disarankan:

- Variasi hamzah (`أ`, `ؤ`, `ئ`, `ء`, `ا`). Saat ini `ؤ` dan `ئ` tidak dinormalisasi sehingga `مسؤول` dan `مسئول` tidak saling menemukan.
- Akar mudha'af (`مَدَّ` dan `مدد`).
- Skrip build (Node) yang membaca `public/dict/*.json` dan menghasilkan `roots.json`.

---

## 5. Manfaatkan Harakat

Teks kitab sudah berharakat penuh, tetapi `normalizeArabic` langsung membuangnya. Beberapa sinyal harakat yang berguna sebagai bonus skor:

- Tanwin atau `ال`: kemungkinan isim, bukan fi'il.
- Tasydid pada huruf tengah: kemungkinan wazan fa''ala atau tafa''ala.
- Akhiran `ـُونَ` / `ـِينَ`: jamak mudzakkar salim.
- `لِ` / `بِ` berkasrah di awal kata: lebih mungkin harf jar.

Mulailah dari satu atau dua sinyal yang paling sering muncul di korpus Anda, tidak perlu semuanya sekaligus.

---

## 6. Prakomputasi Offline dan Memori Koreksi Editor

Safinatun Najah adalah korpus tetap dan terbatas, sehingga stemming tidak perlu dijalankan di browser setiap saat.

### Alur yang disarankan

1. **Saat build**, jalankan analisis untuk setiap token (kode di atas, atau pustaka morfologi Arab seperti CAMeL Tools, Qalsadi, atau Farasa di Python; kualitasnya pada teks klasik perlu diuji dulu). Simpan hasilnya.
2. **Editor meninjau** hanya token dengan confidence rendah atau yang punya banyak kandidat.
3. **Koreksi editor disimpan** sebagai tabel override global (`surface berharakat → lema`), sehingga kata yang sama di bab lain otomatis benar.
4. **`explicitLexicon`** yang sudah ada tetap menjadi prioritas tertinggi.

### Contoh struktur data

```json
{
  "surface": "وَالْمُسْلِمُونَ",
  "lemma": "مسلم",
  "alternatives": ["سلم"],
  "confidence": 0.93,
  "source": "auto"
}
```

`source` bisa bernilai `auto` atau `editor`. Pendekatan ini kemungkinan menjadi peningkatan akurasi terbesar, karena kesalahan stemmer tidak perlu diperbaiki lewat aturan baru, cukup ditashih sekali.

---

## 7. Evaluasi dengan Gold Set

Tanpa pengukuran, sulit tahu apakah aturan baru memperbaiki atau merusak.

- Ambil 200–300 token dari Safinatun Najah beserta lema yang benar (dibuat atau diperiksa editor).
- Ukur: **top-1 accuracy**, **top-3 accuracy**, dan **persentase tidak ditemukan**.
- Jalankan sebagai unit test. Fallback Node di `loadLetterChunk` memang sudah disiapkan untuk keperluan ini.
- Catat hasilnya sebelum dan sesudah setiap perubahan aturan.

---

## 8. Perbaikan Kecil Lainnya

| Area | Masalah | Saran |
|------|---------|-------|
| Saran prefix | `Object.keys(primaryChunk)` dipindai penuh setiap lookup gagal, dan 5 hasil pertama diambil menurut urutan file, bukan kedekatan | Simpan array kunci terurut per chunk, gunakan binary search untuk prefix, urutkan hasil dengan jarak edit |
| Pemisah markup | `.replace(/\|\|?/g, '')` mengganti dengan string kosong sehingga kata yang dipisah `\|\|` tanpa spasi bisa menyatu | Ganti dengan spasi |
| Chunk huruf `ء` | Tidak ada di `LETTER_FILENAMES`; kata berawal `ء`, `ؤ`, `ئ` tidak menemukan chunk | Tambahkan pemetaan atau normalisasi hamzah |
| Tombol saran | Klik saran mengisi `result` tetapi tidak mengubah `activeWord`, sehingga pill dan hasil bisa tidak sinkron | Set `activeWord` ke `sug.word` (atau tandai bahwa pill tidak aktif) |
| Disclaimer | Pesan umum "mungkin belum akurat" | Ganti dengan tampilan kata asal, lema terpilih, dan alternatif, plus tombol "Lema ini salah?" yang mengirim usulan ke editor |
| Pemuatan chunk | Chunk dimuat berurutan per kandidat | Prefetch paralel (lihat bagian 3) dan prefetch chunk untuk seluruh token dalam satu bait/ibarat |

---

## Pertanyaan Terbuka

Apa arti simbol markup pada teks sumber (`{…}`, `[…]`, `||`, `^…^`, `~…~`)? Saat ini semuanya dibuang. Jika salah satunya menandai batas kata, jenis kata (harf/isim/fi'il), atau i'rab, informasi itu bisa dipakai langsung untuk menyaring kata fungsi dan memilih lema, dan hasilnya jauh lebih akurat daripada tebakan stemmer.

---

## Urutan Pengerjaan yang Disarankan

1. Siapkan gold set (bagian 7) agar setiap perubahan bisa diukur.
2. Saring kata fungsi dan bersihkan token (bagian 1) dan perbaikan kecil (bagian 8).
3. Skoring dan alternatif kandidat (bagian 2) beserta perbaikan aturan stemming (bagian 3).
4. Wazan dan indeks akar (bagian 4), lalu sinyal harakat (bagian 5).
5. Pipeline prakomputasi dan memori koreksi editor (bagian 6).