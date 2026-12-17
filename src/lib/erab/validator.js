// Validator dan Pendeteksi Morfologi Cerdas untuk Mesin I'rab (Kutub App)
import { removeDiacritics } from './segmenter.js';

const normalizeHamzah = (s) => s.replace(/[أإآ]/g, 'ا');

const NON_MUTSANNA_AN = new Set([
    'انسان', 'رمضان', 'عثمان', 'سلطان', 'قران', 'شيطان',
    'برهان', 'حيوان', 'ميزان', 'مرجان', 'ايمان', 'احسان',
    'بنيان', 'اركان', 'رحمان', 'غفران', 'سبحان', 'شعبان'
]);

const NON_MAQSHUR_WORDS = new Set([
    'هذا', 'هذه', 'ذا', 'لنا', 'ما', 'الى', 'على', 'حتى',
    'متى', 'انا', 'لماذا', 'كلا', 'هنا', 'اينما', 'اذا',
    'سوى', 'لا', 'يا', 'الا', 'انما', 'لما', 'بنا', 'بها', 'لها', 'لهم'
]);

const TAKSIR_AT_EXCEPTIONS = new Set([
    'اصوات', 'ابيات', 'اوقات', 'اموات', 'اقوات', 'امات'
]);

/**
 * Mendeteksi indikasi morfologi awal dari bentuk tulisan Arab
 * @param {string} word - Kata Arab berharakat atau gundul
 * @returns {Object|null} Rekomendasi { kategori, alasan, label }
 */
export function detectMorphologicalHints(word = '') {
    if (!word) return null;
    const clean = word.trim();
    const gundul = removeDiacritics(clean);
    const bare = normalizeHamzah(gundul.replace(/^ال/, ''));

    // Abaikan bentuk fi'il mudhari' berawalan يَ/تَ/نَ/أَ dengan akhiran af'alul khamsah
    if (/^(يَ|تَ|نَ|أَ)/.test(clean) && /(ُونَ|ِينَ|َانِ)$/.test(clean)) {
        return null;
    }

    // 1. Mutsanna (Dual)
    // Berakhiran انِ / ـان atau يْنِ (bukan kata dengan ان asli)
    if (!NON_MUTSANNA_AN.has(bare)) {
        if (clean.endsWith('َانِ') || clean.endsWith('َان') || clean.endsWith('َيْنِ') || clean.endsWith('َيْن')) {
            return {
                kategori: 'mutsanna',
                label: 'Mutsanna (Dua)',
                alasan: 'Berakhiran alif-nun (ـانِ) atau ya-nun (ـيْنِ) ciri isim mutsanna.'
            };
        }
        if ((gundul.endsWith('ان') || gundul.endsWith('ين')) && gundul.length >= 4) {
            // Cek apakah bukan jamak mudzakkar
            if (clean.includes('َ') && (clean.endsWith('ين') || clean.endsWith('ينِ'))) {
                return {
                    kategori: 'mutsanna',
                    label: 'Mutsanna (Dua)',
                    alasan: 'Fathah sebelum ya-nun menandakan bentuk mutsanna.'
                };
            }
        }
    }

    // 2. Jamak Mudzakkar Salim
    // Berakhiran وْنَ / ـونَ atau ـِينَ
    if (clean.endsWith('ُونَ') || clean.endsWith('ِينَ') || clean.endsWith('ِين')) {
        return {
            kategori: 'jamak_mudzakkar_salim',
            label: 'Jamak Mudzakkar Salim',
            alasan: 'Berakhiran wawu-nun (ـونَ) atau kasrah sebelum ya-nun (ـِينَ).'
        };
    }
    if (gundul.endsWith('ون') && gundul.length >= 4 && !/^(ي|ت|ن|أ)/.test(bare)) {
        return {
            kategori: 'jamak_mudzakkar_salim',
            label: 'Jamak Mudzakkar Salim',
            alasan: 'Berakhiran wawu-nun ciri jamak mudzakkar salim.'
        };
    }

    // 3. Jamak Muannats Salim
    // Berakhiran ات / ـاتٌ / ـاتٍ (kecuali jamak taksir berakhiran ات seperti أَصْوَاتٌ)
    if (!TAKSIR_AT_EXCEPTIONS.has(bare)) {
        if (clean.endsWith('َاتٌ') || clean.endsWith('َاتٍ') || clean.endsWith('َاتِ') || clean.endsWith('َاتَ') || clean.endsWith('َات') || gundul.endsWith('ات')) {
            if (gundul.length >= 4) {
                return {
                    kategori: 'jamak_muannats_salim',
                    label: 'Jamak Muannats Salim',
                    alasan: 'Berakhiran alif-ta\' (ـات) ciri jamak muannats salim.'
                };
            }
        }
    }

    // 4. Isim Maqshur (Alif Maqshurah)
    // Berakhiran ى atau ا layyinah (kecuali dhamir, isyarah, dan huruf umum)
    if ((clean.endsWith('َى') || clean.endsWith('ى') || clean.endsWith('َا')) && !NON_MAQSHUR_WORDS.has(normalizeHamzah(gundul))) {
        if (!clean.startsWith('يَ') && !clean.startsWith('تَ') && gundul.length >= 3) {
            return {
                kategori: 'maqshur',
                label: 'Isim Maqshur',
                alasan: 'Berakhiran alif lazimah / alif maqshurah (ـى).'
            };
        }
    }

    // 5. Isim Manqush
    // Berakhiran ـِي lazimah atau pola فاعٍ bertanwin kasr (قَاضٍ)
    if (clean.endsWith('ِي') || clean.endsWith('ِى')) {
        if (gundul.length >= 4 && !NON_MAQSHUR_WORDS.has(normalizeHamzah(gundul))) {
            return {
                kategori: 'manqush',
                label: 'Isim Manqush',
                alasan: 'Berakhiran ya\' lazimah yang didahului kasrah (ـِي).'
            };
        }
    }
    if (/^[\u0621-\u064A]\u064Eا[\u0621-\u064A]\u064D$/.test(clean) || (clean.startsWith('مُ') && clean.endsWith('\u064D') && gundul.length >= 3)) {
        return {
            kategori: 'manqush',
            label: 'Isim Manqush',
            alasan: 'Pola isim manqush bertanwin kasrah (seperti قَاضٍ / مُعْطٍ).'
        };
    }

    return null;
}

/**
 * Memeriksa kesesuaian kaidah nahwu dan mengembalikan peringatan santun jika ada anomali
 * @param {Object} pilihan - Konfigurasi wizard yang dipilih
 * @param {string} kata - Kata Arab asli
 * @returns {Array<Object>} Daftar peringatan [{ level: 'warning'|'info', pesan: string }]
 */
export function validateGrammar(pilihan = {}, kata = '') {
    const warnings = [];
    if (!pilihan) return warnings;

    const {
        jenis = 'isim_murab',
        kedudukan = 'mubtada',
        status,
        kategori,
        isMudhaf,
        amilMudhari,
        tabi
    } = pilihan;

    // 1. Validasi Asma'ul Khamsah
    if (kategori === 'asmaul_khamsah') {
        if (!isMudhaf) {
            warnings.push({
                level: 'warning',
                pesan: 'Asma\'ul Khamsah (أَبٌ، أَخٌ...) hanya beri\'rab huruf (wawu/alif/ya\') bila berstatus Mudhaf.'
            });
        }
        if (kata && (kata.includes('ِي') || kata.endsWith('ي'))) {
            warnings.push({
                level: 'info',
                pesan: 'Jika disandarkan ke Ya\' Mutakallim (misal: أَبِي), i\'rabnya menjadi tanda muqaddarah, bukan asma\'ul khamsah.'
            });
        }
    }

    // 2. Validasi Fi'il Mudhari' Manshub / Majzum tanpa Amil
    if (jenis === 'fiil_mudhari_murab') {
        if (status === 'nashab' && !amilMudhari) {
            warnings.push({
                level: 'info',
                pesan: 'Fi\'il Mudhari\' Manshub lazimnya didahului huruf amil penashab (misal: أَنْ، لَنْ، كَيْ).'
            });
        } else if (status === 'jazm' && !amilMudhari) {
            warnings.push({
                level: 'info',
                pesan: 'Fi\'il Mudhari\' Majzum lazimnya didahului huruf amil penjazm (misal: لَمْ، لَا النَّاهِيَة).'
            });
        }
    }

    // 3. Validasi Inkonsistensi Status Pokok
    if (jenis === 'isim_murab') {
        if (kedudukan === 'fail' && status && status !== 'rafa') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Fa\'il (فَاعِل) selalu berstatus Rafa\' (Marfu\').'
            });
        } else if (kedudukan === 'mubtada' && status && status !== 'rafa') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Mubtada\' (مُبْتَدَأ) selalu berstatus Rafa\' (Marfu\').'
            });
        } else if (kedudukan === 'khabar' && status && status !== 'rafa') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Khabar Mubtada\' selalu berstatus Rafa\' (Marfu\').'
            });
        } else if (kedudukan === 'maful_bih' && status && status !== 'nashab') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Maf\'ul Bih selalu berstatus Nashab (Manshub).'
            });
        } else if (kedudukan === 'mudhaf_ilaih' && status && status !== 'jar') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Mudhaf Ilaih selalu berstatus Jar (Majrur).'
            });
        } else if (kedudukan === 'majrur_bil_harf' && status && status !== 'jar') {
            warnings.push({
                level: 'warning',
                pesan: 'Kaidah Nahwu Pokok: Isim setelah huruf jar selalu berstatus Jar (Majrur).'
            });
        }
    }

    // 4. Validasi Mudhaf Bertanwin
    if (isMudhaf && kata) {
        const hasTanwin = /[ًٌٍ]/.test(kata);
        if (hasTanwin) {
            warnings.push({
                level: 'warning',
                pesan: 'Tanwin tidak dapat berkumpul dengan Idhafah (tanwin harus gugur saat menjadi mudhaf).'
            });
        }
    }

    // 5. Validasi Tabi' tanpa target kata matbu'
    if (tabi?.ada && !tabi?.targetText) {
        warnings.push({
            level: 'info',
            pesan: 'Hubungan Tabi\' diaktifkan namun kata yang diikuti (matbu\') belum dipilih.'
        });
    }

    return warnings;
}
