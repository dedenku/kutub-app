import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const jsonPath = path.join(rootDir, 'src', 'data', 'rumus-logat-unified.json');
const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicNumber = (num) => {
    return String(num).split('').map(d => arabicDigits[d] || d).join('');
};

// 1. Mapping 18 kedudukan utama yang sudah ada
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

// Update entri yang sudah ada
let rumuzList = rawData.rumuzList.map(item => {
    const kid = KEDUDUKAN_MAP_EXISTING[item.id] || item.kedudukan_id || null;
    return {
        ...item,
        kedudukan_id: kid,
        show_in_table: item.show_in_table !== undefined ? item.show_in_table : true
    };
});

// 2. Daftar 16 kedudukan baru
const NEW_ITEMS = [
    {
        id: 'rumuz-majrur-bil-harf',
        symbol: 'ج',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'اسْمٌ مَجْرُورٌ بِحَرْفِ الْجَرِّ',
        al_musyar_ilaih_latin: 'Isim Majrur oleh Huruf Jar',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'majrur_bil_harf',
        makna_pegon_indo: 'إِيڠْ / دَالَمْ',
        makna_indo_latin: 'ing / dalem',
        makna_pegon_sunda: 'kana / di / dina',
        makna_sunda_latin: 'kana / di / dina',
        makna_pegon_jawa: 'ing / dalem',
        makna_jawa_latin: 'ing / dalem',
        contoh: 'عَلَى أُمُورِ الدُّنْيَا[ج:br]',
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
        show_in_table: true,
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
        al_musyar_ilaih_latin: 'Mudhaf Ilaih',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'mudhaf_ilaih',
        makna_pegon_indo: 'سِيڠْ / نْيَا',
        makna_indo_latin: 'sing / nya',
        makna_pegon_sunda: 'anu',
        makna_sunda_latin: 'anu',
        makna_pegon_jawa: 'sing',
        makna_jawa_latin: 'sing',
        contoh: 'غُلَامُ زَيْدٍ[مض:br]',
        contoh_words: [
            { text: 'غُلَامُ' },
            {
                text: 'زَيْدٍ',
                simbol_logat: [{ symbol: 'مض', position: 'bottom-right' }],
                simbol: 'مض',
                position: 'bottom-right'
            }
        ],
        keterangan: 'اَلْمُضَافُ إِلَيْهِ : هُوَ كُلُّ اسْمٍ نُسِبَ إِلَيْهِ اسْمٌ قَبْلَهُ بِتَقْدِيرِ حَرْفِ جَرٍّ.;Isim yang disandari oleh isim sebelumnya dengan memperkirakan adanya huruf jar.',
        is_in_palette: true,
        show_in_table: true,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'مض (مُضَاف إِلَيْهِ)'
    },
    {
        id: 'rumuz-mustatsna',
        symbol: 'است',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'مُسْتَثْنًى بـِ (إِلَّا)',
        al_musyar_ilaih_latin: 'Mustatsna bi Illa',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'mustatsna',
        makna_pegon_indo: 'أَڠْشِيڠْ',
        makna_indo_latin: 'angsing',
        makna_pegon_sunda: 'kajaba / anging',
        makna_sunda_latin: 'kajaba / anging',
        makna_pegon_jawa: 'anging',
        makna_jawa_latin: 'anging',
        contoh: 'قَامَ الْقَوْمُ إِلَّا زَيْدًا[است]',
        contoh_words: [
            { text: 'قَامَ' },
            { text: 'الْقَوْمُ' },
            { text: 'إِلَّا' },
            {
                text: 'زَيْدًا',
                simbol_logat: [{ symbol: 'است', position: 'top-right' }],
                simbol: 'است',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلْمُسْتَثْنَى : هُوَ الِاسْمُ الْمَنْصُوبُ الْوَاقِعُ بَعْدَ أَدَاةٍ مِنْ أَدَوَاتِ الِاسْتِثْنَاءِ.;Isim manshub yang terletak setelah salah satu huruf/amil istitsna.',
        is_in_palette: true,
        show_in_table: true,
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
        al_musyar_ilaih_latin: 'Munada',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'munada',
        makna_pegon_indo: 'هَيْ',
        makna_indo_latin: 'hei',
        makna_pegon_sunda: 'hé / éh',
        makna_sunda_latin: 'he / eh',
        makna_pegon_jawa: 'hé',
        makna_jawa_latin: 'he',
        contoh: 'يَا عَبْدَ اللّٰهِ[ندا]',
        contoh_words: [
            { text: 'يَا' },
            {
                text: 'عَبْدَ',
                simbol_logat: [{ symbol: 'ندا', position: 'top-right' }],
                simbol: 'ندا',
                position: 'top-right'
            },
            { text: 'اللّٰهِ' }
        ],
        keterangan: 'اَلْمُنَادَى : هُوَ الِاسْمُ الْمَطْلُوبُ إِقْبَالُهُ بِحَرْفٍ مِنْ حُرُوفِ النِّدَاءِ.;Isim yang dipanggil kedatangannya menggunakan salah satu huruf nida\'.',
        is_in_palette: true,
        show_in_table: true,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'ندا (مُنَادَى)'
    },
    {
        id: 'rumuz-tabi-marfu-taukid',
        symbol: 'كد',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'تَوْكِيدٌ لِلْمَرْفُوعِ',
        al_musyar_ilaih_latin: 'Taukid (Penguat Marfu\')',
        al_irab: 'مَرْفُوعٌ',
        kategori: 'Marfu\'at',
        kategori_id: 'marfuat',
        kedudukan_id: 'tabi_marfu_taukid',
        makna_pegon_indo: 'تَفْسِينْيَا / بِنَفْسِهِ',
        makna_indo_latin: 'tegese / nyatane',
        makna_pegon_sunda: 'nyatana / kalawan dirina',
        makna_sunda_latin: 'nyatana / kalawan dirina',
        makna_pegon_jawa: 'tegese',
        makna_jawa_latin: 'tegese',
        contoh: 'قَامَ زَيْدٌ نَفْسُهُ[كد]',
        contoh_words: [
            { text: 'قَامَ' },
            { text: 'زَيْدٌ' },
            {
                text: 'نَفْسُهُ',
                simbol_logat: [{ symbol: 'كد', position: 'top-right' }],
                simbol: 'كد',
                position: 'top-right'
            }
        ],
        keterangan: 'اَلتَّوْكِيدُ لِلْمَرْفُوعِ : تَابِعٌ لِلْمُؤَكَّدِ فِي رَفْعِهِ.;Taukid penguat yang mengikuti lafazh marfu\' sebelumnya.',
        is_in_palette: true,
        show_in_table: true,
        palette_color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30',
        palette_label: 'كد (تَوْكِيد)'
    },
    {
        id: 'rumuz-tabi-manshub-naat',
        symbol: 'ن',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'نَعْتٌ لِلْمَنْصُوبِ',
        al_musyar_ilaih_latin: 'Na\'at (Pengikut Manshub)',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'tabi_manshub_naat',
        makna_pegon_indo: 'كَڠْ',
        makna_indo_latin: 'kang',
        makna_pegon_sunda: 'anu',
        makna_sunda_latin: 'anu',
        makna_pegon_jawa: 'kang',
        makna_jawa_latin: 'kang',
        contoh: 'رَأَيْتُ زَيْدًا الْعَاقِلَ[ن]',
        contoh_words: [
            { text: 'رَأَيْتُ' },
            { text: 'زَيْدًا' },
            {
                text: 'الْعَاقِلَ',
                simbol_logat: [{ symbol: 'ن', position: 'top-right' }],
                simbol: 'ن',
                position: 'top-right'
            }
        ],
        keterangan: 'نَعْتٌ لِلْمَنْصُوبِ : تَابِعٌ لِلْمَنْعُوتِ فِي نَصْبِهِ.;Na\'at / sifat yang mengikuti isim manshub sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'ن (نَعْت مَنْصُوب)'
    },
    {
        id: 'rumuz-tabi-manshub-athaf',
        symbol: 'ع',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'مَعْطُوفٌ عَلَى الْمَنْصُوبِ',
        al_musyar_ilaih_latin: 'Ma\'thuf (Pengikut Manshub)',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'tabi_manshub_athaf',
        makna_pegon_indo: 'لَنْ',
        makna_indo_latin: 'lan / dan',
        makna_pegon_sunda: 'sareng / tur',
        makna_sunda_latin: 'sareng / tur',
        makna_pegon_jawa: 'lan',
        makna_jawa_latin: 'lan',
        contoh: 'رَأَيْتُ زَيْدًا وَعَمْرًا[ع]',
        contoh_words: [
            { text: 'رَأَيْتُ' },
            { text: 'زَيْدًا' },
            {
                text: 'وَعَمْرًا',
                simbol_logat: [{ symbol: 'ع', position: 'top-right' }],
                simbol: 'ع',
                position: 'top-right'
            }
        ],
        keterangan: 'مَعْطُوفٌ عَلَى الْمَنْصُوبِ : تَابِعٌ لِلْمَعْطُوفِ عَلَيْهِ فِي نَصْبِهِ.;Ma\'thuf yang mengikuti isim manshub sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'ع (عَطْف مَنْصُوب)'
    },
    {
        id: 'rumuz-tabi-manshub-taukid',
        symbol: 'كد',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'تَوْكِيدٌ لِلْمَنْصُوبِ',
        al_musyar_ilaih_latin: 'Taukid (Pengikut Manshub)',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'tabi_manshub_taukid',
        makna_pegon_indo: 'تَفْسِينْيَا',
        makna_indo_latin: 'tegese',
        makna_pegon_sunda: 'nyatana',
        makna_sunda_latin: 'nyatana',
        makna_pegon_jawa: 'tegese',
        makna_jawa_latin: 'tegese',
        contoh: 'رَأَيْتُ الْقَوْمَ كُلَّهُمْ[كد]',
        contoh_words: [
            { text: 'رَأَيْتُ' },
            { text: 'الْقَوْمَ' },
            {
                text: 'كُلَّهُمْ',
                simbol_logat: [{ symbol: 'كد', position: 'top-right' }],
                simbol: 'كد',
                position: 'top-right'
            }
        ],
        keterangan: 'تَوْكِيدٌ لِلْمَنْصُوبِ : تَابِعٌ لِلْمُؤَكَّدِ فِي نَصْبِهِ.;Taukid yang mengikuti isim manshub sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'كد (تَوْكِيد مَنْصُوب)'
    },
    {
        id: 'rumuz-tabi-manshub-badal',
        symbol: 'بد',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'بَدَلٌ مِنَ الْمَنْصُوبِ',
        al_musyar_ilaih_latin: 'Badal (Pengikut Manshub)',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Manshubat',
        kategori_id: 'manshubat',
        kedudukan_id: 'tabi_manshub_badal',
        makna_pegon_indo: 'رُفَانْيَا',
        makna_indo_latin: 'rupane',
        makna_pegon_sunda: 'nyatana / rupana',
        makna_sunda_latin: 'nyatana / rupana',
        makna_pegon_jawa: 'rupane',
        makna_jawa_latin: 'rupane',
        contoh: 'رَأَيْتُ زَيْدًا أَخَاكَ[بد]',
        contoh_words: [
            { text: 'رَأَيْتُ' },
            { text: 'زَيْدًا' },
            {
                text: 'أَخَاكَ',
                simbol_logat: [{ symbol: 'بد', position: 'top-right' }],
                simbol: 'بد',
                position: 'top-right'
            }
        ],
        keterangan: 'بَدَلٌ مِنَ الْمَنْصُوبِ : تَابِعٌ لِلْمُبْدَلِ مِنْهُ فِي نَصْبِهِ.;Badal yang mengikuti isim manshub sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
        palette_label: 'بد (بَدَل مَنْصُوب)'
    },
    {
        id: 'rumuz-tabi-majrur-naat',
        symbol: 'ن',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'نَعْتٌ لِلْمَجْرُورِ',
        al_musyar_ilaih_latin: 'Na\'at (Pengikut Majrur)',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'tabi_majrur_naat',
        makna_pegon_indo: 'كَڠْ',
        makna_indo_latin: 'kang',
        makna_pegon_sunda: 'anu',
        makna_sunda_latin: 'anu',
        makna_pegon_jawa: 'kang',
        makna_jawa_latin: 'kang',
        contoh: 'مَرَرْتُ بِزَيْدٍ الْفَاضِلِ[ن:br]',
        contoh_words: [
            { text: 'مَرَرْتُ' },
            { text: 'بِزَيْدٍ' },
            {
                text: 'الْفَاضِلِ',
                simbol_logat: [{ symbol: 'ن', position: 'bottom-right' }],
                simbol: 'ن',
                position: 'bottom-right'
            }
        ],
        keterangan: 'نَعْتٌ لِلْمَجْرُورِ : تَابِعٌ لِلْمَنْعُوتِ فِي جَرِّهِ.;Na\'at / sifat yang mengikuti isim majrur sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'ن (نَعْت مَجْرُور)'
    },
    {
        id: 'rumuz-tabi-majrur-athaf',
        symbol: 'ع',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'مَعْطُوفٌ عَلَى الْمَجْرُورِ',
        al_musyar_ilaih_latin: 'Ma\'thuf (Pengikut Majrur)',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'tabi_majrur_athaf',
        makna_pegon_indo: 'لَنْ',
        makna_indo_latin: 'lan / dan',
        makna_pegon_sunda: 'sareng',
        makna_sunda_latin: 'sareng',
        makna_pegon_jawa: 'lan',
        makna_jawa_latin: 'lan',
        contoh: 'مَرَرْتُ بِزَيْدٍ وَعَمْرٍو[ع:br]',
        contoh_words: [
            { text: 'مَرَرْتُ' },
            { text: 'بِزَيْدٍ' },
            {
                text: 'وَعَمْرٍو',
                simbol_logat: [{ symbol: 'ع', position: 'bottom-right' }],
                simbol: 'ع',
                position: 'bottom-right'
            }
        ],
        keterangan: 'مَعْطُوفٌ عَلَى الْمَجْرُورِ : تَابِعٌ لِلْمَعْطُوفِ عَلَيْهِ فِي جَرِّهِ.;Ma\'thuf yang mengikuti isim majrur sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'ع (عَطْف مَجْرُور)'
    },
    {
        id: 'rumuz-tabi-majrur-taukid',
        symbol: 'كد',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'تَوْكِيدٌ لِلْمَجْرُورِ',
        al_musyar_ilaih_latin: 'Taukid (Pengikut Majrur)',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'tabi_majrur_taukid',
        makna_pegon_indo: 'تَفْسِينْيَا',
        makna_indo_latin: 'tegese',
        makna_pegon_sunda: 'nyatana',
        makna_sunda_latin: 'nyatana',
        makna_pegon_jawa: 'tegese',
        makna_jawa_latin: 'tegese',
        contoh: 'مَرَرْتُ بِالْقَوْمِ كُلِّهِمْ[كد:br]',
        contoh_words: [
            { text: 'مَرَرْتُ' },
            { text: 'بِالْقَوْمِ' },
            {
                text: 'كُلِّهِمْ',
                simbol_logat: [{ symbol: 'كد', position: 'bottom-right' }],
                simbol: 'كد',
                position: 'bottom-right'
            }
        ],
        keterangan: 'تَوْكِيدٌ لِلْمَجْرُورِ : تَابِعٌ لِلْمُؤَكَّدِ فِي جَرِّهِ.;Taukid yang mengikuti isim majrur sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'كد (تَوْكِيد مَجْرُور)'
    },
    {
        id: 'rumuz-tabi-majrur-badal',
        symbol: 'بد',
        position: 'tahtaha',
        position_label: 'Bawah (تحتها)',
        makan_arab: 'تَحْتَهَا',
        al_musyar_ilaih: 'بَدَلٌ مِنَ الْمَجْرُورِ',
        al_musyar_ilaih_latin: 'Badal (Pengikut Majrur)',
        al_irab: 'مَجْرُورٌ',
        kategori: 'Majrurat',
        kategori_id: 'majrurat',
        kedudukan_id: 'tabi_majrur_badal',
        makna_pegon_indo: 'رُفَانْيَا',
        makna_indo_latin: 'rupane',
        makna_pegon_sunda: 'nyatana / rupana',
        makna_sunda_latin: 'nyatana / rupana',
        makna_pegon_jawa: 'rupane',
        makna_jawa_latin: 'rupane',
        contoh: 'مَرَرْتُ بِزَيْدٍ أَخِيكَ[بد:br]',
        contoh_words: [
            { text: 'مَرَرْتُ' },
            { text: 'بِزَيْدٍ' },
            {
                text: 'أَخِيكَ',
                simbol_logat: [{ symbol: 'بد', position: 'bottom-right' }],
                simbol: 'بد',
                position: 'bottom-right'
            }
        ],
        keterangan: 'بَدَلٌ مِنَ الْمَجْرُورِ : تَابِعٌ لِلْمُبْدَلِ مِنْهُ فِي جَرِّهِ.;Badal yang mengikuti isim majrur sebelumnya.',
        is_in_palette: false,
        show_in_table: false,
        palette_color: 'text-green-600 dark:text-green-400 bg-green-500/10 hover:bg-green-500/20 border-green-500/30',
        palette_label: 'بد (بَدَل مَجْرُور)'
    },
    {
        id: 'rumuz-mudhari-tajarrud',
        symbol: 'فع',
        position: 'fawqaha',
        position_label: 'Atas (فوقها)',
        makan_arab: 'فَوْقَهَا',
        al_musyar_ilaih: 'فِعْلٌ مُضَارِعٌ مَرْفُوعٌ',
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Marfu\'',
        al_irab: 'مَرْفُوعٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_tajarrud',
        makna_pegon_indo: 'لاَكُو / لاَكِي',
        makna_indo_latin: 'lagi',
        makna_pegon_sunda: 'keur / baris',
        makna_sunda_latin: 'keur / baris',
        makna_pegon_jawa: 'lagi',
        makna_jawa_latin: 'lagi',
        contoh: 'يَضْرِبُ زَيْدٌ[فع]',
        contoh_words: [
            {
                text: 'يَضْرِبُ',
                simbol_logat: [{ symbol: 'فع', position: 'top-right' }],
                simbol: 'فع',
                position: 'top-right'
            },
            { text: 'زَيْدٌ' }
        ],
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَرْفُوعُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ تَجَرَّدَ عَنِ النَّاصِبِ وَالْجَازِمِ.;Fi\'il mudhari\' yang dihukumi rafa\' karena tidak kemasukan amil nashab maupun amil jazm.',
        is_in_palette: true,
        show_in_table: true,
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
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Manshub',
        al_irab: 'مَنْصُوبٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_manshub',
        makna_pegon_indo: 'يَنْ / أَنْ',
        makna_indo_latin: 'yen / an',
        makna_pegon_sunda: 'yén / panceg',
        makna_sunda_latin: 'yen / panceg',
        makna_pegon_jawa: 'yen',
        makna_jawa_latin: 'yen',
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
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَنْصُوبُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ دَخَلَ عَلَيْهِ حَرْفٌ مِنْ حُرُوفِ النَّصْبِ.;Fi\'il mudhari\' yang dinashabkan karena kemasukan salah satu amil/huruf penashab.',
        is_in_palette: true,
        show_in_table: true,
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
        al_musyar_ilaih_latin: 'Fi\'il Mudhari\' Majzum',
        al_irab: 'مَجْزُومٌ',
        kategori: 'Fi\'il',
        kategori_id: 'fiil_mudhari',
        kedudukan_id: 'mudhari_majzum',
        makna_pegon_indo: 'أُورَ / هِنْتَى',
        makna_indo_latin: 'ora / henteu',
        makna_pegon_sunda: 'henteu / can',
        makna_sunda_latin: 'henteu / can',
        makna_pegon_jawa: 'ora',
        makna_jawa_latin: 'ora',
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
        keterangan: 'اَلْفِعْلُ الْمُضَارِعُ الْمَجْزُومُ : هُوَ كُلُّ فِعْلٍ مُضَارِعٍ دَخَلَ عَلَيْهِ حَرْفٌ مِنْ حُرُوفِ الْجَزْمِ.;Fi\'il mudhari\' yang dijazmkan karena kemasukan salah satu amil/huruf penjazim.',
        is_in_palette: true,
        show_in_table: true,
        palette_color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30',
        palette_label: 'فز (مُضَارِع مَجْزُوم)'
    }
];

// Gabungkan dan urutkan ulang
const combinedList = [...rumuzList, ...NEW_ITEMS].map((item, idx) => {
    const no = idx + 1;
    return {
        ...item,
        no: no,
        no_arabic: toArabicNumber(no),
        order_index: idx
    };
});

rawData.rumuzList = combinedList;

// Simpan kembali ke file unified
fs.writeFileSync(jsonPath, JSON.stringify(rawData, null, 2), 'utf8');
console.log(`✅ Berhasil memperbarui ${jsonPath}`);
console.log(`📊 Total simbol logat sekarang: ${combinedList.length} entri (48 lama + 16 baru).`);

