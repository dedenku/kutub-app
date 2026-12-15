# Review Fitur Rumus Logat (Rumuz al-Ma'ani): Editor, Halaman Publik, PDF, dan Pemetaan I'rab

**Bagian A (Editor, service, data):** `StudioRumuzEditor.jsx`, `rumusLogatService.js`, `rumus-logat-unified.json`, `rumus_logat_rows_supabase.sql`
**Bagian B (Halaman publik dan fitur turunan, ditambahkan di revisi ini):** `RumuzLogatTable.jsx`, `RumuzWordViewer.jsx`, `rumuzPdfExporter.js`, `logatMapping.js`, `grammaticalData.js`, `studioUtils.js`. Lihat bagian "BAGIAN B" di bawah.
**Belum ada di file (tetap *perlu dicek*):** skema tabel dan kebijakan RLS Supabase, `useAdminRole`, `app-config.js`, `erabExcelUtils`.
**Catatan metode:** semua temuan berasal dari membaca kode dan data. Aplikasinya belum saya jalankan.

---

## Ringkasan

Fiturnya sudah lengkap: CRUD, drag & drop, staging urutan, toggle palet dan tabel publik, sinkronisasi cloud, dan fallback lokal. Masalah terbesarnya satu: **data yang sama disimpan dalam dua penamaan (snake_case dan camelCase)**, dan kode saling memprioritaskan salah satunya secara tidak konsisten. Akibatnya banyak bug yang kelihatannya terpisah. Gejalanya: editan terlihat berhasil di UI tetapi tidak sampai ke Supabase, urutan bergeser, dan JSON ekspor berisi nilai yang saling bertentangan.

| Prioritas | Bagian A | Bagian B | Arti |
|---|---|---|---|
| 🔴 Kritis | 7 (K1–K7) | 3 (P1–P3) | Data hilang, tidak tersimpan, keluaran salah total, atau celah keamanan |
| 🟠 Tinggi | 8 (T1–T8) | 7 (P4–P10) | Perilaku salah yang terlihat pengguna |
| 🟡 Sedang | 10 (S1–S10) | 8 (P11–P18) | Kualitas, UX, keamanan |
| 🔵 Data | 8 (D1–D8) | tabel konflik di P2 | Ketidakkonsistenan isi data rumus |

**Temuan baru terpenting di Bagian B:**
- **PDF** membaca field camelCase, sedangkan data publik berbentuk snake_case. Hasilnya kemungkinan besar teks `undefined`, makna `-`, dan simbol contoh hilang (P1).
- Ada **dua sistem pemetaan simbol yang saling bertentangan**: tabel rumus (yang diedit admin) dan `logatMapping.js` yang ditulis tangan. Field `kedudukan_id` di editor tidak dipakai oleh `logatMapping.js` (P2).
- Konfirmasi K2: halaman publik memanggil `fetchRumusLogatList()` tanpa `forceRefresh`, jadi masalah cache basi itu nyata.

---

## 🔴 Bug Kritis

### K1. Editan tidak tersimpan ke Supabase (snake_case selalu menang)

**Lokasi:** `saveRumusLogatItem`, `syncAllRumusLogatToCloud`, dan modal edit.

Item yang berasal dari JSON master atau dari cloud punya field snake_case (`makna_pegon_indo`, `al_musyar_ilaih`, `contoh_words`, `is_in_palette`, dst). Modal edit hanya mengubah field camelCase (`maknaPegonIndo`, `alMusyarIlaih`, `contohWords`, `isInPalette`). Payload dibangun dengan pola:

```js
makna_pegon_indo: item.makna_pegon_indo || item.maknaPegonIndo || ...
```

Nilai lama snake_case selalu menang, jadi nilai baru dari modal tidak terkirim. Field yang terdampak:

| Field di modal | Dibaca payload dari | Hasil |
|---|---|---|
| `alMusyarIlaih` | `al_musyar_ilaih` dulu | nama kedudukan lama |
| `kedudukanLatin` | `al_musyar_ilaih_latin` dulu | lama |
| `alIrab` | `al_irab` dulu | lama |
| `maknaPegonIndo` / `maknaPegonSunda` | `makna_pegon_*` dulu | lama |
| `contohWords` | `contoh_words` dulu | kata contoh lama |
| `isInPalette` (checkbox modal) | `is_in_palette !== undefined` dulu | lama |
| `positionLabel` | `position_label` dulu | lama |
| `makanArab` | `makan_arab` dulu | lama (lihat juga T3) |

Efek lanjutan:
- UI lokal menampilkan nilai baru karena `renderRow` memprioritaskan camelCase. Setelah **Refresh dari Cloud** atau reload, nilai lama kembali. Pengguna mengira data hilang.
- `getEffectivePaletteGroups` membaca snake_case lebih dulu, jadi label palet tetap lama.
- **Unduh JSON / Salin JSON** menghasilkan objek dengan kedua versi sekaligus, misalnya `makna_pegon_indo: "lama"` dan `maknaPegonIndo: "baru"`. Kalau file ini dipakai untuk menimpa `rumus-logat-unified.json`, master jadi rusak.

**Perbaikan (akar masalah):** tetapkan satu bentuk kanonik di UI, yaitu camelCase. Konversi hanya di batas service lewat adapter `fromDb` dan `toDb`. Hapus semua `a || b || c` di komponen dan payload.

```js
// services/rumusLogatAdapter.js
export const fromDb = (r, idx = 0) => ({
  id: r.id,
  no: r.no ?? idx + 1,
  noArabic: r.no_arabic,
  symbol: r.symbol,
  position: r.position,
  positionLabel: r.position_label,
  makanArab: r.makan_arab,
  alMusyarIlaih: r.al_musyar_ilaih,
  alMusyarIlaihLatin: r.al_musyar_ilaih_latin,
  alIrab: r.al_irab,
  kategori: r.kategori,
  kategoriId: r.kategori_id,
  kedudukanId: r.kedudukan_id ?? null,
  maknaPegonIndo: r.makna_pegon_indo,
  maknaIndoLatin: r.makna_indo_latin,
  maknaPegonSunda: r.makna_pegon_sunda,
  maknaSundaLatin: r.makna_sunda_latin,
  maknaPegonJawa: r.makna_pegon_jawa,
  maknaJawaLatin: r.makna_jawa_latin,
  contoh: r.contoh ?? '',
  contohWords: r.contoh_words ?? [],
  keterangan: r.keterangan ?? '',
  isInPalette: r.is_in_palette ?? true,
  showInTable: r.show_in_table ?? true,
  paletteColor: r.palette_color ?? '',
  paletteLabel: r.palette_label ?? '',
  orderIndex: r.order_index ?? idx,
});

export const toDb = (i, idx = 0) => ({
  id: i.id,
  no: i.no ?? idx + 1,
  no_arabic: i.noArabic,
  symbol: i.symbol,
  position: i.position,
  position_label: i.positionLabel,
  makan_arab: i.makanArab,
  al_musyar_ilaih: i.alMusyarIlaih,
  al_musyar_ilaih_latin: i.alMusyarIlaihLatin ?? '',
  al_irab: i.alIrab ?? '',
  kategori: i.kategori,
  kategori_id: i.kategoriId ?? 'lainnya',
  kedudukan_id: i.kedudukanId ?? null,
  makna_pegon_indo: i.maknaPegonIndo ?? '',
  makna_indo_latin: i.maknaIndoLatin ?? '',
  makna_pegon_sunda: i.maknaPegonSunda ?? '',
  makna_sunda_latin: i.maknaSundaLatin ?? '',
  makna_pegon_jawa: i.maknaPegonJawa ?? '',
  makna_jawa_latin: i.maknaJawaLatin ?? '',
  contoh: i.contoh ?? '',
  contoh_words: i.contohWords ?? [],
  keterangan: i.keterangan ?? '',
  is_in_palette: i.isInPalette,
  show_in_table: i.showInTable,
  palette_color: i.paletteColor ?? '',
  palette_label: i.paletteLabel ?? '',
  order_index: i.orderIndex ?? idx,
});
```

Pakai `fromDb` di semua tempat: init dari JSON master, load cloud, refresh, dan cache. Pakai `toDb` di `saveRumusLogatItem`, `syncAll`, dan ekspor. Kalau perlu ekspor yang kompatibel dengan JSON master, buat `toMasterJson()` yang memakai `toDb`.

---

### K2. Cache publik tidak pernah kedaluwarsa, dan validasinya salah acuan

**Lokasi:** `fetchRumusLogatList`, blok "Cek Memori / Local Cache".

```js
if (list.length === fallbackList.length && hasValidNames) return filterList(list);
```

- Tidak ada TTL atau versi. **Terkonfirmasi:** `RumuzLogatTable.jsx` memanggil `fetchRumusLogatList()` dan `fetchRumusLogatMetadata()` tanpa `forceRefresh`. Pengunjung yang sudah punya cache **tidak akan pernah melihat perubahan** selama jumlah item sama dengan JSON bawaan (saat ini 50). Fungsi ini tidak membuat request sama sekali. Metadata (flag PDF, `marji_guide`) juga di-cache tanpa batas waktu.
- Validitas cache dibandingkan dengan jumlah item di JSON yang ter-bundle, bukan dengan versi cloud. Begitu admin menambah atau menghapus item di cloud, perilaku berbalik: cache selalu dianggap tidak valid, jadi selalu fetch.
- `saveRumusLogatItem` dan `deleteRumusLogatItem` tidak memperbarui cache di browser admin. Pratinjau di tab publik ikut basi.

**Perbaikan:** pakai stale-while-revalidate dengan TTL dan penanda versi.

```js
const TTL_MS = 5 * 60 * 1000;

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return c && Array.isArray(c.data) ? c : null; // { data, savedAt, version }
  } catch { return null; }
}
function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, savedAt: Date.now(), version: 3 }));
  } catch {}
}
// Alur: cache segar → pakai; cache basi → tampilkan cache + fetch ulang di latar;
// tidak ada cache → fetch. Setelah setiap save/delete/reorder → writeCache() atau hapus cache.
```

Hapus perbandingan `length === fallbackList.length`. Kalau butuh deteksi perubahan murah, bandingkan `max(updated_at)` lewat satu query ringan.

---

### K3. Draft lokal tertimpa saat mount (terutama tanpa Supabase)

**Lokasi:** `useEffect` pemuatan cloud.

State awal membaca draft `localStorage`. Lalu effect memanggil `fetchRumusLogatList({ forceRefresh: true })`. Tanpa Supabase, atau saat fetch gagal, fungsi itu mengembalikan **JSON master**. `cloudList.length > 0` bernilai true, sehingga `rumuzList` ditimpa master. Semua draft lokal hilang pada setiap pembukaan editor, tanpa peringatan.

Ada masalah serupa dengan draft: syarat draft valid adalah `parsed.rumuzList.length === master.length`. Kalau admin menambah atau menghapus rumus, draft dianggap rusak dan dibuang saat reload.

**Perbaikan:**
- Effect cloud hanya jalan kalau `isSupabaseConfigured`.
- Bedakan "sumber cloud" dari "fallback master". Misalnya `fetchRumusLogatList` mengembalikan `{ items, source: 'cloud' | 'cache' | 'local' }`, dan hanya `source === 'cloud'` yang boleh menimpa state.
- Kalau ada draft yang belum disinkronkan (`dirty`), tanyakan: "Ada perubahan lokal yang belum disimpan ke cloud. Pakai versi lokal atau cloud?"
- Hapus syarat panjang daftar. Gunakan `version` dan `savedAt` pada draft.

---

### K4. Urutan staging (`pendingOrder`) membuat edit lain tidak terlihat dan bisa hilang

**Lokasi:** `displayList = pendingOrder ?? rumuzData.rumuzList`.

Saat `pendingOrder` aktif, tabel merender **salinan lama**. Semua operasi lain (toggle palet, toggle tabel publik, edit modal, hapus) mengubah `rumuzData`, bukan `pendingOrder`. Akibatnya:
1. Toggle seolah tidak bekerja, karena ikon tidak berubah. Pengguna mengkliknya berulang kali.
2. Saat **Simpan Urutan**, `saveToLocal({ ...rumuzData, rumuzList: pendingOrder })` menimpa semua perubahan tadi dengan nilai lama.
3. Item yang dihapus muncul kembali.

**Perbaikan (pilih satu):**
- Simpan staging sebagai **array id** saja, `pendingOrderIds`, dan turunkan tampilan dari `rumuzData`:
  ```js
  const displayList = useMemo(() => {
    if (!pendingOrderIds) return rumuzData.rumuzList;
    const byId = new Map(rumuzData.rumuzList.map(i => [i.id, i]));
    return renumberList(pendingOrderIds.map(id => byId.get(id)).filter(Boolean));
  }, [pendingOrderIds, rumuzData.rumuzList]);
  ```
- Atau nonaktifkan aksi lain selama ada urutan yang belum disimpan.

---

### K5. `order_index` dan `no` salah di database setelah tambah dan hapus

- **Tambah item:** payload yang dikirim adalah `targetItem` sebelum `renumberList`. Item baru tidak punya `order_index`, jadi jatuh ke `|| 0`. Di Supabase item baru **tampil paling atas** saat load berikutnya (`order by order_index`).
- **Hapus item:** daftar lokal dinomori ulang, tetapi hanya baris yang dihapus yang dikirim ke DB. Sisanya di DB berlubang (`no` 1,2,4,5…), sedangkan lokal sudah 1,2,3,4. Kalau item di bawahnya lalu diedit, ia membawa `order_index` baru dan bisa bentrok dengan item lain yang `order_index`-nya masih lama.
- **Edit item** menyimpan `itemData` hasil copy saat modal dibuka, bukan item hasil renumber.

**Perbaikan:**
```js
const renumbered = renumberList(list);
const saved = renumbered.find(i => i.id === targetItem.id); // pakai versi hasil renumber
await saveRumusLogatItem(saved);
// setelah hapus: panggil reorderRumusLogat(renumbered) (versi batch, lihat T6)
```

---

### K6. "Reset ke Master" lalu "Simpan ke Cloud" menghapus `marji_guide` dan flag PDF/simbol

`handleResetToDefault` membangun `{ ...unifiedLogatData, rumuzList }`. `metadata` dari JSON tidak berisi `marjiGuide` (itu key sibling di level atas) dan tidak berisi `showDownloadPdf`. `handleSaveMasterToCloud` mengirim `rumuzData.metadata`, dan `saveRumusLogatMetadata` membentuk `marji_guide: { ...({}), showDownloadPdf, showSimbolLogat }`.

Hasilnya: panduan marji'/ruju' di Supabase terhapus (jadi objek kosong), dan flag PDF kembali ke default `true`. Hal yang sama bisa terjadi pada `handleToggleDownloadPdf` kalau metadata cloud belum sempat dimuat. State `showDownloadPdf` di UI juga tidak ikut direset.

**Perbaikan:**
- Kalau metadata tidak membawa `marjiGuide`, **jangan** menulis `marji_guide`. Hilangkan key dari payload agar upsert tidak menimpanya.
- Saat reset, pertahankan flag metadata yang ada. Hanya `rumuzList` yang dikembalikan.
- Tambah konfirmasi yang menyebut bahwa data di cloud akan ditimpa dan baris lain akan **dihapus** (`syncAll` menghapus baris yang tidak ada di daftar).

---

### K7. Toast "berhasil" palsu karena error ditelan

| Fungsi | Masalah |
|---|---|
| `reorderRumusLogat` | Hasil `{ error }` dari tiap `update` diabaikan. UI selalu menampilkan "berhasil disimpan ke Supabase". |
| `saveRumusLogatMetadata` | Semua error ditelan (`console.warn`), lalu mengembalikan payload lokal. `catch` di `handleToggleDownloadPdf` tidak pernah jalan, sehingga toast "diaktifkan di halaman publik" muncul walau cloud gagal. |
| `handleTogglePalette`, `handleToggleShowInTable` | Toast sukses muncul langsung, kegagalan hanya `console.warn`. Tidak ada rollback. |
| `handleSaveItem` | Modal ditutup **sebelum** sync. Kalau gagal, pengguna kehilangan form dan tidak bisa mencoba lagi. |
| `showToast(msg, 'error')` | Parameter kedua tidak ada di definisi. Toast error tetap hijau dengan ikon centang. |

**Perbaikan:**
- Service melempar error. Cek `{ error }` di setiap panggilan Supabase.
- UI: optimistic update, lalu rollback dan toast error kalau gagal.
- `showToast(msg, type = 'success')` dengan ikon dan warna berbeda. Simpan timer di `useRef` dan `clearTimeout` sebelum membuat yang baru, karena saat ini toast kedua bisa terhapus lebih awal oleh timer toast pertama.
- Tutup modal hanya setelah sukses.

---

## 🟠 Bug Prioritas Tinggi

### T1. `getEffectivePaletteGroups` menimpa kategori buatan admin

```js
if (masterCat && cat !== masterCat) cat = masterCat;
```

Komentar kodenya bilang koreksi hanya untuk nama gabungan lama. Kodenya **selalu** mengutamakan kategori JSON master. Kalau admin mengubah kategori item (misalnya memindahkan "ص" ke "Huruf, Amil & Syarat"), palet tetap memakai kategori master. Fallback `masterCatByVal` memakai kunci `pos:sym` yang sudah dipadatkan oleh `toPos`, jadi bisa salah cocok pada simbol kembar. Batasi koreksi hanya untuk nilai lama yang diketahui, misalnya `"Majrurat & Tawabi'"`.

### T2. Grup palet Ruju'/Marji' hilang dari palet dinamis

`getEffectivePaletteGroups` hanya membangun dari `rumuzList`. Grup `marji_ruju` (φ, ψ, λ, γ, θ, dengan posisi `top` dan `bottom-left`) hanya ada di `paletteGroups` JSON dan tidak ada di `rumuzList`. Palet dinamis tidak memuatnya. `toPos` juga hanya menghasilkan `top-right` atau `bottom-right`, sehingga posisi `top`, `bottom-left`, dan `bottom` tidak bisa dihasilkan. Variabel `categoryMeta` dihitung tetapi tidak pernah dipakai (kode mati).

Palet dinamis juga kehilangan nama Latin (`name`) dan makna Sunda yang dulu ada di `paletteGroups`. Kolom `al_musyar_ilaih_latin` kosong di hampir semua baris, sehingga `name` jatuh ke simbol. Pegon makna hanya memuat Indonesia.

**Saran:** jadikan Ruju'/Marji' kategori resmi di `rumuzList`, atau gabungkan `paletteGroups.marji_ruju` secara eksplisit. Perluas `toPos` agar mengenal seluruh nilai posisi, dan bedakan `hidzaaha`.

### T3. `makan_arab` dan `position_label` tidak ikut berubah saat posisi diganti

Di modal, mengganti `position` hanya mengubah `positionLabel`. `makanArab` tidak berubah. Item baru bawaan membawa `makanArab: 'فَوْقَهَا'`. Kalau admin memilih "Bawah", yang tersimpan: `position: 'tahtaha'` dengan `makan_arab: 'فَوْقَهَا'`. Fallback di service hanya menangani `tahtaha`, sedangkan `hidzaaha` jatuh ke "Atas".

**Perbaikan:** turunkan semua field posisi dari satu tabel.

```js
export const POSITIONS = {
  fawqaha: { label: 'Atas (فوقها)',   arab: 'فَوْقَهَا',  anchor: 'top-right' },
  tahtaha: { label: 'Bawah (تحتها)',  arab: 'تَحْتَهَا',  anchor: 'bottom-right' },
  hidzaaha:{ label: 'Samping (حذاءها)', arab: 'حِذَاءَهَا', anchor: /* tentukan */ 'top-left' },
};
// saat simpan: positionLabel = POSITIONS[pos].label; makanArab = POSITIONS[pos].arab
```

### T4. Tombol "Tampilkan Semua" tidak mengembalikan drag & drop

Tombol itu mereset kategori, `paletteFilter`, dan pencarian, tetapi **tidak** `tableVisibilityFilter`. Padahal `isDraggable` juga mensyaratkan `tableVisibilityFilter === 'all'`. Kalau filter "Tampil/Sembunyi" aktif, banner tidak hilang dan drag tetap mati. Teks banner juga tidak menyebut filter palet dan tabel sebagai penyebab.

Selain itu `paletteFilter` punya nilai `'not_palette'` yang tidak punya tombol di UI.

### T5. react-sortablejs menyisipkan properti ke dalam data

`ReactSortable` menambahkan `chosen` dan `selected` ke objek item yang dikembalikan lewat `setList`. Objek itu masuk ke `pendingOrder`, lalu `rumuzData`, lalu `localStorage` dan JSON ekspor. Bersihkan di `handleSortableChange`:

```js
const clean = newList.map(({ chosen, selected, ...rest }) => rest);
```

Gunakan juga `filter`/`preventOnFilter` kalau perlu. Pastikan `setList` tidak menyebabkan loop saat `list` berubah.

### T6. `reorderRumusLogat` mengirim N request berurutan

50 item = 50 `UPDATE` secara sekuensial tanpa cek error. Kalau terputus di tengah, urutan di DB setengah berubah. Pakai satu fungsi RPC:

```sql
create or replace function public.reorder_rumus_logat(ids text[])
returns void language sql security invoker as $$
  update public.rumus_logat r
     set order_index = t.ord - 1,
         no          = t.ord,
         no_arabic   = translate(t.ord::text, '0123456789', '٠١٢٣٤٥٦٧٨٩'),
         updated_at  = now()
    from unnest(ids) with ordinality as t(id, ord)
   where r.id = t.id;
$$;
```
```js
const { error } = await supabase.rpc('reorder_rumus_logat', { ids: orderedList.map(i => i.id) });
if (error) throw error;
```

Catatan: `upsert` dengan kolom parsial tidak aman karena constraint NOT NULL dicek pada baris usulan sebelum konflik diselesaikan, jadi RPC lebih tepat.

### T7. Reset palet tidak konsisten dengan inisialisasi

State awal memakai `item.isInPalette ?? item.is_in_palette ?? paletteSet.has(symbol)`. Pada JSON saat ini semua `is_in_palette: true`, jadi semua aktif. `handleResetToDefault` memakai `paletteSet.has(symbol)` saja. Itu mengabaikan flag JSON dan hanya mengaktifkan simbol yang ada di `paletteGroups` lama. Item seperti س, ع, غ, خص, مظ, ى, نل, شأ akan **mati** setelah reset. Pencocokan hanya berdasarkan simbol juga ambigu: `ش`, `ج`, `ص`, `نف`, `مع`, `با` muncul dua kali dengan posisi berbeda. Cocokkan dengan pasangan `(symbol, position)` atau ikuti `is_in_palette` dari JSON.

### T8. `syncAll` dan `saveItem`: fallback kolom hanya menangani satu kolom

Retry membuang kolom berdasarkan `error.message.includes(...)` dan hanya sekali. Kalau dua kolom (`show_in_table` dan `kedudukan_id`) sama-sama belum ada, error kedua tidak tertangani. Lebih baik buat skema selalu sinkron lewat migrasi, lalu hapus jalur fallback ini. Fallback ini menyembunyikan kegagalan: data tersimpan **tanpa** kolom yang gagal tanpa pemberitahuan ke admin.

---

## 🟡 Prioritas Sedang

**S1. Pencarian tidak menormalkan harakat.** Mengetik `مبتدأ` tidak menemukan `مُبْتَدَأٌ`. Buat helper `normalizeArabic` yang membuang tashkeel (`/[ً-ٰٟۖ-ۭ]/g`), tatwil, dan menyatukan varian alif/ya/ta marbuta, lalu terapkan ke query dan field. Pencarian juga memeriksa `item.kedudukan` dan `maknaSundaLatin` yang tidak ada di data. Nama Latin kosong untuk hampir semua rumus, jadi pencarian Latin ("mubtada") hampir tidak menghasilkan apa-apa. Isi `al_musyar_ilaih_latin`, atau turunkan dari `kedudukan_id` lewat `KEDUDUKAN_LIST.namaId`.

**S2. Tidak ada validasi saat simpan.** Simbol boleh kosong. Pasangan `(symbol, position)` boleh ganda. Kategori dan nama kedudukan boleh kosong. Tambahkan validasi dan pesan inline. Di DB, setelah data bersih:
```sql
alter table public.rumus_logat
  add constraint rumus_logat_symbol_position_uniq unique (symbol, "position");
```
(Saat ini 50 baris tidak ada pasangan ganda, jadi aman.)

**S3. Dua sumber kebenaran untuk contoh kalimat.** `contoh` (teks berkurung) dan `contoh_words` (array) bisa tidak sinkron (lihat bagian Data). `handleSaveItem` meregenerasi `contohWords` dari teks bila kosong atau simbol/posisi berubah. Untuk item yang `contoh`-nya tanpa tanda kurung tetapi `contoh_words`-nya sudah kaya simbol (rumuz-8, 13, 14, 16, 18–27, dst), regenerasi **menghapus simbol di kata lain** dan hanya menaruh simbol bawaan di kata pertama. Lebih aman: jadikan `contohWords` sumber utama, dan hasilkan `contoh` dari situ dengan fungsi `wordsToContoh()`. Atau minimal jangan meregenerasi kalau `contoh` tidak berubah.

**S4. Format salin `[sym:tr]` / `[sym:br]` hanya aman di viewer.** Parser editor menyimpan `tr`/`br` mentah ke `contoh_words`. `RumuzWordViewer` menormalkannya saat render (`normalizeLogatPosition`), jadi tampilan web benar. Tetapi `rumuzPdfExporter` tidak menormalkan, sehingga `br` jatuh ke `sym-top-right` (salah tempat di PDF). Normalkan satu kali saat menyimpan (lihat P7).

**S5. Parser contoh membelah per spasi.** Simbol dengan spasi di dalam kurung, atau teks dengan tanda baca terpisah (`:`), jadi token sendiri. Itu tidak bermasalah pada data sekarang, tetapi rapuh. Kurung `[]` (marji') dan `()` diperlakukan sama, padahal `[φ]` di panduan berarti "dilingkari". Jadikan perbedaannya eksplisit.

**S6. Ekspor JSON.** Pakai `Blob` + `URL.createObjectURL`, bukan data-URI (rentan batas ukuran, dan karakter `#` bisa memotong). Keluarkan bentuk master yang bersih (lihat K1) dan sertakan `totalCount` yang benar.

**S7. Dialog bawaan browser.** `window.prompt`, `confirm`, dan `alert` untuk pindah nomor, hapus, dan reset. Ganti dengan dialog bawaan UI, dengan input nomor di tempat. Klik di luar modal edit menutup modal **tanpa peringatan** dan menghapus isian. Tambahkan konfirmasi "ada perubahan belum disimpan", tombol Esc, dan focus trap.

**S8. Aksesibilitas.** Tombol ikon hanya punya `title` (tidak cukup untuk pembaca layar). Tambahkan `aria-label` dan `aria-pressed` pada toggle Eye/Palet. Modal butuh `role="dialog"`, `aria-modal`, dan `aria-labelledby`.

**S9. Kebersihan kode di komponen.**
- Import ganda dari `lucide-react` (`Printer` terpisah di baris 43). `BookOpen` tidak dipakai.
- `showSimbolLogat` hanya di-set dari cloud dan tidak pernah dipakai atau ditoggle. `displayMode` tidak pernah diubah (`setDisplayMode` tidak dipakai).
- Blok pemetaan item cloud duplikat (di `useEffect` dan `handleRefreshCloud`). Hilang otomatis kalau memakai `fromDb`.
- `eslint-disable react-hooks/exhaustive-deps` di `useMemo` menutupi dependency yang sebenarnya lengkap. Bisa dihapus.
- Komponen 1.600+ baris. Pecah: `useRumuzData` (state, sync, draft), `RumuzTable`, `RumuzRow`, `RumuzEditModal`, `RumuzToolbar`, dan modul `adapter`/`positions`/`parser`.
- `saveToLocal` menyetel state dan juga menulis draft. Ganti nama (`commitLocal`) atau pisahkan. Handler membaca `rumuzData` dari closure, jadi dua aksi cepat berturutan bisa menimpa satu sama lain. Gunakan `setRumuzData(prev => ...)` atau `useReducer`.

**S10. Keamanan Supabase (perlu dicek).** Service menulis memakai klien yang sama dengan sisi publik. Pastikan RLS: `SELECT` untuk publik, `INSERT/UPDATE/DELETE` hanya untuk role admin yang terautentikasi, termasuk tabel `rumus_logat_metadata`. Pastikan route `/studio` dilindungi. Kalau `keterangan` dirender sebagai markdown di halaman publik (sebagian baris berisi tautan `[..](..)`), sanitasi outputnya. Hapus-massal di `syncAll` (`delete ... in(staleIds)`) berbahaya kalau daftar lokal tidak lengkap, jadi tambahkan penjaga (misalnya tolak bila jumlah item turun drastis).

---

## 🔵 Temuan pada Data

| # | Temuan | Contoh |
|---|---|---|
| D1 | `totalCount` dan `paletteCount` = **56**, isi `rumuzList` = **50** | akhir JSON |
| D2 | `position_label` untuk `hidzaaha` tertulis `Atas (فوقها)`, padahal `makan_arab` = حِذَاءَهَا. Editor sendiri memberi label "Samping" | rumuz-46, 47, 48 |
| D3 | `contoh` dan `contoh_words` tidak sinkron: posisi berbeda (`[خم:bottom-left]` vs `top-right`), simbol berbeda (`[كد]` vs `ت`), atau tanda kurung tidak ada sama sekali | rumuz-32, 34, 49; rumuz-8, 13, 14, 16, 18–27 |
| D4 | Rumus 46–48 (`اهـ`, `الخ`, `صلعم`) memakai `[..]` sebagai teks harfiah di `contoh_words`, bukan `simbol_logat` | rumuz-46–48 |
| D5 | Kedudukan tidak cocok: `ع` (تَعْلِيلٌ) tertaut ke `tabi_marfu_athaf`. `ت` (تَوْكِيد) tersimpan di JSON sebagai `ت` tetapi contohnya `[كد]` | rumuz-22, 49 |
| D6 | Kategori meragukan: `ص` (صلة الموصول), `ل`, `خص` masuk "Majrurat". `paletteGroups` menaruh صلة di "Muta'alliq, Shilah & Syarat". `kategori_id` hampir semua `lainnya` (hanya rumuz-49 yang `tawabi`), sehingga fitur kategori berbasis ID tidak berguna | beberapa baris |
| D7 | Huruf Pegon tidak seragam untuk bunyi *ga*: `ࢴ` (rumuz-16, 24, 25, 26, 45), `ݢ` (di `paletteGroups`), `ڮ` (rumuz-34), `غ` (rumuz-23?). Ada juga `ۑ` vs `ي`, dan `چ` di `نيسچايا`. Harakat ada di sebagian baris saja | lihat kolom makna |
| D8 | Kolom `makna_*_latin` kosong di 49 dari 50 baris. Rumuz-49 menaruh teks **Latin di kolom Pegon** (`bener-bener / tegesna`) dan kolom Latin sama persis. `makna_pegon_jawa` kosong semua. `keterangan` memakai pemisah `;` untuk Arab dan Indonesia, yang rapuh bila teks mengandung `;` | rumuz-49 |

Tambahan:
- `paletteGroups` di JSON menduplikasi sebagian data `rumuzList` dengan teks makna yang **berbeda** (misalnya Mubtada' `أَدَفُوْن / أَرِي` vs `أدفون` + `أري`). Dua versi pasti akan menyimpang. Setelah palet diturunkan dari `rumuzList` (T2), hapus `paletteGroups` atau jadikan hanya sumber gaya.
- `generatedAt` JSON dan `updated_at` di SQL perlu diperbarui bersamaan agar mudah menelusuri versi mana yang lebih baru.
- Skrip normalisasi Pegon (satu kali jalan) disarankan, plus daftar karakter yang diizinkan per kolom.

---

## Catatan untuk file SQL seed

- `INSERT` tanpa `ON CONFLICT`. Menjalankannya dua kali menghasilkan error duplicate key. Untuk seed yang bisa diulang:
  ```sql
  ... VALUES (...), (...)
  ON CONFLICT (id) DO UPDATE SET
    symbol = EXCLUDED.symbol, "position" = EXCLUDED."position", /* ...kolom lain... */
    updated_at = now();
  ```
- Urutan baris leksikografis (`rumuz-1`, `rumuz-10`, `rumuz-11`…). Tidak berbahaya, karena app mengurutkan lewat `order_index`. Hindari mengurutkan memakai `id`.
- Kolom `show_in_table` dan `kedudukan_id` berada di akhir, tanda keduanya ditambah lewat `ALTER TABLE`. Dokumentasikan migrasinya agar skema tidak tergantung pada fallback di kode (T8).
- Tambahkan trigger `updated_at`, `NOT NULL` + `DEFAULT` untuk kolom wajib, `CHECK (position in ('fawqaha','tahtaha','hidzaaha'))`, dan `CHECK (jsonb_typeof(contoh_words) = 'array')` (jika kolom `jsonb`).

---

---

# BAGIAN B: Halaman Publik, Viewer, PDF, Pemetaan I'rab, Utilitas

## 🔴 Kritis

### P1. PDF membaca field camelCase, padahal data publik snake_case

**Lokasi:** `rumuzPdfExporter.js` (`generateRumuzPrintHTML`), dipanggil dari `RumuzLogatTable.jsx`:
`exportRumuzTableToPDF(rumusLogatData, filteredList)`

`filteredList` berisi baris mentah dari `fetchRumusLogatList()` (snake_case dari Supabase, atau dari JSON master yang juga snake_case). Exporter hanya membaca camelCase:

| Kolom PDF | Yang dibaca exporter | Nilai pada baris snake_case |
|---|---|---|
| Nomor | `item.noArabic \|\| item.no` | angka Latin, bukan ١٢٣ |
| المشار إليه | `item.alMusyarIlaih \|\| item.kedudukan` | **`undefined`** (tercetak sebagai teks "undefined" di template literal) |
| الإعراب | `item.alIrab` | `-` |
| المعانى | `item.maknaPegonIndo`, `item.maknaPegonSunda` | `-` dan `-` |
| الأمثلة | `item.contohWords` | kosong. Jatuh ke `item.contoh` dengan simbol bawaan hanya di kata pertama, jadi simbol di kata lain hilang |

Hanya rumuz-46–48 yang kebetulan punya field camelCase tambahan. Kemungkinan besar PDF yang dihasilkan sekarang hampir kosong di kolom utamanya. Saya tidak bisa menjalankannya, jadi mohon uji sekali: klik "Unduh / Cetak PDF".

**Perbaikan:** ini alasan lain untuk adapter K1. Ubah baris ke bentuk kanonik (`fromDb`) sebelum masuk ke exporter, dan buat exporter membaca satu bentuk saja:

```js
exportRumuzTableToPDF({ metadata, marjiGuide }, items.map(fromDb));
```

### P2. Dua sistem pemetaan simbol bertabrakan; `kedudukan_id` tidak dipakai

Editor menyediakan field **"Sinkronisasi Kedudukan Wizard I'rab"** (`kedudukan_id`) dengan keterangan bahwa sistem akan menyinkronkan simbol otomatis. Tetapi `logatMapping.js` memakai tabel statis (`LOGAT_TO_ERAB_MAP`, `ERAB_TO_LOGAT_MAP`, `POSITIONAL_LOGAT_MAP`) yang ditulis tangan. Dari file yang saya baca, tidak ada kode yang membaca `rumuzList` atau `kedudukan_id`. Perubahan admin di tabel rumus tidak akan memengaruhi saran i'rab dan sebaliknya.

Isi kedua sumber itu juga sudah **berbeda**:

| Simbol | Tabel rumus (yang diedit admin) | `logatMapping.js` |
|---|---|---|
| `ج` bawah | جمع (jamak) | `bottom-right:ج` = Majrur bil Harf |
| `ج` atas | جواب الشرط | tidak ada, jatuh ke `ج` = Majrur bil Harf |
| `ص` atas | صلة الموصول | Na'at (`LOGAT_TO_ERAB`) dan `group_naat` (`ERAB_TO_LOGAT`) |
| `ع` | تعليل (karena) | Ma'thuf / 'Athaf |
| `با` atas / bawah | عطف بيان / نسبة | keduanya = 'Athaf Bayan (`tabi_marfu_athaf`) |
| `نف` bawah | نفي | Na'ibul Fa'il (simbol dicocokkan tanpa posisi) |
| `من` bawah | ضمير غائب | Munada (`ERAB_TO_LOGAT`: `munada` = `من` atas) |
| `ت` | توكيد | memakai `كد` / `تك`; `ت` tidak dikenal |
| `مع` atas | مفعول معه | memakai `مم`; `مع` tidak dikenal |
| `مإ` | مضاف إليه | `إ` (`LOGAT_TO_ERAB`) dan `مض` (`ERAB_TO_LOGAT`), jadi tidak konsisten juga di dalam satu file |
| `ظ` | ظرف | `LOGAT_TO_ERAB` memakai `ظ`, tetapi `ERAB_TO_LOGAT` menghasilkan `زم` |
| `مف`, `فإ`, `خا`, `مل`, `حا` | posisi atas (`fawqaha`) | `ERAB_TO_LOGAT` menaruh di `bottom-right`; `حا` menjadi `ح` |

Selain itu `getSuggestionFromLogat` memeriksa `POSITIONAL_LOGAT_MAP` yang hanya berisi beberapa entri berhuruf Latin (`M`, `ج`). Setelah itu ia memakai `LOGAT_TO_ERAB_MAP[symbol]` **tanpa posisi**. Simbol kembar di tabel rumus (`نف`, `ج`, `با`, `ص`, `ش`, `مع`) selalu diterjemahkan ke satu arti saja, yaitu arti versi posisi atas. Banyak entri berhuruf Latin (`U.`, `Or`, `U?`, `E`, `H`…) tampak warisan skema lama dan tidak ada di tabel rumus.

**Perbaikan:** satu sumber kebenaran, yaitu `rumuzList` (disimpan di Supabase). Bangun indeks saat runtime, dan hapus tabel statis:

```js
// lib/logat/index.js
export function buildLogatIndex(rumuzList) {
  const bySymbolPos = new Map();   // "top-right:م" -> rumus
  const byKedudukan = new Map();   // "mubtada" -> rumus
  for (const r of rumuzList) {
    bySymbolPos.set(`${normalizePosition(r.position)}:${r.symbol}`, r);
    if (r.kedudukanId) byKedudukan.set(r.kedudukanId, r);
  }
  return { bySymbolPos, byKedudukan };
}
// getSuggestionFromLogat: cari dengan kunci "posisi:simbol" lebih dulu, baru fallback.
// getLogatFromErab: byKedudukan.get(kedudukanId) -> { symbol, position }.
```

Item multi-i'rab (na'at, 'athaf, badal, taukid, mudhari') diselesaikan lewat `KEDUDUKAN_GROUPS`. Saat ini tidak ada baris di data yang memakai `group_*`, jadi lencana "★ Multi-I'rab" di editor tidak pernah muncul. Putuskan dulu: apakah `ن` (rumuz-14) harus tertaut ke `group_naat`? Kalau ya, ubah `kedudukan_id`-nya.

Keputusan makna simbol (misalnya `ع` itu تعليل atau عطف) harus diambil oleh pemilik konten. Itu bukan sesuatu yang bisa saya pastikan benar dari kode.

### P3. HTML PDF disusun tanpa escape, dan berjalan di origin aplikasi

`generateRumuzPrintHTML` menyisipkan `item.symbol`, `alMusyarIlaih`, `makna*`, `metadata.title`, `marjiGuide.description`, dan lainnya langsung ke string HTML tanpa escape. Hasilnya dibuka lewat `Blob` + `window.open(blobUrl)`. Halaman blob mewarisi origin aplikasi, dan di dalamnya ada `<script>`. Konten yang disimpan admin (atau yang diimpor ke Supabase) yang berisi `<script>` atau `<img onerror>` akan berjalan di origin situs. Itu berarti akses ke `localStorage` dan sesi Supabase pengunjung yang menekan tombol PDF.

**Perbaikan:**
```js
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
// bungkus semua interpolasi data: ${esc(item.symbol)}, ${esc(maknaIndo)}, ...
```
Tambahkan juga `<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-…'">` atau pindahkan pemanggilan `print()` ke jendela induk, supaya tidak perlu `<script>` di dokumen yang dihasilkan.

---

## 🟠 Prioritas Tinggi

### P4. PDF: cakupan data dan sumber metadata salah

- `list = itemsToPrint?.length > 0 ? itemsToPrint : rumuzList`. Kalau filter pencarian menghasilkan 0 baris, tombol mencetak **seluruh `rumuzList`, termasuk rumus yang disembunyikan** (`show_in_table: false`).
- Tombol bertuliskan "seluruh tabel", tetapi yang dicetak adalah `filteredList` (hasil filter kategori dan pencarian). Pengguna yang sedang memfilter mendapat PDF parsial tanpa tahu.
- Metadata dan `marjiGuide` diambil dari **JSON bawaan** (`rumusLogatData`), bukan dari state halaman (`metadata`, `marjiGuide`) yang sudah memuat versi cloud. Judul, deskripsi, dan keterangan marji' di PDF bisa berbeda dari halaman.
- Contoh marji' di PDF selalu simbol bawaan dan tidak mengikuti simbol yang dipilih di halaman.

**Perbaikan:** kirim state halaman (`{ metadata, marjiGuide }`), cetak daftar yang sudah difilter `show_in_table`, dan beri dua tombol atau pilihan: "Semua" dan "Sesuai filter". Kalau hasil filter kosong, nonaktifkan tombol.

### P5. PDF: font, dialog cetak ganda, dukungan browser

- Font dimuat dari Google Fonts, tetapi `window.print()` dijalankan 400 ms setelah `load`. Kalau font belum siap, atau pengguna offline, PDF memakai font cadangan, dan bentuk huruf Arab/Pegon bisa berubah. Tunggu `document.fonts.ready` sebelum mencetak, atau bundel font sendiri.
- Fallback iframe: dokumen yang ditulis ke iframe juga memuat `<script>` yang memanggil `print()` saat `load`, lalu kode luar memanggil `iframe.contentWindow.print()` lagi, jadi dialog cetak bisa muncul dua kali.
- `@page { @top-center … }`, `@bottom-left`, dan `counter(pages)` hanya didukung browser tertentu (Chromium baru). Di Firefox/Safari, header dan footer halaman tidak muncul. Cek juga urutan `counter(pages) " / " counter(page)`: ini mencetak "total / halaman-sekarang". Kalau maksudnya "halaman / total", balik urutannya.
- `<title></title>` kosong membuat nama file PDF default jelek. Beri judul, misalnya "Rumus Logat".
- Footer mencantumkan nama pondok, surel, dan URL secara hard-coded. Pindahkan ke metadata agar tidak ketinggalan saat berubah.

```js
window.addEventListener('load', async () => {
  try { await document.fonts.ready; } catch {}
  window.print();
});
```

### P6. `detectCaseFromWordText` salah untuk mutsanna dan jamak mudzakkar salim

Fungsi memeriksa harakat terakhir lebih dulu, baru akhiran huruf. Pada kata berharakat, harakat terakhir pada tanda niyabah justru menyesatkan:
- `الطَّالِبَانِ` (mutsanna, rafa'): harakat terakhir kasrah, sehingga dideteksi `jar`.
- `الْمُعَلِّمِينَ` (jamak mudzakkar salim, jar): harakat terakhir fathah, sehingga dideteksi `nashab`.
- `الْمُعَلِّمُونَ` (rafa'): fathah, sehingga `nashab`.

Cek akhiran `ان/ين/ون` **lebih dulu** pada teks tanpa harakat, lalu jatuh ke harakat. Tetap perlakukan hasilnya sebagai tebakan: kembalikan `{ status, confidence }`, dan lebih baik pakai pilihan kategori bentuk dari wizard (`KATEGORI_BENTUK`: `mutsanna`, `jamak_mudzakkar_salim`) kalau tersedia.

```js
import { removeHarakat } from './studioUtils';
const bare = removeHarakat(clean, { tasydid: false, tanwin: false });
if (/ون$/.test(bare)) return 'rafa';
if (/ين$/.test(bare)) return 'jar';
// ... baru harakat terakhir
```

### P7. Logika posisi diduplikasi di 5 tempat, dengan arti `hidzaaha` yang berbeda

| Lokasi | `hidzaaha` menjadi | Catatan |
|---|---|---|
| `RumuzWordViewer.normalizeLogatPosition` | `samping` (simbol sebaris) | benar menurut model data |
| `logatMapping.POS_SHORTHAND` | `top-right` | simbol melayang |
| `studioUtils.POSITION_SHORTHAND_MAP` | `top-right` | idem |
| `rumuzPdfExporter` (cek manual) | hanya `hidzaaha`/`samping` mentah | tidak mengenal `tr`, `br`, `fawqaha`, `bl`, `atas`, `bawah` |
| editor `parseContohToWords` | tidak menormalkan | menyimpan `tr`/`br` mentah |

Akibatnya: simbol `hidzaaha` tampil sebaris di web, tetapi melayang di tempat lain; `br` benar di web dan salah di PDF. Fallback `parseContohStringToWords` di viewer memberi `defaultPosition` `top-right` untuk item `hidzaaha` (tabel hanya membedakan `tahtaha`/`bottom`), sehingga simbol-nya melayang, bukan sebaris.

**Perbaikan:** satu modul `lib/logat/positions.js` yang diekspor ke viewer, exporter, editor, `logatMapping`, dan `studioUtils`. Normalkan **sekali saat menyimpan** (`contoh_words` selalu berisi nama kanonik), dan tetap normalkan saat membaca untuk data lama.

### P8. Toggle "Simbol Logat" tidak berfungsi di halaman publik

Editor dan service menyimpan `show_simbol_logat`, dan `RumuzLogatTable` memuatnya ke `metadata.showSimbolLogat`. Tetapi tabel tidak pernah memakainya, dan `RumuzWordViewer` punya prop `showSimbolLogat` yang tidak pernah diisi (selalu `true`). Di editor, state `showSimbolLogat` juga tidak punya tombol. Fitur ini setengah jadi di kedua sisi. Hubungkan, atau hapus kolom dan state-nya.

### P9. `getField` mengabaikan string kosong dan memakai snake_case lebih dulu

```js
if (item[k] !== undefined && item[k] !== null && item[k] !== '') return item[k];
```

Kalau admin **mengosongkan** sebuah field (misalnya menghapus `makna_pegon_sunda`), nilai kosong dilewati dan fungsi mengambil kunci berikutnya (camelCase lama). Field tidak bisa dikosongkan. Ditambah dengan urutan snake_case dulu, ini memperburuk K1. Dengan adapter satu bentuk, `getField` bisa dihapus.

### P10. `parseLinksInText` menerima `href` apa saja pada cabang `<a …>`

Cabang markdown dan URL polos membatasi `https?://`, tetapi cabang `<a href="…">` memakai `match[2]` apa adanya. `href="javascript:…"` dari `keterangan` akan menjadi tautan yang menjalankan skrip saat diklik. Rendernya lewat elemen React (bukan `dangerouslySetInnerHTML`), jadi tidak ada injeksi HTML, tetapi skema URL tetap perlu dibatasi.

```js
const safeHref = (u) => /^https?:\/\//i.test(u) ? u : null;
// bila null: render label sebagai teks biasa
```

---

## 🟡 Prioritas Sedang

**P11. Hitungan dan kategori ikut rumus yang disembunyikan.** `categories` dibangun dari **semua** item, jadi kategori yang seluruh isinya disembunyikan tetap muncul sebagai pil dan menghasilkan "tidak ditemukan". Teks "Menampilkan X dari N" memakai `rumuzList.length` termasuk yang tersembunyi. Nomor urut (`no_arabic`) berlubang saat ada rumus tersembunyi. Filter `show_in_table` sekali di awal (`visibleList`), lalu bangun kategori dan hitungan dari situ. Atau pakai `fetchRumusLogatList({ tableOnly: true })` yang sudah ada. Untuk nomor, tampilkan nomor tampilan (`idx + 1`) atau jelaskan bahwa nomor bersifat tetap.

**P12. Pencarian publik.** Placeholder mengajak mencari `مُبْتَدَأ` dan `أَرِي`, tetapi pencocokan berupa `includes` mentah, jadi hasilnya bergantung pada harakat yang sama persis. `studioUtils.removeHarakat` sudah ada dan bisa dipakai untuk normalisasi query dan field (lihat S1). Pencarian `contoh` juga tidak mengubah huruf kecil dan tidak mencakup `keterangan`.

**P13. Kode mati.** Di `RumuzLogatTable`: `alMusyarLatin` dihitung di dua tempat tetapi tidak dipakai (kolom Latin memang sengaja dihapus); impor `Sparkles` dan `BookOpen`; alias `ArabicSentenceWithLogat`. Di exporter: `renderMarjiSymbolHTML` tidak terpakai. `ArabicSentenceWithLogat` menunjuk ke `RumuzWordViewer` yang diimpor, jadi aman, tetapi apakah masih ada yang mengimpornya?

**P14. Pemuatan data halaman publik.** `fetchRumusLogatList` dan `fetchRumusLogatMetadata` dipanggil berurutan (`await` bertingkat). Jalankan paralel dengan `Promise.all`. Halaman dirender dulu dengan JSON bawaan lalu diganti data cloud, jadi pengunjung bisa melihat isi lama berkedip. Pertimbangkan skeleton atau render setelah data siap bila cache ada. `marji_guide` dari cloud mengganti state hanya bila tidak kosong. Karena `saveRumusLogatMetadata` selalu menulis flag ke dalamnya, objeknya hampir selalu tidak kosong (lihat K6), jadi guide dari cloud bisa menutupi bawaan dengan objek yang hanya berisi flag. Komponen menutupi ini dengan teks cadangan yang ditulis langsung di kode, sehingga kerusakannya tidak terlihat.

**P15. `studioUtils.js`.**
- `downloadFile` memanggil `URL.revokeObjectURL` segera setelah `a.click()`. Beberapa browser (Safari, Firefox lama) bisa membatalkan unduhan. Tunda dengan `setTimeout(..., 0)` atau 1 detik, dan lampirkan `<a>` ke DOM. Editor sebaiknya memakai `downloadJSON` ini, bukan data-URI sendiri (lihat S6).
- `parseInlineLogatToken` mewajibkan format `{sym:pos}` atau `[sym:pos]` (posisi wajib). Format di tabel rumus (`kata[sym]` tanpa posisi, atau `kata[sym:pos]` sebagai sufiks) berbeda dari format ini (`{sym:pos}kata`). Setelah itu `text.replace(/\{[^}]+\}|\[[^\]]+\]/g, '')` menghapus **semua** isi kurung, termasuk `[اهـ]` dan `[sym]` tanpa titik dua, sehingga simbol hilang diam-diam. Satukan format dalam satu parser bersama.
- `readWorkbook` memakai `readAsBinaryString` yang sudah usang. Pakai `arrayBuffer()` dan `XLSX.read(buf, { type: 'array' })`.
- `copyToClipboard` gagal di konteks non-HTTPS. Tambahkan fallback `execCommand('copy')` bila perlu.

**P16. Simbol marji' ditulis tiga kali.** Array `φ ψ λ …` ada di `RumuzLogatTable` (dua baris keras), `GREEK_MARJI_SYMBOLS` di exporter, dan `marjiGuide.sampleSymbols` di JSON. Pakai `marjiGuide.sampleSymbols` atau satu konstanta bersama.

**P17. Format `keterangan` "Arab;Indonesia" rapuh.** `KamusNahwuDirect` memotong pada `;` pertama. Keterangan yang hanya berbahasa Arab (rumuz-16 dan lainnya) lolos lewat cabang "tanpa titik koma", tetapi teks yang memang berisi `;` rusak. Pisahkan jadi dua kolom (`keterangan_ar`, `keterangan_id`) atau simpan sebagai `jsonb {ar, id}`. Sekaligus selesaikan masalah tautan markdown yang ditempel di dalam keterangan.

**P18. Fallback posisi di kartu mobile.** `item.makan_arab || item.makanArab || (tahtaha ? 'تَحْتَهَا' : 'فَوْقَهَا')` tidak punya cabang `hidzaaha` (versi desktop punya). Karena `makan_arab` terisi pada semua baris, bug ini baru muncul untuk item baru yang belum punya `makan_arab` (lihat T3).

---

## Catatan tentang `grammaticalData.js`

Struktur data ini rapi dan cocok sebagai sumber kebenaran untuk kedudukan. Semua `kedudukan_id` yang dipakai tabel rumus (`mubtada`, `khabar`, `fail`, `naibul_fail`, `ismu_kana`, `khabaru_kana`, `ismu_inna`, `khabaru_inna`, `maful_*`, `zharf_zaman`, `hal`, `tamyiz`, `mudhaf_ilaih`, `tabi_marfu_*`) ada di `KEDUDUKAN_LIST`. Saran:
- `kedudukan_id` di tabel rumus bisa divalidasi terhadap daftar ini (misalnya dropdown di editor sudah begitu, tetapi DB tidak punya constraint).
- `zharf_makan`, `mustatsna`, `munada`, `majrur_bil_harf`, dan `mudhari_*` punya kedudukan di wizard tetapi tidak punya rumus di tabel. Putuskan apakah rumus logatnya perlu ditambahkan, supaya pemetaan dua arah di P2 lengkap.
- `KEDUDUKAN_GROUPS` baru bermanfaat kalau ada baris tabel yang mengacu ke `group_*` (lihat P2).

---

## Peningkatan Tambahan untuk Bagian B

1. **Satu paket `lib/logat/`** berisi: `positions.js` (daftar posisi, normalisasi, label, jangkar), `parser.js` (`parseContoh`, `wordsToContoh`), `arabic.js` (`normalizeArabic`, `stripHarakat`), `adapter.js` (`fromDb`/`toDb`), `index.js` (`buildLogatIndex`). Editor, viewer, PDF, `logatMapping`, dan `studioUtils` semuanya mengimpor dari sini.
2. **Pembuatan PDF di satu tempat.** Kalau butuh hasil yang konsisten di semua browser, pertimbangkan membuat PDF di sisi server (Supabase Edge Function + Chromium) atau pustaka PDF dengan font tersemat. `window.print()` bergantung pada dukungan CSS paged media tiap browser.
3. **Uji visual PDF:** simpan satu PDF acuan dari 5 baris (termasuk `hidzaaha`, simbol `[..]`, dan baris tanpa `contoh_words`) lalu bandingkan setelah tiap perubahan.
4. **Uji unit** tambahan: `detectCaseFromWordText` (mutsanna, jamak mudzakkar salim, mufrad), `getSuggestionFromLogat` untuk simbol kembar per posisi, `generateRumuzPrintHTML` (tidak ada `undefined`, HTML ter-escape).
5. **Indikator versi data di halaman publik**, misalnya "Diperbarui: <tanggal dari `updated_at`>" di bawah judul. Ini sekaligus membantu mendiagnosis cache basi (K2).

---

## Peningkatan yang Disarankan

1. **Pisahkan lapisan data.** Adapter `fromDb`/`toDb` (K1), `useRumuzData` untuk state/draft/sync, service hanya bicara dengan Supabase dan melempar error.
2. **Indikator status simpan** per baris: tersimpan, menyinkronkan, gagal (dengan tombol coba lagi), plus lencana "draft lokal belum disinkronkan" di header.
3. **Antrian sinkronisasi offline.** Simpan mutasi yang gagal di `localStorage` dan kirim ulang saat online.
4. **Deteksi konflik antar-admin** dengan `updated_at`: tolak simpan kalau baris di cloud lebih baru dari yang dimuat.
5. **Undo/redo** untuk hapus, pindah urutan, dan toggle (snackbar "Urungkan").
6. **Aksi massal:** pilih banyak baris untuk toggle palet atau tabel publik, atau hapus. Filter "Tidak di palet" (`not_palette`) sebaiknya diberi tombol.
7. **Pratinjau di tempat** untuk kolom contoh dan tampilan palet persis seperti di Studio. Tombol "Kunci posisi/ukuran simbol" jika perlu.
8. **Editor contoh berbasis token**: klik kata lalu pilih simbol dan posisi, alih-alih mengetik `[sym:pos]`. Ini menghilangkan kelas bug S3, S4, dan D3.
9. **Impor JSON** dengan validasi skema (zod) dan pratinjau perbedaan sebelum menimpa.
10. **Pengujian unit** untuk: `parseContohToWords` dan kebalikannya, `renumberList`, adapter (round-trip `fromDb → toDb`), `getEffectivePaletteGroups` (kategori, posisi, simbol kembar), dan normalisasi pencarian Arab. Beberapa kasus uji dari data nyata: rumuz-8, 32, 46, 49.
11. **Virtualisasi dan debounce** pencarian bila daftar tumbuh melewati beberapa ratus. Saat ini 50 baris, jadi belum mendesak. `displayList.findIndex` per baris juga O(n²), sebaiknya diganti peta indeks.
12. **TypeScript** atau minimal JSDoc `@typedef RumuzItem`, supaya bentuk data tunggal terdokumentasi.

---

## Urutan Pengerjaan yang Disarankan

1. **K1 + P1** adapter dan satu bentuk data. Ini menyelesaikan penyimpanan cloud, ekspor JSON, dan PDF sekaligus.
2. **P3** escape HTML di PDF dan **P10** whitelist skema tautan (kecil, aman, dikerjakan segera).
3. **K7** error handling dan toast, lalu **K5** `order_index`/`no`, serta **T6** RPC reorder.
4. **K2** cache TTL (berdampak ke pengunjung publik), **K3** logika mount/draft, **K4** staging urutan berbasis id.
5. **P7 + T3** satu modul posisi (`lib/logat/positions.js`), lalu **P4/P5** perbaikan PDF.
6. **P2** satu sumber kebenaran pemetaan logat↔i'rab. Ini butuh keputusan pemilik konten soal makna simbol kembar, jadi jadwalkan setelah data dirapikan (D1–D8).
7. **K6** pelindung metadata, **T1/T2/T7** palet, **P6** deteksi i'rab, **P8** toggle simbol.
8. Sedang dan peningkatan: normalisasi pencarian (S1/P12), validasi, dialog, aksesibilitas, tes.