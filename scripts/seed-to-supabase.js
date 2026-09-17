/**
 * SKRIP SEEDER SUPABASE UNTUK KUTUB APP
 * 
 * Skrip ini membaca seluruh data kitab dan bab lokal dari folder `src/data/books/`
 * lalu mengunggahnya secara otomatis ke tabel `books` dan `chapters` di Supabase.
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Baca file .env lokal
const envPath = path.join(rootDir, '.env');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
envContent.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
        const [k, ...v] = trimmed.split('=');
        if (k && v.length) env[k.trim()] = v.join('=').trim().replace(/^["']|["']$/g, '');
    }
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL;
// Prioritaskan SERVICE_ROLE_KEY untuk bypass RLS saat seeder
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes('your-project-id')) {
    console.error('❌ Harap isi VITE_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di file .env sebelum menjalankan seeder!');
    process.exit(1);
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('⚠️ PERINGATAN: Anda menjalankan seeder menggunakan ANON KEY.');
    console.warn('   Jika muncul error "violates row-level security policy", tambahkan SUPABASE_SERVICE_ROLE_KEY di file .env');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function seedData() {
    console.log('🚀 Memulai proses seeding data kitab ke Supabase:', SUPABASE_URL);

    const booksDir = path.join(rootDir, 'src', 'data', 'books');
    if (!fs.existsSync(booksDir)) {
        console.error('❌ Direktori src/data/books tidak ditemukan!');
        process.exit(1);
    }

    const bookFolders = fs.readdirSync(booksDir).filter(f => fs.statSync(path.join(booksDir, f)).isDirectory());

    for (const folder of bookFolders) {
        const folderPath = path.join(booksDir, folder);
        const manifestPath = path.join(folderPath, 'manifest.json');

        if (!fs.existsSync(manifestPath)) {
            console.warn(`⚠️ Melewati folder ${folder} karena tidak memiliki manifest.json`);
            continue;
        }

        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const bookSlug = manifest.slug || manifest.id || folder;

        console.log(`\n📚 Memproses Kitab: ${manifest.title} (${bookSlug})...`);

        // 1. Insert / Update Book
        const { data: bookRecord, error: bookError } = await supabase
            .from('books')
            .upsert({
                slug: bookSlug,
                title: manifest.title,
                title_arabic: manifest.titleArabic || '',
                author: manifest.author || '',
                author_arabic: manifest.authorArabic || '',
                fan: manifest.fan || 'Kitab Kuning',
                fan_category: manifest.fanCategory || 'fiqh',
                level: manifest.level || 'Ibtida\'i',
                description: manifest.description || '',
                cover_theme: manifest.coverTheme || 'green',
                accent_color: manifest.accentColor || '#10b981',
                is_free: manifest.isFree || false,
                free_chapters_count: manifest.freeChaptersCount || 3,
                price: manifest.price || 0,
                display_order: manifest.order || 1
            }, { onConflict: 'slug' })
            .select()
            .single();

        if (bookError) {
            console.error(`❌ Gagal menyimpan metadata kitab ${manifest.title}:`, bookError.message);
            continue;
        }

        console.log(`✅ Kitab ${manifest.title} tersimpan.`);

        // 2. Scan and Insert Chapters
        const getFilesRecursively = (dir) => {
            let results = [];
            const list = fs.readdirSync(dir);
            list.forEach(file => {
                const filePath = path.join(dir, file);
                const stat = fs.statSync(filePath);
                if (stat && stat.isDirectory()) {
                    results = results.concat(getFilesRecursively(filePath));
                } else if (file.endsWith('.json') && file !== 'manifest.json') {
                    results.push(filePath);
                }
            });
            return results;
        };

        const chapterFiles = getFilesRecursively(folderPath);
        chapterFiles.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

        console.log(`   Ditemukan ${chapterFiles.length} file bab untuk diunggah...`);

        for (let i = 0; i < chapterFiles.length; i++) {
            const filePath = chapterFiles[i];
            const filename = path.basename(filePath);
            const chapterSlug = filename.replace('.json', '');

            try {
                const chapterContent = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                
                let isFreeChapter = true;
                if (chapterContent.isPremium === true) {
                    isFreeChapter = false;
                } else if (chapterContent.isPremium === false) {
                    isFreeChapter = true;
                } else {
                    isFreeChapter = i < (manifest.freeChaptersCount || 3) || Boolean(manifest.isFree);
                }

                const { error: chapterError } = await supabase
                    .from('chapters')
                    .upsert({
                        book_id: bookRecord.id,
                        book_slug: bookSlug,
                        chapter_index: i + 1,
                        slug: chapterSlug,
                        title: chapterContent.title || chapterSlug,
                        title_arabic: chapterContent.titleArabic || '',
                        is_free: isFreeChapter,
                        text_data: chapterContent.textData || [],
                        quiz_data: chapterContent.quizData || [],
                        full_translation: chapterContent.fullTranslation || '',
                        is_sub_chapter: filePath.split(path.sep).length > folderPath.split(path.sep).length + 1
                    }, { onConflict: 'book_slug,slug' });

                if (chapterError) {
                    console.error(`   ❌ Gagal unggah bab ${chapterSlug}:`, chapterError.message);
                } else {
                    console.log(`   ✨ [${i + 1}/${chapterFiles.length}] ${chapterContent.title || chapterSlug} -> ${isFreeChapter ? '🟢 Gratis' : '🔒 Pro'}`);
                }
            } catch (err) {
                console.error(`   ❌ Format file JSON rusak di ${filePath}:`, err.message);
            }
        }
    }

    console.log('\n🎉 Selesai! Seluruh data kitab berhasil diunggah ke Supabase.');
}

seedData();
