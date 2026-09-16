// Konfigurasi Utama Aplikasi Sorogan
// Berkas ini menyimpan setelan bawaan (default) dasar yang mengatur bagaimana
// muka dan prilaku aplikasi Sorogan Anda sejak kali pertama dibuka.
// 
// Ubahlah nilai-nilai di bawah ini sesuai selera Anda.
// *Catatan: Beberapa perubahan mungkin memerlukan Anda untuk menekan tombol
// "Reset ke Default" di Pengaturan Lanjutan aplikasi agar efeknya menimpa
// setelan lama yang sudah terlanjur tersimpan di komputer/peramban pengguna.

export const appConfig = {
    // ---------------------------------------------------------
    // 1. IDENTITAS APLIKASI
    // ---------------------------------------------------------

    // Nama aplikasi ini akan tampil di bagian atas halaman dan di penjepit peramban (tab title).
    appName: "Sorogan",


    // ---------------------------------------------------------
    // 2. TIPOGRAFI & UKURAN TEKS STANDAR (dalam REM)
    //    (1 rem biasanya sama dengan 16px)
    // ---------------------------------------------------------

    defaultTextSettings: {
        // --- Teks Arab Kitab ---
        arabicSize: 1.35,       // Ukuran standar huruf Arab teks kitab
        lineHeight: 2.5,        // Jarak kerenggangan antar-baris teks Arab
        wordSpacing: 0.25,      // Jarak kerenggangan antar-kata Arab

        // --- Terjemahan Latin (Tooltip/Toast) ---
        tooltipSize: 0.6,       // Ukuran font untuk kotak Terjemahan kata (Tooltip/Toast)

        // --- Makna Gandul (Teks Pegon Miring) ---
        pegonSize: 0.9,          // Ukuran font aksara Pegon miring
        pegonAngle: -35,         // Derajat kemiringan rotasi teks Pegon (misal: -35deg)
        pegonSpacingScale: 0.5,  // Skala dorongan spasi kata ke kiri bila kalimat Pegon panjang (0 = tumpuk, 1 = geser penuh)
        pegonTranslateY: '-0.25rem', // Jarak vertikal Pegon terhadap kata Arab di atasnya
        pegonTranslateX: '-0.65rem', // Jarak horizontal awal Pegon
        pegonMarginBottom: '0.15rem', // Jarak renggangan ruang dari bagian terbawah teks Pegon ke baris Arab selanjutnya
        pegonLineHeight: 1.25,    // Kerapatan antar-baris kalimat Pegon jika teks Pegon cukup panjang dan turun baris (wrap)
        pegonMaxWrapWidth: 70,    // (px) Batas lebar maksimal satu baris Pegon sebelum kalimat dipaksa turun ke baris baru

        // --- Fitur Rumuz Pegon Kurung Siku [...] & Fallback ---
        pegonBracketBold: true,           // true = Teks rumuz Pegon di dalam kurung [...] dicetak tebal (bold)
        pegonHideBrackets: true,          // true = Tanda kurung siku [...] disembunyikan secara visual di layar
        pegonBracketUseSymbolColor: true, // true = Teks rumuz Pegon di dalam kurung [...] menggunakan warna utama Simbol Logat (var(--text-color-simbol-logat-default))
        pegonFallbackToLatin: true,       // true = Otomatis tampilkan terjemahan Latin jika teks Pegon pada kata tertentu belum diisi

        // --- Simbol Logat Mikro dalam Makna Pegon {...} ---
        pegonSymbolScale: 0.65,           // Skala ukuran simbol logat di dalam teks Pegon (misal: {م:top-right})
        pegonSymbolUseColor: true,        // true = Menggunakan warna utama simbol logat (teal)
        pegonSymbolBold: true,            // true = Simbol logat mikro dicetak tebal

        // --- Simbol Logat (Rumuz Nahwu) ---
        simbolLogatOffsetY: '1.3em',       // Jarak vertikal simbol logat ke kata Arab (di atas / di bawah)
        simbolLogatOffsetX: '-0.5em',         // Jarak horizontal simbol logat dari tepi kata (kiri / kanan)
        simbolLogatSizeScale: 0.6,        // Skala ukuran simbol logat proporsional terhadap ukuran teks Arab (55%)

        // --- Sistem Penomoran Angka Arab-India (٠-٩) Tradisi Pesantren ---
        arabicTextUseArabicNumerals: true,  // true = Mengubah angka Latin (0-9) pada teks Arab materi & judul menjadi angka Arab-India (٠-٩)
        pegonUseArabicNumerals: true,       // true = Mengubah angka Latin (0-9) pada teks Pegon menjadi angka Arab-India (٠-٩) khas tradisi pesantren
        simbolLogatUseArabicNumerals: true, // true = Mengubah angka Latin (0-9) pada simbol logat menjadi angka Arab-India (٠-٩)

        // --- Panel Penjelasan (I'rab & Kamus) ---
        irabSize: 1.35,           // Ukuran teks pop-up layar penuh (I'rab/Tarkib)
        accordionTitleSize: '16px',      // Ukuran teks judul "Penjelasan Tambahan" pada fitur lipatan
        accordionContentSize: '12px',    // Ukuran teks isi kandungan dalam fitur lipatan

        // Jenis huruf bawaan Arab (Gaya Penulisan). 
        // Daftar pilihan populer:
        // '"Noto Naskh Arabic", serif'   -> Standar, bersih dan proporsional.
        // '"Amiri", serif'               -> Klasik, elegan, ala cetakan Mesir.
        // '"Lateef", serif'              -> Lugas, sederhana dan bulat.
        // '"Scheherazade New", serif'    -> Sangat tebal, cocok untuk layar sempit.
        arabicFontFamily: '"Noto Naskh Arabic", serif'
    },


    // ---------------------------------------------------------
    // 3. SPASI & TATA LETAK KHUSUS
    // ---------------------------------------------------------

    layout: {
        // Jarak antara teks terjemahan (toast) ke elemen di atas dan bawahnya.
        pt_toast: "0.5rem",  // Setara kelas Tailwind 'pt-5'
        mb_toast: "1.5rem",   // Setara kelas Tailwind 'mb-6'

        // Jarak Area Sorot Kata (Hover Highlight)
        pt_hover: "-0.4em",
        pb_hover: "-0.3em"
    },


    // ---------------------------------------------------------
    // 4. SETELAN FITUR AWAL (AKTIF / NON-AKTIF)
    //    (Gunakan boolean: true atau false)
    // ---------------------------------------------------------

    defaultFeatures: {
        isHarakatMode: true,           // Harakat standar menyala atau mati
        isTranslationMode: false,      // Mode terjemah-per-kata otomatis mati awalnya
        translationLang: 'indonesia',  // Bahasa terjemahan per kata: 'indonesia' (Latin) atau 'pegon' (Pegon)
        showAllTranslations: false,    // Apakah semua terjemah per-kata terbuka sekaligus
        showAllHarakat: false,         // Apakah semua harakat Tasykil terbuka sekaligus
        isFocusMode: false,            // Mode Fokus layar penuh (tanpa bilah menu)
        isSimbolLogatMode: false,      // Fitur Simbol Logat (Rumuz Nahwu)
        showAllSimbolLogat: false,     // Buka semua mode Simbol Logat sekaligus
        isNgaLogatMode: false,         // Alias untuk backward compatibility
        showAllNgaLogat: false,        // Alias untuk backward compatibility
        isPegonMode: false,            // Mode Pegon miring
        showAllPegon: false,           // Buka semua teks Pegon sekaligus
        isTasykilMode: false,          // Mode Tasykil layar penuh interaktif
        isSoundEnabled: true,          // Umpan balik suara interaksi (efek klik)
        enable3DFlashcard: true,       // Animasi balik kartu Flashcard 3D
        isBookmarkMode: true           // Mode Bookmark memunculkan bintang
    },

    // ---------------------------------------------------------
    // 5. SETELAN KHUSUS TABEL PANDUAN SIMBOL LOGAT (HALAMAN PANDUAN)
    // ---------------------------------------------------------

    guideTableSettings: {
        // --- Tipografi Teks Arab Contoh Kalimat di Tabel Panduan ---
        arabicSize: 1.35,                  // (rem) Ukuran standar huruf Arab teks contoh kalimat
        wordSpacing: 0.75,                 // (rem) Jarak kerenggangan spasi antar-kata Arab
        arabicFontFamily: '"Noto Naskh Arabic", serif', // Jenis font teks Arab di tabel panduan

        // --- Simbol Logat Mengapung (Rumuz Nahwu di Tabel Panduan) ---
        simbolLogatOffsetYTop: '1em',    // Jarak vertikal simbol logat ke kata Arab di bagian ATAS (fawqaha)
        simbolLogatOffsetYBottom: '0.5em', // Jarak vertikal simbol logat ke kata Arab di bagian BAWAH (tahtaha)
        simbolLogatOffsetXTop: '-0.5em',   // Jarak horizontal simbol logat di bagian ATAS dari tepi kata (kiri / kanan)
        simbolLogatOffsetXBottom: '0em',// Jarak horizontal simbol logat di bagian BAWAH dari tepi kata (kiri / kanan)
        simbolLogatSizeScale: 0.6,         // Skala ukuran simbol logat proporsional terhadap ukuran teks Arab
        simbolLogatUseArabicNumerals: true, // true = Mengubah angka Latin (0-9) pada simbol menjadi angka Arab-India (٠-٩)

        // --- Tombol Aksi Cetak / Download PDF A4 ---
        showDownloadPdfButton: false        // true = Tampilkan tombol "Unduh / Cetak PDF (A4)" di bagian bawah tabel panduan, false = Sembunyikan
    },

    // ---------------------------------------------------------
    // 6. SETELAN FITUR PREVIEW
    //    (Gunakan boolean: true atau false)
    // ---------------------------------------------------------

    previewFeatures: {
        enableIbtidaiPreview: false,       // Aktifkan preview untuk level Ibtida'i
        enableMutawassitPreview: false,    // Aktifkan preview untuk level Mutawassit
        enableMutaqaddimPreview: true     // Aktifkan preview untuk level Mutaqaddim
    },

    // ---------------------------------------------------------
    // 6. SETELAN FLASHCARD / KARTU MEMORI (SRS)
    // ---------------------------------------------------------

    flashcard: {
        // Jumlah maksimal kata konteks yang bisa ditambah melalui tombol Increment/Decrement (+ / -)
        maxContextLevel: 5,

        // Pengaturan interval Spaced Repetition System (SRS) ala Anki
        srs: {
            againMinutes: 5,         // Menit review ulang jika memilih "Lagi" (ulang di sesi yang sama)
            hardMinutesNew: 10,       // Menit review ulang untuk kartu baru jika memilih "Sulit"
            goodDaysNew: 1,          // Hari review ulang untuk kartu baru jika memilih "Baik"
            easyDaysNew: 4,          // Hari review ulang untuk kartu baru jika memilih "Mudah"
            hardMultiplier: 1.2,     // Pengali interval saat memilih "Sulit" pada kartu matang
            easyMultiplier: 1.3,     // Pengali tambahan saat memilih "Mudah" pada kartu matang
            initialEaseFactor: 2.5,  // Faktor kemudahan awal (default SM-2 / Anki)
            minEaseFactor: 1.3       // Batas minimal faktor kemudahan
        }
    }
};
