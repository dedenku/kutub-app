// Konfigurasi Utama Aplikasi Sorogan
// Berkas ini menyimpan setelan bawaan (default) dasar yang mengatur bagaimana
// tampilan dan perilaku aplikasi Sorogan Anda sejak pertama kali dibuka.
// 
// Ubahlah nilai-nilai di bawah ini sesuai selera Anda.
// *Catatan: Beberapa perubahan mungkin memerlukan Anda untuk menekan tombol
// "Reset ke Default" di Pengaturan Lanjutan aplikasi agar efeknya menimpa
// setelan lama yang sudah terlanjur tersimpan di komputer/peramban pengguna.

// Helper untuk memuat cache konfigurasi yang disimpan Super Admin dari Supabase
const loadCachedSystemConfig = () => {
    try {
        if (typeof window !== 'undefined' && window.localStorage) {
            const raw = window.localStorage.getItem('kutub_system_config');
            if (raw) return JSON.parse(raw);
        }
    } catch (_) {}
    return null;
};

export const rawDefaultConfig = {
    // ---------------------------------------------------------
    // 1. IDENTITAS APLIKASI
    // ---------------------------------------------------------

    // Nama aplikasi ini akan tampil di bagian atas halaman dan di judul peramban (tab title).
    appName: "Sorogan",
    appLongName: "Sorogan App",
    tagline: "Perpustakaan Kitab Kuning & Sorogan Interaktif",

    // --- Integrasi Bab Rumus Logat (Rumuz al-Ma'ani) ke dalam Kitab ---
    // true  = Kamus Rumus Logat otomatis dimasukkan sebagai bab terakhir di naskah kitab
    //         dan tercantum pada urutan paling akhir di Daftar Isi.
    // false = Kamus Rumus Logat tidak dimasukkan ke dalam naskah kitab / daftar isi.
    includeRumuzLogatInBook: false,


    // ---------------------------------------------------------
    // 2. TIPOGRAFI & UKURAN TEKS STANDAR (dalam REM / PX)
    //    (1 rem secara standar sama dengan 16px)
    // ---------------------------------------------------------

    defaultTextSettings: {
        // --- Preferensi Format Angka (Arab-Timur / Latin) ---
        // 'arabic' = Angka Arab-Timur (٠١٢٣٤٥٦٧٨٩) pada teks kitab, pegon, dan daftar isi Arab
        // 'latin'  = Angka Latin / Standar (0123456789)
        arabicNumeralPreference: 'arabic',

        // --- Teks Arab Kitab ---
        arabicSize: 1.35,       // Ukuran font teks Arab kitab utama.
        lineHeight: 2.5,        // Jarak kerenggangan vertikal antar-baris teks Arab (skala multiplier).
        paragraphSpacing: 2.25, // Jarak renggang pemisah antar-paragraf teks kitab (rem).
        wordSpacing: 0.25,      // Jarak spasi horizontal antar-kata Arab.

        // --- Terjemahan Latin (Tooltip / Toast) ---
        // --- Terjemahan Latin Per-Kata (Format Tampilan & Ukuran) ---
        translationDisplayMode: 'inline', // Pilihan: 'inline' (Teks biasa lurus di bawah kata) atau 'toast' (Kotak mengambang/badge hitam)
        translationAnimation: false,      // false = Tampil instan tanpa animasi (super ringan & cepat), true = Animasi transisi halus
        tooltipSize: 0.6,                 // (rem) Ukuran font terjemahan Latin per-kata.
        translationLineHeight: 1.3,       // Kerapatan baris teks terjemahan jika kalimat panjang dan turun baris.
        translationMarginTop: '0.75rem',  // Jarak vertikal terjemahan teks biasa dari kata Arab di atasnya.
        translationMarginBottom: '1rem',// Jarak renggang dari terjemahan ke baris Arab selanjutnya.
        showRowDivider: false,          // Garis hairline pembatas antar baris teks kitab.
        rowDividerThickness: '1px',     // Ketebalan default garis pembatas: '1px', '1.5px', '2px'.
        rowDividerColor: 'border',      // Warna default garis pembatas: 'border', 'foreground', 'primary'.

        // --- Fitur Kurung Siku [...] pada Terjemahan Latin ---
        translationBracketBold: true,            // true = Teks terjemahan di dalam kurung siku [...] dicetak TEBAL (bold). false = Font normal.
        translationHideBrackets: true,           // true = Sembunyikan tanda kurung siku [...] secara visual. false = Tampilkan tanda [ ].
        translationBracketUsePrimaryColor: true,  // true = Teks di dalam [...] menggunakan warna tema utama (primary).

        // --- Terjemahan Lengkap (Mode Buku Terjemah) ---
        fullTranslationSize: 1, // (rem) Ukuran font teks terjemahan pada Mode Buku Terjemahan Lengkap.

        // --- Makna Gandul (Teks Pegon Miring) ---
        pegonSize: 0.9,          // Ukuran font aksara Pegon miring.
        pegonAngle: -35,         // Derajat kemiringan rotasi teks Pegon (misal: -35deg).
        pegonSpacingScale: 0.5,  // Skala dorongan spasi kata ke kiri bila kalimat Pegon panjang (0 = tumpuk penuh, 1 = geser penuh).
        pegonTranslateY: '-0.25rem', // Jarak vertikal Pegon terhadap kata Arab di atasnya (nilai minus menaikkan Pegon mendekati kata Arab).
        pegonTranslateX: '-0.65rem', // Jarak horizontal awal Pegon (nilai minus menggeser ke kanan agar pas di sisi kanan kata RTL).
        pegonMarginBottom: '0.15rem', // Jarak renggangan ruang dari bagian terbawah teks Pegon ke baris Arab selanjutnya di bawah.
        pegonLineHeight: 1.25,    // Kerapatan antar-baris kalimat Pegon jika teks Pegon cukup panjang dan turun baris (wrap).
        pegonMaxWrapWidth: 70,    // (px) Batas lebar maksimal satu baris Pegon sebelum kalimat dipaksa turun ke baris baru.

        // --- Fitur Rumuz Pegon Kurung Siku [...] & Fallback ---
        pegonBracketBold: true,           // true = Teks rumuz Pegon di dalam kurung [...] dicetak tebal (bold).
        pegonHideBrackets: true,          // true = Tanda kurung siku [...] disembunyikan secara visual di layar.
        pegonBracketUseSymbolColor: true, // true = Teks rumuz Pegon di dalam kurung [...] menggunakan warna utama Simbol Logat (var(--primary)).
        pegonFallbackToLatin: true,       // true = Otomatis tampilkan terjemahan Latin jika teks Pegon pada kata tertentu belum diisi (false = jangan tampilkan terjemahan jika Pegon kosong).

        // --- Simbol Logat Mikro dalam Makna Pegon {...} ---
        // 1. Bagian Atas (Fawqaha: top, top-right, top-left)
        pegonSymbolOffsetYTop: '1.3em',          // Jarak vertikal simbol logat mikro bagian ATAS dari kata Pegon
        pegonSymbolOffsetXTopRight: '-0.5em',         // Jarak horizontal simbol logat mikro ATAS-KANAN (top-right) dari tepi kata Pegon
        pegonSymbolOffsetXTopLeft: '-0.5em',          // Jarak horizontal simbol logat mikro ATAS-KIRI (top-left) dari tepi kata Pegon

        // 2. Bagian Bawah (Tahtaha: bottom, bottom-right, bottom-left)
        pegonSymbolOffsetYBottom: '0.55em',        // Jarak vertikal simbol logat mikro bagian BAWAH dari kata Pegon
        pegonSymbolOffsetXBottomRight: '0em',      // Jarak horizontal simbol logat mikro BAWAH-KANAN (bottom-right) dari tepi kata Pegon
        pegonSymbolOffsetXBottomLeft: '0em',       // Jarak horizontal simbol logat mikro BAWAH-KIRI (bottom-left) dari tepi kata Pegon

        // 3. Skala Ukuran & Gaya Simbol Mikro
        pegonSymbolScale: 0.65,                    // Skala ukuran simbol logat di dalam teks Pegon (misal: {م:top-right})
        pegonSymbolUseColor: true,                 // true = Menggunakan warna utama simbol logat (var(--primary))
        pegonSymbolBold: false,                    // true = Simbol logat mikro dicetak tebal

        // --- Simbol Logat Mengapung (Rumuz Nahwu di Naskah Kitab) ---
        // 1. Bagian Atas (Fawqaha: top, top-right, top-left)
        simbolLogatOffsetYTop: '1.3em',          // Jarak vertikal simbol logat bagian ATAS dari kata Arab
        simbolLogatOffsetXTopRight: '-0.5em',    // Jarak horizontal simbol logat ATAS-KANAN (top-right) dari tepi kata
        simbolLogatOffsetXTopLeft: '-0.5em',     // Jarak horizontal simbol logat ATAS-KIRI (top-left) dari tepi kata

        // 2. Bagian Bawah (Tahtaha: bottom, bottom-right, bottom-left)
        simbolLogatOffsetYBottom: '0.55em',        // Jarak vertikal simbol logat bagian BAWAH dari kata Arab
        simbolLogatOffsetXBottomRight: '0em',  // Jarak horizontal simbol logat BAWAH-KANAN (bottom-right) dari tepi kata
        simbolLogatOffsetXBottomLeft: '0em',   // Jarak horizontal simbol logat BAWAH-KIRI (bottom-left) dari tepi kata

        // 3. Skala Ukuran
        simbolLogatSizeScale: 0.6,                // Skala ukuran simbol logat proporsional terhadap ukuran teks Arab (60%)

        // --- Sistem Penomoran Angka Arab-India (٠-٩) Tradisi Pesantren ---
        arabicTextUseArabicNumerals: true,  // true = Mengubah angka Latin (0-9) pada teks Arab materi & judul menjadi angka Arab-India (٠-٩)
        pegonUseArabicNumerals: true,       // true = Mengubah angka Latin (0-9) pada teks Pegon menjadi angka Arab-India (٠-٩) khas tradisi pesantren
        simbolLogatUseArabicNumerals: true, // true = Mengubah angka Latin (0-9) pada simbol logat menjadi angka Arab-India (٠-٩)

        // --- Panel Penjelasan (I'rab & Kamus) ---
        irabSize: 1.25,           // Ukuran teks pada pop-up penjelasan I'rab / Tarkib.
        accordionTitleSize: '14px',   // Ukuran font judul pada lipatan "Penjelasan Tambahan / Kamus".
        accordionContentSize: '14px', // Ukuran font isi teks penjelasan dalam fitur lipatan.

        // --- Font Huruf Arab (Gaya Penulisan) ---
        // Daftar pilihan populer:
        // '"Noto Naskh Arabic", serif'   -> Standar, bersih dan proporsional.
        // '"Amiri", serif'               -> Klasik, elegan, ala cetakan Mesir.
        // '"Lateef", serif'              -> Lugas, sederhana dan bulat.
        // '"Scheherazade New", serif'    -> Sangat tebal, cocok untuk layar sempit.
        arabicFontFamily: '"Noto Naskh Arabic", serif'
    },


    // ---------------------------------------------------------
    // 3. SPASI & TATA LETAK KHUSUS (LAYOUT)
    // ---------------------------------------------------------

    layout: {
        // --- Jarak Terjemahan Latin (Toast) ---
        // pt_toast: "padding-top" untuk kotak toast (semakin besar angkanya, semakin jauh kotak dari kata Arab di atasnya).
        // mb_toast: "margin-bottom" untuk kotak toast (semakin besar angkanya, semakin merenggang baris Arab di bawahnya).
        pt_toast: "0.5rem",
        mb_toast: "1.25rem",

        // --- Jarak Area Sorot Kata (Hover Highlight) ---
        // pt_hover: Batas atas area abu-abu sorot saat kata disentuh/hover.
        // pb_hover: Batas bawah area abu-abu sorot saat kata disentuh/hover (Gunakan nilai minus agar menaikkan batas bawah).
        pt_hover: "-0.4em",
        pb_hover: "-0.3em",
    },


    // ---------------------------------------------------------
    // 4. SETELAN FITUR AWAL (AKTIF / NON-AKTIF)
    //    (Gunakan nilai boolean: true = aktif, false = mati)
    // ---------------------------------------------------------

    defaultFeatures: {
        isHarakatMode: true,           // true = Harakat standar menyala sejak awal.
        isTranslationMode: false,      // true = Mode Terjemah Per Kata otomatis menyala di awal.
        translationLang: 'indonesia',  // Bahasa Terjemahan Per Kata default: 'indonesia', 'pegon_id', 'pegon_su', atau 'pegon_jv'.
        showAllTranslations: false,    // true = Semua terjemahan per-kata terbuka sekaligus sejak awal.
        showAllHarakat: false,         // true = Semua harakat Tasykil terbuka sekaligus sejak awal.
        isFocusMode: false,            // true = Mode Fokus layar penuh (tanpa bilah menu & toolbar).
        isNgaLogatMode: false,         // true = Mode Simbol Logat (Rumuz Nahwu) aktif sejak awal.
        showAllNgaLogat: false,        // true = Semua Simbol Logat terbuka sekaligus sejak awal.
        isPegonMode: false,            // (Legacy) Mode sinkronisasi tampilan Pegon.
        showAllPegon: false,           // (Legacy) Buka semua tulisan Pegon sekaligus sejak awal.

        isTasykilMode: false,          // true = Mode interaktif latihan kuis Tasykil aktif sejak awal.
        isSoundEnabled: true,          // true = Efek suara umpan balik interaksi tombol aktif.
        enableFlashcardPopup: true,    // true = Tampilkan pop-up ikon flashcard di atas kata saat diketuk.
        flashcardDefaultLang: 'indonesia', // Terjemah default sisi belakang flashcard: 'indonesia' | 'pegon_id' | 'pegon_su' | 'pegon_jv'
        flashcardShowLogat: false,     // true = Tampilkan simbol logat pada kartu flashcard secara default.
        flashcardShowHarakat: false,   // true = Tampilkan harakat sisi depan flashcard secara default.
        flashcardContextLevel: 0,      // Jumlah kata konteks bertahap (0..5) pada flashcard.
        flashcardShuffle: false,       // true = Acak urutan kartu pada sesi muroja'ah.
        includeRumuzLogatInBook: true, // true = Rumus Logat masuk ke naskah kitab & daftar isi akhir.
        showChapterNumbers: true,      // true = Tampilkan nomor bab/pasal pada daftar isi kitab & sidebar
        themeColor: "green",           // Preset warna aplikasi: neutral, blue, green, orange, red, rose, violet, yellow.
        showRowDivider: false,         // true = Menampilkan garis hairline pembatas antar baris teks kitab ala buku bergaris.
        enableAds: false               // true = Menampilkan slot iklan Google AdSense pada aplikasi.
    },

    // Pengaturan Global Kuis & Latihan I'rab
    quizConfig: {
        enableManualQuiz: true,
        enableErabQuiz: true,
        enableArcadeQuiz: true,
        enableHints: true,
        erabLevels: {
            basic: true,
            intermediate: true,
            advanced: true,
            jumlah: true
        },
        erabSubModes: {
            basic: { mixed: true, jenis: true, status: true, tanda: true },
            intermediate: { mixed: true, kedudukan: true, logat: true, segment: true },
            advanced: { mixed: true, relation: true, builder: true, multi_wajh: true, error_spotting: true },
            jumlah: { mixed: true, jumlah_mahall: true, jumlah_kedudukan: true, jumlah_struktur: true }
        },
        erabLanguagePolicy: {
            basic: 'choice',
            intermediate: 'choice',
            advanced: 'ar_only',
            jumlah: 'choice'
        }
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
        showDownloadPdfButton: true // true = Tampilkan tombol "Unduh / Cetak PDF (A4)" di bagian bawah tabel panduan
    },

    // ---------------------------------------------------------
    // 6. SETELAN TAMPILAN SYAIR / PUISI ARAB (NAZHAM)
    // ---------------------------------------------------------
    syair: {
        ornament: '❖',                   // Simbol ornamen hiasan di tengah antara Shadr dan 'Ajuz (misal: '❖', '✦', '۞', '◈', '§', '✤', '◆')
        showOrnament: true,              // true = Tampilkan ornamen pemisah di tengah pada tampilan layar lebar (Desktop/Tablet)
        ornamentScale: 0.65,             // Skala ukuran ornamen terhadap ukuran font Arab (0.65 = 65%)
        showMobileLeftBorder: true       // true = Tampilkan garis penanda samping pada paruh kedua ('Ajuz) di layar HP
    },

    // ---------------------------------------------------------
    // 7. PENGATURAN KAMUS ARAB-ARAB GLOBAL (LEKSIKON)
    // ---------------------------------------------------------
    dictionaries: {
        wasith: {
            id: 'wasith',
            enabled: true,
            label: 'المعجم الوسيط',
            transliteration: 'Al-Mu\'jam Al-Wasith',
            compiler: 'Majma\' Al-Lughah Al-Arabiyyah (Kairo)',
            era: 'Modern',
            badge: 'Modern-Standar',
            priority: 1
        },
        muhith: {
            id: 'muhith',
            enabled: true,
            label: 'القاموس المحيط',
            transliteration: 'Al-Qamus Al-Muhith',
            compiler: 'Al-Fairuzabadi (Wafat 817 H)',
            era: 'Klasik',
            badge: 'Klasik-Alfabetis',
            priority: 2
        },
        shihah: {
            id: 'shihah',
            enabled: true,
            label: 'الصحاح للجوهري',
            transliteration: 'Ash-Shihah Tajul Lughah',
            compiler: 'Ismail bin Hammad Al-Jauhari (Wafat 393 H)',
            era: 'Klasik',
            badge: 'Bahasa Murni',
            priority: 3
        },
        lisan: {
            id: 'lisan',
            enabled: true,
            label: 'لسان العرب',
            transliteration: 'Lisanul Arab',
            compiler: 'Ibnu Manzhur Al-Anshari (Wafat 711 H)',
            era: 'Klasik',
            badge: 'Ensiklopedia Terlengkap',
            priority: 4
        }
    },


    // ---------------------------------------------------------
    // 8. KONFIGURASI PANDUAN & TUTORIAL INTERAKTIF
    // ---------------------------------------------------------
    tutorial: {
        // Kitab rujukan yang dibuka saat tutorial interaktif dimulai
        // Pilihan: 'matan-taqrib', 'safinatun-najah', dll.
        bookSlug: 'matan-taqrib',

        // Nama file JSON bab yang dijadikan materi contoh tutorial
        // Contoh: '1-mukadimah.json', '2-0-kitab-thaharah.json', dll.
        chapterFile: '1-mukadimah.json',

        // Jarak aman (offset scroll vertikal) agar kata/elemen tidak terhalang header lengket
        scrollOffset: 160
    },

    // ---------------------------------------------------------
    // 9. KONFIGURASI SISTEM PELAPORAN KESALAHAN KONTEN (TASHIH & REDAKSI)
    // ---------------------------------------------------------
    reportIssue: {
        enabled: true,                         // true = Tampilkan tombol bendera laporan di BottomSlider
        email: 'ppalhijaziyyah@gmail.com',     // Email resmi penerima laporan koreksi naskah/konten

        // --- Opsi WhatsApp Khusus Laporan Kesalahan Konten (Berbeda dari Admin Transaksi) ---
        showWhatsAppOption: false,              // true = Tampilkan tombol kirim via WhatsApp (Ubah ke false jika ingin MENYEMBUNYIKAN opsi WhatsApp)
        whatsAppNumber: '6283116969991',       // Nomor WhatsApp Tim Tashih / Redaksi Naskah (Bisa dibedakan dari nomor admin transaksi di atas)
        adminName: "Tim Tashih & Redaksi Naskah",

        // Template pilihan jenis kesalahan
        categories: [
            { id: 'harakat', label: 'Salah Harakat / Syakal', icon: '🔤', desc: 'Harakat keliru, tertukar, atau kurang lengkap' },
            { id: 'makna', label: 'Makna / Terjemahan Pegon', icon: '📖', desc: 'Terjemahan kata kurang pas dengan konteks fiqih' },
            { id: 'nahwu', label: 'Simbol Rumus Logat (Nahwu/Shorof)', icon: '🏷️', desc: 'Kedudukan i\'rob atau simbol tarkib tidak tepat' },
            { id: 'irab', label: 'Penjelasan I\'rab / Kamus', icon: '📚', desc: 'Kaidah tata bahasa atau penjelasan kamus perlu koreksi' },
            { id: 'lainnya', label: 'Lainnya / Masukan Redaksional', icon: '✍️', desc: 'Saran redaksional atau perbaikan lainnya' }
        ]
    },
    // ---------------------------------------------------------
    // 10. KONFIGURASI FLASHCARD SRS (MUROJA'AH)
    // ---------------------------------------------------------
    flashcard: {
        maxContextLevel: 5,
        enable3DFlip: true
    }
};

// Gabungkan konfigurasi bawaan dengan cache setelan dari Super Admin
const _cached = loadCachedSystemConfig();

export const appConfig = {
    ...rawDefaultConfig,
    ...(_cached || {}),
    defaultTextSettings: {
        ...rawDefaultConfig.defaultTextSettings,
        ...(_cached?.defaultTextSettings || {})
    },
    defaultFeatures: {
        ...rawDefaultConfig.defaultFeatures,
        ...(_cached?.defaultFeatures || {})
    },
    layout: {
        ...rawDefaultConfig.layout,
        ...(_cached?.layout || {})
    },
    guideTableSettings: {
        ...rawDefaultConfig.guideTableSettings,
        ...(_cached?.guideTableSettings || {})
    },
    syair: {
        ...rawDefaultConfig.syair,
        ...(_cached?.syair || {})
    },
    dictionaries: {
        ...rawDefaultConfig.dictionaries,
        ...(_cached?.dictionaries || {})
    },
    tutorial: {
        ...rawDefaultConfig.tutorial,
        ...(_cached?.tutorial || {})
    },
    reportIssue: {
        ...rawDefaultConfig.reportIssue,
        ...(_cached?.reportIssue || {})
    },
    flashcard: {
        ...rawDefaultConfig.flashcard,
        ...(_cached?.flashcard || {})
    }
};