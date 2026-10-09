// Daftar Profil Gaya I'rab Bawaan (Default Presets)
// Pengguna / Super Admin dapat mengedit template, menambah profil baru, atau menghapus profil kustom.

export const DEFAULT_PROFILES = [
    {
        id: 'lengkap',
        name: 'Standar Madrasah (Lengkap)',
        description: 'Format baku formal yang biasa diajarkan di madrasah dan kitab nahwu modern (dengan sebutan tanda dan "عَلَى آخِرِهِ").',
        isDefault: true,
        isSystem: true,
        templates: {
            // Isim Mu'rab tanda asli (misal: مُبْتَدَأٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ عَلَى آخِرِهِ)
            isim_murab_asli: '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ.',

            // Isim Mu'rab tanda pengganti / niyabah (misal: ... وَعَلَامَةُ رَفْعِهِ الْأَلِفُ نِيَابَةً عَنِ الضَّمَّةِ؛ لِأَنَّهُ مُثَنًّى)
            isim_murab_niyabah: '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} نِيَابَةً عَنِ {pengganti_ar}؛ {alasan_ar}.',

            // Isim Mu'rab tanda muqaddarah (misal: ... وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الْمُقَدَّرَةُ عَلَى آخِرِهِ مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ)
            isim_murab_muqaddarah: '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}.',

            // Isim Mabni (misal: ضَمِيرٌ مُتَّصِلٌ مَبْنِيٌّ عَلَى الضَّمِّ فِي مَحَلِّ رَفْعٍ فَاعِلٌ)
            isim_mabni: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar} {kedudukan_ar}.',

            // Fi'il Madhi (misal: فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى الْفَتْحِ لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ)
            fiil_madhi: 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ{fathah_taqdir}.',

            // Fi'il Mudhari' Mu'rab Asli (misal: فِعْلٌ مُضَارِعٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ عَلَى آخِرِهِ)
            fiil_mudhari_asli: 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ{sabab_mudhari}.',

            // Fi'il Mudhari' Niyabah (Af'alul Khamsah / Mu'tal jazm)
            fiil_mudhari_niyabah: 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar}{pengganti_frasa}؛ {alasan_ar}.',

            // Fi'il Mudhari' Muqaddarah
            fiil_mudhari_muqaddarah: 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}.',

            // Fi'il Mudhari' Mabni (Nun Taukid / Niswah)
            fiil_mudhari_mabni: 'فِعْلٌ مُضَارِعٌ مَبْنِيٌّ عَلَى {bina_ar} لِاتِّصَالِهِ بِـ({sabab_bina_mudhari}) فِي مَحَلِّ {status_shighat_ar}.',

            // Fi'il Amr
            fiil_amr: 'فِعْلُ أَمْرٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.',

            // Huruf
            harf: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.'
        }
    },
    {
        id: 'ringkas',
        name: 'Standar Pesantren (Ringkas)',
        description: 'Format ringkas yang lazim dipakai dalam pengajian bandongan/sorogan kitab kuning tradisional (langsung menyebut tanda "بِـ...").',
        isDefault: false,
        isSystem: true,
        templates: {
            isim_murab_asli: '{kedudukan_ar} {status_ar} {tanda_bi_ar} الظَّاهِرَةِ.',
            isim_murab_niyabah: '{kedudukan_ar} {status_ar} {tanda_bi_ar} نِيَابَةً عَنِ {pengganti_ar}.',
            isim_murab_muqaddarah: '{kedudukan_ar} {status_ar} {tanda_bi_ar} {sebab_muqaddarah_ar}.',
            isim_mabni: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar} {kedudukan_ar}.',
            fiil_madhi: 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى {bina_ar}.',
            fiil_mudhari_asli: 'فِعْلٌ مُضَارِعٌ {status_ar} {tanda_bi_ar} الظَّاهِرَةِ.',
            fiil_mudhari_niyabah: 'فِعْلٌ مُضَارِعٌ {status_ar} {tanda_bi_ar}.',
            fiil_mudhari_muqaddarah: 'فِعْلٌ مُضَارِعٌ {status_ar} {tanda_bi_ar}.',
            fiil_mudhari_mabni: 'فِعْلٌ مُضَارِعٌ مَبْنِيٌّ عَلَى {bina_ar}.',
            fiil_amr: 'فِعْلُ أَمْرٍ مَبْنِيٌّ عَلَى {bina_ar}.',
            harf: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar}.'
        }
    },
    {
        id: 'talil',
        name: 'Mufashshal (Detail dengan Ta\'lil)',
        description: 'Format sangat mendalam dengan penyebutan \'illat, amil pemicu, dan taqdir fa\'il/amr.',
        isDefault: false,
        isSystem: true,
        templates: {
            isim_murab_asli: '{kedudukan_ar} {status_ar}، وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ؛ لِأَنَّهُ {kategori_ar}.',
            isim_murab_niyabah: '{kedudukan_ar} {status_ar}، وَعَلَامَةُ {mashdar_ar} {tanda_ar} نِيَابَةً عَنِ {pengganti_ar}؛ {alasan_ar}.',
            isim_murab_muqaddarah: '{kedudukan_ar} {status_ar}، وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}؛ لِأَنَّهُ {kategori_ar}.',
            isim_mabni: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar} {kedudukan_ar}.',
            fiil_madhi: 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.',
            fiil_mudhari_asli: 'فِعْلٌ مُضَارِعٌ {status_ar} لِتَجَرُّدِهِ عَنِ النَّاصِبِ وَالْجَازِمِ، وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ.',
            fiil_mudhari_niyabah: 'فِعْلٌ مُضَارِعٌ {status_ar}، وَعَلَامَةُ {mashdar_ar} {tanda_ar}؛ {alasan_ar}.',
            fiil_mudhari_muqaddarah: 'فِعْلٌ مُضَارِعٌ {status_ar}، وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}.',
            fiil_mudhari_mabni: 'فِعْلٌ مُضَارِعٌ مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar}.',
            fiil_amr: 'فِعْلُ أَمْرٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.',
            harf: '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.'
        }
    }
];
