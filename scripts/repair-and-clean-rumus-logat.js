import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicNumber = (num) => {
    return String(num).split('').map(d => arabicDigits[d] || d).join('');
};

// 1. Ambil data 48 asli dari commit git 34d808c
console.log('🔄 Membaca data 48 rumus logat asli dari riwayat git 34d808c...');
const origJson = JSON.parse(execSync('git show 34d808c:src/data/rumus-logat.json', { maxBuffer: 10 * 1024 * 1024 }).toString());
const origList = origJson.rumuzList;

// 2. Mapping kedudukan nahwu untuk 18 entri pertama
const KEDUDUKAN_MAP_EXISTING = {
    'rumuz-1': 'mubtada',
    'rumuz-2': 'khabar',
    'rumuz-3': 'fail',
    'rumuz-4': 'naibul_fail',
    'rumuz-5': 'ismu_kana',
    'rumuz-6': 'khabaru_kana',
    'rumuz-7': 'ismu_inna',
    'rumuz-8': 'khabaru_inna',
    'rumuz-9': 'maful_bih',
    'rumuz-10': 'maful_maah',
    'rumuz-11': 'maful_liahlih',
    'rumuz-12': 'maful_muthlaq',
    'rumuz-13': 'zharf_zaman',
    'rumuz-15': 'tabi_marfu_naat',
    'rumuz-18': 'tabi_marfu_badal',
    'rumuz-19': 'hal',
    'rumuz-23': 'tabi_marfu_athaf',
    'rumuz-28': 'tamyiz'
};

// 3. Perbaikan terjemahan nama Latin yang sebelumnya salah copy-paste di commit d3e52ab
const LATIN_CORRECTIONS = {
    'rumuz-26': 'Ikhtishash',
    'rumuz-29': "Mufadhdhal 'Alaih",
    'rumuz-30': 'Jamak',
    'rumuz-31': 'Nafi',
    'rumuz-40': 'Mushannif',
    'rumuz-42': 'Syarih',
    'rumuz-49': 'Nisbah'
};

const cleanedOrigList = origList.map((item, idx) => {
    const kid = KEDUDUKAN_MAP_EXISTING[item.id] || null;
    const latinName = LATIN_CORRECTIONS[item.id] || item.alMusyarIlaihLatin || item.kedudukanLatin || item.name || '';
    const alMusyar = item.alMusyarIlaih || item.al_musyar_ilaih || '';
    const alIrab = item.alIrab || item.al_irab || '-';

    return {
        id: item.id,
        no: idx + 1,
        no_arabic: toArabicNumber(idx + 1),
        noArabic: toArabicNumber(idx + 1),
        symbol: item.symbol,
        position: item.position || 'fawqaha',
        position_label: item.positionLabel || (item.position === 'tahtaha' ? 'Bawah (تحتها)' : item.position === 'hidzaaha' ? 'Samping (حذاءها)' : 'Atas (فوقها)'),
        makan_arab: item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا'),
        al_musyar_ilaih: alMusyar,
        alMusyarIlaih: alMusyar,
        al_musyar_ilaih_latin: latinName,
        kedudukanLatin: latinName,
        al_irab: alIrab,
        alIrab: alIrab,
        kategori: item.kategori || 'Lainnya',
        kategori_id: item.kategori_id || 'lainnya',
        kedudukan_id: kid,
        show_in_table: true,
        showInTable: true,
        makna_pegon_indo: item.maknaPegonIndo || item.makna_pegon_indo || '',
        maknaPegonIndo: item.maknaPegonIndo || item.makna_pegon_indo || '',
        makna_indo_latin: item.maknaIndoLatin || item.makna_indo_latin || '',
        makna_pegon_sunda: item.maknaPegonSunda || item.makna_pegon_sunda || '',
        maknaPegonSunda: item.maknaPegonSunda || item.makna_pegon_sunda || '',
        makna_sunda_latin: item.maknaSundaLatin || item.makna_sunda_latin || '',
        contoh: item.contoh || '',
        contoh_words: item.contohWords || item.contoh_words || [],
        contohWords: item.contohWords || item.contoh_words || [],
        keterangan: item.keterangan || '',
        is_in_palette: item.is_in_palette !== undefined ? item.is_in_palette : true,
        isInPalette: item.isInPalette !== undefined ? item.isInPalette : true
    };
});

// 4. Tambahkan 8 kedudukan nahwu baru yang unik dari wizard i'rab
const NEW_DISTINCT_ITEMS = [
    {
        id: 'rumuz-majrur-bil-harf',
        symbol: 'ج',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ',
        alMusyarIlaih: 'اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ',
        al_musyar_ilaih_latin: 'Isim Majrur oleh Huruf Jar',
        kedudukanLatin: 'Isim Majrur oleh Huruf Jar',
        al_irab: 'مَجْرُورٌ',
        alIrab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'majrur_bil_harf',
        makna_pegon_indo: 'إِيڠْ / دَالَمْ',
        maknaPegonIndo: 'إِيڠْ / دَالَمْ',
        makna_indo_latin: 'ing / dalem',
        makna_pegon_sunda: 'kana / di / dina',
        maknaPegonSunda: 'kana / di / dina',
        makna_sunda_latin: 'kana / di / dina',
        contoh: 'عَلَى أُمُورِ[ج] الدُّنْيَا',
        contoh_words: [
            { text: 'عَلَى' },
            {
                text: 'أُمُورِ',
                simbol_logat: [{ symbol: 'ج', position: 'bottom-right' }],
                simbol: 'ج',
                position: 'bottom-right'
            },
            { text: 'الدُّنْيَا' }
        ],
        keterangan: 'اَلِاسْمُ الْمَجْرُورُ بِحَرْفِ الْجَرِّ : هُوَ الِاسْمُ الَّذِي دَخَلَ عَلَيْهِ حَرْفٌ مِنْ حُرُوفِ الْجَرِّ.;Isim yang dijarkan karena kemasukan salah satu huruf jar.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'ج (مَجْرُور)'
    },
    {
        id: 'rumuz-mudhaf-ilaih',
        symbol: 'مض',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'مُضَافٌ إِلَيْهِ',
        alMusyarIlaih: 'مُضَافٌ إِلَيْهِ',
        al_musyar_ilaih_latin: 'Mudhaf Ilaih',
        kedudukanLatin: 'Mudhaf Ilaih',
        al_irab: 'مَجْرُورٌ',
        alIrab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'mudhaf_ilaih',
        makna_pegon_indo: 'سِيڠْ / نْيَا',
        maknaPegonIndo: 'سِيڠْ / نْيَا',
        makna_indo_latin: 'sing / nya',
        makna_pegon_sunda: 'anu',
        maknaPegonSunda: 'anu',
        makna_sunda_latin: 'anu',
        contoh: 'كِتَابُ زَيْدٍ[مض]',
        contoh_words: [
            { text: 'كِتَابُ' },
            {
                text: 'زَيْدٍ',
                simbol_logat: [{ symbol: 'مض', position: 'bottom-right' }],
                simbol: 'مض',
                position: 'bottom-right'
            }
        ],
        keterangan: 'اَلْمُضَافُ إِلَيْهِ : هُوَ كُلُّ اسْمٍ نُسِبَ إِلَيْهِ اسْمٌ قَبْلَهُ.;Isim yang disandari oleh isim sebelumnya.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'مض (مُضَاف إِلَيْه)'
    },
    {
        id: 'rumuz-mustatsna',
        symbol: 'است',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'مُسْتَثْنَى',
        alMusyarIlaih: 'مُسْتَثْنَى',
        al_musyar_ilaih_latin: 'Mustatsna',
        kedudukanLatin: 'Mustatsna',
        al_irab: 'مَنْصُوبٌ',
        alIrab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'mustatsna',
        makna_pegon_indo: 'أَنْجَابِي / كِجُوَالِي',
        maknaPegonIndo: 'أَنْجَابِي / كِجُوَالِي',
        makna_indo_latin: 'angjaba / kejawali',
        makna_pegon_sunda: 'anging / lian ti',
        maknaPegonSunda: 'anging / lian ti',
        makna_sunda_latin: 'anging / lian ti',
        contoh: 'قَامَ الْقَوْمُ إِلَّا زَيْدًا[است]',
        contoh_words: [
            { text: 'قَامَ' },
            { text: 'الْقَوْمُ' },
            { text: 'إِلَّا' },
            {
                text: 'زَيْدًا',
                simbol_logat: [{ symbol: 'است', position: 'top-right' }],
                simbol: 'است',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلْمُسْتَثْنَى : هُوَ الِاسْمُ الْمَنْصُوبُ الْوَاقِعُ بَعْدَ أَدَاةِ الِاسْتِثْنَاءِ.;Isim yang dikecualikan dengan menggunakan huruf istitsna\'.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'است (مُسْتَثْنَى)'
    },
    {
        id: 'rumuz-munada',
        symbol: 'ندا',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'مُنَادَى',
        alMusyarIlaih: 'مُنَادَى',
        al_musyar_ilaih_latin: 'Munada',
        kedudukanLatin: 'Munada',
        al_irab: 'مَنْصُوبٌ',
        alIrab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'munada',
        makna_pegon_indo: 'هَيْ / وَهَايْ',
        maknaPegonIndo: 'هَيْ / وَهَايْ',
        makna_indo_latin: 'hey / wahai',
        makna_pegon_sunda: 'hé / yeuh',
        maknaPegonSunda: 'hé / yeuh',
        makna_sunda_latin: 'he / yeuh',
        contoh: 'يَا عَبْدَ[ندا] اللهِ',
        contoh_words: [
            { text: 'يَا' },
            {
                text: 'عَبْدَ',
                simbol_logat: [{ symbol: 'ندا', position: 'top-right' }],
                simbol: 'ندا',
                position: 'top-right'
            },
            { text: 'اللهِ' }
        ],
        keterangan: 'اَلْمُنَادَى : هُوَ الِاسْمُ الْمَطْلُوبُ إِقْبَالُهُ بِحَرْفٍ مِنْ حُرُوفِ النِّدَاءِ.;Isim yang dipanggil dengan huruf nida\'.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'ندا (مُنَادَى)'
    },
    {
        id: 'rumuz-taukid',
        symbol: 'كد',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'تَوْكِيدٌ',
        alMusyarIlaih: 'تَوْكِيدٌ',
        al_musyar_ilaih_latin: 'Taukid',
        kedudukanLatin: 'Taukid',
        al_irab: 'تَابِعٌ',
        alIrab: 'تَابِعٌ',
        kategori: 'Majrurat & Tawabi\'',
        kategori_id: 'tawabi',
        kedudukan_id: 'tabi_marfu_taukid',
        makna_pegon_indo: 'بِيبِينَا / سَتَمَنَّهُوْ',
        maknaPegonIndo: 'بِيبِينَا / سَتَمَنَّهُوْ',
        makna_indo_latin: 'pancen / satemenna',
        makna_pegon_sunda: 'bener-bener / tegesna',
        maknaPegonSunda: 'bener-bener / tegesna',
        makna_sunda_latin: 'bener-bener / tegesna',
        contoh: 'جَاءَ زَيْدٌ نَفْسُهُ[كد]',
        contoh_words: [
            { text: 'جَاءَ' },
            { text: 'زَيْدٌ' },
            {
                text: 'نَفْسُهُ',
                simbol_logat: [{ symbol: 'كد', position: 'top-right' }],
                simbol: 'كد',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلتَّوْكِيدُ : تَابِعٌ لِلْمُؤَكَّدِ فِي رَفْعِهِ وَنَصْبِهِ وَخَفْضِهِ وَتَعْرِيفِهِ.;Taukid adalah kata penguat yang mengikuti kata yang dikuatkan.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30',
        palette_label: 'كد (تَوْكِيد)'
    },
    {
        id: 'rumuz-mudhari-tajarrud',
        symbol: 'فع',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'فِعْلٌ مُضَارِعٌ مَرْفُوعٌ',
        alMusyarIlaih: 'فِعْلٌ مُضَارِعٌ مَرْفُوعٌ',
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Marfu\'',
        kedudukanLatin: 'Fi\'il Mudhari\' Marfu\'',
        al_irab: 'مَرْفُوعٌ',
        alIrab: 'مَرْفُوعٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_tajarrud',
        makna_pegon_indo: 'لاَكِي / سِدَڠْ',
        maknaPegonIndo: 'لاَكِي / سِدَڠْ',
        makna_indo_latin: 'lagi / sedang',
        makna_pegon_sunda: 'keur / baris',
        maknaPegonSunda: 'keur / baris',
        makna_sunda_latin: 'keur / baris',
        contoh: 'يَضْرِبُ[فع] زَيْدٌ',
        contoh_words: [
            {
                text: 'يَضْرِبُ',
                simbol_logat: [{ symbol: 'فع', position: 'top-right' }],
                simbol: 'فع',
                position: 'top-right'
            },
            { text: 'زَيْدٌ' }
        ],
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَرْفُوعُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ تَجَرَّدَ عَنِ النَّاصِبِ وَالْجَازِمِ.;Fi\'il mudhari\' yang dihukumi rafa\' karena sunyi dari amil nashab dan jazm.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30',
        palette_label: 'فع (مُضَارِع)'
    },
    {
        id: 'rumuz-mudhari-manshub',
        symbol: 'فص',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'فِعْلٌ مُضَارِعٌ مَنْصُوبٌ',
        alMusyarIlaih: 'فِعْلٌ مُضَارِعٌ مَنْصُوبٌ',
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Manshub',
        kedudukanLatin: 'Fi\'il Mudhari\' Manshub',
        al_irab: 'مَنْصُوبٌ',
        alIrab: 'مَنْصُوبٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_manshub',
        makna_pegon_indo: 'يَنْ / أَنْ',
        maknaPegonIndo: 'يَنْ / أَنْ',
        makna_indo_latin: 'yen / an',
        makna_pegon_sunda: 'yén / panceg',
        maknaPegonSunda: 'yén / panceg',
        makna_sunda_latin: 'yen / panceg',
        contoh: 'لَنْ يَضْرِبَ[فص]',
        contoh_words: [
            { text: 'لَنْ' },
            {
                text: 'يَضْرِبَ',
                simbol_logat: [{ symbol: 'فص', position: 'top-right' }],
                simbol: 'فص',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَنْصُوبُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ دَخَلَ عَلَيْهِ حَرْفٌ مِنْ حُرُوفِ النَّصْبِ.;Fi\'il mudhari\' yang dinashabkan oleh amil nashab.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30',
        palette_label: 'فص (مُضَارِع مَنْصُوب)'
    },
    {
        id: 'rumuz-mudhari-majzum',
        symbol: 'فز',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'فِعْلٌ مُضَارِعٌ مَجْزُومٌ',
        alMusyarIlaih: 'فِعْلٌ مُضَارِعٌ مَجْزُومٌ',
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Majzum',
        kedudukanLatin: 'Fi\'il Mudhari\' Majzum',
        al_irab: 'مَجْزُومٌ',
        alIrab: 'مَجْزُومٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_majzum',
        makna_pegon_indo: 'أُورَ / هِنْتَى',
        maknaPegonIndo: 'أُورَ / هِنْتَى',
        makna_indo_latin: 'ora / henteu',
        makna_pegon_sunda: 'henteu / can',
        maknaPegonSunda: 'henteu / can',
        makna_sunda_latin: 'henteu / can',
        contoh: 'لَمْ يَضْرِبْ[فز]',
        contoh_words: [
            { text: 'لَمْ' },
            {
                text: 'يَضْرِبْ',
                simbol_logat: [{ symbol: 'فز', position: 'top-right' }],
                simbol: 'فز',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَجْزُومُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ دَخَلَ عَلَيْهِ حَرْفٌ مِنْ حُرُوفِ الْجَزْمِ.;Fi\'il mudhari\' yang dijazmkan oleh amil jazm.',
        is_in_palette: true,
        isInPalette: true,
        show_in_table: true,
        showInTable: true,
        palette_color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30',
        palette_label: 'فز (مُضَارِع مَجْزُوم)'
    }
];

// 5. Gabungkan menjadi tepat 56 entri yang bersih tanpa duplikasi!
const finalCleanList = [...cleanedOrigList, ...NEW_DISTINCT_ITEMS].map((item, idx) => {
    const no = idx + 1;
    const noArabic = toArabicNumber(no);
    return {
        ...item,
        no: no,
        no_arabic: noArabic,
        noArabic: noArabic,
        order_index: idx
    };
});

// 6. Siapkan objek dokumen terpadu
const unifiedOutput = {
    metadata: origJson.metadata || {
        title: "رموز المعانى في معرفة الضوابط السونداوية",
        titleLatin: "Rumuz al-Ma'ani fi Ma'rifat adh-Dhawabith as-Sundawiyyah",
        author: "Deden Ka'bal Umam",
        authorDetail: "Santri Pondok Pesantren Al-Hijaziyyah",
        location: "Kampung Urug Babakan, Desa Cikedokan, Kec. Bayongbong, Kab. Garut – Jawa Barat",
        email: "ppalhijaziyyah@gmail.com",
        description: "Pedoman lengkap penulisan dan pembacaan rumus logat makna gandul (simbol nahwu) tradisi pesantren Jawa Barat (Sunda & Indonesia)."
    },
    marjiGuide: origJson.marjiGuide || {},
    paletteGroups: origJson.paletteGroups || [],
    rumuzList: finalCleanList,
    totalCount: finalCleanList.length,
    paletteCount: finalCleanList.filter(u => u.is_in_palette || u.isInPalette).length,
    generatedAt: new Date().toISOString()
};

const unifiedOutputPath = path.join(rootDir, 'src', 'data', 'rumus-logat-unified.json');
fs.writeFileSync(unifiedOutputPath, JSON.stringify(unifiedOutput, null, 2), 'utf8');

console.log('✅ BERHASIL MEMPERBAIKI & MEMBERSIHKAN MASTER DATA RUMUS LOGAT!');
console.log(`📊 Total Bersih: ${finalCleanList.length} entri (48 master asli + 8 kedudukan nahwu baru).`);
console.log(`🔍 Memeriksa kolom المشار إليه & الإعراب:`);
console.log(`   - Jumlah item dengan al_musyar_ilaih terisi: ${finalCleanList.filter(i => i.al_musyar_ilaih).length}/${finalCleanList.length}`);
console.log(`   - Jumlah item dengan al_irab terisi: ${finalCleanList.filter(i => i.al_irab).length}/${finalCleanList.length}`);

