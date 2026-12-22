// Aturan dan Taksonomi I'rab Klausul / Jumlah (Mahall al-I'rab)

export const JENIS_STRUKTUR_JUMLAH = [
    {
        id: 'filiyyah',
        labelAr: 'الْفِعْلِيَّةُ',
        labelId: 'Jumlah Fi\'liyyah (Dimulai kata kerja)',
        shighatAr: 'الْفِعْلِيَّةُ'
    },
    {
        id: 'ismiyyah',
        labelAr: 'الِاسْمِيَّةُ',
        labelId: 'Jumlah Ismiyyah (Dimulai kata benda/isim)',
        shighatAr: 'الِاسْمِيَّةُ'
    },
    {
        id: 'syibh_jumlah',
        labelAr: 'شِبْهُ الْجُمْلَةِ',
        labelId: 'Syibh Jumlah (Jar Majrur / Zharf)',
        shighatAr: 'شِبْهِ الْجُمْلَةِ'
    }
];

export const KATEGORI_MAHALL_JUMLAH = [
    {
        id: 'laha_mahall',
        labelAr: 'لَهَا مَحَلٌّ مِنَ الْإِعْرَابِ',
        labelId: 'Memiliki Tempat I\'rab (Fii Mahalli...)',
        deskripsi: 'Jumlah yang menempati posisi isim mufrad (bisa digantikan posisinya)'
    },
    {
        id: 'la_mahalla_laha',
        labelAr: 'لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ',
        labelId: 'Tidak Memiliki Tempat I\'rab (Laa Mahalla Laha)',
        deskripsi: 'Jumlah yang tidak menempati posisi isim mufrad dalam struktur gramatikal'
    }
];

export const JUMLAH_LAHA_MAHALL = [
    {
        id: 'khabar_mubtada',
        statusKey: 'rafa',
        statusMahallAr: 'رَفْعٍ',
        namaAr: 'خَبَرُ الْمُبْتَدَأِ',
        labelId: 'Khabar Mubtada\' (Marfu\')',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ.',
        contohAr: 'زَيْدٌ يَقْرَأُ الْكِتَابَ'
    },
    {
        id: 'khabar_inna',
        kedudukanWordId: 'khabaru_inna',
        statusKey: 'rafa',
        statusMahallAr: 'رَفْعٍ',
        namaAr: 'خَبَرُ إِنَّ',
        labelId: 'Khabar Inna wa Akhawatuha (Marfu\')',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ رَفْعٍ خَبَرُ إِنَّ.',
        contohAr: 'إِنَّ زَيْدًا يَنْجَحُ'
    },
    {
        id: 'khabar_kaana',
        kedudukanWordId: 'khabaru_kana',
        statusKey: 'nashab',
        statusMahallAr: 'نَصْبٍ',
        namaAr: 'خَبَرُ كَانَ',
        labelId: 'Khabar Kaana wa Akhawatuha (Manshub)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ نَصْبٍ خَبَرُ كَانَ.',
        contohAr: 'كَانَ زَيْدٌ يُصَلِّي'
    },
    {
        id: 'hal',
        statusKey: 'nashab',
        statusMahallAr: 'نَصْبٍ',
        namaAr: 'حَالٌ',
        labelId: 'Hal (Keterangan Keadaan setelah Isim Ma\'rifah)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ نَصْبٍ حَالٌ.',
        contohAr: 'جَاءَ زَيْدٌ يَضْحَكُ'
    },
    {
        id: 'maful_bih',
        statusKey: 'nashab',
        statusMahallAr: 'نَصْبٍ',
        namaAr: 'مَفْعُولٌ بِهِ (مَقُولُ الْقَوْلِ)',
        labelId: 'Maf\'ul Bih / Maqul al-Qaul (Kalimat Ucapan setelah قال)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ نَصْبٍ مَفْعُولٌ بِهِ (مَقُولُ الْقَوْلِ).',
        contohAr: 'قَالَ إِنِّي عَبْدُ اللَّهِ'
    },
    {
        id: 'naat_rafa',
        statusKey: 'rafa',
        statusMahallAr: 'رَفْعٍ',
        namaAr: 'نَعْتٌ لِلْمَرْفُوعِ',
        labelId: 'Na\'at / Sifat untuk Isim Nakirah Marfu\'',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ رَفْعٍ نَعْتٌ{target_ar}.',
        contohAr: 'هَذَا رَجُلٌ يُحْسِنُ إِلَى النَّاسِ'
    },
    {
        id: 'naat_nashab',
        statusKey: 'nashab',
        statusMahallAr: 'نَصْبٍ',
        namaAr: 'نَعْتٌ لِلْمَنْصُوبِ',
        labelId: 'Na\'at / Sifat untuk Isim Nakirah Manshub',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ نَصْبٍ نَعْتٌ{target_ar}.',
        contohAr: 'رَأَيْتُ رَجُلًا يَعْمَلُ'
    },
    {
        id: 'naat_jar',
        statusKey: 'jar',
        statusMahallAr: 'جَرٍّ',
        namaAr: 'نَعْتٌ لِلْمَجْرُورِ',
        labelId: 'Na\'at / Sifat untuk Isim Nakirah Majrur',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ جَرٍّ نَعْتٌ{target_ar}.',
        contohAr: 'مَرَرْتُ بِرَجُلٍ يَدْعُو'
    },
    {
        id: 'mudhaf_ilaih',
        statusKey: 'jar',
        statusMahallAr: 'جَرٍّ',
        namaAr: 'مُضَافٌ إِلَيْهِ',
        labelId: 'Mudhaf Ilaih (setelah zharf zaman misal: إذ، إذا، يوم، حيث)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ جَرٍّ مُضَافٌ إِلَيْهِ.',
        contohAr: 'هَذَا يَوْمُ يَنْفَعُ الصَّادِقِينَ'
    },
    {
        id: 'jawab_syarth_jazim',
        statusKey: 'jazm',
        statusMahallAr: 'جَزْمٍ',
        namaAr: 'جَوَابُ الشَّرْطِ الْجَازِمِ',
        labelId: 'Jawab Syarat Jazim (bertemu Fa\' / Idza Fuja\'iyyah)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» فِي مَحَلِّ جَزْمٍ جَوَابُ الشَّرْطِ.',
        contohAr: 'مَنْ يَجْتَهِدْ فَالنَّجَاحُ حَلِيفُهُ'
    },
    {
        id: 'tabiah_laha_mahall',
        statusKey: 'tabi',
        statusMahallAr: '',
        namaAr: 'مَعْطُوفَةٌ عَلَى جُمْلَةٍ لَهَا مَحَلٌّ',
        labelId: 'Ma\'thuf ke Jumlah Lain yang Memiliki Mahall',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» مَعْطُوفَةٌ عَلَى جُمْلَةٍ لَهَا مَحَلٌّ مِنَ الْإِعْرَابِ فَهِيَ مِثْلُهَا.',
        contohAr: 'زَيْدٌ يَقْرَأُ وَيَكْتُبُ'
    }
];

export const JUMLAH_LA_MAHALLA_LAHA = [
    {
        id: 'ibtidaiyyah',
        namaAr: 'الِابْتِدَائِيَّةُ (أَوِ الِاسْتِئْنَافِيَّةُ)',
        labelId: 'Jumlah Ibtida\'iyyah / Isti\'nafiyyah (Pembuka Kalimat)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» ابْتِدَائِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ'
    },
    {
        id: 'shilah_maushul',
        namaAr: 'صِلَةُ الْمَوْصُولِ',
        labelId: 'Shilah Maushul (berada setelah isim maushul)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» صِلَةُ الْمَوْصُولِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'جَاءَ الَّذِي نَجَحَ'
    },
    {
        id: 'jawab_qasam',
        namaAr: 'جَوَابُ الْقَسَمِ',
        labelId: 'Jawab Qasam (jawaban kalimat sumpah)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» جَوَابُ الْقَسَمِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'وَاللَّهِ لَأَجْتَهِدَنَّ'
    },
    {
        id: 'itiradhiyyah',
        namaAr: 'الِاعْتِرَاضِيَّةُ',
        labelId: 'Jumlah I\'tiradhiyyah (kalimat sisipan / doa pemisah)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» اعْتِرَاضِيَّةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'قَالَ - رَحِمَهُ اللَّهُ - ...'
    },
    {
        id: 'jawab_syarth_ghair_jazim',
        namaAr: 'جَوَابُ الشَّرْطِ غَيْرِ الْجَازِمِ',
        labelId: 'Jawab Syarat Ghair Jazim (setelah لَوْ، لَوْلَا، إِذَا)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» جَوَابُ الشَّرْطِ غَيْرِ الْجَازِمِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ'
    },
    {
        id: 'mufassirah',
        namaAr: 'الْمُفَسِّرَةُ',
        labelId: 'Jumlah Mufassirah (menjelaskan kalimat sebelumnya)',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» مُفَسِّرَةٌ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'هَلْ أَدُلُّكُمْ عَلَى تِجَارَةٍ... تُؤْمِنُونَ بِاللَّهِ'
    },
    {
        id: 'tabiah_la_mahall',
        namaAr: 'تَابِعَةٌ لِجُمْلَةٍ لَا مَحَلَّ لَهَا',
        labelId: 'Ma\'thuf ke Jumlah yang Tidak Memiliki Mahall',
        templateAr: 'وَالْجُمْلَةُ {jenis_ar} «{teks}» مَعْطُوفَةٌ عَلَى جُمْلَةٍ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        contohAr: 'قَامَ زَيْدٌ وَقَعَدَ عَمْرٌو'
    }
];
