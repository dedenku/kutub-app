// Modul Deteksi dan Segmentasi Klitik Arab (Pemisah Kata Majemuk / Multi-Unit)

/**
 * Daftar pola umum klitik awalan (proclitics) yang valid secara nahwu
 * (CATATAN: 'ال' sengaja tidak dimasukkan karena 'ال' adalah bagian tanda isim, bukan kata terpisah)
 */
export const PREFIX_CLITICS = [
    { prefix: 'بِ', harakatPref: 'بِ', label: 'Huruf Jar Ba (بِـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_jar', bina: 'kasr' } },
    { prefix: 'وَ', harakatPref: 'وَ', label: 'Huruf \'Athaf / Qasam (وَـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_athaf', bina: 'fath' } },
    { prefix: 'فَ', harakatPref: 'فَ', label: 'Huruf \'Athaf (فَـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_athaf', bina: 'fath' } },
    { prefix: 'لِ', harakatPref: 'لِ', label: 'Huruf Jar Lam (لِـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_jar', bina: 'kasr' } },
    { prefix: 'كَ', harakatPref: 'كَ', label: 'Huruf Jar Kaf (كَـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_jar', bina: 'fath' } },
    { prefix: 'سَ', harakatPref: 'سَ', label: 'Huruf Tanfis (سَـ)', defaultPilihan: { jenis: 'harf', subJenis: 'harf_istiqbal', bina: 'fath' } }
];

export const SUFFIX_CLITICS = [
    // Dhamir Rafa' Muttashil pada Fi'il Madhi
    { suffix: 'تُ', label: 'Ta\' Faa\'il Mutakallim (ـتُ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'dhamm', kedudukan: 'fail', status: 'rafa' } },
    { suffix: 'تَ', label: 'Ta\' Faa\'il Mukhatab (ـتَ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'fath', kedudukan: 'fail', status: 'rafa' } },
    { suffix: 'تِ', label: 'Ta\' Faa\'il Mukhatabah (ـتِ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'kasr', kedudukan: 'fail', status: 'rafa' } },
    { suffix: 'نَا', label: 'Dhamir Naa (ـنَا)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'fail', status: 'rafa' } },
    { suffix: 'تُمْ', label: 'Ta\' Jama\'ah (ـتُمْ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'fail', status: 'rafa' } },
    
    // Dhamir Jar / Nashab Muttashil
    { suffix: 'هُ', label: 'Dhamir Ha\' Gha\'ib (ـهُ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'dhamm', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'هَا', label: 'Dhamir Haa Gha\'ibah (ـهَا)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'هُمْ', label: 'Dhamir Hum (ـهُمْ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'كَ', label: 'Dhamir Kaaf Mukhatab (ـكَ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'fath', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'كِ', label: 'Dhamir Kaaf Mukhatabah (ـكِ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'kasr', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'كُمْ', label: 'Dhamir Kum (ـكُمْ)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'mudhaf_ilaih', status: 'jar' } },
    { suffix: 'ي', label: 'Ya\' Mutakallim (ـي)', defaultPilihan: { jenis: 'isim_mabni', subJenis: 'dhamir_muttashil', bina: 'sukun', kedudukan: 'mudhaf_ilaih', status: 'jar' } }
];

/**
 * Normalisasi teks Arab: hilangkan harakat dan tanda baca Qur'ani untuk deteksi pola
 */
export function removeDiacritics(text) {
    if (!text) return '';
    return text.replace(/[\u064B-\u0652\u0670\u0656-\u065F\u06D6-\u06ED]/g, '');
}

/**
 * Usulan pemecahan segmen otomatis berdasarkan pola klitik cerdas
 * Menghindari false positive pada kata-kata biasa (seperti بَيْت، وَلَد، فَهِمَ، نَبِيّ)
 */
export function suggestSegmentation(rawWord) {
    if (!rawWord || typeof rawWord !== 'string') return null;
    const clean = rawWord.trim();
    if (clean.length < 3) return null;

    const unvoweled = removeDiacritics(clean);
    const hasVowels = /[\u064B-\u0652]/.test(clean);

    // 1. Cek Suffix Dhamir (contoh: ضَرَبْتُ -> ضَرَبْ + تُ / كِتَابُهُ -> كِتَابُ + هُ)
    if (unvoweled !== 'الله') {
        for (const suf of SUFFIX_CLITICS) {
            const cleanSuf = removeDiacritics(suf.suffix);
            if (unvoweled.endsWith(cleanSuf) && unvoweled.length >= cleanSuf.length + 3) {
                // Hindari false positive pada isim nisbah (نَبِيّ) dan isim manqush (الْقَاضِي / قَاضِي)
                if (suf.suffix === 'ي' && (
                    clean.endsWith('يّ') ||
                    clean.endsWith('يٌّ') ||
                    clean.endsWith('يٍّ') ||
                    clean.endsWith('يًّ') ||
                    clean.endsWith('\u0650ي')
                )) {
                    continue;
                }

                // Untuk ta' fail ('تُ', 'تَ', 'تِ'): pada kata berharakat, harus didahului sukun atau fathah
                const isFiilTa = ['تُ', 'تَ', 'تِ', 'تُمْ'].includes(suf.suffix);
                if (isFiilTa && hasVowels) {
                    // Jangan pecah kata isim yang berakhiran ta' maftuhah seperti بَيْتُ / زَيْتُ
                    const beforeTa = clean.slice(0, clean.lastIndexOf(suf.suffix));
                    if (!beforeTa.endsWith('\u0652') && !beforeTa.endsWith('ا') && !beforeTa.endsWith('ى')) {
                        // Jika tidak ada tanda sukun sebelum ta', kemungkinan isim mufrad berakhiran ta'
                        continue;
                    }
                }

                // Potong teks berharakat
                const cutIndex = clean.lastIndexOf(suf.suffix);
                if (cutIndex <= 0) continue;

                const stem = clean.substring(0, cutIndex);
                const clitic = clean.substring(cutIndex);
                if (removeDiacritics(stem).length < 3) continue;

                return [
                    {
                        id: 'seg_1',
                        text: isFiilTa ? (stem.endsWith('\u0652') ? stem : stem + '\u0652') : stem,
                        pilihan: isFiilTa ? {
                            jenis: 'fiil_madhi',
                            bina: 'sukun'
                        } : {
                            jenis: 'isim_murab',
                            kedudukan: 'mubtada',
                            status: 'rafa',
                            kategori: 'mufrad',
                            isMudhaf: true
                        }
                    },
                    {
                        id: 'seg_2',
                        text: clitic,
                        pilihan: {
                            ...suf.defaultPilihan,
                            kedudukan: isFiilTa ? 'fail' : 'mudhaf_ilaih',
                            status: isFiilTa ? 'rafa' : 'jar'
                        }
                    }
                ];
            }
        }
    }

    // 2. Cek Prefix Harf (contoh: بِالْقَلَمِ, وَالشَّمْسِ, فَلِلَّهِ)
    for (const pref of PREFIX_CLITICS) {
        let isMatch = false;
        let prefixLength = 0;

        if (hasVowels) {
            // Jika kata berharakat, cocokkan harakat persis (بِ, وَ, فَ, لِ, كَ, سَ)
            // Wajibkan bukti struktural: sisa berawalan ال / لل (atau pola mudhari' untuk سَ)
            if (clean.startsWith(pref.harakatPref)) {
                const candidateStem = clean.substring(pref.harakatPref.length);
                const restUnvoweled = removeDiacritics(candidateStem);
                if (pref.prefix === 'سَ') {
                    if (/^(يَ|تَ|نَ|أَ)/.test(candidateStem)) {
                        isMatch = true;
                        prefixLength = pref.harakatPref.length;
                    }
                } else if (restUnvoweled.startsWith('ال') || restUnvoweled.startsWith('لل')) {
                    isMatch = true;
                    prefixLength = pref.harakatPref.length;
                }
            }
        } else {
            // Jika gundul, HANYA pecah jika kata diikuti 'ال' (contoh: بالقلم, والشمس, فلله)
            // Ini mencegah kata seperti بيت, ولد, فهم dari pemecahan yang salah
            const cleanPref = removeDiacritics(pref.prefix);
            if (unvoweled.startsWith(cleanPref)) {
                const rest = unvoweled.substring(cleanPref.length);
                if (rest.startsWith('ال') || rest.startsWith('لل')) {
                    isMatch = true;
                    prefixLength = cleanPref.length;
                }
            }
        }

        if (isMatch && prefixLength > 0 && clean.length > prefixLength + 2) {
            const clitic = clean.substring(0, prefixLength);
            const stem = clean.substring(prefixLength);

            const isJar = pref.prefix === 'بِ' || pref.prefix === 'لِ' || pref.prefix === 'كَ';
            const isTanfis = pref.prefix === 'سَ';

            return [
                {
                    id: 'seg_1',
                    text: clitic + 'ـ',
                    pilihan: { ...pref.defaultPilihan }
                },
                {
                    id: 'seg_2',
                    text: stem,
                    pilihan: isTanfis ? {
                        jenis: 'fiil_mudhari_murab',
                        kedudukan: 'mudhari_tajarrud',
                        status: 'rafa',
                        kategori: 'shahih_akhir'
                    } : isJar ? {
                        jenis: 'isim_murab',
                        kedudukan: 'majrur_bil_harf',
                        status: 'jar',
                        kategori: 'mufrad'
                    } : {
                        jenis: 'isim_murab',
                        kedudukan: 'mubtada',
                        status: 'rafa',
                        kategori: 'mufrad'
                    }
                }
            ];
        }
    }

    return null;
}
