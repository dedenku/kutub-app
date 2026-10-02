# Saran Peningkatan & Rencana Implementasi — Editor Markdown / MDX

**Versi dokumen:** 2 (direvisi setelah membaca `FullTranslation.jsx`)
**Cakupan review:** `MdxStudioEditor.jsx` (520 baris), `FullTranslationStudioEditor.jsx` (377 baris), dan `FullTranslation.jsx` (renderer pembaca, ±125 baris)
**Konteks:** editor naskah kitab (matan, syarah, terjemah) berbasis Markdown dengan konten Arab + Indonesia

> **Batasan review.** Saya belum melihat komponen induk yang memanggil kedua editor, komponen yang merender bab bertipe `mdx` di sisi pembaca, konfigurasi Tailwind (`font-arabic`, plugin typography), maupun versi `react-markdown` yang dipakai. Beberapa temuan bergantung pada hal-hal itu dan sudah ditandai. Lihat bagian [Hal yang Perlu Dikonfirmasi](#9-hal-yang-perlu-dikonfirmasi).

> **Perubahan di versi 2**
> - Pertanyaan #2 di versi 1 terjawab. `FullTranslation` hanya `ReactMarkdown` + `remark-gfm` + override komponen. Tidak ada parser khusus Faedah dan **tidak ada penanganan Arab sama sekali** (bagian 2.1).
> - Bug baru **B11–B17** (bagian 3.1). Yang terpenting: `{...props}` disebar setelah `className` sehingga kelas dari remark/rehype menimpa gaya Tailwind (B11), dan renderer pembaca tidak mendukung Arab (B12).
> - Strategi renderer bersama berubah: basisnya **`FullTranslation`** (komponen produksi, sudah punya ukuran font lewat variabel CSS), bukan komponen preview MDX. Logika blockquote Arab dipindahkan *ke dalamnya* (bagian 4.1, 4.3, 10.10).
> - Fase 0 dan Fase 1 disesuaikan. Fase 0 naik menjadi ±1,5–2 hari karena menyentuh komponen yang dipakai pembaca.
> - Ada indikasi proyek memakai **Tailwind v4** (kelas `shadow-xs`, `shadow-2xs`, `outline-hidden`). Perlu diverifikasi (bagian 9).

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Kondisi Saat Ini](#2-kondisi-saat-ini)
3. [Temuan Bug & Masalah Teknis](#3-temuan-bug--masalah-teknis)
4. [Saran Struktur Kode](#4-saran-struktur-kode)
5. [Saran UI/UX](#5-saran-uiux)
6. [Saran Fitur](#6-saran-fitur)
7. [Rencana Implementasi Bertahap](#7-rencana-implementasi-bertahap)
8. [Risiko, Pengujian & Ukuran Keberhasilan](#8-risiko-pengujian--ukuran-keberhasilan)
9. [Hal yang Perlu Dikonfirmasi](#9-hal-yang-perlu-dikonfirmasi)
10. [Lampiran: Contoh Kode](#10-lampiran-contoh-kode)

---

## 1. Ringkasan Eksekutif

Kedua editor sudah berfungsi dan punya sentuhan domain yang bagus, seperti toolbar "Kutipan Arab", "Faedah", dan templat fiqih. Empat masalah utama perlu ditangani:

1. **Duplikasi besar.** Toolbar, upload, export, statistik, view switcher, dan templat ditulis dua kali dengan gaya yang berbeda. Setiap perbaikan harus dilakukan dua kali dan hasilnya sudah mulai tidak seragam.
2. **Ada dua renderer Markdown yang menyimpang.** Editor terjemah memakai `FullTranslation` (renderer pembaca), sedangkan editor MDX memakai `customMarkdownComponents` sendiri. Keduanya menduplikasi ±20 override komponen dengan ukuran, jarak, dan perilaku blockquote yang berbeda. Sintaks `> [!NOTE]` di templat MDX juga **tidak dirender sebagai callout** oleh keduanya, karena `remark-gfm` tidak mendukungnya.
3. **Dukungan teks Arab belum matang, dan paling parah di renderer pembaca.** `FullTranslation` tidak punya penanganan Arab sama sekali (font Latin, tanpa `dir`, blockquote selalu miring dan LTR). Preview MDX hanya menangani blockquote dengan deteksi yang rapuh. Textarea memakai font monospace sehingga harakat sulit dibaca saat mengetik.
4. **Pola `className="..." {...props}` di semua override komponen.** Karena `{...props}` disebar belakangan, kelas yang dibawa remark/rehype (misalnya `language-js` pada blok kode) **menimpa** seluruh kelas Tailwind komponen. Tidak crash, tetapi gaya hilang diam-diam di halaman pembaca.

Urutan yang saya sarankan: **perbaiki bug (Fase 0), ekstrak inti bersama (Fase 1), perbaiki UX (Fase 2), baru tambah fitur domain (Fase 3)**. Mengurutkan begini menghindari penambahan fitur di atas kode yang masih terduplikasi.

### Prioritas singkat

| Prioritas | Item | Usaha | Dampak |
|---|---|---|---|
| P0 | Perbaikan bug (bagian 3) | S | Tinggi |
| P0 | `dir="auto"` + font Arab di preview, pembaca, dan editor | S | Tinggi |
| P0 | Gabungkan `className` di semua override komponen (B11) | S | Sedang |
| P1 | Ekstrak komponen/hook bersama | M | Tinggi |
| P1 | `MarkdownRenderer` bersama, diekstrak dari `FullTranslation` (varian `card` / `embedded`) | M | Tinggi |
| P1 | Slider ukuran teks di preview (variabel `--full-translation-size`) | S | Sedang |
| P1 | Callout nyata (`[!NOTE]`, Faedah, Dalil, Khilaf) | M | Tinggi |
| P1 | Undo/redo native, shortcut, autosave draft | M | Tinggi |
| P2 | Mobile tabs, scroll sync, outline/TOC | M | Sedang |
| P2 | Alat Arab (palet honorifik, bersihkan paste, sisip ayat/hadits) | M–L | Tinggi (domain) |
| P3 | CodeMirror 6 / MDX sungguhan / riwayat versi | L | Sedang |

*Usaha: S = ≤1 hari, M = 2–4 hari, L = >4 hari, perkiraan untuk satu developer.*

---

## 2. Kondisi Saat Ini

### Yang sudah baik

- **Kontrak props sederhana.** Keduanya adalah komponen terkontrol (`value`/`onChange`), mudah dipasang di form mana pun.
- **Konten domain relevan.** Templat biografi, syarah, dan matriks, serta tombol Kutipan Arab dan Faedah, sudah sesuai kebutuhan.
- **Default aman.** Tidak ada `rehype-raw`, jadi HTML mentah di Markdown tidak dieksekusi. Pertahankan ini.
- **Object `components` di level modul** (di kedua renderer). Ini mencegah komponen di-remount tiap render.
- **`FullTranslation` sudah dipakai langsung oleh preview terjemah**, jadi preview terjemah hampir identik dengan tampilan pembaca. Ukuran teksnya diatur lewat variabel CSS `--full-translation-size` dan semua heading, tabel, serta jarak menyesuaikan dengan `calc()`. Pendekatan ini bagus dan layak dijadikan dasar.
- **Tiga mode tampilan** (split/editor/preview) dan statistik kata sudah ada.

### Perbandingan kedua editor

| Aspek | `MdxStudioEditor` | `FullTranslationStudioEditor` |
|---|---|---|
| Referensi textarea | `useRef` (benar) | `document.getElementById` (rapuh) |
| Renderer preview | `ReactMarkdown` + komponen kustom | `FullTranslation` (renderer pembaca) |
| Templat | Dropdown kustom | `<select>` native |
| Konfirmasi ganti templat | Hanya jika ada isi | Selalu |
| Nama file ekspor | Tetap: `dokumen-syarah.md` | Dari judul bab |
| Statistik | Kata + karakter di atas editor | Kata + karakter + waktu baca, di bawah |
| Bahasa label | "Unggah/Unduh/Pratinjau" | "Import/Export/Live Reader Preview" |
| Gaya | `rounded-3xl`, ikon via `className` | `rounded-2xl`, ikon via `size` |
| Tombol Arab | Ada | Tidak ada |
| Import yang tidak terpakai | `Quote, Link2, BookOpen, HelpCircle, Check, Code, SplitSquareVertical, Maximize2` | `BookOpen, HelpCircle, ReactMarkdown, remarkGfm` |

### 2.1 Renderer pembaca: `FullTranslation`

`FullTranslation` adalah pembungkus `ReactMarkdown` + `remark-gfm` dengan sekitar 20 override komponen di dalam kartu `max-w-4xl`. Tidak ada plugin remark/rehype, parser khusus, atau logika Arab. Perbandingannya dengan renderer preview di editor MDX:

| Aspek | `customMarkdownComponents` (preview MDX) | `markdownComponents` (`FullTranslation`) |
|---|---|---|
| Ukuran teks | Tetap (`text-sm`, `text-xs`) | `var(--full-translation-size, 1.05rem)` + kelipatan untuk heading dan tabel |
| Tinggi baris | `leading-relaxed` | 1.85 (paragraf), 1.75 (daftar, kutipan) |
| Blockquote | Deteksi Arab → RTL, `font-arabic text-lg font-bold`; selain itu italic LTR | **Selalu LTR dan italic**, `border-l-4`, tanpa deteksi Arab |
| Arab inline | Tidak ada | Tidak ada |
| Tabel | `p-2.5`, `text-xs`, `rounded-2xl` | `p-3.5`, 0,9× ukuran dasar, `rounded-xl`, `shadow-xs`, tbody `bg-card` |
| `strong` / `em` | Tidak di-override | Di-override |
| Kontainer | Tidak ada (dibungkus panel editor) | Kartu `max-w-4xl mx-auto my-4`, `border-primary/20`, `p-6 sm:p-8`, `animate-in` |
| `code` | Memakai prop `inline` (rusak di v9) | Memakai prop `inline` (rusak di v9) |
| Pola props | `className="..." {...props}` | `className="..." {...props}` (sama, lihat B11) |
| Callout | Tidak ada | Tidak ada |
| Anchor heading (`id`) | Tidak ada | Tidak ada |
| Wrapper `prose` | Di panel editor | Di dalam komponen |

**Kesimpulan:**

- Preview editor terjemah sudah memakai komponen pembaca. Selisihnya hanya kartu bersarang (B13) dan ukuran font yang tidak dikontrol editor (B14).
- Preview editor MDX **tidak sama** dengan `FullTranslation`. Belum diketahui apakah bab bertipe `mdx` di sisi pembaca memakai `FullTranslation` atau komponen lain (pertanyaan #9).
- Keunggulan `FullTranslation` yang perlu dipertahankan: ukuran font via variabel CSS, tinggi baris yang nyaman dibaca, tabel yang lebih lega, dan override `strong`/`em`.
- Keunggulan renderer MDX yang perlu dipindahkan: penanganan blockquote Arab (dengan perbaikan B4/B5).
- **Karena itu `FullTranslation` yang dijadikan basis `MarkdownRenderer`**, dan logika Arab dari editor MDX dipindahkan ke dalamnya.
- **Petunjuk lingkungan:** nama kelas `shadow-xs`, `shadow-2xs`, dan `outline-hidden` adalah nama baru di **Tailwind v4**. Bila benar, properti logis (`ps-*`, `border-s-*`, `text-start`) tersedia, dan plugin `typography` serta animasi dimuat lewat CSS (`@plugin`), bukan `tailwind.config.js`. Perlu dicek di bagian 9.

---

## 3. Temuan Bug & Masalah Teknis

### 3.1 Bug yang perlu diperbaiki segera (P0)

| # | Lokasi | Masalah | Perbaikan |
|---|---|---|---|
| B1 | Kedua file, prop `placeholder` | `\n` di dalam string atribut JSX **tidak diubah jadi baris baru**. Pengguna melihat teks harfiah `\n\nContoh:\n# Judul Bab`. | Pakai ekspresi template literal: `placeholder={`...\n...`}` (lihat 10.1) |
| B2 | Mdx **dan `FullTranslation`**, komponen `code` (pola identik di dua file) | Prop `inline` **dihapus di react-markdown v9**. Jika Anda di v9+, semua `code` (termasuk inline) dirender sebagai blok. | Deteksi via `className` `language-*` atau ada newline (lihat 10.2) |
| B3 | Mdx (templat & toolbar "Faedah"); `FullTranslation` tidak memproses callout sama sekali | Sintaks `> [!NOTE]` / `> [!TIP]` tidak didukung `remark-gfm`. Preview menampilkan teks `[!NOTE]` apa adanya di dalam blockquote. | Tambah plugin alert atau remark plugin sendiri (lihat 6.1) |
| B4 | Mdx, `blockquote` | Deteksi Arab lewat `children.map(c => c?.props?.children)` rapuh. Anak bisa berupa elemen bersarang, sehingga hasilnya `"[object Object]"` dan deteksi gagal. Jika ada satu karakter Arab, **seluruh** blockquote (termasuk baris Latin) jadi RTL. | Deteksi dari node hast + rasio karakter Arab (lihat 10.3) |
| B5 | Mdx, regex Arab | `[؀-ۿ]` hanya mencakup blok Arab dasar. Hasil copy dari Maktabah Syamilah sering memuat *Presentation Forms* (`FB50–FDFF`, `FE70–FEFF`). | Perluas rentang Unicode (lihat 10.3) |
| B6 | Translation, `insertText` | `document.getElementById('full-translation-studio-textarea')` memakai ID tetap. Dua instance di satu halaman akan bentrok. | Pakai `useRef` |
| B7 | Translation, `handleExport` | Nama file `.replace(/[^a-z0-9]/g, '-')` menghapus semua huruf non-ASCII. Judul Arab menjadi `terjemah-------.md`. | `slugify` Unicode-aware (lihat 10.7) |
| B8 | Kedua file, upload | Input file tidak di-reset, jadi memilih **file yang sama dua kali tidak memicu `onChange`**. Isi lama juga ditimpa tanpa konfirmasi. | `e.target.value = ''` + konfirmasi bila ada isi |
| B9 | Kedua file, `insertFormat/insertText` | Memanggil `onChange(nextValue)` lalu mengatur ulang seleksi dengan `setTimeout` (10 ms dan 50 ms). Ini **merusak riwayat Undo (Ctrl+Z)** dan rentan balapan dengan render React. | Pakai `execCommand('insertText')` atau `setRangeText` (lihat 10.4) |
| B10 | Mdx, selector tipe bab | Mengubah `chapterType` dari `mdx` ke `json` (dan sebaliknya) tanpa peringatan. Tidak jelas apa yang terjadi pada isi Markdown. | Konfirmasi + pindahkan ke komponen induk (lihat 4.3) |
| B11 | `FullTranslation` dan `customMarkdownComponents`, semua override berpola `className="..." {...props}` (h1–h3, p, ul, ol, li, code, table, th, td, ...) | `{...props}` disebar **setelah** `className`, jadi `className` yang dibawa remark/rehype **menggantikan** kelas Tailwind komponen. Contoh nyata: blok kode berbahasa (`language-js`) kehilangan semua gaya blok; daftar tugas GFM (`contains-task-list`) ikut tertimpa; dan heading catatan kaki `<h2 class="sr-only">` kehilangan `sr-only` sehingga tampil sebagai judul "Footnotes" berukuran h2. | Gabungkan kelas: `className={cn('...', className)}` dengan `cn` = `clsx` + `tailwind-merge` (lihat 10.10) |
| B12 | `FullTranslation` (renderer pembaca) | **Tidak ada penanganan Arab sama sekali.** Semua teks `font-sans` tanpa `dir`. Blockquote selalu `italic`, LTR, dan `border-l-4`. Bila penulis menyisipkan matan Arab di bab terjemah, teksnya tampil dengan font Latin, arah kacau pada tanda baca, dan miring (miring tidak lazim untuk aksara Arab dan mengganggu harakat). Preview MDX menampilkan Arab yang sama dengan cara berbeda. | `dir="auto"`, plugin `rehypeArabic` untuk Arab inline, blockquote Arab tanpa italic, properti logis (10.3, 10.10) |
| B13 | `FullTranslation` di dalam panel preview editor | Kartu pembungkusnya (`max-w-4xl mx-auto my-4 p-6 sm:p-8`, border, `bg-card`, `animate-in`) ikut tampil **di dalam** panel preview editor yang sudah punya padding dan border sendiri. Pada layout split (setengah lebar) ruang baca sempit dan terlihat kotak di dalam kotak. | Prop `variant="embedded"` yang membuang bingkai, margin, dan animasi. Default tetap `card` agar halaman pembaca tidak berubah (10.10) |
| B14 | `FullTranslation`, variabel `--full-translation-size` | Variabel ini tampaknya diatur oleh kontrol ukuran font di sisi pembaca (belum terkonfirmasi, pertanyaan #10). Preview editor tidak mengaturnya, jadi jatuh ke `1.05rem`, sementara preview MDX memakai ukuran tetap `text-sm`. Preview tidak mewakili tampilan pada pengaturan pembaca yang berbeda. | Slider ukuran teks di editor yang mengisi variabel yang sama pada wrapper preview, plus opsi "ikuti pengaturan pembaca" |
| B15 | `FullTranslation`, wrapper `prose prose-neutral dark:prose-invert` | Plugin typography menambah gayanya sendiri. Pada konfigurasi bawaan, ia menambah tanda kutip otomatis pada blockquote dan backtick di sekitar `code` inline, yang bisa bertabrakan dengan override komponen dan muncul ganda. **Perlu diverifikasi secara visual**, karena tergantung versi dan konfigurasi plugin. | Bila bentrok: hapus `prose`, atau netralkan lewat varian (`prose-blockquote:before:content-none` dst.) |
| B16 | `FullTranslation`, komponen yang belum di-override | Tidak ada override untuk `pre`, `a`, `img`, `del`, dan checkbox daftar tugas. `pre` bawaan bisa menggaya ulang blok kode yang sudah digaya `code` (gaya ganda). Tautan eksternal tanpa `rel="noopener noreferrer"`. `th` tanpa `scope`. | Tambah override `pre`, `a`, `img`, `input` (checkbox), dan `scope="col"` pada `th` (10.10) |
| B17 | `FullTranslation`, tanpa memoization | Dirender ulang penuh dan teks di-parse ulang di setiap ketukan di editor. Komponen di level modul sudah baik, tetapi parse Markdown tetap berjalan tiap render. | `React.memo` pada renderer + `useDeferredValue` di pemanggil (10.8, 10.10) |

### 3.2 Masalah teknis lain (P1–P2)

- **Aksesibilitas.**
  - Tombol toolbar hanya punya `title`, belum `aria-label`.
  - Grup toggle view tidak memakai `aria-pressed`.
  - `<input type="file" class="hidden">` di dalam `<label>` tidak bisa difokus keyboard.
  - Dropdown templat Mdx tidak punya `role="menu"`, tidak menutup saat klik di luar atau tekan Escape, dan tidak mendukung panah atas/bawah.
  - Textarea tidak punya label terkait.
  - Tombol view di editor terjemah hanya ikon tanpa teks.
- **Performa.** `ReactMarkdown` dirender ulang di setiap ketukan. Untuk bab panjang (puluhan ribu kata) akan terasa lag. Gunakan `useDeferredValue(value)` atau debounce 150–250 ms untuk nilai yang masuk ke preview.
- **Statistik kata kurang akurat.** `split(/\s+/)` menghitung token sintaks seperti `|`, `---`, `>`, `##`. Bersihkan sintaks Markdown sebelum menghitung.
- **Warna hard-coded.** `bg-purple-600`, `bg-emerald-500/10`, `bg-blue-500/10` melenceng dari token tema (`primary`, `muted`, dst.).
- **Ketergantungan kelas Tailwind.** `prose` / `prose-invert` butuh `@tailwindcss/typography`, dan `animate-in fade-in` butuh `tailwindcss-animate` (atau `tw-animate-css` di v4). Kelas yang sama juga dipakai di `FullTranslation` (komponen produksi), jadi kemungkinan besar sudah terpasang. Tetap verifikasi, dan catat bahwa di v4 plugin dimuat lewat `@plugin` di CSS.
- **Label "MDX" menyesatkan.** `ReactMarkdown` **tidak merender MDX** (tidak ada `import`/`export`, komponen JSX, atau ekspresi `{}`). File `.mdx` yang berisi JSX akan tampil sebagai teks mentah. Lihat opsi di 6.5.
- **Frontmatter tidak ditangani.** File `.md` hasil ekspor alat lain yang diawali `--- ... ---` akan tampil sebagai garis pemisah dan teks YAML di preview.
- **Impor tidak terpakai.** Hapus untuk memperkecil bundle dan menghilangkan peringatan lint.
- **Templat ganda.** `starterTemplates` (objek) dan `TRANSLATION_STARTER_TEMPLATES` (array) punya bentuk berbeda dan tidak berbagi sumber.

---

## 4. Saran Struktur Kode

### 4.1 Ekstrak inti bersama

Tujuan: satu "cangkang" editor Markdown, dengan dua *preset* (MDX/syarah dan terjemah) yang hanya membedakan toolbar, templat, dan renderer.

```
src/components/editor/markdown-studio/
├── MarkdownStudio.jsx          # cangkang: header, toolbar, panel, status bar
├── presets/
│   ├── syarahPreset.js         # toolbar + templat + opsi renderer untuk bab syarah/MDX
│   └── translationPreset.js    # idem untuk terjemah
├── toolbar/
│   ├── MarkdownToolbar.jsx     # merender array command (konfigurasi, bukan JSX berulang)
│   ├── commands.js             # definisi command: id, ikon, label, shortcut, apply()
│   └── ToolbarButton.jsx       # satu gaya tombol + aria-label + tooltip
├── panels/
│   ├── EditorPane.jsx          # textarea (kelak CodeMirror) + ref + shortcut
│   └── PreviewPane.jsx         # preview + deferred value + scroll sync
├── hooks/
│   ├── useTextCommands.js      # operasi pada textarea (wrap, prefix baris, sisip)
│   ├── useMarkdownStats.js     # kata, karakter, waktu baca
│   ├── useFileIO.js            # import/export + slugify + konfirmasi
│   ├── useDraftAutosave.js     # draft lokal + deteksi dirty
│   └── useViewMode.js          # split/edit/preview + persist + responsif
├── templates/
│   └── index.js                # satu sumber templat, tiap item punya `scope`
├── renderer/
│   ├── MarkdownRenderer.jsx    # evolusi dari FullTranslation.jsx; dipakai pembaca + kedua editor
│   ├── components.jsx          # gabungan markdownComponents + customMarkdownComponents (cn() untuk className)
│   └── plugins/
│       ├── remarkCallouts.js   # [!NOTE], :::faidah, dst.
│       └── rehypeArabic.js     # bungkus rentang Arab dengan <span lang="ar" dir="rtl">
└── utils/
    ├── arabic.js               # regex, rasio, normalisasi
    └── text.js                 # slugify, stripMarkdown
```

Struktur bisa dikecilkan dulu, misalnya `hooks/`, `toolbar/`, dan `templates/` saja, lalu dikembangkan sesuai kebutuhan.

### 4.2 Toolbar berbasis konfigurasi

Daripada 20+ blok `<button>` yang hampir identik di dua file, definisikan perintah sebagai data (contoh di 10.5):

- Satu tempat untuk ikon, label, shortcut, dan perilaku.
- Preset cukup memilih perintah mana yang tampil: `['bold','italic','h2','h3','|','arabicQuote','faidah','table']`.
- Grup toolbar bisa otomatis *collapse* ke menu "⋯" di layar sempit.
- Perintah bisa diuji sebagai fungsi murni (input: teks + seleksi, output: teks + seleksi).

### 4.3 Pisahkan tanggung jawab

- **`chapterType` (json vs mdx) sebaiknya diatur oleh komponen induk**, bukan di dalam editor. Editor cukup menerima `value`. Pemilihan tipe bab adalah keputusan struktur data. Bila diubah, induk yang menampilkan dialog konfirmasi ("Isi Markdown akan disembunyikan/dibuang").
- **Jadikan `FullTranslation` basis renderer bersama.** Ekstrak `MarkdownRenderer` (tanpa kartu) dari `FullTranslation`. `FullTranslation` menjadi pembungkus tipis dengan prop baru `variant` (`'card'` default = perilaku sekarang, `'embedded'` = tanpa bingkai untuk panel editor), sehingga **pemanggil di halaman pembaca tidak perlu diubah**. Kedua editor memakai `variant="embedded"`. Logika blockquote Arab dari editor MDX dipindahkan ke renderer ini. Kontraknya: *"yang tampil di preview = yang tampil ke pembaca"*.
- **Samakan sintaks callout.** Editor terjemah menulis `> 💡 **Faidah:**`, editor MDX menulis `> [!NOTE]`. `FullTranslation` tidak punya parser khusus, jadi pola pertama sekarang hanya tampil sebagai blockquote miring biasa, dan pola kedua tampil sebagai teks `[!NOTE]` mentah. Pilih satu sintaks kanonik (saran: `> [!FAIDAH]`) dan tambahkan plugin remark yang juga mengenali pola lama (blockquote berawalan 💡/📌 + teks tebal `Faidah`/`Catatan`) agar konten yang sudah tersimpan tampil benar **tanpa migrasi data**.

### 4.4 Kebersihan kode

- Hapus semua impor tidak terpakai (daftar di bagian 2).
- Gunakan satu gaya ikon (`size={14}` atau `className`, pilih salah satu) dan satu skala radius.
- Pindahkan teks UI ke satu objek `labels` agar konsisten satu bahasa (saran: Indonesia penuh, atau Indonesia + istilah teknis yang lazim saja).
- Tambah JSDoc/PropTypes (atau TypeScript) untuk kontrak props: `value`, `onChange`, `chapterTitle`, `chapterId`, `preset`, `readOnly`.

---

## 5. Saran UI/UX

### 5.1 Penulisan teks Arab (prioritas tertinggi untuk domain ini)

| Masalah | Saran |
|---|---|
| Textarea memakai `font-mono`, sehingga harakat Arab tampak berantakan | Pakai font Arab untuk textarea, atau minimal tambah toggle "Font Arab". Di CodeMirror 6 arah per baris bisa diatur (lihat 6.6). |
| RTL hanya di blockquote pada preview MDX; **di `FullTranslation` (pembaca) belum ada sama sekali** | Beri `dir="auto"` pada `p`, `li`, `td`, `th`, `h1–h3`, `blockquote`. Browser menentukan arah per elemen dari karakter kuat pertama. Ini perbaikan 1 baris yang berdampak besar. |
| Arab inline di tengah kalimat Indonesia (mis. `*mahalluha al-qalb*` atau lafaz Arab) tampil dengan font Latin | Plugin `rehypeArabic` membungkus rentang Arab dengan `<span lang="ar" dir="rtl" class="font-arabic">`. |
| Blockquote Arab di pembaca dirender **miring** (`italic`) dan berbingkai `border-l-4`, `pl-6` pada daftar | Hilangkan `italic` untuk Arab. Pakai properti logis (`border-s-4`, `ps-6`, `text-start`) agar garis dan indentasi mengikuti arah teks |
| Tidak ada kontrol tampilan teks Arab | Di preview: slider ukuran font Arab, toggle **tampilkan/sembunyikan harakat**, dan pilihan font. |
| Tanda baca campur RTL/LTR sering "melompat" | Opsi normalisasi sisipkan `U+200F` (RLM) setelah baris Arab; tersedia di perintah "Rapikan Teks Arab" (6.3). |

### 5.2 Tata letak dan responsif

- **Mobile:** layout `split` menumpuk editor di atas dan preview di bawah, jadi pengguna harus menggulir panjang. Di layar `< lg`, ganti dengan **tab Tulis | Pratinjau** dan default ke Tulis. Simpan pilihan mode terakhir per pengguna.
- **Sinkron scroll** antara editor dan preview (berbasis proporsi, atau lebih akurat berbasis baris heading). Tanpa ini, preview dan editor berpisah saat teks panjang.
- **Tinggi panel:** editor `min-h-[380px]` + `resize-y` sedangkan preview `max-h-[550px]`. Samakan tinggi keduanya, dan beri tombol **Layar Penuh** (ikon `Maximize2` sudah diimpor tapi belum dipakai).
- **Lebar baca preview** dibatasi (±65–75 karakter) agar mirip tampilan pembaca. Tambah toggle **bingkai perangkat** (ponsel/tablet/desktop) untuk melihat hasil pada lebar sebenarnya.
- **Toolbar menempel (sticky)** saat menggulir dokumen panjang di mode Editor.
- **Kontrol tipografi preview:** slider ukuran teks (mengisi `--full-translation-size`), toggle font Arab, dan tombol "Ikuti pengaturan pembaca". Pratinjau pada ukuran terkecil dan terbesar yang tersedia di pembaca membantu penulis memeriksa tabel panjang.
- **Hilangkan kartu bersarang** di preview (B13) agar teks mendapat lebar penuh panel.

### 5.3 Umpan balik dan keamanan data

- **Indikator status simpan:** "Tersimpan • 14:32" / "Perubahan belum disimpan" / "Draft dipulihkan".
- **Peringatan keluar halaman** (`beforeunload`) bila ada perubahan belum disimpan.
- **Konfirmasi menimpa isi**
  - Templat: **sisipkan di kursor** sebagai pilihan utama, "ganti semua" sebagai pilihan kedua.
  - Import file: konfirmasi bila editor tidak kosong.
  - Ganti `window.confirm` dengan dialog bergaya aplikasi (konsisten dan bisa diberi tombol "Batalkan").
- **Toast "Dibatalkan?"** dengan tombol *Undo* setelah import atau ganti templat besar.
- **Validasi ringan** (lint) di status bar: lompatan level heading (`#` → `###`), baris tabel dengan jumlah kolom tidak sama, tautan kosong, kutipan Arab tanpa atribusi.

### 5.4 Efisiensi mengetik

| Fitur | Perilaku |
|---|---|
| Shortcut | `Ctrl/⌘+B` tebal, `+I` miring, `+K` tautan, `Ctrl+Shift+7/8` daftar, `Ctrl+Alt+1..3` heading, `Ctrl+Z/Y` undo/redo (native). Tampilkan shortcut di tooltip. |
| Lanjutkan daftar | Tekan Enter di item `- ` atau `1. ` membuat item berikutnya; Enter di item kosong mengakhiri daftar. |
| Tab / Shift+Tab | Indentasi/outdent item daftar (jangan kehilangan fokus). |
| Perintah awalan baris | Tombol heading/daftar/kutipan bekerja di **awal baris**, bukan di posisi kursor, dan *toggle* (klik lagi untuk melepas). Pada seleksi multi-baris diterapkan ke setiap baris. |
| Tempel cerdas | Menempel URL pada teks terpilih → `[teks](url)`. Menempel HTML dari web/Word → konversi ke Markdown (opsional). |
| Slash menu | Ketik `/` di awal baris untuk memilih blok: Kutipan Arab, Faedah, Dalil, Tabel, Pemisah. |

### 5.5 Konsistensi visual

- Satu set token (`radius`, `spacing`, warna aksen) untuk kedua editor. Hilangkan `purple-600`, `emerald-500`, `blue-500` hard-coded dan pakai token tema, atau definisikan token semantik (`--callout-faidah`, `--callout-dalil`).
- Satu gaya tombol (`ToolbarButton`) dengan status `hover`, `focus-visible`, `aria-pressed`, dan `disabled`.
- Tambahkan tombol **Undo/Redo** terlihat di toolbar, berguna di mobile yang tidak punya Ctrl+Z.

---

## 6. Saran Fitur

### 6.1 Callout / kotak catatan yang benar-benar dirender (P1)

Masalah B3 sekaligus peluang fitur. Dukung jenis callout sesuai kebiasaan kitab:

| Sintaks | Tampilan | Pemakaian |
|---|---|---|
| `> [!NOTE]` | Biru, ikon info | Catatan umum |
| `> [!TIP]` | Hijau | Rumus hafalan, mnemonik |
| `> [!FAIDAH]` | Zamrud | Faedah / kaidah |
| `> [!DALIL]` | Emas | Ayat / hadits pendukung |
| `> [!KHILAF]` | Ungu | Perbedaan pendapat ulama |
| `> [!TANBIH]` | Oranye | Peringatan / perhatian |

Implementasi: pakai paket plugin alert yang sudah ada (mis. `remark-github-blockquote-alert`, silakan verifikasi kompatibilitas dengan versi `unified` Anda), atau tulis plugin remark kecil sendiri yang mengubah blockquote berawalan `[!JENIS]` menjadi node `callout` dengan `data-type`. Tulis sendiri bila Anda ingin jenis kustom (Faidah, Dalil, Khilaf). Pastikan sintaks lama `> 💡 **Faidah:**` tetap terbaca (kompatibilitas mundur). Karena `FullTranslation` saat ini merender pola itu sebagai blockquote biasa, plugin cukup menambahkan heuristik: blockquote yang diawali emoji (💡, 📌) atau teks tebal `Faidah`/`Catatan`/`Dalil`/`Tanbih` dipetakan ke jenis callout yang sesuai. Sketsa ada di 10.12.

### 6.2 Alat penyisip referensi keilmuan (P2)

- **Sisip ayat Al-Qur'an:** ketik `QS. 5:6` atau pilih surah/ayat → editor menyisipkan blok Arab + terjemah + rujukan. Gunakan **sumber teks Qur'an yang terverifikasi** (mushaf Utsmani Kemenag atau dataset resmi), jangan mengetik manual atau dari OCR.
- **Sisip hadits:** form kecil (matan Arab, terjemah, perawi, nomor, derajat) → blok `[!DALIL]` terformat.
- **Catatan kaki** (`[^1]`) untuk *maraji'*. `remark-gfm` sudah mendukung footnote; yang perlu ditambah hanya gaya render dan tombol sisip.
- **Glosarium istilah:** `:istilah[musta'mal]{ta'rif="..."}` atau tautan ke entri glosarium, tampil sebagai tooltip di pembaca.

### 6.3 Alat teks Arab (P2)

- **Palet honorifik** (popover): ﷺ ﷻ رَضِيَ اللهُ عَنْهُ رَحِمَهُ اللهُ عَلَيْهِ السَّلَامُ, sekali klik langsung sisip.
- **Rapikan teks Arab** (satu klik):
  - Ganti huruf Persia/Urdu hasil paste (`ی` → `ي`, `ک` → `ك`).
  - Hapus tatwil/kasyidah (`ـ`).
  - Normalisasi spasi ganda.
  - Opsional: ubah angka Arab-Indic ↔ Latin.
  - Opsional: tambahkan RLM.
  - **Selalu tampilkan diff/pratinjau perubahan** sebelum diterapkan. Jangan ubah teks kitab tanpa sepengetahuan penulis.
- **Hapus/tampilkan harakat** untuk keperluan pencarian dan perbandingan.
- **Papan ketik Arab virtual** (opsional) untuk pengguna tanpa layout Arab.
- **Paste cleanup dari Maktabah Syamilah / PDF:** hapus nomor halaman, pecahan baris yang tidak perlu, dan karakter kontrol.

### 6.4 Navigasi dan penyuntingan dokumen (P2)

- **Outline/TOC panel** dari heading, klik untuk lompat. Tambahkan `rehype-slug` untuk anchor di preview.
- **Cari & ganti** (Ctrl+F / Ctrl+H) dengan opsi abaikan harakat. Ini sangat berguna untuk teks Arab.
- **Mode fokus / tanpa gangguan:** sembunyikan toolbar dan panel, tampilkan hanya teks.
- **Hitung kata lebih akurat** + target kata (progress bar opsional untuk bab).

### 6.5 Dukungan MDX sungguhan (P3, putuskan dulu)

Saat ini label "MDX" tidak sesuai kemampuan (lihat 3.2). Dua jalur:

| Opsi | Isi | Kelebihan | Kekurangan |
|---|---|---|---|
| **A. Rename ke "Markdown (+ ekstensi)"** | Tetap `react-markdown`, tambah direktif (`:::faidah`) lewat `remark-directive` | Aman, tidak mengeksekusi kode, mudah dirawat | Bukan MDX penuh |
| **B. MDX sungguhan** | Kompilasi dengan `@mdx-js/mdx` (`evaluate`), dengan **daftar komponen yang diizinkan** (`<Callout>`, `<Dalil>`, `<Matan>`) | Komponen interaktif di dalam naskah | Mengeksekusi JS; wajib sandbox/whitelist; pesan error kompilasi perlu ditangani; bundle lebih besar |

**Saran:** mulai dari Opsi A. Pilih B hanya jika ada kebutuhan konkret akan komponen interaktif. Bila memilih B, kompilasi di sisi server atau sandbox, jangan `eval` konten penulis di browser pembaca tanpa pembatasan.

### 6.6 Mesin editor (P3)

| Opsi | Cocok untuk | Catatan |
|---|---|---|
| **Textarea (saat ini)** | Sederhana, ringan | Cukup bila fitur 5.x dan 6.1–6.4 diterapkan dengan benar |
| **CodeMirror 6** (`@uiw/react-codemirror` + `@codemirror/lang-markdown`) | Penyorotan sintaks, undo/redo andal, cari-ganti bawaan, shortcut, dukungan arah teks per baris, API perintah yang rapi | Pilihan terbaik jika editor akan terus berkembang |
| **WYSIWYG** (Tiptap / Milkdown) | Penulis non-teknis yang tidak nyaman dengan Markdown | Kompleks, risiko round-trip Markdown, dukungan RTL perlu diuji |

**Saran:** terapkan perbaikan di textarea dulu (Fase 0–3), lalu evaluasi CodeMirror 6 di Fase 4 setelah toolbar berbasis konfigurasi siap, karena command murni bisa dipindah ke CodeMirror hampir tanpa perubahan.

### 6.7 Penyimpanan, riwayat, dan kolaborasi (P3)

- **Autosave draft** ke `localStorage` per bab (kunci `draft:{chapterId}`), dengan pemulihan saat dibuka kembali.
- **Riwayat versi** per bab (snapshot saat simpan) + tampilan **diff** + tombol kembalikan.
- **Komentar/anotasi** untuk alur review oleh ustadz/penyunting.
- **Ekspor tambahan:** HTML, PDF (lewat print stylesheet), atau docx. **Impor docx** untuk naskah yang awalnya ditulis di Word.
- **Dukungan frontmatter** (judul, penulis, tag) yang di-parse terpisah dari isi.
- **Bantuan AI** (ikon `Sparkles` sudah ada di UI, bisa menjadi pintu masuk): ringkas, periksa konsistensi istilah, usulkan struktur heading. Untuk teks kitab, hasil AI harus selalu berupa **saran yang diperiksa manusia**, tidak pernah menimpa teks Arab secara otomatis.

---

## 7. Rencana Implementasi Bertahap

Perkiraan untuk **satu developer**, belum termasuk review dan QA. Setiap fase bisa dirilis sendiri.

### Fase 0 — Perbaikan cepat (≈ 1,5–2 hari)

**Tujuan:** menghilangkan bug nyata tanpa mengubah arsitektur.

> **Perhatian:** langkah yang menyentuh `FullTranslation` memengaruhi **halaman pembaca**. Ambil snapshot visual sebelum dan sesudah pada beberapa bab contoh, dan jangan mengubah tampilan teks Latin.

- [ ] B1: perbaiki `placeholder` di kedua file.
- [ ] B2: perbaiki `code` inline/blok di `MdxStudioEditor` **dan** `FullTranslation` (sesuaikan versi `react-markdown`).
- [ ] B4/B5: deteksi Arab berbasis hast + rentang Unicode lengkap + rasio.
- [ ] Tambah `dir="auto"` pada `p/li/td/th/h1–h3/blockquote` di preview.
- [ ] B6: ganti `getElementById` dengan `useRef` di editor terjemah.
- [ ] B7: `slugify` Unicode untuk nama file; samakan nama file di editor MDX dengan judul bab.
- [ ] B8: reset `input.value`, konfirmasi bila editor tidak kosong, di kedua file.
- [ ] Hapus semua impor tidak terpakai.
- [ ] Samakan perilaku konfirmasi templat (hanya jika ada isi).
- [ ] B11: tambahkan helper `cn()` dan gabungkan `className` di semua override komponen (kedua renderer).
- [ ] B12: di `FullTranslation`, tambahkan `dir="auto"` pada p/li/td/th/heading, dan blockquote Arab tanpa `italic`.
- [ ] B13: tambahkan prop `variant="embedded"` pada `FullTranslation` (default `card`, tidak mengubah pembaca) dan pakai di editor terjemah.
- [ ] B16: override `pre` dan `a` (dengan `rel="noopener noreferrer"` untuk tautan eksternal).
- [ ] B15: cek visual tanda kutip/backtick ganda akibat `prose`; perbaiki bila terbukti.

**Kriteria selesai:** placeholder tampil rapi; `inline code` tampil inline; kutipan campur Arab+Latin tidak seluruhnya terbalik; ekspor judul Arab menghasilkan nama file bermakna; blok kode berbahasa tetap bergaya blok; heading catatan kaki tidak lagi tampil sebagai judul; tidak ada peringatan lint untuk impor; snapshot halaman pembaca menunjukkan teks Latin tidak berubah.

### Fase 1 — Ekstrak inti bersama (≈ 3–4 hari)

**Tujuan:** satu basis kode, dua preset.

1. Buat `hooks/useTextCommands`, `useMarkdownStats`, `useFileIO` (termasuk `slugify`).
2. Buat `toolbar/commands.js` + `MarkdownToolbar` + `ToolbarButton` (konfigurasi, lihat 10.5).
3. Satukan `templates/index.js` dengan field `scope: ['syarah' | 'translation']`.
4. Buat `MarkdownStudio` dengan `preset`; pindahkan `MdxStudioEditor` dan `FullTranslationStudioEditor` menjadi pembungkus tipis yang meneruskan preset (**API publik lama dipertahankan** agar halaman induk tidak berubah).
5. Ekstrak `MarkdownRenderer` dari `FullTranslation` (bukan dari komponen preview MDX). Pindahkan `markdownComponents` ke `renderer/components.jsx`, gabungkan dengan logika blockquote Arab dari editor MDX (versi yang sudah diperbaiki), lalu jadikan `FullTranslation` pembungkus tipis (`variant="card"`). Karena `FullTranslation` tidak punya logika khusus selain gaya dan tidak ada parser Faedah, ekstraksi ini aman. Kedua editor memakai `variant="embedded"`. Setelah ini, sisa `customMarkdownComponents` dihapus.
6. Pindahkan pemilih `chapterType` ke komponen induk (4.3), dengan konfirmasi.

**Kriteria selesai:** kode duplikat toolbar/upload/export hilang; kedua editor tampil dengan gaya seragam; preview editor identik dengan tampilan pembaca pada 5 bab contoh; semua halaman induk berjalan tanpa perubahan props (atau perubahan minimal yang terdokumentasi).

### Fase 2 — UX inti (≈ 4–5 hari)

- [ ] Undo/redo native (10.4) + tombol Undo/Redo.
- [ ] Shortcut keyboard + tooltip shortcut.
- [ ] Perintah awalan baris dengan toggle dan dukungan multi-baris.
- [ ] Lanjutkan daftar dengan Enter, Tab/Shift+Tab.
- [ ] Autosave draft + indikator status + `beforeunload` (10.6).
- [ ] Tab Tulis/Pratinjau untuk mobile; simpan pilihan mode.
- [ ] Sinkron scroll; tinggi panel konsisten; mode layar penuh.
- [ ] `useDeferredValue` untuk preview + `React.memo` pada `MarkdownRenderer` (B17); uji pada dokumen 20.000 kata.
- [ ] Slider ukuran teks di preview yang mengisi `--full-translation-size`, plus opsi "ikuti pengaturan pembaca" (B14).
- [ ] Aksesibilitas: `aria-label`, `aria-pressed`, dropdown templat dengan `role="menu"` + Escape + klik luar, input file yang bisa difokus, label textarea.
- [ ] Dialog konfirmasi terpadu menggantikan `window.confirm`.
- [ ] Opsi templat "sisipkan di kursor".

**Kriteria selesai:** Ctrl+Z membatalkan satu tindakan toolbar; draft bertahan setelah tab ditutup paksa; seluruh toolbar bisa dioperasikan dengan keyboard; Lighthouse Accessibility ≥ 95 pada halaman editor; mengetik di dokumen panjang tidak terasa tertunda.

### Fase 3 — Fitur domain (≈ 5–7 hari)

- [ ] Plugin callout (6.1) dengan jenis NOTE/TIP/FAIDAH/DALIL/KHILAF/TANBIH + kompatibilitas sintaks lama.
- [ ] `rehypeArabic` (Arab inline) + font Arab di textarea + kontrol ukuran/harakat di preview.
- [ ] Palet honorifik.
- [ ] "Rapikan teks Arab" dengan pratinjau diff.
- [ ] Catatan kaki + tombol sisip. Label berbahasa Indonesia lewat `remarkRehypeOptions` (`footnoteLabel`, `footnoteBackLabel`; verifikasi dukungan di versi `react-markdown` Anda).
- [ ] Override sisa elemen GFM: `img`, `del`, checkbox daftar tugas, `scope="col"` pada `th`.
- [ ] Outline/TOC + `rehype-slug`.
- [ ] Cari & ganti (abaikan harakat sebagai opsi).
- [ ] Sisip ayat Al-Qur'an dari sumber terverifikasi dan form hadits.
- [ ] Lint ringan di status bar.

**Kriteria selesai:** semua templat memakai sintaks callout baru dan dirender sebagai kotak berwarna; teks Arab inline memakai font Arab; "Rapikan teks Arab" tidak mengubah huruf dasar tanpa konfirmasi (diuji dengan 10 sampel paste dari sumber nyata); ayat yang disisip identik dengan sumber.

### Fase 4 — Opsional / jangka panjang (≈ 1–2+ minggu, putuskan setelah Fase 3)

- [ ] Evaluasi dan migrasi ke CodeMirror 6 (command murni dari Fase 1 dipindahkan).
- [ ] Putuskan jalur MDX (6.5): rename atau MDX sungguhan.
- [ ] Riwayat versi + diff + pemulihan.
- [ ] Ekspor HTML/PDF/docx dan impor docx.
- [ ] Bantuan AI (ringkas, konsistensi istilah) dengan mode saran saja.
- [ ] Komentar/anotasi dan alur review.

---

## 8. Risiko, Pengujian & Ukuran Keberhasilan

### Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Refactor Fase 1 merusak halaman induk | Pertahankan nama komponen dan props lama sebagai pembungkus; rilis di balik *feature flag*; uji visual (screenshot) pada bab contoh |
| Perubahan sintaks callout merusak konten lama | Parser membaca sintaks lama **dan** baru; sediakan skrip migrasi opsional; jangan ubah data tersimpan otomatis |
| Normalisasi Arab mengubah teks kitab | Selalu tampilkan diff dan butuh konfirmasi; jangan jalankan otomatis saat simpan |
| `execCommand` ditandai deprecated | Sediakan *fallback* `setRangeText` + event `input`; rencana pindah ke CodeMirror di Fase 4 |
| MDX sungguhan membuka celah eksekusi kode | Whitelist komponen, kompilasi di server/sandbox, tidak ada `rehype-raw` tanpa `rehype-sanitize` |
| Perbedaan versi `react-markdown` (v8 vs v9) | Verifikasi versi di awal Fase 0; tulis komponen yang bekerja di keduanya |
| Preview dan pembaca kembali menyimpang | Satu `MarkdownRenderer` untuk keduanya + uji snapshot |
| Mengubah `FullTranslation` memengaruhi **semua pembaca**, bukan hanya penulis | Pertahankan API publik (`text`, `isVisible`) dan default `variant="card"`; snapshot sebelum/sesudah; rilis di balik *feature flag* atau bertahap; perubahan Arab (B12) hanya memengaruhi teks yang memang berisi Arab |
| Tailwind v4 vs v3 membuat kelas (`ps-*`, `border-s-*`, `shadow-*`) berperilaku berbeda | Konfirmasi versi di awal Fase 0 dan tulis kelas sesuai versi tersebut |

### Pengujian

- **Unit:** semua *command* murni (`wrap`, `prefixLines`, `toggle`, `slugify`, `stripMarkdown`, `hasArabic`, normalisasi Arab). Sertakan kasus: seleksi kosong, multi-baris, awal/akhir dokumen, teks Arab bercampur Latin.
- **Komponen:** toolbar merender perintah dari konfigurasi; dropdown dapat dioperasikan keyboard; konfirmasi menimpa isi.
- **Visual/snapshot:** 5–10 dokumen contoh (biografi, syarah, tabel, daftar bersarang, Arab inline, callout) pada tema terang/gelap, lebar ponsel/desktop, dan tiga nilai `--full-translation-size` (terkecil, default, terbesar).
- **Manual:** Chrome, Safari iOS, Firefox; keyboard Arab; paste dari Maktabah Syamilah dan PDF; dokumen 20.000+ kata.

### Ukuran keberhasilan

- Jumlah baris duplikat antara dua editor turun signifikan (target: >60% kode toolbar/IO/statistik dipakai bersama).
- Nol bug B1–B10 pada regresi.
- Preview identik dengan halaman pembaca pada seluruh dokumen contoh.
- Waktu dari ketukan sampai preview terbarui < 200 ms pada dokumen 20.000 kata.
- Kehilangan data karena menutup tab/menimpa tidak terjadi lagi (autosave + konfirmasi).
- Skor aksesibilitas ≥ 95 dan toolbar bisa dipakai penuh dengan keyboard.

---

## 9. Hal yang Perlu Dikonfirmasi

| # | Pertanyaan | Status | Catatan |
|---|---|---|---|
| 1 | Versi `react-markdown`, `remark-gfm`, `unified` | ⏳ Belum | Kedua renderer memakai prop `inline` pada `code`, pola untuk versi ≤ v8. Di v9 prop ini tidak ada (B2 aktif). Jalankan `npm ls react-markdown remark-gfm unified`. |
| 2 | Isi `FullTranslation` | ✅ Terjawab | `ReactMarkdown` + `remark-gfm` + ±20 override. Tanpa parser Faedah, tanpa Arab, tanpa plugin (bagian 2.1). |
| 3 | Nasib isi Markdown saat `chapterType === 'json'` (disimpan, disembunyikan, atau dibuang?) | ⏳ Belum | Menentukan bobot risiko B10. |
| 4 | Apakah `.mdx` benar-benar berisi JSX/komponen? | ⏳ Belum | Kedua renderer **tidak** merender JSX. Menentukan jalur A atau B di 6.5. |
| 5 | Pengguna editor: penulis teknis atau non-teknis? | ⏳ Belum | Menentukan apakah WYSIWYG layak dipertimbangkan. |
| 6 | Perangkat utama penulisan: desktop atau ponsel? | ⏳ Belum | Menentukan prioritas 5.2 dan Fase 2. |
| 7 | Konfigurasi Tailwind: typography, animasi, `font-arabic` | 🔶 Sebagian | `prose`, `animate-in`, `fade-in` dipakai di `FullTranslation` (produksi), jadi kemungkinan besar terpasang. Definisi `font-arabic` belum terlihat. |
| 8 | Backend penyimpanan dan versi bab | ⏳ Belum | Menentukan kelayakan riwayat versi (6.7). |
| 9 | **Baru:** komponen apa yang merender bab bertipe `mdx` di sisi pembaca? `FullTranslation` atau komponen lain? | ⏳ Belum | Menentukan apakah preview MDX sudah menyimpang dari pembaca, dan apakah ada renderer ketiga yang harus disatukan. |
| 10 | **Baru:** di mana `--full-translation-size` diatur (kontrol ukuran font pembaca?) dan berapa rentang nilainya? | ⏳ Belum | Dibutuhkan untuk B14 dan slider di preview. |
| 11 | **Baru:** versi Tailwind. | 🔶 Indikasi v4 | Kelas `shadow-xs`, `shadow-2xs`, `outline-hidden` adalah nama v4. Menentukan penulisan kelas logis dan cara memuat plugin. |

**File berikutnya yang paling berguna:** halaman induk yang memanggil kedua editor, komponen pembaca yang merender bab `mdx` (pertanyaan #9), dan file CSS/konfigurasi Tailwind (tempat `--full-translation-size` dan `font-arabic` didefinisikan). Dengan itu Fase 1 bisa dipecah menjadi tugas per berkas.

---

## 10. Lampiran: Contoh Kode

> Contoh bersifat ilustratif dan belum diuji di proyek Anda. Sesuaikan dengan versi pustaka dan konvensi kode yang dipakai.

### 10.1 Perbaikan placeholder (B1)

```jsx
<textarea
  placeholder={`Tuliskan materi naskah Markdown / Syarah bab di sini...

Contoh:
# Judul Bab
> قَالَ الشَّيْخُ رَحِمَهُ اللهُ

Penjelasan hukum fiqih...`}
/>
```

### 10.2 Penanganan `code` inline vs blok (B2)

```jsx
// Bekerja di react-markdown v8 dan v9
code: ({ node, className, children, ...props }) => {
  const text = String(children);
  const isBlock = /language-/.test(className || '') || text.includes('\n');
  return isBlock ? (
    <code className="block p-3 rounded-xl bg-muted font-mono text-xs overflow-x-auto my-2" {...props}>
      {children}
    </code>
  ) : (
    <code className="px-1.5 py-0.5 rounded-md bg-muted font-mono text-[11px] text-primary font-semibold" {...props}>
      {children}
    </code>
  );
},
```

### 10.3 Deteksi Arab yang kokoh (B4, B5)

```js
// utils/arabic.js
export const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

export const arabicRatio = (text = '') => {
  const letters = text.replace(/[\s\d\p{P}\p{S}]/gu, '');
  if (!letters) return 0;
  return (letters.match(ARABIC_RE) || []).length / letters.length;
};

// Ambil teks dari node hast, bukan dari children React
export const nodeText = (n) =>
  n.type === 'text' ? n.value : (n.children ?? []).map(nodeText).join('');
```

```jsx
// renderer/components.jsx
blockquote: ({ node, children, ...props }) => {
  const isArabic = arabicRatio(nodeText(node)) > 0.5;   // dominan Arab → RTL
  return (
    <blockquote dir={isArabic ? 'rtl' : 'auto'} className={...} {...props}>
      {children}
    </blockquote>
  );
},
// Elemen lain: cukup tambahkan dir="auto"
p:  ({ node, ...props }) => <p  dir="auto" className="..." {...props} />,
li: ({ node, ...props }) => <li dir="auto" className="..." {...props} />,
td: ({ node, ...props }) => <td dir="auto" className="..." {...props} />,
```

### 10.4 Sisip teks tanpa merusak Undo (B9)

```js
// hooks/useTextCommands.js
export function replaceRange(ta, start, end, text, selectInner) {
  ta.focus();
  ta.setSelectionRange(start, end);

  // execCommand mempertahankan tumpukan undo native & memicu event 'input'
  const ok = document.execCommand?.('insertText', false, text);
  if (!ok) {
    ta.setRangeText(text, start, end, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true })); // memicu onChange React
  }
  if (selectInner) {
    ta.setSelectionRange(start + selectInner.offset, start + selectInner.offset + selectInner.length);
  }
}

export function wrapSelection(ta, before, after = '', placeholder = '') {
  const { selectionStart: s, selectionEnd: e, value } = ta;
  const selected = value.slice(s, e) || placeholder;
  replaceRange(ta, s, e, before + selected + after, {
    offset: before.length,
    length: selected.length,
  });
}

// Awalan baris dengan toggle, mendukung multi-baris
export function toggleLinePrefix(ta, prefix) {
  const { selectionStart: s, selectionEnd: e, value } = ta;
  const lineStart = value.lastIndexOf('\n', s - 1) + 1;
  const lineEndIdx = value.indexOf('\n', e);
  const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
  const lines = value.slice(lineStart, lineEnd).split('\n');
  const allHave = lines.every((l) => l.startsWith(prefix));
  const next = lines
    .map((l) => (allHave ? l.slice(prefix.length) : prefix + l))
    .join('\n');
  replaceRange(ta, lineStart, lineEnd, next);
}
```

> `execCommand` berstatus *deprecated* tetapi masih konsisten bekerja untuk `<textarea>` di semua browser utama. Fallback `setRangeText` sudah disediakan. Masalah ini hilang bila nanti pindah ke CodeMirror 6.

### 10.5 Toolbar berbasis konfigurasi

```js
// toolbar/commands.js
import { Bold, Italic, Heading2, List, Quote, Table, Minus } from 'lucide-react';
import { wrapSelection, toggleLinePrefix } from '../hooks/useTextCommands';

export const COMMANDS = {
  bold:   { icon: Bold,     label: 'Tebal',     shortcut: 'Mod+B',
            run: (ta) => wrapSelection(ta, '**', '**', 'teks tebal') },
  italic: { icon: Italic,   label: 'Miring',    shortcut: 'Mod+I',
            run: (ta) => wrapSelection(ta, '*', '*', 'teks miring') },
  h2:     { icon: Heading2, label: 'Judul 2',   shortcut: 'Mod+Alt+2',
            run: (ta) => toggleLinePrefix(ta, '## ') },
  ul:     { icon: List,     label: 'Daftar',    shortcut: 'Mod+Shift+8',
            run: (ta) => toggleLinePrefix(ta, '- ') },
  quote:  { icon: Quote,    label: 'Kutipan',   run: (ta) => toggleLinePrefix(ta, '> ') },
  hr:     { icon: Minus,    label: 'Pemisah',   run: (ta) => wrapSelection(ta, '\n---\n') },
  // ...arabicQuote, faidah, dalil, table, dst.
};

// presets/translationPreset.js
export const translationToolbar = [
  'bold', 'italic', 'strike', '|', 'h2', 'h3', '|', 'ul', 'ol', 'faidah', '|', 'table', 'hr',
];
// presets/syarahPreset.js
export const syarahToolbar = [
  'h1', 'h2', 'h3', '|', 'bold', 'italic', '|', 'arabicQuote', 'faidah', 'dalil', 'table', 'ul', 'ol', 'hr',
];
```

```jsx
// toolbar/MarkdownToolbar.jsx (garis besar)
export function MarkdownToolbar({ items, textareaRef, activeIds = [] }) {
  return (
    <div role="toolbar" aria-label="Pemformatan Markdown" className="flex flex-wrap items-center gap-1 ...">
      {items.map((id, i) => {
        if (id === '|') return <div key={i} role="separator" className="w-px h-4 bg-border mx-1" />;
        const c = COMMANDS[id];
        const Icon = c.icon;
        return (
          <button
            key={id}
            type="button"
            aria-label={c.label}
            aria-pressed={activeIds.includes(id)}
            title={c.shortcut ? `${c.label} (${c.shortcut})` : c.label}
            onClick={() => c.run(textareaRef.current)}
            className="p-1.5 rounded-lg ... focus-visible:ring-2"
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}
    </div>
  );
}
```

### 10.6 Autosave draft dan deteksi perubahan

```js
// hooks/useDraftAutosave.js
import { useEffect, useRef, useState } from 'react';

export function useDraftAutosave(key, value, { delay = 800 } = {}) {
  const [savedAt, setSavedAt] = useState(null);
  const lastSaved = useRef(value);          // nilai terakhir yang dianggap "tersimpan" di server
  const dirty = value !== lastSaved.current;

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(`draft:${key}`, JSON.stringify({ value, at: Date.now() }));
        setSavedAt(Date.now());
      } catch { /* kuota penuh / mode privat: abaikan */ }
    }, delay);
    return () => clearTimeout(t);
  }, [key, value, dirty, delay]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const readDraft = () => {
    try { return JSON.parse(localStorage.getItem(`draft:${key}`) || 'null'); } catch { return null; }
  };
  const markSaved = (v) => { lastSaved.current = v; localStorage.removeItem(`draft:${key}`); };

  return { dirty, savedAt, readDraft, markSaved };
}
```

### 10.7 Slugify Unicode, statistik, dan I/O file

```js
// utils/text.js
export const slugify = (s = '') =>
  s.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'naskah';

export const stripMarkdown = (md = '') =>
  md
    .replace(/^---[\s\S]*?---\n/, '')        // frontmatter
    .replace(/```[\s\S]*?```/g, ' ')         // blok kode
    .replace(/[#>*_~`|\-]{1,}/g, ' ')        // token sintaks
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')      // tautan → teks
    .replace(/\s+/g, ' ')
    .trim();

export const readStats = (md) => {
  const words = stripMarkdown(md).split(' ').filter(Boolean).length;
  return { words, chars: md.length, readTime: Math.max(1, Math.ceil(words / 180)) };
};
```

```js
// hooks/useFileIO.js (garis besar)
export function useFileIO({ value, onChange, filename, confirm }) {
  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';                                  // B8: izinkan memilih file yang sama lagi
    if (!file) return;
    if (value && !(await confirm('Isi saat ini akan diganti. Lanjutkan?'))) return;
    const text = (await file.text()).replace(/^\uFEFF/, ''); // buang BOM
    onChange(text);
  };

  const exportFile = () => {
    const blob = new Blob([value], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `${slugify(filename)}.md` });
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  return { importFile, exportFile };
}
```

### 10.8 Preview ditunda agar mengetik tetap lancar

```jsx
import { useDeferredValue } from 'react';

function PreviewPane({ value }) {
  const deferred = useDeferredValue(value);   // React menunda render berat saat user mengetik
  return <MarkdownRenderer>{deferred}</MarkdownRenderer>;
}
```

### 10.9 Antarmuka komponen cangkang (usulan)

```jsx
<MarkdownStudio
  preset="syarah"            // 'syarah' | 'translation'
  value={value}
  onChange={setValue}
  draftKey={`chapter:${chapterId}`}
  filename={chapterTitle}
  onSave={handleSave}        // opsional; menandai draft sebagai tersimpan
  readOnly={false}
/>

// Pembungkus kompatibel dengan API lama:
export const MdxStudioEditor = (props) => <MarkdownStudio preset="syarah" {...props} />;
export const FullTranslationStudioEditor = (props) => <MarkdownStudio preset="translation" {...props} />;
```

### 10.10 Renderer bersama (evolusi `FullTranslation`)

Garis besar: `FullTranslation` menjadi pembungkus tipis. API lama (`text`, `isVisible`) tetap berlaku.

```jsx
// renderer/components.jsx
import { cn } from '@/lib/utils';                    // clsx + tailwind-merge (umum di proyek shadcn)
import { arabicRatio, nodeText } from '../utils/arabic';

const SIZE = 'var(--full-translation-size, 1.05rem)';

export const markdownComponents = {
  // B11: className dari remark/rehype DIGABUNG, bukan menimpa
  h2: ({ node, className, ...props }) => (
    <h2 dir="auto" className={cn('mt-5 mb-2.5 font-sans font-bold tracking-tight text-foreground', className)}
        style={{ fontSize: `calc(${SIZE} * 1.32)`, lineHeight: 1.4 }} {...props} />
  ),
  p: ({ node, className, ...props }) => (
    <p dir="auto" className={cn('mb-4 font-sans text-foreground/90', className)}
       style={{ fontSize: SIZE, lineHeight: 1.85 }} {...props} />
  ),
  ul: ({ node, className, ...props }) => (
    <ul dir="auto" className={cn('mb-4 list-disc space-y-2 ps-6 font-sans text-foreground/90', className)}
        style={{ fontSize: SIZE, lineHeight: 1.75 }} {...props} />
  ),
  td: ({ node, className, ...props }) => (
    <td dir="auto" className={cn('p-3.5 align-top text-foreground/90', className)} {...props} />
  ),
  th: ({ node, className, ...props }) => (
    <th scope="col" dir="auto" className={cn('border-b border-border p-3.5 font-bold text-foreground', className)} {...props} />
  ),

  // B12: Arab tidak miring, arah mengikuti isi, garis memakai properti logis
  blockquote: ({ node, className, children, ...props }) => {
    const arabic = arabicRatio(nodeText(node)) > 0.5;
    return (
      <blockquote
        dir={arabic ? 'rtl' : 'auto'}
        className={cn(
          'my-4 rounded-xl border-s-4 border-primary bg-primary/[0.04] p-4 dark:bg-primary/[0.08]',
          arabic ? 'font-arabic font-bold not-italic text-primary' : 'font-sans italic text-foreground/80',
          className,
        )}
        style={{ fontSize: arabic ? `calc(${SIZE} * 1.25)` : SIZE, lineHeight: arabic ? 2.1 : 1.75 }}
        {...props}
      >
        {children}
      </blockquote>
    );
  },

  // B2 + B11 + B16: blok vs inline tanpa prop `inline`; `pre` netral; tautan aman
  code: ({ node, className, children, ...props }) => {
    const isBlock = /language-/.test(className || '') || String(children).includes('\n');
    return isBlock ? (
      <code className={cn('block overflow-x-auto rounded-xl border border-border/60 bg-muted/60 p-3 font-mono text-sm', className)} {...props}>
        {children}
      </code>
    ) : (
      <code className={cn('rounded-md border border-border/50 bg-muted px-1.5 py-0.5 font-mono text-sm text-primary', className)} {...props}>
        {children}
      </code>
    );
  },
  pre: ({ node, ...props }) => <pre className="my-3 bg-transparent p-0" {...props} />,
  a: ({ node, href, ...props }) => {
    const external = /^https?:\/\//.test(href || '');
    return (
      <a href={href} className="text-primary underline underline-offset-2"
         {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props} />
    );
  },
  // ...h1, h3, ol, li, strong, em, table, thead, tbody, tr, hr: pola yang sama
};
```

> Pada heading `sr-only` catatan kaki, `cn()` menggabungkan `sr-only` dengan kelas heading. Karena `sr-only` memakai `position: absolute` + clip, heading tetap tersembunyi secara visual, jadi B11 teratasi untuk kasus itu.

```jsx
// renderer/MarkdownRenderer.jsx
import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { markdownComponents } from './components';
import remarkCallouts from './plugins/remarkCallouts';   // 10.12
import rehypeArabic from './plugins/rehypeArabic';       // 10.11

export const MarkdownRenderer = memo(function MarkdownRenderer({ children }) {   // B17
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkCallouts]}
      rehypePlugins={[rehypeArabic]}
      // v9: label catatan kaki berbahasa Indonesia (verifikasi di versi Anda)
      remarkRehypeOptions={{ footnoteLabel: 'Catatan Kaki', footnoteBackLabel: 'Kembali ke teks' }}
      components={markdownComponents}
    >
      {children}
    </ReactMarkdown>
  );
});
```

```jsx
// FullTranslation.jsx (pembungkus tipis, kompatibel dengan pemanggil lama)
const FullTranslation = ({ text, isVisible = true, variant = 'card' }) => {
  if (!isVisible || !text) return null;

  // Wrapper `prose` dipertahankan atau dihapus sesuai hasil verifikasi B15
  const body = (
    <div className="prose prose-neutral max-w-none dark:prose-invert">
      <MarkdownRenderer>{text}</MarkdownRenderer>
    </div>
  );

  if (variant === 'embedded') return body;               // B13: dipakai di panel editor

  return (                                                // perilaku lama, tidak berubah
    <div className="my-4 mx-auto w-full max-w-4xl animate-in fade-in duration-300">
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-card p-6 shadow-xs sm:p-8">
        {body}
      </div>
    </div>
  );
};
```

```jsx
// Di editor: preview dengan kontrol ukuran font (B14)
const [fontScale, setFontScale] = useState(1.05);   // rem
const deferred = useDeferredValue(value);

<div style={{ '--full-translation-size': `${fontScale}rem` }}>
  <FullTranslation text={deferred} variant="embedded" />
</div>
```

### 10.11 Plugin `rehypeArabic` (Arab inline)

Sketsa, belum diuji. Membungkus rentang Arab di teks Latin dengan `<span lang="ar" dir="rtl" class="font-arabic">`. Memerlukan `unist-util-visit`.

```js
// renderer/plugins/rehypeArabic.js
import { visit, SKIP } from 'unist-util-visit';

const AR = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const RUN = new RegExp(`[${AR}][${AR}\\u200C\\u200D\\s]*`, 'g');   // satu rentang Arab (boleh berspasi)

export default function rehypeArabic() {
  return (tree) => {
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index == null) return;
      if (parent.type === 'element' && ['code', 'pre'].includes(parent.tagName)) return;
      if (parent.type === 'element' && parent.properties?.lang === 'ar') return;   // idempoten

      const parts = [];
      let last = 0;
      let m;
      RUN.lastIndex = 0;
      while ((m = RUN.exec(node.value))) {
        const run = m[0].replace(/\s+$/, '');             // spasi penutup tetap di luar span
        if (m.index > last) parts.push({ type: 'text', value: node.value.slice(last, m.index) });
        parts.push({
          type: 'element', tagName: 'span',
          properties: { lang: 'ar', dir: 'rtl', className: ['font-arabic'] },
          children: [{ type: 'text', value: run }],
        });
        last = m.index + run.length;
        RUN.lastIndex = last;
      }
      if (!parts.length) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });

      parent.children.splice(index, 1, ...parts);
      return [SKIP, index + parts.length];
    });
  };
}
```

Uji minimal: kalimat Latin + satu frasa Arab + tanda baca, dua frasa Arab dipisah kata Latin, teks Arab di dalam `code`, teks yang seluruhnya Arab, dan teks tanpa Arab (tidak berubah).

### 10.12 Plugin `remarkCallouts` (sketsa)

```js
// renderer/plugins/remarkCallouts.js
import { visit } from 'unist-util-visit';

const TYPES = new Set(['note', 'tip', 'faidah', 'dalil', 'khilaf', 'tanbih']);

export default function remarkCallouts() {
  return (tree) => {
    visit(tree, 'blockquote', (node) => {
      const p = node.children?.[0];
      const t = p?.type === 'paragraph' ? p.children?.[0] : null;
      if (t?.type !== 'text') return;

      // Sintaks baru:  > [!FAIDAH]
      const m = t.value.match(/^\[!(\w+)\]\s*\n?/);
      let type = m && TYPES.has(m[1].toLowerCase()) ? m[1].toLowerCase() : null;
      if (type) t.value = t.value.slice(m[0].length);       // buang penanda

      // Sintaks lama (kompatibilitas): > 💡 **Faidah:** / > 📌 **Catatan:**
      if (!type && /^(💡|📌)\s*$/.test(t.value.trim())) {
        const strong = p.children[1];
        const label = strong?.type === 'strong' ? strong.children?.[0]?.value?.toLowerCase() : '';
        if (/faidah|faedah/.test(label)) type = 'faidah';
        else if (/catatan/.test(label)) type = 'note';
        else if (/dalil/.test(label)) type = 'dalil';
      }
      if (!type) return;

      node.data = {
        ...node.data,
        hName: 'div',
        hProperties: { className: ['callout', `callout-${type}`], 'data-callout': type },
      };
    });
  };
}
```

```jsx
// components.jsx: render kotak callout (ikon + judul + isi) untuk div bertanda
div: ({ node, className, children, ...props }) =>
  props['data-callout']
    ? <Callout type={props['data-callout']}>{children}</Callout>
    : <div className={className} {...props}>{children}</div>,
```

> Sketsa ini mengandalkan perilaku `remark-rehype` pada `data.hName`/`hProperties`. Untuk heuristik sintaks lama, kasus emoji yang digabung langsung dengan teks tebal pada node teks yang sama perlu diuji dengan contoh nyata dari konten Anda.

---

*Dokumen ini berdasarkan pembacaan tiga file (`MdxStudioEditor.jsx`, `FullTranslationStudioEditor.jsx`, `FullTranslation.jsx`). Untuk rencana yang lebih presisi, kirimkan halaman induk, komponen pembaca bab `mdx`, dan konfigurasi Tailwind/CSS (lihat bagian 9).*