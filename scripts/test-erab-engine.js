// Golden Test Suite untuk Mesin I'rab (Kutub App)
// Menjamin ketepatan shighat Arab nahwu baku dan mencegah regresi
import { resolveIrab, resolveSegmentedWord, resolveJumlahIrab, formatMultiWujuhArab } from '../src/lib/erab/engine.js';
import { DEFAULT_PROFILES } from '../src/lib/erab/rules/defaultProfiles.js';
import { detectMorphologicalHints, validateGrammar } from '../src/lib/erab/validator.js';

const madrasahProfile = DEFAULT_PROFILES.find(p => p.id === 'lengkap') || DEFAULT_PROFILES[0];
const pesantrenProfile = DEFAULT_PROFILES.find(p => p.id === 'ringkas') || DEFAULT_PROFILES[1];

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, testName) {
    if (actual === expected) {
        passed++;
        console.log(`  ✓ ${testName}`);
    } else {
        failed++;
        console.error(`  ✕ ${testName}`);
        console.error(`    Actual:   "${actual}"`);
        console.error(`    Expected: "${expected}"`);
    }
}

function assertContains(actual, substring, testName) {
    if (actual && actual.includes(substring)) {
        passed++;
        console.log(`  ✓ ${testName}`);
    } else {
        failed++;
        console.error(`  ✕ ${testName}`);
        console.error(`    Actual:   "${actual}"`);
        console.error(`    Expected to contain: "${substring}"`);
    }
}

console.log('\n--- MENJALANKAN TEST SUITE I\'RAB ENGINE (GOLDEN TESTS) ---\n');

// 1. ISIM MU'RAB ASHLI
console.log('[1] ISIM MU\'RAB TANDA ASLI');
{
    const r = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'fail',
        status: 'rafa',
        kategori: 'mufrad'
    }, 'زَيْدٌ', madrasahProfile);
    assertEqual(r.arabText, 'فَاعِلٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الضَّمَّةُ الظَّاهِرَةُ عَلَى آخِرِهِ.', 'Isim Mufrad Marfu\' (Madrasah)');

    const r2 = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'maful_bih',
        status: 'nashab',
        kategori: 'mufrad'
    }, 'زَيْدًا', pesantrenProfile);
    assertEqual(r2.arabText, 'مَفْعُولٌ بِهِ مَنْصُوبٌ بِالْفَتْحَةِ الظَّاهِرَةِ.', 'Isim Mufrad Manshub (Pesantren)');
}

// 2. ISIM MU'RAB NIYABAH
console.log('\n[2] ISIM MU\'RAB TANDA CABANG (NIYABAH)');
{
    const rMutsanna = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'fail',
        status: 'rafa',
        kategori: 'mutsanna'
    }, 'الطَّالِبَانِ', madrasahProfile);
    assertEqual(rMutsanna.arabText, 'فَاعِلٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الْأَلِفُ نِيَابَةً عَنِ الضَّمَّةِ؛ لِأَنَّهُ مُثَنًّى.', 'Mutsanna Marfu\' Alif (Madrasah)');

    const rJamakMudz = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'fail',
        status: 'rafa',
        kategori: 'jamak_mudzakkar_salim'
    }, 'الْمُسْلِمُونَ', madrasahProfile);
    assertEqual(rJamakMudz.arabText, 'فَاعِلٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الْوَاوُ نِيَابَةً عَنِ الضَّمَّةِ؛ لِأَنَّهُ جَمْعُ مُذَكَّرٍ سَالِمٌ.', 'Jamak Mudzakkar Salim Marfu\' (Madrasah)');

    const rAsmaul = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'mubtada',
        status: 'rafa',
        kategori: 'asmaul_khamsah',
        isMudhaf: true
    }, 'أَبُو', madrasahProfile);
    assertEqual(rAsmaul.arabText, 'مُبْتَدَأٌ مَرْفُوعٌ وَعَلَامَةُ رَفْعِهِ الْوَاوُ نِيَابَةً عَنِ الضَّمَّةِ؛ لِأَنَّهُ مِنَ الْأَسْمَاءِ الْخَمْسَةِ، وَهُوَ مُضَافٌ.', 'Asma\'ul Khamsah Marfu\' + Mudhaf');
}

// 3. ISIM MUQADDARAH
console.log('\n[3] ISIM MU\'RAB TANDA DIPERKIRAKAN (MUQADDARAH)');
{
    const rMaqshur = resolveIrab({
        jenis: 'isim_murab',
        kedudukan: 'fail',
        status: 'rafa',
        kategori: 'maqshur'
    }, 'مُوسَى', madrasahProfile);
    assertContains(rMaqshur.arabText, 'الضَّمَّةُ الْمُقَدَّرَةُ عَلَى آخِرِهِ مَنَعَ مِنْ ظُهُورِهَا التَّعَذُّرُ', 'Isim Maqshur (Ta\'adzdzur)');
}

// 4. FI'IL MADHI + MUSTATIR
console.log('\n[4] FI\'IL MADHI & DHAMIR MUSTATIR');
{
    const rMadhi = resolveIrab({
        jenis: 'fiil_madhi',
        bina: 'fath',
        mustatir: { ada: true, tipe: 'fail', hukum: 'jawaz', dhamir: 'هُوَ' }
    }, 'ذَهَبَ', madrasahProfile);
    assertEqual(rMadhi.arabText, 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى الْفَتْحِ لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ، وَفَاعِلُهُ ضَمِيرٌ مُسْتَتِرٌ جَوَازًا تَقْدِيرُهُ «هُوَ».', 'Fi\'il Madhi + Fa\'il Mustatir Huwa');

    const rMadhiMajhul = resolveIrab({
        jenis: 'fiil_madhi',
        bina: 'fath',
        mustatir: { ada: true, tipe: 'naibul_fail', hukum: 'jawaz', dhamir: 'هُوَ' }
    }, 'ضُرِبَ', madrasahProfile);
    assertContains(rMadhiMajhul.arabText, 'وَنَائِبُ الْفَاعِلِ ضَمِيرٌ مُسْتَتِرٌ جَوَازًا تَقْدِيرُهُ «هُوَ»', 'Fi\'il Madhi Majhul + Na\'ibul Fa\'il Mustatir');
}

// 5. FI'IL MUDHARI' + AMIL + MUSTATIR
console.log('\n[5] FI\'IL MUDHARI\' MU\'RAB DENGAN AMIL');
{
    const rMudhariRafa = resolveIrab({
        jenis: 'fiil_mudhari_murab',
        status: 'rafa',
        kategori: 'shahih_akhir',
        mustatir: { ada: true, tipe: 'fail', hukum: 'wujub', dhamir: 'أَنَا' }
    }, 'أَكْتُبُ', madrasahProfile);
    assertContains(rMudhariRafa.arabText, 'فِعْلٌ مُضَارِعٌ مَرْفُوعٌ', 'Fi\'il Mudhari\' Marfu\'');
    assertContains(rMudhariRafa.arabText, 'وَفَاعِلُهُ ضَمِيرٌ مُسْتَتِرٌ وُجُوبًا تَقْدِيرُهُ «أَنَا»', 'Fa\'il Mustatir Wujuban Ana');

    const rMudhariNashab = resolveIrab({
        jenis: 'fiil_mudhari_murab',
        status: 'nashab',
        kategori: 'shahih_akhir',
        amilMudhari: 'لَنْ'
    }, 'لَنْ يَذْهَبَ', madrasahProfile);
    assertContains(rMudhariNashab.arabText, 'مَنْصُوبٌ بِـ(لَنْ)', 'Fi\'il Mudhari\' Manshub bi-Lan');
}

// 6. MULTI-SEGMEN KLITIK
console.log('\n[6] KATA MAJEMUK MULTI-SEGMEN');
{
    const segments = [
        {
            text: 'ضَرَبْ',
            pilihan: { jenis: 'fiil_madhi', bina: 'sukun' }
        },
        {
            text: 'تُ',
            pilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'dhamm', status: 'rafa', kedudukan: 'fail' }
        }
    ];
    const rSeg = resolveSegmentedWord(segments, 'ضَرَبْتُ', madrasahProfile);
    assertContains(rSeg.arabText, '«ضَرَبْ»:', 'Segmen Fi\'il');
    assertContains(rSeg.arabText, '«تُ»:', 'Segmen Dhamir Fa\'il');
    assertContains(rSeg.arabText, 'فِي مَحَلِّ رَفْعٍ فَاعِلٌ', 'Dhamir Mabni Fi Mahalli Rafa\' Fa\'il');
}

// 7. KLAUSUL / JUMLAH
console.log('\n[7] I\'RAB KLAUSUL / JUMLAH (MAHALL AL-I\'RAB)');
{
    const rJml = resolveJumlahIrab({
        tipeStruktur: 'filiyyah',
        kategoriMahall: 'laha_mahall',
        kedudukanId: 'khabar_mubtada',
        customText: 'يَقْرَأُ الْكِتَابَ'
    }, madrasahProfile);
    assertEqual(rJml.arabText, 'وَالْجُمْلَةُ الْفِعْلِيَّةُ «يَقْرَأُ الْكِتَابَ» فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ.', 'Jumlah Fi\'liyyah Khabar Mubtada\'');

    const rShilah = resolveJumlahIrab({
        tipeStruktur: 'filiyyah',
        kategoriMahall: 'la_mahalla_laha',
        kedudukanId: 'shilah_maushul',
        customText: 'نَجَحَ'
    }, madrasahProfile);
    assertEqual(rShilah.arabText, 'وَالْجُمْلَةُ الْفِعْلِيَّةُ «نَجَحَ» صِلَةُ الْمَوْصُولِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.', 'Shilah Maushul Baku (وَالْجُمْلَةُ)');

    const rSyibh = resolveJumlahIrab({
        tipeStruktur: 'syibh_jumlah',
        kategoriMahall: 'laha_mahall',
        kedudukanId: 'khabar_mubtada',
        customText: 'فِي الدَّارِ'
    }, madrasahProfile);
    assertEqual(rSyibh.arabText, 'وَشِبْهُ الْجُمْلَةِ «فِي الدَّارِ» فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ.', 'Syibh Jumlah Pembuka Baku (وَشِبْهُ الْجُمْلَةِ)');
}

// 8. DETEKSI MORFOLOGI & VALIDATOR
console.log('\n[8] DETEKSI MORFOLOGI & VALIDASI NAHWU');
{
    const hint1 = detectMorphologicalHints('الْمُسْلِمَانِ');
    assertEqual(hint1?.kategori, 'mutsanna', 'Deteksi Mutsanna dari akhiran alif-nun');

    const hint2 = detectMorphologicalHints('الْمُؤْمِنُونَ');
    assertEqual(hint2?.kategori, 'jamak_mudzakkar_salim', 'Deteksi Jamak Mudzakkar dari wawu-nun');

    const hint3 = detectMorphologicalHints('الطَّالِبَاتُ');
    assertEqual(hint3?.kategori, 'jamak_muannats_salim', 'Deteksi Jamak Muannats dari alif-ta');

    const warn1 = validateGrammar({
        jenis: 'isim_murab',
        kedudukan: 'fail',
        status: 'nashab'
    }, 'زَيْدًا');
    assertEqual(warn1.length > 0, true, 'Peringatan inkonsistensi fa\'il status nashab');

    const warn2 = validateGrammar({
        kategori: 'asmaul_khamsah',
        isMudhaf: false
    }, 'أَبٌ');
    assertEqual(warn2.length > 0, true, 'Peringatan asma\'ul khamsah tanpa idhafah');
}

console.log(`\n========================================`);
console.log(`HASIL AKHIR: ${passed} BERHASIL, ${failed} GAGAL`);
console.log(`========================================\n`);

if (failed > 0) {
    process.exit(1);
}
