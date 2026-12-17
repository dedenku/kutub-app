// Kamus Data Gramatika Nahwu (Single Source of Truth untuk Mesin I'rab)

export const STATUS_IRAB = {
    rafa: {
        id: 'rafa',
        namaAr: 'رَفْع',
        shighatAr: 'مَرْفُوعٌ',
        mashdarAr: 'رَفْعِهِ',
        namaId: 'Rafa\' (Marfu\')',
        labelId: 'Rafa\'',
        shighatId: 'Marfu\''
    },
    nashab: {
        id: 'nashab',
        namaAr: 'نَصْب',
        shighatAr: 'مَنْصُوبٌ',
        mashdarAr: 'نَصْبِهِ',
        namaId: 'Nashab (Manshub)',
        labelId: 'Nashab',
        shighatId: 'Manshub'
    },
    jar: {
        id: 'jar',
        namaAr: 'جَرّ / خَفْض',
        shighatAr: 'مَجْرُورٌ',
        mashdarAr: 'جَرِّهِ',
        namaId: 'Jar / Khafadh (Majrur)',
        labelId: 'Jar',
        shighatId: 'Majrur'
    },
    jazm: {
        id: 'jazm',
        namaAr: 'جَزْم',
        shighatAr: 'مَجْزُومٌ',
        mashdarAr: 'جَزْمِهِ',
        namaId: 'Jazm (Majzum)',
        labelId: 'Jazm',
        shighatId: 'Majzum'
    }
};

export const HARAKAT_BINA = [
    { id: 'fath', labelAr: 'الْفَتْح', shighatAr: 'الْفَتْحِ', namaId: 'Fathah' },
    { id: 'fath_muqaddar', labelAr: 'الْفَتْح الْمُقَدَّر', shighatAr: 'الْفَتْحِ الْمُقَدَّرِ (لِلتَّعَذُّرِ)', namaId: 'Fathah Muqaddarah (Mu\'tal Akhir)' },
    { id: 'dhamm', labelAr: 'الضَّمّ', shighatAr: 'الضَّمِّ', namaId: 'Dhammah' },
    { id: 'kasr', labelAr: 'الْكَسْر', shighatAr: 'الْكَسْرِ', namaId: 'Kasrah' },
    { id: 'sukun', labelAr: 'السُّكُون', shighatAr: 'السُّكُونِ', namaId: 'Sukun' },
    { id: 'hadzf_harf', labelAr: 'حَذْف حَرْفِ الْعِلَّة', shighatAr: 'حَذْفِ حَرْفِ الْعِلَّةِ', namaId: 'Hadzf Harf \'Illat' },
    { id: 'hadzf_nun', labelAr: 'حَذْف النُّون', shighatAr: 'حَذْفِ النُّونِ', namaId: 'Hadzf Nun' }
];

export const BINA_OPTIONS_BY_JENIS = {
    isim_mabni: ['fath', 'dhamm', 'kasr', 'sukun'],
    harf:       ['fath', 'dhamm', 'kasr', 'sukun'],
};

export const JENIS_KATA = [
    {
        id: 'isim_murab',
        labelId: 'Isim Mu\'rab',
        labelAr: 'اِسْمٌ مُعْرَبٌ',
        kategori: 'isim',
        isMabni: false
    },
    {
        id: 'isim_mabni',
        labelId: 'Isim Mabni (Dhamir, Isyarah, Maushul, dll.)',
        labelAr: 'اِسْمٌ مَبْنِيٌّ',
        kategori: 'isim',
        isMabni: true
    },
    {
        id: 'fiil_madhi',
        labelId: 'Fi\'il Madhi (Mabni)',
        labelAr: 'فِعْلٌ مَاضٍ',
        kategori: 'fiil',
        isMabni: true
    },
    {
        id: 'fiil_mudhari_murab',
        labelId: 'Fi\'il Mudhari\' Mu\'rab',
        labelAr: 'فِعْلٌ مُضَارِعٌ مُعْرَبٌ',
        kategori: 'fiil',
        isMabni: false
    },
    {
        id: 'fiil_mudhari_mabni',
        labelId: 'Fi\'il Mudhari\' Mabni (Bertemu Nun Taukid / Niswah)',
        labelAr: 'فِعْلٌ مُضَارِعٌ مَبْنِيٌّ',
        kategori: 'fiil',
        isMabni: true
    },
    {
        id: 'fiil_amr',
        labelId: 'Fi\'il Amr (Mabni)',
        labelAr: 'فِعْلُ أَمْرٍ',
        kategori: 'fiil',
        isMabni: true
    },
    {
        id: 'harf',
        labelId: 'Huruf (Mabni Tanpa Mahall)',
        labelAr: 'حَرْفٌ',
        kategori: 'harf',
        isMabni: true
    }
];

export const SUB_ISIM_MABNI = [
    { id: 'dhamir_muttashil', namaAr: 'ضَمِيرٌ مُتَّصِلٌ', namaId: 'Dhamir Muttashil (Kata Ganti Sambung)' },
    { id: 'dhamir_munfashil', namaAr: 'ضَمِيرٌ مُنْفَصِلٌ', namaId: 'Dhamir Munfashil (Kata Ganti Berdiri Sendiri)' },
    { id: 'ism_isyarah', namaAr: 'اسْمُ إِشَارَةٍ', namaId: 'Isim Isyarah (Kata Tunjuk)' },
    { id: 'ism_maushul', namaAr: 'اسْمٌ مَوْصُولٌ', namaId: 'Isim Maushul (Kata Sambung)' },
    { id: 'ism_istifham', namaAr: 'اسْمُ اسْتِفْهَامٍ', namaId: 'Isim Istifham (Kata Tanya)' },
    { id: 'ism_syarth', namaAr: 'اسْمُ شَرْطٍ', namaId: 'Isim Syarat' },
    { id: 'ism_fiil', namaAr: 'اسْمُ فِعْلٍ', namaId: 'Isim Fi\'il' },
    { id: 'murakkab_adadi', namaAr: 'عَدَدٌ مُرَكَّبٌ', namaId: 'Murakkab \'Adadi (Bilangan 11-19)' },
    { id: 'zharf_mabni', namaAr: 'ظَرْفٌ مَبْنِيٌّ', namaId: 'Zharf Mabni (حيث، الآن، أمس، قط)' }
];

export const SUB_HARF = [
    { id: 'harf_jar', namaAr: 'حَرْفُ جَرٍّ', namaId: 'Huruf Jar (مِن، إِلَى، عَنْ...)' },
    { id: 'harf_athaf', namaAr: 'حَرْفُ عَطْفٍ', namaId: 'Huruf \'Athaf (وَ، فَ، ثُمَّ، أَوْ...)' },
    { id: 'harf_nashb', namaAr: 'حَرْفُ نَصْبٍ وَمَصْدَرٍ', namaId: 'Huruf Nashab Mudhari\' (أَنْ، لَنْ، كَيْ، إِذَنْ)' },
    { id: 'harf_jazm', namaAr: 'حَرْفُ جَزْمٍ وَنَفْيٍ', namaId: 'Huruf Jazm (لَمْ، لَمَّا، لَامُ الْأَمْرِ، لَا النَّاهِيَة)' },
    { id: 'harf_taukid', namaAr: 'حَرْفُ تَوْكِيدٍ وَنَصْبٍ (إِنَّ وَأَخَوَاتُهَا)', namaId: 'Inna wa Akhawatuha' },
    { id: 'harf_istifham', namaAr: 'حَرْفُ اسْتِفْهَامٍ', namaId: 'Huruf Tanya (الْهَمْزَة، هَلْ)' },
    { id: 'harf_nida', namaAr: 'حَرْفُ نِدَاءٍ', namaId: 'Huruf Panggilan (يَا، أَيَا، هَيَا)' },
    { id: 'harf_nafy', namaAr: 'حَرْفُ نَفْيٍ', namaId: 'Huruf Nafi (مَا، لَا)' },
    { id: 'harf_istitsna', namaAr: 'حَرْفُ اسْتِثْنَاءٍ', namaId: 'Huruf Pengecualian (إِلَّا)' },
    { id: 'harf_tahqiq', namaAr: 'حَرْفُ تَحْقِيقٍ', namaId: 'Huruf Tahqiq (قَدْ)' },
    { id: 'harf_istiqbal', namaAr: 'حَرْفُ اسْتِقْبَالٍ', namaId: 'Huruf Tanfis / Istiqbal (السِّين، سَوْفَ)' },
    { id: 'harf_jawob', namaAr: 'حَرْفُ جَوَابٍ', namaId: 'Huruf Jawab (نَعَمْ، بَلَى، أَجَلْ)' }
];

export const KEDUDUKAN_LIST = [
    // --- MARFU'AT (Rafa') ---
    {
        id: 'mubtada',
        namaAr: 'مُبْتَدَأٌ',
        namaId: 'Mubtada\'',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'khabar',
        namaAr: 'خَبَرُ الْمُبْتَدَأِ',
        namaId: 'Khabar Mubtada\'',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'fail',
        namaAr: 'فَاعِلٌ',
        namaId: 'Fa\'il (Subjek Pelaku)',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'naibul_fail',
        namaAr: 'نَائِبُ فَاعِلٍ',
        namaId: 'Na\'ibul Fa\'il (Pengganti Pelaku)',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'ismu_kana',
        namaAr: 'اسْمُ كَانَ (أَوْ إِحْدَى أَخَوَاتِهَا)',
        namaId: 'Isim Kana',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'khabaru_inna',
        namaAr: 'خَبَرُ إِنَّ (أَوْ إِحْدَى أَخَوَاتِهَا)',
        namaId: 'Khabar Inna',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'tabi_marfu_naat',
        namaAr: 'نَعْتٌ لِلْمَرْفُوعِ',
        namaId: 'Na\'at / Sifat (Mengikuti Marfu\')',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'tabi_marfu_athaf',
        namaAr: 'مَعْطُوفٌ عَلَى الْمَرْفُوعِ',
        namaId: 'Ma\'thuf (Mengikuti Marfu\')',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'tabi_marfu_taukid',
        namaAr: 'تَوْكِيدٌ لِلْمَرْفُوعِ',
        namaId: 'Taukid (Penguat Marfu\')',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },
    {
        id: 'tabi_marfu_badal',
        namaAr: 'بَدَلٌ مِنَ الْمَرْفُوعِ',
        namaId: 'Badal (Pengganti Marfu\')',
        defaultStatus: 'rafa',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'marfuat'
    },

    // --- MANSHUBAT (Nashab) ---
    {
        id: 'maful_bih',
        namaAr: 'مَفْعُولٌ بِهِ',
        namaId: 'Maf\'ul Bih (Objek Penderita)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'maful_muthlaq',
        namaAr: 'مَفْعُولٌ مُطْلَقٌ (مَصْدَرٌ)',
        namaId: 'Maf\'ul Muthlaq / Masdar Penegas',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab'],
        kategori: 'manshubat'
    },
    {
        id: 'zharf_zaman',
        namaAr: 'مَفْعُولٌ فِيهِ (ظَرْفُ زَمَانٍ)',
        namaId: "Maf'ul Fih / Zharf Zaman (Keterangan Waktu)",
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'zharf_makan',
        namaAr: 'مَفْعُولٌ فِيهِ (ظَرْفُ مَكَانٍ)',
        namaId: "Maf'ul Fih / Zharf Makan (Keterangan Tempat)",
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'hal',
        namaAr: 'حَالٌ',
        namaId: 'Hal (Keterangan Keadaan)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'tamyiz',
        namaAr: 'تَمْيِيزٌ',
        namaId: 'Tamyiz (Penjelas Kesamaran)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab'],
        kategori: 'manshubat'
    },
    {
        id: 'maful_liahlih',
        namaAr: 'مَفْعُولٌ لِأَجْلِهِ',
        namaId: "Maf'ul Li Ajlih (Keterangan Sebab/Alasan)",
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab'],
        kategori: 'manshubat'
    },
    {
        id: 'maful_maah',
        namaAr: 'مَفْعُولٌ مَعَهُ',
        namaId: "Maf'ul Ma'ah (Objek Kebersamaan, setelah واو المعية)",
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'ismu_inna',
        namaAr: 'اسْمُ إِنَّ (أَوْ إِحْدَى أَخَوَاتِهَا)',
        namaId: 'Isim Inna',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'khabaru_kana',
        namaAr: 'خَبَرُ كَانَ (أَوْ إِحْدَى أَخَوَاتِهَا)',
        namaId: 'Khabar Kana',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'mustatsna',
        namaAr: 'مُسْتَثْنًى بـِ (إِلَّا)',
        namaId: 'Mustatsna (Pengecualian)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab'],
        kategori: 'manshubat'
    },
    {
        id: 'munada',
        namaAr: 'مُنَادَى',
        namaId: 'Munada (Yang Dipanggil)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'tabi_manshub_naat',
        namaAr: 'نَعْتٌ لِلْمَنْصُوبِ',
        namaId: 'Na\'at / Sifat (Mengikuti Manshub)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'tabi_manshub_athaf',
        namaAr: 'مَعْطُوفٌ عَلَى الْمَنْصُوبِ',
        namaId: 'Ma\'thuf (Mengikuti Manshub)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'tabi_manshub_taukid',
        namaAr: 'تَوْكِيدٌ لِلْمَنْصُوبِ',
        namaId: 'Taukid (Penguat Manshub)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },
    {
        id: 'tabi_manshub_badal',
        namaAr: 'بَدَلٌ مِنَ الْمَنْصُوبِ',
        namaId: 'Badal (Pengganti Manshub)',
        defaultStatus: 'nashab',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'manshubat'
    },

    // --- MAJRURAT (Jar) ---
    {
        id: 'majrur_bil_harf',
        namaAr: 'اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ',
        namaId: 'Isim Majrur oleh Huruf Jar',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },
    {
        id: 'mudhaf_ilaih',
        namaAr: 'مُضَافٌ إِلَيْهِ',
        namaId: 'Mudhaf Ilaih (Kata yang Disandari)',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },
    {
        id: 'tabi_majrur_naat',
        namaAr: 'نَعْتٌ لِلْمَجْرُورِ',
        namaId: 'Na\'at / Sifat (Mengikuti Majrur)',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },
    {
        id: 'tabi_majrur_athaf',
        namaAr: 'مَعْطُوفٌ عَلَى الْمَجْرُورِ',
        namaId: 'Ma\'thuf (Mengikuti Majrur)',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },
    {
        id: 'tabi_majrur_taukid',
        namaAr: 'تَوْكِيدٌ لِلْمَجْرُورِ',
        namaId: 'Taukid (Penguat Majrur)',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },
    {
        id: 'tabi_majrur_badal',
        namaAr: 'بَدَلٌ مِنَ الْمَجْرُورِ',
        namaId: 'Badal (Pengganti Majrur)',
        defaultStatus: 'jar',
        bolehJenis: ['isim_murab', 'isim_mabni'],
        kategori: 'majrurat'
    },

    // --- KEDUDUKAN FI'IL MUDHARI' ---
    {
        id: 'mudhari_tajarrud',
        namaAr: 'فِعْلٌ مُضَارِعٌ (لِتَجَرُّدِهِ عَنِ النَّاصِبِ وَالْجَازِمِ)',
        namaId: 'Fi\'il Mudhari\' Marfu\' (Sepi dari Nashib & Jazim)',
        defaultStatus: 'rafa',
        bolehJenis: ['fiil_mudhari_murab'],
        kategori: 'fiil_mudhari'
    },
    {
        id: 'mudhari_manshub',
        namaAr: 'فِعْلٌ مُضَارِعٌ (بِسَبَبِ أَدَاةِ النَّصْبِ)',
        namaId: 'Fi\'il Mudhari\' Manshub (Kemusukan Amil Nashab)',
        defaultStatus: 'nashab',
        bolehJenis: ['fiil_mudhari_murab'],
        kategori: 'fiil_mudhari'
    },
    {
        id: 'mudhari_majzum',
        namaAr: 'فِعْلٌ مُضَارِعٌ (بِسَبَبِ أَدَاةِ الْجَزْمِ)',
        namaId: 'Fi\'il Mudhari\' Majzum (Kemusukan Amil Jazm)',
        defaultStatus: 'jazm',
        bolehJenis: ['fiil_mudhari_murab'],
        kategori: 'fiil_mudhari'
    }
];

// Grup Kedudukan Sintaksis Multi-I'rab (Menghubungkan 1 Simbol Logat ke Seluruh Keadaan I'rab Terkait)
export const KEDUDUKAN_GROUPS = [
    {
        id: 'group_naat',
        namaId: "Na'at / Sifat (Semua Keadaan: Rafa', Nashab, Jar)",
        namaAr: "نَعْتٌ / صِفَةٌ (مَرْفُوعٌ، مَنْصُوبٌ، مَجْرُورٌ)",
        baseRole: 'naat',
        kategori: 'tabi',
        roles: ['tabi_marfu_naat', 'tabi_manshub_naat', 'tabi_majrur_naat']
    },
    {
        id: 'group_athaf',
        namaId: "Ma'thuf / 'Athaf (Semua Keadaan: Rafa', Nashab, Jar)",
        namaAr: "عَطْفٌ / مَعْطُوفٌ (مَرْفُوعٌ، مَنْصُوبٌ، مَجْرُورٌ)",
        baseRole: 'athaf',
        kategori: 'tabi',
        roles: ['tabi_marfu_athaf', 'tabi_manshub_athaf', 'tabi_majrur_athaf']
    },
    {
        id: 'group_badal',
        namaId: "Badal (Semua Keadaan: Rafa', Nashab, Jar)",
        namaAr: "بَدَلٌ (مَرْفُوعٌ، مَنْصُوبٌ، مَجْرُورٌ)",
        baseRole: 'badal',
        kategori: 'tabi',
        roles: ['tabi_marfu_badal', 'tabi_manshub_badal', 'tabi_majrur_badal']
    },
    {
        id: 'group_taukid',
        namaId: "Taukid (Semua Keadaan: Rafa', Nashab, Jar)",
        namaAr: "تَوْكِيدٌ (مَرْفُوعٌ، مَنْصُوبٌ، مَجْرُورٌ)",
        baseRole: 'taukid',
        kategori: 'tabi',
        roles: ['tabi_marfu_taukid', 'tabi_manshub_taukid', 'tabi_majrur_taukid']
    },
    {
        id: 'group_mudhari',
        namaId: "Fi'il Mudhari' (Semua Keadaan: Rafa', Nashab, Jazm)",
        namaAr: "فِعْلٌ مُضَارِعٌ (مَرْفُوعٌ، مَنْصُوبٌ، مَجْزُومٌ)",
        baseRole: 'mudhari',
        kategori: 'fiil_mudhari',
        roles: ['mudhari_tajarrud', 'mudhari_manshub', 'mudhari_majzum']
    }
];

export const TABI_FAMILIES = {
    naat:   ['tabi_marfu_naat', 'tabi_manshub_naat', 'tabi_majrur_naat'],
    athaf:  ['tabi_marfu_athaf', 'tabi_manshub_athaf', 'tabi_majrur_athaf'],
    badal:  ['tabi_marfu_badal', 'tabi_manshub_badal', 'tabi_majrur_badal'],
    taukid: ['tabi_marfu_taukid', 'tabi_manshub_taukid', 'tabi_majrur_taukid'],
};

/**
 * Mencari grup kedudukan berdasarkan ID grup atau kedudukan anak
 */
export function findKedudukanGroup(identifier) {
    if (!identifier) return null;
    return KEDUDUKAN_GROUPS.find(g => g.id === identifier || g.baseRole === identifier || g.roles.includes(identifier)) || null;
}

/**
 * Menyelesaikan kedudukan spesifik dari sebuah grup berdasarkan status i'rab yang diinginkan
 */
export function resolveKedudukanFromGroup(groupIdOrRole, preferredStatus = 'rafa') {
    const group = findKedudukanGroup(groupIdOrRole);
    if (!group) return groupIdOrRole;

    const statusRoleMap = {
        group_naat: { rafa: 'tabi_marfu_naat', nashab: 'tabi_manshub_naat', jar: 'tabi_majrur_naat' },
        group_athaf: { rafa: 'tabi_marfu_athaf', nashab: 'tabi_manshub_athaf', jar: 'tabi_majrur_athaf' },
        group_badal: { rafa: 'tabi_marfu_badal', nashab: 'tabi_manshub_badal', jar: 'tabi_majrur_badal' },
        group_taukid: { rafa: 'tabi_marfu_taukid', nashab: 'tabi_manshub_taukid', jar: 'tabi_majrur_taukid' },
        group_mudhari: { rafa: 'mudhari_tajarrud', nashab: 'mudhari_manshub', jazm: 'mudhari_majzum' }
    };

    const map = statusRoleMap[group.id];
    if (map && map[preferredStatus]) {
        return map[preferredStatus];
    }
    return group.roles[0];
}

export const KATEGORI_BENTUK = [
    // Isim
    { id: 'mufrad', namaAr: 'اسْمٌ مُفْرَدٌ', namaId: 'Isim Mufrad (Tunggal)', untuk: 'isim' },
    { id: 'mutsanna', namaAr: 'مُثَنًّى', namaId: 'Mutsanna (Dual)', untuk: 'isim' },
    { id: 'jamak_mudzakkar_salim', namaAr: 'جَمْعُ مُذَكَّرٍ سَالِمٌ', namaId: 'Jamak Mudzakkar Salim', untuk: 'isim' },
    { id: 'jamak_muannats_salim', namaAr: 'جَمْعُ مُؤَنَّثٍ سَالِمٌ', namaId: 'Jamak Muannats Salim', untuk: 'isim' },
    { id: 'jamak_taksir', namaAr: 'جَمْعُ تَكْسِيرٍ', namaId: 'Jamak Taksir', untuk: 'isim' },
    { id: 'asmaul_khamsah', namaAr: 'الْأَسْمَاءُ الْخَمْسَةُ', namaId: 'Asma\'ul Khamsah (أَبُو، أَخُو...)', untuk: 'isim' },
    { id: 'maqshur', namaAr: 'اسْمٌ مَقْصُورٌ', namaId: 'Isim Maqshur (Akhir Alif Lazimah, contoh: الفتى)', untuk: 'isim', isMuqaddarah: true, sebabMuqaddarah: 'taadzdzur' },
    { id: 'manqush', namaAr: 'اسْمٌ مَنْقُوصٌ', namaId: 'Isim Manqush (Akhir Ya Lazimah, contoh: القاضي)', untuk: 'isim', isMuqaddarah: true, sebabMuqaddarah: 'tsiql' },
    { id: 'ghairu_munsharif', namaAr: 'مَمْنُوعٌ مِنَ الصَّرْفِ', namaId: 'Isim Ghairu Munsharif (Tanpa Tanwin)', untuk: 'isim' },
    { id: 'mudhaf_ya_mutakallim', namaAr: 'مُضَافٌ إِلَى يَاءِ الْمُتَكَلِّمِ', namaId: 'Mudhaf ke Ya\' Mutakallim (contoh: كِتَابِي)', untuk: 'isim', isMuqaddarah: true, sebabMuqaddarah: 'isytighal' },

    // Fi'il Mudhari'
    { id: 'shahih_akhir', namaAr: 'صَحِيحُ الْآخِرِ', namaId: 'Fi\'il Shahih Akhir (Bukan Huruf \'Illat)', untuk: 'fiil' },
    { id: 'afalul_khamsah', namaAr: 'الْأَفْعَالُ الْخَمْسَةُ', namaId: 'Af\'alul Khamsah (يفعلان، تفعلان، يفعلون، تفعلون، تفعلين)', untuk: 'fiil' },
    { id: 'mutal_alif', namaAr: 'مُعْتَلُّ الْآخِرِ بِالْأَلِفِ', namaId: 'Mu\'tal Akhir Alif (contoh: يَخْشَى)', untuk: 'fiil', isMuqaddarah: true, sebabMuqaddarah: 'taadzdzur' },
    { id: 'mutal_waw_ya', namaAr: 'مُعْتَلُّ الْآخِرِ بِالْوَاوِ أَوِ الْيَاءِ', namaId: 'Mu\'tal Akhir Waw/Ya (contoh: يَدْعُو، يَرْمِي)', untuk: 'fiil', isMuqaddarah: true, sebabMuqaddarah: 'tsiql' }
];

export const TANDA_IRAB_MATRIX = {
    // 1. Isim Mufrad
    'mufrad_rafa': { tandaAr: 'الضَّمَّةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena isim mufrad' },
    'mufrad_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena isim mufrad' },
    'mufrad_jar': { tandaAr: 'الْكَسْرَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena isim mufrad' },

    // 2. Mutsanna
    'mutsanna_rafa': { tandaAr: 'الْأَلِفُ', jenis: 'niyabah', penggantiAr: 'الضَّمَّةِ', alasanAr: 'لِأَنَّهُ مُثَنًّى', alasanId: 'karena mutsanna' },
    'mutsanna_nashab': { tandaAr: 'الْيَاءُ', jenis: 'niyabah', penggantiAr: 'الْفَتْحَةِ', alasanAr: 'لِأَنَّهُ مُثَنًّى', alasanId: 'karena mutsanna' },
    'mutsanna_jar': { tandaAr: 'الْيَاءُ', jenis: 'niyabah', penggantiAr: 'الْكَسْرَةِ', alasanAr: 'لِأَنَّهُ مُثَنًّى', alasanId: 'karena mutsanna' },

    // 3. Jamak Mudzakkar Salim
    'jamak_mudzakkar_salim_rafa': { tandaAr: 'الْوَاوُ', jenis: 'niyabah', penggantiAr: 'الضَّمَّةِ', alasanAr: 'لِأَنَّهُ جَمْعُ مُذَكَّرٍ سَالِمٌ', alasanId: 'karena jamak mudzakkar salim' },
    'jamak_mudzakkar_salim_nashab': { tandaAr: 'الْيَاءُ', jenis: 'niyabah', penggantiAr: 'الْفَتْحَةِ', alasanAr: 'لِأَنَّهُ جَمْعُ مُذَكَّرٍ سَالِمٌ', alasanId: 'karena jamak mudzakkar salim' },
    'jamak_mudzakkar_salim_jar': { tandaAr: 'الْيَاءُ', jenis: 'niyabah', penggantiAr: 'الْكَسْرَةِ', alasanAr: 'لِأَنَّهُ جَمْعُ مُذَكَّرٍ سَالِمٌ', alasanId: 'karena jamak mudzakkar salim' },

    // 4. Jamak Muannats Salim
    'jamak_muannats_salim_rafa': { tandaAr: 'الضَّمَّةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena jamak muannats salim' },
    'jamak_muannats_salim_nashab': { tandaAr: 'الْكَسْرَةُ', jenis: 'niyabah', penggantiAr: 'الْفَتْحَةِ', alasanAr: 'لِأَنَّهُ جَمْعُ مُؤَنَّثٍ سَالِمٌ', alasanId: 'karena jamak muannats salim' },
    'jamak_muannats_salim_jar': { tandaAr: 'الْكَسْرَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena jamak muannats salim' },

    // 5. Jamak Taksir
    'jamak_taksir_rafa': { tandaAr: 'الضَّمَّةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena jamak taksir' },
    'jamak_taksir_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena jamak taksir' },
    'jamak_taksir_jar': { tandaAr: 'الْكَسْرَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena jamak taksir' },

    // 6. Asma'ul Khamsah
    'asmaul_khamsah_rafa': { tandaAr: 'الْوَاوُ', jenis: 'niyabah', penggantiAr: 'الضَّمَّةِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَسْمَاءِ الْخَمْسَةِ', alasanId: 'karena asma\'ul khamsah' },
    'asmaul_khamsah_nashab': { tandaAr: 'الْأَلِفُ', jenis: 'niyabah', penggantiAr: 'الْفَتْحَةِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَسْمَاءِ الْخَمْسَةِ', alasanId: 'karena asma\'ul khamsah' },
    'asmaul_khamsah_jar': { tandaAr: 'الْيَاءُ', jenis: 'niyabah', penggantiAr: 'الْكَسْرَةِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَسْمَاءِ الْخَمْسَةِ', alasanId: 'karena asma\'ul khamsah' },

    // 7. Isim Ghairu Munsharif
    'ghairu_munsharif_rafa': { tandaAr: 'الضَّمَّةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena ghairu munsharif' },
    'ghairu_munsharif_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena ghairu munsharif' },
    'ghairu_munsharif_jar': { tandaAr: 'الْفَتْحَةُ', jenis: 'niyabah', penggantiAr: 'الْكَسْرَةِ', alasanAr: 'لِأَنَّهُ مَمْنُوعٌ مِنَ الصَّرْفِ', alasanId: 'karena mamnu\' minash sharf' },

    // 8. Isim Maqshur (Muqaddarah Ta'adzdzur)
    'maqshur_rafa': { tandaAr: 'الضَّمَّةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', alasanId: 'karena ta\'adzdzur' },
    'maqshur_nashab': { tandaAr: 'الْفَتْحَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', alasanId: 'karena ta\'adzdzur' },
    'maqshur_jar': { tandaAr: 'الْكَسْرَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', alasanId: 'karena ta\'adzdzur' },

    // 9. Isim Manqush (Muqaddarah Tsiql pada Rafa & Jar, Fathah Zhahirah pada Nashab)
    'manqush_rafa': { tandaAr: 'الضَّمَّةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا الثِّقَلُ', alasanId: 'karena tsiql' },
    'manqush_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'fathah zhahirah karena ringan pada ya' },
    'manqush_jar': { tandaAr: 'الْكَسْرَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا الثِّقَلُ', alasanId: 'karena tsiql' },

    // 10. Mudhaf ila Ya'il Mutakallim (Isytighalul Mahall)
    'mudhaf_ya_mutakallim_rafa': { tandaAr: 'الضَّمَّةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا اشْتِغَالُ الْمَحَلِّ بِحَرَكَةِ الْمُنَاسَبَةِ', alasanId: 'karena isytighalul mahall' },
    'mudhaf_ya_mutakallim_nashab': { tandaAr: 'الْفَتْحَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا اشْتِغَالُ الْمَحَلِّ بِحَرَكَةِ الْمُنَاسَبَةِ', alasanId: 'karena isytighalul mahall' },
    'mudhaf_ya_mutakallim_jar': { tandaAr: 'الْكَسْرَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا اشْتِغَالُ الْمَحَلِّ بِحَرَكَةِ الْمُنَاسَبَةِ', alasanId: 'karena isytighalul mahall' },

    // 11. Fi'il Mudhari' Shahih Akhir
    'shahih_akhir_rafa': { tandaAr: 'الضَّمَّةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena shahih akhir' },
    'shahih_akhir_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'karena shahih akhir' },
    'shahih_akhir_jazm': { tandaAr: 'السُّكُونُ', jenis: 'asli', alasanAr: '', alasanId: 'karena shahih akhir' },

    // 12. Af'alul Khamsah (Tsubut Nun / Hadzf Nun)
    'afalul_khamsah_rafa': { tandaAr: 'ثُبُوتُ النُّونِ', jenis: 'niyabah', penggantiAr: 'الضَّمَّةِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ', alasanId: 'tsubut nun (af\'alul khamsah)' },
    'afalul_khamsah_nashab': { tandaAr: 'حَذْفُ النُّونِ', jenis: 'niyabah', penggantiAr: 'الْفَتْحَةِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ', alasanId: 'hadzf nun (af\'alul khamsah)' },
    'afalul_khamsah_jazm': { tandaAr: 'حَذْفُ النُّونِ', jenis: 'niyabah', penggantiAr: 'السُّكُونِ', alasanAr: 'لِأَنَّهُ مِنَ الْأَفْعَالِ الْخَمْسَةِ', alasanId: 'hadzf nun (af\'alul khamsah)' },

    // 13. Fi'il Mu'tal Akhir Alif
    'mutal_alif_rafa': { tandaAr: 'الضَّمَّةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', alasanId: 'ta\'adzdzur' },
    'mutal_alif_nashab': { tandaAr: 'الْفَتْحَةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', alasanId: 'ta\'adzdzur' },
    'mutal_alif_jazm': { tandaAr: 'حَذْفُ حَرْفِ الْعِلَّةِ', jenis: 'niyabah', penggantiAr: 'السُّكُونِ', alasanAr: 'وَهُوَ الْأَلِفُ', alasanId: 'hadzf harf \'illat' },

    // 14. Fi'il Mu'tal Akhir Waw / Ya
    'mutal_waw_ya_rafa': { tandaAr: 'الضَّمَّةُ الْمُقَدَّرَةُ', jenis: 'muqaddarah', sebabAr: 'مَنَعَ مِنْ ظُهُورِهَا الثِّقَلُ', alasanId: 'tsiql' },
    'mutal_waw_ya_nashab': { tandaAr: 'الْفَتْحَةُ', jenis: 'asli', alasanAr: '', alasanId: 'fathah zhahirah karena ringan pada waw dan ya' },
    'mutal_waw_ya_jazm': { tandaAr: 'حَذْفُ حَرْفِ الْعِلَّةِ', jenis: 'niyabah', penggantiAr: 'السُّكُونِ', alasanAr: 'وَهُوَ الْوَاوُ أَوِ الْيَاءُ', alasanId: 'hadzf harf \'illat' }
};

export const CONTOH_KALIMAT_LATIHAN = [
    {
        judul: 'Jumlah Ismiyyah Sederhana',
        teks: 'الْعِلْمُ نُورٌ',
        kataContoh: [
            { teks: 'الْعِلْمُ', jenis: 'isim_murab', kedudukan: 'mubtada', kategori: 'mufrad', status: 'rafa' },
            { teks: 'نُورٌ', jenis: 'isim_murab', kedudukan: 'khabar', kategori: 'mufrad', status: 'rafa' }
        ]
    },
    {
        judul: 'Jumlah Fi\'liyyah dengan Fa\'il & Maf\'ul',
        teks: 'ضَرَبَ زَيْدٌ عَمْرًا',
        kataContoh: [
            { teks: 'ضَرَبَ', jenis: 'fiil_madhi', bina: 'fath' },
            { teks: 'زَيْدٌ', jenis: 'isim_murab', kedudukan: 'fail', kategori: 'mufrad', status: 'rafa' },
            { teks: 'عَمْرًا', jenis: 'isim_murab', kedudukan: 'maful_bih', kategori: 'mufrad', status: 'nashab' }
        ]
    },
    {
        judul: 'Mutsanna (Dua Pelajar Membaca Dua Buku)',
        teks: 'قَرَأَ الطَّالِبَانِ الْكِتَابَيْنِ',
        kataContoh: [
            { teks: 'قَرَأَ', jenis: 'fiil_madhi', bina: 'fath' },
            { teks: 'الطَّالِبَانِ', jenis: 'isim_murab', kedudukan: 'fail', kategori: 'mutsanna', status: 'rafa' },
            { teks: 'الْكِتَابَيْنِ', jenis: 'isim_murab', kedudukan: 'maful_bih', kategori: 'mutsanna', status: 'nashab' }
        ]
    },
    {
        judul: 'Jamak Mudzakkar Salim & Huruf Jar',
        teks: 'سَلَّمْتُ عَلَى الْمُعَلِّمِينَ',
        kataContoh: [
            { teks: 'سَلَّمْتُ', jenis: 'fiil_madhi', bina: 'sukun' },
            { teks: 'عَلَى', jenis: 'harf', subJenis: 'harf_jar', bina: 'sukun' },
            { teks: 'الْمُعَلِّمِينَ', jenis: 'isim_murab', kedudukan: 'majrur_bil_harf', kategori: 'jamak_mudzakkar_salim', status: 'jar' }
        ]
    },
    {
        judul: 'Surat Al-Fatihah (Ayat 2)',
        teks: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        kataContoh: [
            { teks: 'الْحَمْدُ', jenis: 'isim_murab', kedudukan: 'mubtada', kategori: 'mufrad', status: 'rafa' },
            { teks: 'لِلَّهِ', jenis: 'isim_murab', kedudukan: 'majrur_bil_harf', kategori: 'mufrad', status: 'jar' },
            { teks: 'رَبِّ', jenis: 'isim_murab', kedudukan: 'tabi_majrur_naat', kategori: 'mufrad', status: 'jar' },
            { teks: 'الْعَالَمِينَ', jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', kategori: 'jamak_mudzakkar_salim', status: 'jar' }
        ]
    },
    {
        judul: 'Khabar Jumlah Fi\'liyyah',
        teks: 'زَيْدٌ يَقْرَأُ الْكِتَابَ',
        kataContoh: [
            { teks: 'زَيْدٌ', jenis: 'isim_murab', kedudukan: 'mubtada', kategori: 'mufrad', status: 'rafa' },
            { teks: 'يَقْرَأُ', jenis: 'fiil_mudhari_murab', kategori: 'shahih_akhir', status: 'rafa' },
            { teks: 'الْكِتَابَ', jenis: 'isim_murab', kedudukan: 'maful_bih', kategori: 'mufrad', status: 'nashab' }
        ],
        jumlahContoh: [
            {
                id: 'jml_sample_1',
                tipeStruktur: 'filiyyah',
                kategoriMahall: 'laha_mahall',
                kedudukanId: 'khabar_mubtada',
                customText: 'يَقْرَأُ الْكِتَابَ',
                startTokenIdx: 1,
                endTokenIdx: 2
            }
        ]
    },
    {
        judul: 'Maqul al-Qaul (Klausul Ucapan)',
        teks: 'قَالَ إِنِّي عَبْدُ اللَّهِ',
        kataContoh: [
            { teks: 'قَالَ', jenis: 'fiil_madhi', bina: 'fath' },
            { teks: 'إِنِّي', jenis: 'harf', subJenis: 'harf_taukid', bina: 'fath' },
            { teks: 'عَبْدُ', jenis: 'isim_murab', kedudukan: 'khabaru_inna', kategori: 'mufrad', status: 'rafa', isMudhaf: true },
            { teks: 'اللَّهِ', jenis: 'isim_murab', kedudukan: 'mudhaf_ilaih', kategori: 'mufrad', status: 'jar' }
        ],
        jumlahContoh: [
            {
                id: 'jml_sample_2',
                tipeStruktur: 'ismiyyah',
                kategoriMahall: 'laha_mahall',
                kedudukanId: 'maful_bih',
                customText: 'إِنِّي عَبْدُ اللَّهِ',
                startTokenIdx: 1,
                endTokenIdx: 3
            }
        ]
    }
];
