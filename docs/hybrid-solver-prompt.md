# Q:
kenapa pada kata عَلَى {ج:br}أُمُورِ dan عَلَى سَيِّدِنَا
pegon dimulai tepat di sisi kanan teks arab setelah tanda || tapi terlihat sedikit menjorok ke kiri pada kata وَ {د:br}صَلَّى dan وَ {د:br}سَلَّمَ?
Analisis dan jelaskan

# A:
Perbedaan visual tersebut terjadi karena adanya **mekanisme penyerapan jarak (Hybrid Solver)** yang membedakan antara **kata yang lebar** (`عَلَى`) dan **kata/huruf yang sangat sempit** (`وَ`).

Berikut adalah analisis matematis dan penyebab teknisnya:

---

### 1. Mengapa pada `عَلَى أُمُورِ` dan `عَلَى سَيِّدِنَا` pegon tepat di kanan?

1. **Lebar Fisik Kata `عَلَى` Cukup Lebar:**
   - Kata `عَلَى` terdiri dari 3 huruf (`ع`, `ل`, `ى`) dengan lebar fisik sekitar **$36\text{px} - 40\text{px}$**.
2. **Kebutuhan Jarak Garis Miring ($P$):**
   - Jarak paralel aman antar-baris pegon miring $-35^\circ$ adalah $P = h / \sin(35^\circ) \approx \mathbf{31.5\text{px} - 32\text{px}}$.
3. **Defisit Jarak = 0:**
   - Karena lebar `عَلَى` ($38\text{px}$) + spasi alami ($6\text{px}$) = $44\text{px}$, nilainya **sudah melebihi** pitch minimal yang dibutuhkan ($32\text{px}$).
   - Rumus defisit: $\text{required} - \text{natural} = 32 - 44 = -12\text{px}$ (tidak ada defisit).
4. **Hasilnya:**
   - Nilai **`shift = 0`**.
   - Kepala pegon kata kedua (`أوروسان` dan `جونجوڠان`) **tidak perlu digeser ke kiri sama sekali**, sehingga posisinya langsung jatuh tepat di sisi kanan sub-kata Arab kedua.

---

### 2. Mengapa pada `وَ صَلَّى` dan `وَ سَلَّمَ` pegon menjorok ke kiri?

1. **Huruf `وَ` Sangat Sempit:**
   - Kata pertama hanya satu huruf, yaitu `وَ` (Wawu), dengan lebar fisik hanya sekitar **$12\text{px} - 15\text{px}$**.
2. **Terjadi Benturan Jalur:**
   - Jalur miring pegon pertama (`دان`) membutuhkan ruang $32\text{px}$ sebelum jalur miring kedua (`مراحماني` / `ممبريكان`) boleh dimulai.
   - Posisi alami huruf `ص` pada `صَلَّى` hanya berjarak: $\text{lebar}(وَ) + 6\text{px} \approx \mathbf{19\text{px}}$.
   - Akibatnya, ada kekurangan ruang (defisit) sebesar:
     $$\text{Defisit} = 32\text{px} - 19\text{px} = \mathbf{+13\text{px}}$$
3. **Cara Solver Menyerap Defisit Ini:**
   - Algoritma *Hybrid Solver* memiliki parameter `maxShiftRatio = 0.5` (memprioritaskan agar teks Arab tidak renggang).
   - Seluruh defisit $13\text{px}$ diserap dengan **menggeser titik awal (kepala) pegon `مراحماني` ke arah kiri sejauh $13\text{px}$** (masuk ke bawah badan huruf `ص`).
4. **Hasilnya:**
   - Teks Arab `وَ` dan `صَلَّى` **tetap rapat alami** ($6\text{px}$ seperti tulisan naskah biasa).
   - Terjemahan `دان` dan `مراحماني` **tidak bertabrakan**.
   - Namun efek visual sampingannya: kepala kata `مراحماني` **tampak tidak sejajar di ujung kanan huruf `ص`**, melainkan agak menjorok ke kiri.

---

### Pertimbangan & Pilihan Solusi

Hal ini terkait dengan preferensi visual Anda (sesuai poin keputusan di dokumen perbaikan):

* **Pilihan 1 (Kondisi Sekarang - Prioritas Teks Arab):**
  - Teks Arab `وَ صَلَّى` tetap rapat alami ($6\text{px}$).
  - Kepala pegon kata kedua mengalah masuk sedikit ke kiri hanya jika kata pertamanya sangat pendek seperti `وَ`.
* **Pilihan 2 (Prioritas Kepala Pegon Selalu di Ujung Kanan):**
  - Nilai `shift` dimatikan atau dibatasi minimal (`maxShiftRatio = 0` atau `0.1`).
  - Kepala pegon `مراحماني` akan dipaksa **selalu persis di sisi kanan huruf `ص`**.
  - Konsekuensinya: Defisit $13\text{px}$ akan dipindahkan untuk **merenggangkan teks Arab antara `وَ` dan `صَلَّى`** (spasi Arabnya melebar dari $6\text{px}$ menjadi sekitar $19\text{px}$).

Bagaimana menurut Anda, apakah Anda lebih nyaman dengan **Pilihan 1** (Arab rapat, kepala pegon geser sedikit), atau lebih menyukai **Pilihan 2** (kepala pegon selalu rata kanan di bawah huruf awal, tapi spasi Arab setelah huruf `وَ` sedikit melebar)?