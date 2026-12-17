// Mesin I'rab (The Grammatical Rule Resolver & Template Engine)
import { 
    STATUS_IRAB, 
    JENIS_KATA, 
    KEDUDUKAN_LIST, 
    KATEGORI_BENTUK, 
    TANDA_IRAB_MATRIX, 
    HARAKAT_BINA,
    SUB_ISIM_MABNI,
    SUB_HARF
} from './rules/grammaticalData.js';
import {
    JENIS_STRUKTUR_JUMLAH,
    KATEGORI_MAHALL_JUMLAH,
    JUMLAH_LAHA_MAHALL,
    JUMLAH_LA_MAHALLA_LAHA
} from './rules/jumlahRules.js';
import { getActiveProfile } from './profileManager.js';

/**
 * Helper membersihkan spasi ganda dan merapikan tanda baca Arab per baris (mempertahankan \n)
 */
export function cleanArabicText(text) {
    if (!text) return '';
    return String(text)
        .split('\n')
        .map(line =>
            line
                .replace(/[ \t]+/g, ' ')
                .replace(/[ \t]+([.،؛:])/g, '$1')
                .replace(/([.،؛:])\1+/g, '$1')
                .trim()
        )
        .join('\n')
        .trim();
}

/**
 * Helper pengisian placeholder template {token}
 */
export function fillTemplate(tpl = '', tokens = {}) {
    if (!tpl) return '';
    return tpl.replace(/\{(\w+)\}/g, (_, k) => tokens[k] ?? '');
}

const TANDA_MAJRUR_MAP = {
    'الضَّمَّةُ': 'بِالضَّمَّةِ',
    'الْفَتْحَةُ': 'بِالْفَتْحَةِ',
    'الْكَسْرَةُ': 'بِالْكَسْرَةِ',
    'السُّكُونُ': 'بِالسُّكُونِ',
    'الْأَلِفُ': 'بِالْأَلِفِ',
    'الْوَاوُ': 'بِالْوَاوِ',
    'الْيَاءُ': 'بِالْيَاءِ',
    'ثُبُوتُ النُّونِ': 'بِثُبُوتِ النُّونِ',
    'حَذْفُ النُّونِ': 'بِحَذْفِ النُّونِ',
    'حَذْفُ حَرْفِ الْعِلَّةِ': 'بِحَذْفِ حَرْفِ الْعِلَّةِ',
    'الْكَسْرَةُ نِيَابَةً عَنِ الْفَتْحَةِ': 'بِالْكَسْرَةِ نِيَابَةً عَنِ الْفَتْحَةِ',
    'الْفَتْحَةُ نِيَابَةً عَنِ الْكَسْرَةِ': 'بِالْفَتْحَةِ نِيَابَةً عَنِ الْكَسْرَةِ',
    'الضَّمَّةُ الْمُقَدَّرَةُ': 'بِالضَّمَّةِ الْمُقَدَّرَةِ',
    'الْفَتْحَةُ الْمُقَدَّرَةُ': 'بِالْفَتْحَةِ الْمُقَدَّرَةِ',
    'الْكَسْرَةُ الْمُقَدَّرَةُ': 'بِالْكَسْرَةِ الْمُقَدَّرَةِ'
};

/**
 * Helper mendapatkan bentuk "بِـ..." dari tanda i'rab (untuk profil ringkas)
 */
export function getBiTandaAr(tandaAr) {
    if (!tandaAr) return '';
    const trimmed = tandaAr.trim();
    if (TANDA_MAJRUR_MAP[trimmed]) {
        return TANDA_MAJRUR_MAP[trimmed];
    }
    if (trimmed.startsWith('ال')) {
        return ('بِ' + trimmed).replace(/ُ$/, 'ِ');
    }
    return ('بِـ' + trimmed).replace(/ُ$/, 'ِ');
}

/**
 * Mesin utama penyusun I'rab
 * @param {Object} pilihan - Opsi yang dipilih pengguna / wizard
 * @param {string} kata - Teks kata Arab asli
 * @param {Object} customProfile - Profil gaya i'rab opsional
 * @returns {Object} { arabText, indoText, jejak, meta }
 */
export function resolveIrab(pilihan = {}, kata = '', customProfile = null) {
    const profile = customProfile || getActiveProfile();
    const tpl = profile.templates || {};

    const {
        jenis = 'isim_murab',
        kedudukan = 'mubtada',
        status: inputStatus,
        kategori = 'mufrad',
        subJenis,
        bina = 'fath',
        sababMudhari = '',
        sababBinaMudhari: inputSababBinaMudhari
    } = pilihan;
    const sababBinaMudhari = inputSababBinaMudhari || (bina === 'fath' ? 'نُونِ التَّوْكِيدِ' : 'نُونِ النِّسْوَةِ');

    const jejak = [];
    let arabText = '';
    let indoText = '';

    // Ambil data acuan
    const jenisObj = JENIS_KATA.find(j => j.id === jenis) || JENIS_KATA[0];
    const kedudukanObj = KEDUDUKAN_LIST.find(k => k.id === kedudukan) || KEDUDUKAN_LIST[0];
    const kategoriObj = KATEGORI_BENTUK.find(k => k.id === kategori) || KATEGORI_BENTUK[0];
    const binaObj = HARAKAT_BINA.find(b => b.id === bina) || HARAKAT_BINA[0];

    // Status i'rab: gunakan default kedudukan jika tidak dioverride
    const statusKey = inputStatus || kedudukanObj.defaultStatus || 'rafa';
    const statusObj = STATUS_IRAB[statusKey] || STATUS_IRAB.rafa;

    // Jejak Langkah 1: Klasifikasi Kata
    jejak.push({
        tahap: '1. Klasifikasi Kata',
        ar: jenisObj.labelAr,
        id: `${jenisObj.labelId} (${jenisObj.isMabni ? 'Mabni / Tetap' : 'Mu\'rab / Berubah'})`,
        keterangan: kata ? `Kata "${kata}" dikelompokkan sebagai ${jenisObj.labelId}.` : `Dikelompokkan sebagai kaidah ${jenisObj.labelId}.`
    });

    // Penyesuaian frasa kedudukan jika merupakan Tabi' (Na'at, 'Athaf, Taukid, Badal)
    let finalKedudukanAr = kedudukanObj.namaAr;
    let finalKedudukanId = kedudukanObj.namaId;

    if (pilihan.tabi?.ada && pilihan.tabi?.targetText && kedudukan.startsWith('tabi_')) {
        const tTipe = pilihan.tabi.tipe || 'naat';
        const tTarget = pilihan.tabi.targetText;
        if (tTipe === 'naat') {
            finalKedudukanAr = `نَعْتٌ لِـ«${tTarget}»`;
            finalKedudukanId = `Na'at (sifat) dari «${tTarget}»`;
        } else if (tTipe === 'athaf') {
            finalKedudukanAr = `مَعْطُوفٌ عَلَى «${tTarget}»`;
            finalKedudukanId = `Ma'thuf mengikuti «${tTarget}»`;
        } else if (tTipe === 'taukid') {
            finalKedudukanAr = `تَوْكِيدٌ لِـ«${tTarget}»`;
            finalKedudukanId = `Taukid dari «${tTarget}»`;
        } else if (tTipe === 'badal') {
            finalKedudukanAr = `بَدَلٌ مِنْ «${tTarget}»`;
            finalKedudukanId = `Badal dari «${tTarget}»`;
        }

        jejak.push({
            tahap: 'Hubungan Tabi\' (Mengikuti)',
            ar: finalKedudukanAr,
            id: finalKedudukanId,
            keterangan: `Kata ini mengikuti i'rab kata matbu' «${tTarget}».`
        });
    }

    // ==========================================
    // KASUS 1: ISIM MU'RAB
    // ==========================================
    if (jenis === 'isim_murab') {
        const matrixKey = `${kategori}_${statusKey}`;
        const tandaData = TANDA_IRAB_MATRIX[matrixKey] || {
            tandaAr: statusKey === 'rafa' ? 'الضَّمَّةُ' : statusKey === 'nashab' ? 'الْفَتْحَةُ' : 'الْكَسْرَةُ',
            jenis: 'asli',
            alasanAr: '',
            alasanId: ''
        };

        jejak.push({
            tahap: '2. Kedudukan & Status',
            ar: `${finalKedudukanAr} - ${statusObj.shighatAr}`,
            id: `${finalKedudukanId} (${statusObj.namaId})`,
            keterangan: `Berstatus ${statusObj.namaId} karena menempati kedudukan ${finalKedudukanId}.`
        });

        jejak.push({
            tahap: '3. Bentuk & Tanda I\'rab',
            ar: `${kategoriObj.namaAr} - ${tandaData.tandaAr}`,
            id: `${kategoriObj.namaId} dengan tanda ${tandaData.tandaAr}`,
            keterangan: `Sebagai ${kategoriObj.namaId}, tanda i'rabnya adalah ${tandaData.tandaAr} (${tandaData.jenis === 'asli' ? 'Tanda Pokok/Ashli' : tandaData.jenis === 'niyabah' ? 'Tanda Cabang/Niyabah' : 'Tanda Muqaddarah'}).`
        });

        const tokens = {
            kata: kata || '',
            kedudukan_ar: finalKedudukanAr,
            kedudukan_id: finalKedudukanId,
            status_ar: statusObj.shighatAr,
            status_id: statusObj.namaId,
            mashdar_ar: statusObj.mashdarAr,
            tanda_ar: tandaData.tandaAr,
            tanda_bi_ar: getBiTandaAr(tandaData.tandaAr),
            pengganti_ar: tandaData.penggantiAr || '',
            alasan_ar: tandaData.alasanAr || `لِأَنَّهُ ${kategoriObj.namaAr}`,
            sebab_muqaddarah_ar: tandaData.sebabAr || '',
            kategori_ar: kategoriObj.namaAr
        };

        if (tandaData.jenis === 'asli') {
            const rawTemplate = tpl.isim_murab_asli || '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `${finalKedudukanId} yang berstatus ${statusObj.namaId}, dengan tanda ${statusObj.labelId || statusObj.namaId}-nya adalah ${tandaData.tandaAr} yang tampak di akhirnya.`;
        } else if (tandaData.jenis === 'niyabah') {
            const rawTemplate = tpl.isim_murab_niyabah || '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} نِيَابَةً عَنِ {pengganti_ar}؛ {alasan_ar}.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `${finalKedudukanId} yang berstatus ${statusObj.namaId}, dengan tanda ${tandaData.tandaAr} sebagai pengganti dari ${tandaData.penggantiAr || 'tanda pokok'} ${tandaData.alasanId ? '(' + tandaData.alasanId + ')' : ''}.`;
        } else {
            // Muqaddarah
            const rawTemplate = tpl.isim_murab_muqaddarah || '{kedudukan_ar} {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `${finalKedudukanId} yang berstatus ${statusObj.namaId}, dengan tanda ${tandaData.tandaAr} yang diperkirakan di akhirnya (${tandaData.alasanId}).`;
        }
    }

    // ==========================================
    // KASUS 2: ISIM MABNI
    // ==========================================
    else if (jenis === 'isim_mabni') {
        const subObj = SUB_ISIM_MABNI.find(s => s.id === subJenis) || SUB_ISIM_MABNI[0];
        const statusMahallAr = statusKey === 'rafa' ? 'رَفْعٍ' : statusKey === 'nashab' ? 'نَصْبٍ' : 'جَرٍّ';

        jejak.push({
            tahap: '2. Jenis & Bina\' Isim Mabni',
            ar: `${subObj.namaAr} - مَبْنِيٌّ عَلَى ${binaObj.shighatAr}`,
            id: `${subObj.namaId} mabni atas ${binaObj.namaId}`,
            keterangan: 'Isim mabni harakat akhirnya tetap dan tidak menerima perubahan lafadz.'
        });

        jejak.push({
            tahap: '3. Kedudukan Mahall',
            ar: `فِي مَحَلِّ ${statusMahallAr} ${finalKedudukanAr}`,
            id: `Menempati posisi (fii mahalli) ${statusObj.namaId} sebagai ${finalKedudukanId}`,
            keterangan: 'Karena menempati jabatan gramatikal, ia memiliki mahal i\'rab.'
        });

        const tokens = {
            kata: kata || '',
            sub_jenis_ar: subObj.namaAr,
            bina_ar: binaObj.shighatAr,
            status_shighat_ar: statusMahallAr,
            kedudukan_ar: finalKedudukanAr
        };

        const rawTemplate = tpl.isim_mabni || '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar} {kedudukan_ar}.';
        arabText = fillTemplate(rawTemplate, tokens);
        indoText = `${subObj.namaId} yang berstatus mabni atas ${binaObj.namaId}, menempati posisi ${statusObj.namaId} sebagai ${finalKedudukanId}.`;
    }

    // ==========================================
    // KASUS 3: FI'IL MADHI
    // ==========================================
    else if (jenis === 'fiil_madhi') {
        jejak.push({
            tahap: '2. Hukum Fi\'il Madhi',
            ar: `مَبْنِيٌّ عَلَى ${binaObj.shighatAr}`,
            id: `Fi'il Madhi selalu mabni (atas ${binaObj.namaId})`,
            keterangan: 'Fi\'il madhi pada asalnya mabni di atas fathah, atau dhommah jika bersambung wawu jama\'ah, atau sukun jika bersambung dhomir rafa\' mutaharrik.'
        });

        const tokens = {
            kata: kata || '',
            bina_ar: binaObj.shighatAr,
            fathah_taqdir: ''
        };

        const rawTemplate = tpl.fiil_madhi || 'فِعْلٌ مَاضٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.';
        arabText = fillTemplate(rawTemplate, tokens);
        indoText = `Kata kerja lampau (Fi'il Madhi) yang mabni di atas ${binaObj.namaId}, tidak memiliki tempat i'rab (la mahalla lahu).`;
    }

    // ==========================================
    // KASUS 4: FI'IL MUDHARI' MU'RAB
    // ==========================================
    else if (jenis === 'fiil_mudhari_murab') {
        const matrixKey = `${kategori}_${statusKey}`;
        const tandaData = TANDA_IRAB_MATRIX[matrixKey] || {
            tandaAr: statusKey === 'rafa' ? 'الضَّمَّةُ' : statusKey === 'nashab' ? 'الْفَتْحَةُ' : 'السُّكُونُ',
            jenis: 'asli',
            alasanAr: ''
        };

        const amilMudhariTrim = (pilihan.amilMudhari || '').trim();
        const amilFrasa = amilMudhariTrim ? ` بِـ(${amilMudhariTrim})` : '';

        jejak.push({
            tahap: '2. Status & Amil Fi\'il Mudhari\'',
            ar: statusObj.shighatAr + amilFrasa,
            id: amilMudhariTrim 
                ? `Fi'il Mudhari' berstatus ${statusObj.namaId} karena amil (${amilMudhariTrim})`
                : `Fi'il Mudhari' berstatus ${statusObj.namaId}`,
            keterangan: statusKey === 'rafa' 
                ? 'Marfu\' karena sepi dari amil penashab dan penjazm (tajarrud).' 
                : statusKey === 'nashab' 
                    ? (amilMudhariTrim ? `Manshub karena didahului amil nashab «${amilMudhariTrim}».` : 'Manshub karena didahului huruf amil nashab.') 
                    : (amilMudhariTrim ? `Majzum karena didahului amil jazm «${amilMudhariTrim}».` : 'Majzum karena didahului huruf amil jazm.')
        });

        jejak.push({
            tahap: '3. Bentuk & Tanda I\'rab Fi\'il',
            ar: `${kategoriObj.namaAr} - ${tandaData.tandaAr}`,
            id: `${kategoriObj.namaId} dengan tanda ${tandaData.tandaAr}`,
            keterangan: tandaData.jenis === 'niyabah' ? `Tanda niyabah: ${tandaData.alasanAr}` : 'Tanda asli harakat.'
        });

        const tokens = {
            kata: kata || '',
            status_ar: statusObj.shighatAr + amilFrasa,
            status_murni_ar: statusObj.shighatAr,
            amil_ar: amilFrasa.trim(),
            mashdar_ar: statusObj.mashdarAr,
            tanda_ar: tandaData.tandaAr,
            tanda_bi_ar: getBiTandaAr(tandaData.tandaAr),
            sabab_mudhari: sababMudhari ? ` ${sababMudhari}` : '',
            pengganti_frasa: tandaData.penggantiAr ? ` نِيَابَةً عَنِ ${tandaData.penggantiAr}` : '',
            alasan_ar: tandaData.alasanAr || '',
            sebab_muqaddarah_ar: tandaData.sebabAr || ''
        };

        const statusLabelIndo = statusObj.shighatId || statusObj.namaId;
        const tandaLabelIndo = statusObj.labelId || statusObj.namaId;
        const amilIndoDesc = amilMudhariTrim ? ` karena didahului «${amilMudhariTrim}»` : '';

        if (tandaData.jenis === 'asli') {
            const rawTemplate = tpl.fiil_mudhari_asli || 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} الظَّاهِرَةُ عَلَى آخِرِهِ.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `Fi'il Mudhari' ${statusLabelIndo}${amilIndoDesc}, dengan tanda ${tandaLabelIndo}-nya adalah ${tandaData.tandaAr} yang nyata di akhirnya.`;
        } else if (tandaData.jenis === 'niyabah') {
            const rawTemplate = tpl.fiil_mudhari_niyabah || 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar}{pengganti_frasa}؛ {alasan_ar}.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `Fi'il Mudhari' ${statusLabelIndo}${amilIndoDesc}, dengan tanda ${tandaLabelIndo}-nya adalah ${tandaData.tandaAr} (${tandaData.alasanId || 'tanda cabang'}).`;
        } else {
            const rawTemplate = tpl.fiil_mudhari_muqaddarah || 'فِعْلٌ مُضَارِعٌ {status_ar} وَعَلَامَةُ {mashdar_ar} {tanda_ar} عَلَى آخِرِهِ {sebab_muqaddarah_ar}.';
            arabText = fillTemplate(rawTemplate, tokens);
            indoText = `Fi'il Mudhari' ${statusLabelIndo}${amilIndoDesc}, dengan tanda ${tandaData.tandaAr} yang diperkirakan di akhirnya.`;
        }
    }

    // ==========================================
    // KASUS 5: FI'IL MUDHARI' MABNI
    // ==========================================
    else if (jenis === 'fiil_mudhari_mabni') {
        const statusMahallAr = statusKey === 'nashab' ? 'نَصْبٍ' : statusKey === 'jazm' ? 'جَزْمٍ' : 'رَفْعٍ';

        jejak.push({
            tahap: '2. Sebab Bina\' Fi\'il Mudhari\'',
            ar: `مَبْنِيٌّ عَلَى ${binaObj.shighatAr}`,
            id: `Mabni di atas ${binaObj.namaId} karena bersambung ${sababBinaMudhari}`,
            keterangan: 'Fi\'il mudhari\' menjadi mabni saat bertemu Nun Taukid (mabni fathah) atau Nun Niswah (mabni sukun).'
        });

        const tokens = {
            kata: kata || '',
            bina_ar: binaObj.shighatAr,
            sabab_bina_mudhari: sababBinaMudhari,
            status_shighat_ar: statusMahallAr
        };

        const rawTemplate = tpl.fiil_mudhari_mabni || 'فِعْلٌ مُضَارِعٌ مَبْنِيٌّ عَلَى {bina_ar} فِي مَحَلِّ {status_shighat_ar}.';
        arabText = fillTemplate(rawTemplate, tokens);
        indoText = `Fi'il Mudhari' yang mabni di atas ${binaObj.namaId} karena bersambung dengan nun, menempati tempat ${statusObj.labelId || statusObj.namaId}.`;
    }

    // ==========================================
    // KASUS 6: FI'IL AMR
    // ==========================================
    else if (jenis === 'fiil_amr') {
        jejak.push({
            tahap: '2. Hukum Fi\'il Amr',
            ar: `مَبْنِيٌّ عَلَى ${binaObj.shighatAr}`,
            id: `Fi'il Amr selalu mabni di atas ${binaObj.namaId}`,
            keterangan: 'Fi\'il amr mabni di atas tanda jazm fi\'il mudhari\'nya (sukun, hadzf nun, atau hadzf harf \'illat).'
        });

        const tokens = {
            kata: kata || '',
            bina_ar: binaObj.shighatAr
        };

        const rawTemplate = tpl.fiil_amr || 'فِعْلُ أَمْرٍ مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.';
        arabText = fillTemplate(rawTemplate, tokens);
        indoText = `Kata kerja perintah (Fi'il Amr) yang mabni di atas ${binaObj.namaId}, tidak memiliki tempat i'rab.`;
    }

    // ==========================================
    // KASUS 7: HURUF
    // ==========================================
    else if (jenis === 'harf') {
        const subHarfObj = SUB_HARF.find(s => s.id === subJenis) || SUB_HARF[0];

        jejak.push({
            tahap: '2. Jenis & Hukum Huruf',
            ar: `${subHarfObj.namaAr} - مَبْنِيٌّ عَلَى ${binaObj.shighatAr}`,
            id: `${subHarfObj.namaId} mabni atas ${binaObj.namaId}`,
            keterangan: 'Kaidah dasar nahwu: semua jenis huruf hukumnya mabni dan tidak memiliki mahall dalam i\'rab.'
        });

        const tokens = {
            kata: kata || '',
            sub_jenis_ar: subHarfObj.namaAr,
            bina_ar: binaObj.shighatAr
        };

        const rawTemplate = tpl.harf || '{sub_jenis_ar} مَبْنِيٌّ عَلَى {bina_ar} لَا مَحَلَّ لَهُ مِنَ الْإِعْرَابِ.';
        arabText = fillTemplate(rawTemplate, tokens);
        indoText = `${subHarfObj.namaId} yang mabni di atas ${binaObj.namaId}, tidak memiliki tempat dalam i'rab (la mahalla lahu).`;
    }

    // ==========================================
    // TAMBAHAN HUBUNGAN: MUSTATIR, IDHAFAH & TA'ALLUQ
    // ==========================================

    // 0. Jika kata ini adalah Fi'il dengan Dhamir Mustatir (Fa'il / Na'ibul Fa'il)
    const isFiilKata = jenis.startsWith('fiil');
    if (isFiilKata && pilihan.mustatir?.ada) {
        const mType = pilihan.mustatir.tipe || 'fail';
        const mHukum = pilihan.mustatir.hukum || 'jawaz';
        const mDhamir = (pilihan.mustatir.dhamir || 'هُوَ').trim();

        const hukumAr = mHukum === 'wujub' ? 'وُجُوبًا' : 'جَوَازًا';
        const hukumId = mHukum === 'wujub' ? 'wajib tersimpan (wujuban)' : 'boleh tampak (jawazan)';
        const pelakuAr = mType === 'naibul_fail' ? 'وَنَائِبُ الْفَاعِلِ' : 'وَفَاعِلُهُ';
        const pelakuId = mType === 'naibul_fail' ? 'Na\'ibul Fa\'il' : 'Fa\'il';

        const mustatirPhraseAr = `${pelakuAr} ضَمِيرٌ مُسْتَتِرٌ ${hukumAr} تَقْدِيرُهُ «${mDhamir}»`;
        arabText = arabText.replace(/[.،؛]+$/, '') + `، ${mustatirPhraseAr}.`;
        indoText += `; ${pelakuId}-nya berupa dhamir mustatir secara ${hukumId} dengan taqdir «${mDhamir}»`;

        jejak.push({
            tahap: 'Dhamir Mustatir',
            ar: mustatirPhraseAr,
            id: `${pelakuId} Mustatir: «${mDhamir}» (${hukumId})`,
            keterangan: `Kata kerja ini memiliki ${pelakuId.toLowerCase()} tersimpan secara ${hukumId}.`
        });
    }

    // 1. Jika kata ini adalah Mudhaf
    if (pilihan.isMudhaf) {
        arabText = arabText.replace(/[.،؛]+$/, '') + '، وَهُوَ مُضَافٌ.';
        indoText += ' (dan ia berkedudukan sebagai mudhaf)';
        jejak.push({
            tahap: 'Idhafah (Disandarkan)',
            ar: 'وَهُوَ مُضَافٌ',
            id: 'Sebagai Mudhaf',
            keterangan: 'Kata ini disandarkan kepada kata berikutnya (mudhaf ilaih).'
        });
    }

    // 2. Jika jar-majrur atau zharf memiliki Ta'alluq
    if (pilihan.taalluq?.ada) {
        const tTipe = pilihan.taalluq.tipe || 'mutaalliq_bil_fiil';
        const tTarget = pilihan.taalluq.targetText || 'الْفِعْلِ';
        let taalluqAr = '';
        let taalluqId = '';

        if (tTipe === 'mutaalliq_bil_fiil') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ بِالْفِعْلِ «${tTarget}».`;
            taalluqId = `Syibhul jumlah muta'alliq ke fi'il «${tTarget}».`;
        } else if (tTipe === 'mutaalliq_bis_shifah') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ مُتَعَلِّقٌ بِشِبْهِ الْفِعْلِ «${tTarget}».`;
            taalluqId = `Syibhul jumlah muta'alliq ke isim musytaq «${tTarget}».`;
        } else if (tTipe === 'mustaqarr_khabar') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرٌّ).`;
            taalluqId = `Syibhul jumlah menempati posisi rafa' sebagai khabar.`;
        } else if (tTipe === 'mustaqarr_hal') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ نَصْبٍ حَالٌ (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرًّا).`;
            taalluqId = `Syibhul jumlah menempati posisi nashab sebagai hal.`;
        } else if (tTipe === 'mustaqarr_shifat') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ فِي مَحَلِّ جَرٍّ نَعْتٌ (مُتَعَلِّقٌ بِمَحْذُوفٍ تَقْدِيرُهُ: مُسْتَقِرٌّ).`;
            taalluqId = `Syibhul jumlah menempati posisi na'at/sifat.`;
        } else if (tTipe === 'shilah_maushul') {
            taalluqAr = `وَشِبْهُ الْجُمْلَةِ صِلَةُ الْمَوْصُولِ لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ.`;
            taalluqId = `Syibhul jumlah sebagai shilah maushul.`;
        }

        arabText = arabText.replace(/[.،؛]+$/, '') + '، ' + taalluqAr;
        indoText += '; ' + taalluqId;
        jejak.push({
            tahap: 'Ta\'alluq Syibhul Jumlah',
            ar: taalluqAr,
            id: `Ta'alluq: ${tTipe}`,
            keterangan: 'Syibhul jumlah (jar majrur atau zharf) digantungkan maknanya.'
        });
    }

    // Jejak Langkah Terakhir: Pola Profil Terpilih
    jejak.push({
        tahap: '4. Profil Gaya',
        ar: profile.name,
        id: `Profil: ${profile.name}`,
        keterangan: `Diformulasikan menggunakan templat profil ${profile.name}.`
    });

    return {
        arabText: cleanArabicText(arabText),
        indoText: indoText.trim(),
        jejak,
        meta: {
            kata,
            jenis,
            kedudukan,
            status: statusKey,
            kategori,
            subJenis,
            bina,
            profileId: profile.id,
            profileName: profile.name
        }
    };
}

/**
 * Menyusun I'rab untuk kata majemuk yang memiliki banyak segmen (multi-unit)
 * Contoh: ضَرَبْتُ = [ضَرَبْ (fiil) + تُ (dhamir fa'il)]
 * @param {Array} segments - Array objek [{ id, text, pilihan }]
 * @param {string} wordText - Teks kata lengkap utuh (contoh: "ضَرَبْتُ")
 * @param {Object} customProfile - Profil gaya i'rab opsional
 */
export function resolveSegmentedWord(segments = [], wordText = '', customProfile = null) {
    if (!segments || segments.length === 0) {
        return resolveIrab({}, wordText, customProfile);
    }

    if (segments.length === 1) {
        return resolveIrab(segments[0].pilihan || {}, segments[0].text || wordText, customProfile);
    }

    const segmentResults = segments.map((seg, idx) => {
        const segRes = resolveIrab(seg.pilihan || {}, seg.text || '', customProfile);
        return {
            segText: seg.text || `segmen_${idx + 1}`,
            ...segRes
        };
    });

    // Gabungkan shighat Arab dengan konjungsi Arab baku
    const mergedArab = segmentResults.map((sr, idx) => {
        const prefix = idx === 0 
            ? (sr.segText ? `«${sr.segText}»: ` : '')
            : (sr.segText ? `، وَ«${sr.segText}»: ` : '، وَ');
        return `${prefix}${sr.arabText.replace(/[.،؛]+$/, '')}`;
    }).join('') + '.';

    // Gabungkan keterangan bahasa Indonesia
    const mergedIndo = segmentResults.map((sr, idx) => {
        const label = sr.segText ? `[${sr.segText}] ` : `[Segmen ${idx + 1}] `;
        return `${label}${sr.indoText}`;
    }).join('; ');

    // Gabungkan jejak langkah
    const mergedJejak = [];
    segmentResults.forEach((sr, idx) => {
        mergedJejak.push({
            tahap: `Segmen #${idx + 1} («${sr.segText}»)`,
            ar: sr.segText,
            id: `Analisis unit ke-${idx + 1}`,
            keterangan: `--- Detail analisis untuk potongan «${sr.segText}» ---`
        });
        mergedJejak.push(...sr.jejak);
    });

    return {
        arabText: cleanArabicText(mergedArab),
        indoText: mergedIndo.trim(),
        jejak: mergedJejak,
        segmentResults,
        isSegmented: true
    };
}

/**
 * Menyusun I'rab untuk tingkatan Jumlah / Klausul (Tahap 3 - Mahall al-I'rab)
 * Contoh: «يَكْتُبُ الدَّرْسَ» -> وَالْجُمْلَةُ الْفِعْلِيَّةُ «يَكْتُبُ الدَّرْسَ» فِي مَحَلِّ رَفْعٍ خَبَرُ الْمُبْتَدَأِ.
 * @param {Object} jumlahData - { tipeStruktur, kategoriMahall, kedudukanId, customText, targetText }
 * @param {Object} customProfile - Profil gaya i'rab opsional
 */
export function resolveJumlahIrab(jumlahData = {}, customProfile = null) {
    const profile = customProfile || getActiveProfile();
    const {
        tipeStruktur = 'filiyyah',
        kategoriMahall = 'laha_mahall',
        kedudukanId = 'khabar_mubtada',
        customText = '',
        targetText = ''
    } = jumlahData;

    const strukturObj = JENIS_STRUKTUR_JUMLAH.find(s => s.id === tipeStruktur) || JENIS_STRUKTUR_JUMLAH[0];
    const isSyibhJumlah = tipeStruktur === 'syibh_jumlah';
    const isLahaMahall = kategoriMahall === 'laha_mahall';
    const jejak = [];

    let arabText = '';
    let indoText = '';

    const teksBersih = (customText || '').trim();
    const quotedTeks = teksBersih ? ` «${teksBersih}»` : '';

    if (isLahaMahall) {
        const kedObj = JUMLAH_LAHA_MAHALL.find(k => k.id === kedudukanId) || JUMLAH_LAHA_MAHALL[0];
        
        let targetPhrase = '';
        if (targetText && targetText.trim()) {
            targetPhrase = ` لِـ«${targetText.trim()}»`;
        }

        let rawTpl = kedObj.templateAr;
        if (isSyibhJumlah) {
            rawTpl = rawTpl.replace('وَالْجُمْلَةُ {jenis_ar}', 'وَشِبْهُ الْجُمْلَةِ');
        } else {
            rawTpl = rawTpl.replace('{jenis_ar}', strukturObj.shighatAr);
        }

        arabText = rawTpl
            .replace(' «{teks}»', quotedTeks)
            .replace('{target_ar}', targetPhrase);

        indoText = `${isSyibhJumlah ? 'Syibh Jumlah' : 'Jumlah ' + strukturObj.labelId}${teksBersih ? ' «' + teksBersih + '»' : ''} menempati kedudukan ${kedObj.labelId}${targetText ? ' untuk «' + targetText + '»' : ''}.`;

        jejak.push({
            tahap: '1. Struktur Klausul',
            ar: isSyibhJumlah ? 'شِبْهُ الْجُمْلَةِ' : strukturObj.labelAr,
            id: isSyibhJumlah ? 'Syibh Jumlah (Jar Majrur / Zharf)' : strukturObj.labelId,
            keterangan: isSyibhJumlah 
                ? 'Klausul dianalisis sebagai syibh jumlah (rangkaian jar-majrur atau zharf).' 
                : 'Klausul dianalisis berdasarkan unsur pembentuk awalnya.'
        });

        jejak.push({
            tahap: '2. Mahall I\'rab Jumlah',
            ar: `فِي مَحَلِّ ${kedObj.statusMahallAr} ${kedObj.namaAr}`,
            id: kedObj.labelId,
            keterangan: 'Menempati kedudukan i\'rab dan dapat dita\'wil dengan isim mufrad.'
        });
    } else {
        const kedObj = JUMLAH_LA_MAHALLA_LAHA.find(k => k.id === kedudukanId) || JUMLAH_LA_MAHALLA_LAHA[0];

        let rawTpl = kedObj.templateAr;
        if (isSyibhJumlah) {
            rawTpl = rawTpl.replace('وَالْجُمْلَةُ {jenis_ar}', 'وَشِبْهُ الْجُمْلَةِ');
        } else {
            rawTpl = rawTpl.replace('{jenis_ar}', strukturObj.shighatAr);
        }

        arabText = rawTpl
            .replace(' «{teks}»', quotedTeks);

        indoText = `${isSyibhJumlah ? 'Syibh Jumlah' : 'Jumlah ' + strukturObj.labelId}${teksBersih ? ' «' + teksBersih + '»' : ''} merupakan ${kedObj.labelId} yang tidak memiliki tempat i'rab (laa mahalla laha).`;

        jejak.push({
            tahap: '1. Struktur Klausul',
            ar: isSyibhJumlah ? 'شِبْهُ الْجُمْلَةِ' : strukturObj.labelAr,
            id: isSyibhJumlah ? 'Syibh Jumlah (Jar Majrur / Zharf)' : strukturObj.labelId,
            keterangan: isSyibhJumlah 
                ? 'Klausul dianalisis sebagai syibh jumlah (rangkaian jar-majrur atau zharf).' 
                : 'Klausul dianalisis berdasarkan unsur pembentuk awalnya.'
        });

        jejak.push({
            tahap: '2. Ketiadaan Mahall',
            ar: `${kedObj.namaAr} - لَا مَحَلَّ لَهَا مِنَ الْإِعْرَابِ`,
            id: kedObj.labelId,
            keterangan: 'Tidak menempati kedudukan isim mufrad sehingga tidak memiliki mahal i\'rab.'
        });
    }

    return {
        arabText: cleanArabicText(arabText),
        indoText: indoText.trim(),
        jejak,
        meta: {
            tipeStruktur,
            kategoriMahall,
            kedudukanId,
            customText: teksBersih,
            targetText: (targetText || '').trim()
        }
    };
}

/**
 * Helper menghasilkan label ordinal baku bahasa Arab untuk alternatif wajah
 */
export function getWajhOrdinalAr(idx) {
    const ordinals = [
        'الْوَجْهُ الْأَوَّلُ',
        'الْوَجْهُ الثَّانِي',
        'الْوَجْهُ الثَّالِثُ',
        'الْوَجْهُ الرَّابِعُ',
        'الْوَجْهُ الْخَامِسُ'
    ];
    return ordinals[idx] || `الْوَجْهُ ${idx + 1}`;
}

function stripHarakatAndNormalizeHamzah(text = '') {
    return String(text)
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .trim();
}

export function isGenericWajhLabel(label = '') {
    const raw = String(label || '').trim();
    if (!raw) return true;
    const norm = stripHarakatAndNormalizeHamzah(raw);
    if (!norm) return true;
    if (/^الوجه\s+(الاول|الثاني|الثالث|الرابع|الخامس|\d+)$/.test(norm)) return true;
    if (/^wajah\s*(#\d+|utama)$/i.test(norm)) return true;
    return false;
}

export function getWajhDisplayLabel(label = '', idx = 0) {
    const raw = String(label || '').trim();
    if (isGenericWajhLabel(raw)) {
        return getWajhOrdinalAr(idx);
    }
    const tokens = raw.split(/\s+/);
    if (tokens.length >= 2) {
        const prefixNorm = stripHarakatAndNormalizeHamzah(`${tokens[0]} ${tokens[1]}`);
        if (/^الوجه\s+(الاول|الثاني|الثالث|الرابع|الخامس|\d+)$/.test(prefixNorm)) {
            const rest = tokens.slice(2).join(' ').trim();
            return rest ? `${getWajhOrdinalAr(idx)} ${rest}` : getWajhOrdinalAr(idx);
        }
    }
    return raw;
}

/**
 * Menggabungkan analisis multi-wajah (Jawaz al-Wajhain / Khilaf) ke dalam shighat teks Arab baku
 * @param {Array} wujuhResults - Array objek [{ label, catatan, arabText }]
 * @param {string} rawWord - Teks kata Arab opsional
 */
export function formatMultiWujuhArab(wujuhResults = [], rawWord = '') {
    if (!wujuhResults || wujuhResults.length === 0) return '';
    if (wujuhResults.length === 1) return wujuhResults[0]?.arabText || '';

    const intro = rawWord 
        ? `«${rawWord}»: يَجُوزُ فِيهِ ${wujuhResults.length === 2 ? 'وَجْهَانِ' : `${wujuhResults.length} أَوْجُهٍ`}:\n` 
        : `يَجُوزُ فِيهِ ${wujuhResults.length === 2 ? 'وَجْهَانِ' : `${wujuhResults.length} أَوْجُهٍ`}:\n`;
    
    const wujuhLines = wujuhResults.map((wr, idx) => {
        const label = getWajhDisplayLabel(wr.label, idx);
        const note = wr.catatan ? ` (${wr.catatan.trim()})` : '';
        const cleanText = (wr.arabText || '').replace(/[.،؛]+$/, '');
        return `• ${label}${note}: ${cleanText}.`;
    });

    return cleanArabicText(intro + wujuhLines.join('\n'));
}
