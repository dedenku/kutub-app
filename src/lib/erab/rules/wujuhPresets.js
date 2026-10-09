// Preset Kasus Nahwu Populer yang Memiliki Lebih dari Satu Wajah I'rab (Jawaz al-Wajhain / Khilaf)

export const PRESET_WUJUH_POPULER = [
    {
        id: 'istitsna_manfi_tam',
        judul: 'Mustatsna vs Badal (Istitsna\' Manfi Tam)',
        deskripsi: 'Pada kalimat negatif utuh (misal: مَا قَامَ أَحَدٌ إِلَّا زَيْدٌ/زَيْدًا), isim setelah illa boleh manshub sebagai mustatsna atau marfu\'/majrur sebagai badal.',
        contohKalimat: 'مَا قَامَ أَحَدٌ إِلَّا زَيْدٌ',
        kataTarget: 'زَيْدٌ',
        wujuh: [
            {
                id: 'w_1',
                label: 'الْوَجْهُ الْأَوَّلُ (الْبَدَلِيَّةُ)',
                catatan: 'عَلَى لُغَةِ تَمِيمٍ (الْإِتْبَاعُ أَرْجَحُ)',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'tabi_marfu_badal',
                    status: 'rafa',
                    kategori: 'mufrad',
                    tabi: { ada: true, tipe: 'badal', targetText: 'أَحَدٌ' }
                }
            },
            {
                id: 'w_2',
                label: 'الْوَجْهُ الثَّانِي (الِاسْتِثْنَاءُ)',
                catatan: 'عَلَى لُغَةِ أَهْلِ الْحِجَازِ (نَصْبٌ عَلَى الِاسْتِثْنَاءِ)',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'mustatsna',
                    status: 'nashab',
                    kategori: 'mufrad'
                }
            }
        ]
    },
    {
        id: 'harf_jar_zaid',
        judul: 'Majrur Lafdzan vs Marfu\' Mahallan (Huruf Jar Zaid)',
        deskripsi: 'Kata yang dimasuki huruf jar tambahan (misal: مَا جَاءَنِي مِنْ أَحَدٍ), berstatus majrur lafdzan dan marfu\' fa\'il secara mahall.',
        contohKalimat: 'مَا جَاءَنِي مِنْ أَحَدٍ',
        kataTarget: 'أَحَدٍ',
        wujuh: [
            {
                id: 'w_1',
                label: 'الْوَجْهُ الْأَوَّلُ (بِاعْتِبَارِ اللَّفْظِ)',
                catatan: 'مَجْرُورٌ لَفْظًا بِحَرْفِ الْجَرِّ الزَّائِدِ',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'majrur_bil_harf',
                    status: 'jar',
                    kategori: 'mufrad'
                }
            },
            {
                id: 'w_2',
                label: 'الْوَجْهُ الثَّانِي (بِاعْتِبَارِ الْمَحَلِّ)',
                catatan: 'فَاعِلٌ مَجْرُورٌ لَفْظًا مَرْفُوعٌ مَحَلًّا',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'fail',
                    status: 'rafa',
                    kategori: 'mufrad'
                }
            }
        ]
    },
    {
        id: 'khushush_nimah',
        judul: 'Khushush bi al-Madh (Ni\'ma ar-Rajulu Zaidun)',
        deskripsi: 'Isim khusus setelah ni\'ma/bi\'sa bisa di-i\'rab sebagai Mubtada\' Muakhkhar atau Khabar dari Mubtada\' Mahdzuf.',
        contohKalimat: 'نِعْمَ الرَّجُلُ زَيْدٌ',
        kataTarget: 'زَيْدٌ',
        wujuh: [
            {
                id: 'w_1',
                label: 'الْوَجْهُ الْأَوَّلُ (مُبْتَدَأٌ مُؤَخَّرٌ)',
                catatan: 'وَالْجُمْلَةُ قَبْلَهُ فِي مَحَلِّ رَفْعٍ خَبَرٌ مُقَدَّمٌ',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'mubtada',
                    status: 'rafa',
                    kategori: 'mufrad'
                }
            },
            {
                id: 'w_2',
                label: 'الْوَجْهُ الثَّانِي (خَبَرٌ لِمُبْتَدَأٍ مَحْذُوفٍ)',
                catatan: 'تَقْدِيرُهُ: هُوَ زَيْدٌ',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'khabar',
                    status: 'rafa',
                    kategori: 'mufrad'
                }
            }
        ]
    },
    {
        id: 'maful_mutlaq_hal',
        judul: 'Maf\'ul Muthlaq vs Hal (Masdar Manshub)',
        deskripsi: 'Masdar yang menerangkan keadaan (misal: قَتَلَهُ صَبْرًا) bisa berstatus Maf\'ul Muthlaq atau Hal.',
        contohKalimat: 'قَتَلَهُ صَبْرًا',
        kataTarget: 'صَبْرًا',
        wujuh: [
            {
                id: 'w_1',
                label: 'الْوَجْهُ الْأَوَّلُ (مَفْعُولٌ مُطْلَقٌ)',
                catatan: 'نَائِبٌ عَنِ الْمَصْدَرِ بِمَعْنَى مَصْبُورًا',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'maful_muthlaq',
                    status: 'nashab',
                    kategori: 'mufrad'
                }
            },
            {
                id: 'w_2',
                label: 'الْوَجْهُ الثَّانِي (حَالٌ)',
                catatan: 'مَصْدَرٌ فِي مَوْضِعِ اسْمِ الْفَاعِلِ (أَيْ صَابِرًا)',
                pilihan: {
                    jenis: 'isim_murab',
                    kedudukan: 'hal',
                    status: 'nashab',
                    kategori: 'mufrad'
                }
            }
        ]
    }
];
