# Panduan Singkat Penggunaan MDX di Sorogan Kitab

Aplikasi Sorogan Kitab mendukung format file `.mdx` (Markdown + JSX) untuk memberikan fleksibilitas tambahan dalam menyusun konten interaktif, dokumentasi, dan halaman penjelasan (syarah).

## 1. Jenis Penggunaan MDX

Ada dua cara utama file `.mdx` digunakan dalam aplikasi ini:

### A. Sebagai Bab Mandiri (Standalone)
Bab ini berdiri sendiri tanpa teks Arab pendamping (JSON). Sangat cocok digunakan untuk halaman seperti Kata Pengantar, Panduan, Profil Penulis, atau Bab Penutup.
*   **Cara Pakai:** Buat file `.mdx` di dalam folder `src/data/` atau di dalam subfoldernya (contoh: `src/data/0-mukadimah/0-mukadimah.mdx`).
*   **Syarat:** Jangan membuat file `.json` dengan nama dasar yang sama di folder tersebut.

### B. Sebagai Penjelasan Tambahan (Syarah)
File MDX bertindak sebagai penjelasan tambahan yang akan dilipat (*collapsible accordion*) di bagian bawah halaman sebuah bab kitab.
*   **Cara Pakai:** Buat file `.json` dan file `.mdx` **dengan nama dasar (basename) yang persis sama** di folder yang sama.
*   **Contoh Pasangan:** Apabila Anda memiliki bab `src/data/1-bab-wudhu.json`, maka buatlah file penjelasannya dengan nama `src/data/1-bab-wudhu.mdx`. Aplikasi akan secara otomatis mendeteksi dan menggabungkannya.

## 2. Pengaturan Judul di Daftar Isi (YAML Frontmatter)

Sangat penting untuk mengontrol bagaimana judul bab MDX Anda muncul di **Daftar Isi**. Untuk itu, selalu letakkan blok *Frontmatter* (metadata) di baris pertama pada file `.mdx` Anda, yang diapit dengan `---`:

```mdx
---
title: "Panduan MDX Interaktif"
titleArabic: "دليل إم دي إكس التفاعلي"
---

# Judul atau Konten Anda dimulai dari sini...
Menulis markdown standar seperti biasa.
```

Tanpa frontmatter ini, aplikasi akan membaca secara *fallback* menggunakan nama dari file tersebut (misalnya "0 mukadimah").

---

# Panduan Pembuatan Diagram Mermaid

Aplikasi Sorogan Kitab telah mendukungan parser **Mermaid.js**. Ini memungkinkan Anda membangun diagram alur (flowchart), grafik sekuensial, dan struktur pemetaan cukup dari kode teks saja di dalam file MDX. Keunggulan utamanya: Diagram Mermaid di aplikasi ini akan otomatis merespons ganti tema Terang (Light) maupun Gelap (Dark).

## Sintaks Penulisan Diagram Mermaid

Tuliskan sebuah diagram (*Flowchart*) di file `.mdx` Anda cukup dengan membungkusnya dengan blok kode markdown dan menentukan modifikasi bahasa sebagai `mermaid` (menggunakan 3 backtick / kutip balik):

````markdown
```mermaid
graph TD;
    A[Mulai Menghafal] --> B(Setor Hafalan);
    B --> C{Lancar?};
    C -- Ya --> D[Lanjut Bab Berikutnya];
    C -- Tidak --> E[Ulangi Muroja'ah];
```
````

### Penjelasan Simbol Dasar Flowchart:
*   `graph TD;`: Menentukan arah diagram mengalir dari Atas ke Bawah (*Top-Down*). Alternatif lainnya adalah `LR` untuk arah Kiri ke Kanan (*Left-Right*).
*   `A[...]`: Menghasilkan kotak berbentuk **persegi** tajam (Bagus untuk pernyataan status).
*   `B(...)`: Menghasilkan kotak bersudut **bulat memanjang** (Bagus untuk langkah/proses operasional).
*   `C{...}`: Menghasilkan **belah ketupat** (Biasa digunakan untuk opsi/logika bercabang).
*   `-->`: Panah yang kuat antar node.
*   `-- Ya -->`: Mengukir label **teks "Ya"** melayang tepat di atas garis panah.

### Contoh Diagram Kiri-Kanan (Left-Right)

````markdown
```mermaid
graph LR;
    User((Pengguna)) --> |Mengklik| App[Sistem Sorogan];
    App --> Render((MDX Renderer));
    Render --> Output>Visual SVG Mermaid];
```
````

### Elemen MDX Interaktif (Opsional)
Sebagai panduan tambahan, di `.mdx` Anda, Anda tetap bisa meng-impor dan menyisipkan komponen JSX React untuk kebutuhan kustom yang tidak dapat dipenuhi markdown standar, contohnya tombol konfirmasi:

```mdx
import { TombolKustom } from '../../komponen/Tombol';

Bagian ini membahas struktur fiqih lanjutan. Konfirmasi pemahaman:
<TombolKustom label="Saya Faham" />
```

Semoga berhasil!
