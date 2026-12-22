// Modul Aturan Hubungan Antar-Kata (Ta'alluq Jar-Majrur/Zharf, Tabi'-Matbu', dan Idhafah)

export const TAALLUQ_TYPES = [
    {
        id: 'mutaalliq_bil_fiil',
        labelAr: 'مُتَعَلِّقٌ بِالْفِعْلِ',
        labelId: 'Muta\'alliq ke Fi\'il / Kata Kerja',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ بِالْفِعْلِ «{target}».',
        templateId: 'Syibhul jumlah muta\'alliq ke fi\'il «{target}».'
    },
    {
        id: 'mutaalliq_bis_shifah',
        labelAr: 'مُتَعَلِّقٌ بِشِبْهِ الْفِعْلِ (اسْمُ فَاعِلٍ / مَفْعُولٍ)',
        labelId: 'Muta\'alliq ke Isim Musytaq (Sifat/Fa\'il/Maf\'ul)',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ بِشِبْهِ الْفِعْلِ «{target}».',
        templateId: 'Syibhul jumlah muta\'alliq ke isim musytaq «{target}».'
    },
    {
        id: 'mustaqarr_khabar',
        labelAr: 'فِي مَحَلِّ رَفْعٍ خَبَرٌ (تَقْدِيرُهُ: مُسْتَقِرٌّ)',
        labelId: 'Sebagai Khabar Syibhul Jumlah (Taqdir: mustaqirr)',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ {mahall_khabar_ar} (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرٌّ).',
        templateId: 'Syibhul jumlah menempati posisi {mahall_khabar_id}.'
    },
    {
        id: 'mustaqarr_hal',
        labelAr: 'فِي مَحَلِّ نَصْبٍ حَالٌ (تَقْدِيرُهُ: مُسْتَقِرًّا)',
        labelId: 'Sebagai Hal Syibhul Jumlah (setelah isim ma\'rifah)',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ نَصْبٍ حَالٌ (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرًّا).',
        templateId: 'Syibhul jumlah menempati posisi nashab sebagai hal.'
    },
    {
        id: 'mustaqarr_shifat',
        labelAr: 'فِي مَحَلِّ ... نَعْتٌ (تَقْدِيرُهُ: مُسْتَقِرٌّ)',
        labelId: 'Sebagai Na\'at / Sifat Syibhul Jumlah (setelah isim nakirah)',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ {status_mahall_ar} نَعْتٌ (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرٌّ).',
        templateId: 'Syibhul jumlah menempati posisi {status_mahall_id} sebagai na\'at/sifat.'
    },
    {
        id: 'shilah_maushul',
        labelAr: 'صِلَةُ الْمَوْصُولِ لَا مَحَلَّ لَهَا',
        labelId: 'Sebagai Shilah Maushul (setelah isim maushul)',
        templateAr: 'وَشِبْهُ الْجُمْلَةِ صِلَةُ الْمَوْصُولِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.',
        templateId: 'Syibhul jumlah sebagai shilah maushul.'
    }
];

export const TABI_TYPES = [
    {
        id: 'naat',
        labelAr: 'نَعْتٌ / صِفَةٌ',
        labelId: 'Na\'at / Sifat',
        prefixAr: 'نَعْتٌ لِـ«{target}»',
        prefixId: 'Na\'at (sifat) dari «{target}»'
    },
    {
        id: 'athaf',
        labelAr: 'مَعْطُوفٌ (بِحَرْفِ الْعَطْفِ)',
        labelId: 'Ma\'thuf (\'Athaf Nasaq)',
        prefixAr: 'مَعْطُوفٌ عَلَى «{target}»',
        prefixId: 'Ma\'thuf mengikuti «{target}»'
    },
    {
        id: 'taukid',
        labelAr: 'تَوْكِيدٌ مَعْنَوِيٌّ / لَفْظِيٌّ',
        labelId: 'Taukid (Penguat)',
        prefixAr: 'تَوْكِيدٌ لِـ«{target}»',
        prefixId: 'Taukid dari «{target}»'
    },
    {
        id: 'badal',
        labelAr: 'بَدَلٌ',
        labelId: 'Badal (Pengganti)',
        prefixAr: 'بَدَلٌ مِنْ «{target}»',
        prefixId: 'Badal dari «{target}»'
    }
];
