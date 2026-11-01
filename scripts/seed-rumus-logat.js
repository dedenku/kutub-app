/**
 * SKRIP MIGRASI & SEEDING RUMUS LOGAT KE SUPABASE
 * 
 * Skrip ini menggabungkan:
 * 1. src/data/rumus-logat.json (katalog lengkap rumus nahwu, marji', kaidah & contoh)
 * 2. src/data/palet-simbol-logat.json (konfigurasi tombol palet cepat studio)
 * 
 * Menjadi Single Source of Truth yang tersimpan di tabel `rumus_logat` dan `rumus_logat_metadata` di Supabase.
 * 
 * Cara Penggunaan:
 *   node scripts/seed-rumus-logat.js           (Upload langsung ke Supabase)
 *   node scripts/seed-rumus-logat.js --dry-run (Simpan file JSON lokal tanpa koneksi Supabase)
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Baca .env lokal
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
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
const isDryRun = process.argv.includes('--dry-run');

console.log('===========================================================');
console.log(' 📚 MIGRASI & SEEDING DATA RUMUS LOGAT PESANTREN');
console.log('===========================================================');

const rumusLogatPath = path.join(rootDir, 'src', 'data', 'rumus-logat.json');
const unifiedOutputPath = path.join(rootDir, 'src', 'data', 'rumus-logat-unified.json');
const paletPath = path.join(rootDir, 'src', 'data', 'palet-simbol-logat.json');

const sourcePath = fs.existsSync(unifiedOutputPath) ? unifiedOutputPath : rumusLogatPath;

if (!fs.existsSync(sourcePath)) {
    console.error('❌ File sumber data rumus logat tidak ditemukan!');
    process.exit(1);
}

const rawRumuzData = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
const rawPaletData = fs.existsSync(paletPath) ? JSON.parse(fs.readFileSync(paletPath, 'utf8')) : { groups: [] };

// 2. Petakan Palet Cepat berdasarkan Simbol
const paletteMap = new Map();
(rawPaletData.groups || []).forEach(group => {
    (group.items || []).forEach(item => {
        if (item.symbol) {
            const sym = item.symbol.trim();
            paletteMap.set(sym, {
                groupId: group.id || '',
                groupCategory: group.category || '',
                groupColor: group.color || '',
                label: item.label || '',
                name: item.name || '',
                position: item.position || 'top-right',
                maknaPegon: item.maknaPegon || ''
            });
        }
    });
});

console.log(`🔍 Ditemukan ${paletteMap.size} simbol terdaftar di Palet Cepat Studio.`);

// 3. Gabungkan Data Menjadi Entitas Database
const unifiedList = (rawRumuzData.rumuzList || []).map((item, index) => {
    const sym = (item.symbol || '').trim();
    const palInfo = paletteMap.get(sym);
    const isInPalette = palInfo !== undefined || item.isInPalette === true;

    return {
        id: item.id || `rumuz-${item.no || index + 1}`,
        no: Number(item.no || index + 1),
        no_arabic: item.noArabic || String(item.no || index + 1),
        symbol: item.symbol || '',
        position: item.position || 'fawqaha',
        position_label: item.positionLabel || item.position_label || (item.position === 'tahtaha' ? 'Bawah (تحتها)' : item.position === 'hidzaaha' ? 'Samping (حذاءها)' : 'Atas (فوقها)'),
        makan_arab: item.makan_arab || item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا'),
        al_musyar_ilaih: item.al_musyar_ilaih || item.alMusyarIlaih || item.kedudukan || '',
        al_musyar_ilaih_latin: item.al_musyar_ilaih_latin || item.alMusyarIlaihLatin || item.kedudukanLatin || item.name || palInfo?.name || '',
        al_irab: item.al_irab || item.alIrab || '',
        kategori: item.kategori || 'Lainnya',
        kategori_id: item.kategori_id || palInfo?.groupId || 'lainnya',
        kedudukan_id: item.kedudukan_id || null,
        show_in_table: item.show_in_table !== undefined ? item.show_in_table : true,
        makna_pegon_indo: item.makna_pegon_indo || item.maknaPegonIndo || item.maknaIndo || '',
        makna_indo_latin: item.makna_indo_latin || item.maknaIndoLatin || '',
        makna_pegon_sunda: item.makna_pegon_sunda || item.maknaPegonSunda || item.maknaSundaPegon || '',
        makna_sunda_latin: item.makna_sunda_latin || item.maknaSundaLatin || '',
        makna_pegon_jawa: item.makna_pegon_jawa || item.maknaPegonJawa || '',
        makna_jawa_latin: item.makna_jawa_latin || item.maknaJawaLatin || '',
        contoh: item.contoh || '',
        contoh_words: Array.isArray(item.contoh_words || item.contohWords) ? (item.contoh_words || item.contohWords) : [],
        keterangan: item.keterangan || '',
        is_in_palette: item.is_in_palette !== undefined ? item.is_in_palette : isInPalette,
        palette_color: item.palette_color || palInfo?.groupColor || '',
        palette_label: item.palette_label || palInfo?.label || `${item.symbol} (${item.al_musyar_ilaih || item.alMusyarIlaih || ''})`,
        order_index: item.order_index !== undefined ? item.order_index : index
    };
});

// Simpan file hasil penggabungan lokal terpadu
const unifiedOutput = {
    metadata: rawRumuzData.metadata || {},
    marjiGuide: rawRumuzData.marjiGuide || {},
    paletteGroups: rawPaletData.groups || [],
    rumuzList: unifiedList,
    totalCount: unifiedList.length,
    paletteCount: unifiedList.filter(u => u.is_in_palette).length,
    generatedAt: new Date().toISOString()
};

fs.writeFileSync(unifiedOutputPath, JSON.stringify(unifiedOutput, null, 2), 'utf8');
console.log(`💾 File JSON terpadu berhasil ditulis ke: src/data/rumus-logat-unified.json`);
console.log(`   - Total Rumus: ${unifiedList.length}`);
console.log(`   - Aktif di Palet Cepat: ${unifiedOutput.paletteCount}`);

if (isDryRun) {
    console.log('\n✨ Mode --dry-run aktif. Data lokal selesai dibuat tanpa mengunggah ke Supabase.');
    process.exit(0);
}

// 4. Unggah ke Supabase
if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes('your-project-id')) {
    console.warn('\n⚠️ Koneksi Supabase belum dikonfigurasi di file .env.');
    console.log('   Data lokal telah disimpan. Untuk upload ke cloud, pastikan VITE_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY telah diisi, lalu jalankan kembali tanpa --dry-run.');
    process.exit(0);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function uploadToSupabase() {
    console.log(`\n🚀 Mengunggah ke Supabase: ${SUPABASE_URL}...`);

    // 1. Upload Metadata
    console.log('📝 Menyimpan metadata panduan kitab & marji...');
    const metadataPayload = {
        id: 'default',
        title: rawRumuzData.metadata?.title || 'رموز المعانى في معرفة الضوابط السونداوية',
        title_latin: rawRumuzData.metadata?.titleLatin || 'Rumuz al-Ma\'ani fi Ma\'rifat adh-Dhawabith as-Sundawiyyah',
        author: rawRumuzData.metadata?.author || 'Deden Ka\'bal Umam',
        author_detail: rawRumuzData.metadata?.authorDetail || 'Santri Pondok Pesantren Al-Hijaziyyah',
        location: rawRumuzData.metadata?.location || 'Kampung Urug Babakan, Desa Cikedokan, Kec. Bayongbong, Kab. Garut – Jawa Barat',
        email: rawRumuzData.metadata?.email || 'ppalhijaziyyah@gmail.com',
        description: rawRumuzData.metadata?.description || '',
        marji_guide: rawRumuzData.marjiGuide || {}
    };

    const { error: metaError } = await supabase
        .from('rumus_logat_metadata')
        .upsert(metadataPayload, { onConflict: 'id' });

    if (metaError) {
        console.error('❌ Gagal menyimpan metadata ke Supabase:', metaError.message);
        console.log('💡 Catatan: Pastikan Anda telah menjalankan migrasi SQL di Supabase SQL Editor:');
        console.log('   supabase/migrations/20261027_rumus_logat_tables.sql\n');
        process.exit(1);
    }
    console.log('✅ Metadata panduan kitab berhasil disimpan!');

    // 2. Batch Upload Rumus Logat
    console.log(`📤 Membersihkan item duplikat usang di Supabase...`);
    const obsoleteIds = [
        'rumuz-tabi-manshub-naat',
        'rumuz-tabi-majrur-naat',
        'rumuz-tabi-manshub-athaf',
        'rumuz-tabi-majrur-athaf',
        'rumuz-tabi-manshub-taukid',
        'rumuz-tabi-majrur-taukid',
        'rumuz-tabi-manshub-badal',
        'rumuz-tabi-majrur-badal',
        'rumuz-zharf-makan'
    ];
    await supabase.from('rumus_logat').delete().in('id', obsoleteIds);

    console.log(`📤 Mengunggah ${unifiedList.length} item rumus logat...`);
    const batchSize = 50;
    let uploadedCount = 0;

    for (let i = 0; i < unifiedList.length; i += batchSize) {
        let batch = unifiedList.slice(i, i + batchSize);
        let { error: batchError } = await supabase
            .from('rumus_logat')
            .upsert(batch, { onConflict: 'id' });

        if (batchError && batchError.message && (batchError.message.includes('show_in_table') || batchError.message.includes('kedudukan_id'))) {
            console.warn(`\n⚠️ Kolom baru belum ada di skema tabel Supabase: ${batchError.message}`);
            console.log('   Mengunggah ulang batch dengan mengabaikan kolom baru yang belum ada di schema database...');
            const safeBatch = batch.map(item => {
                const clone = { ...item };
                delete clone.show_in_table;
                delete clone.kedudukan_id;
                return clone;
            });
            const retryRes = await supabase
                .from('rumus_logat')
                .upsert(safeBatch, { onConflict: 'id' });
            batchError = retryRes.error;
        }

        if (batchError) {
            console.error(`❌ Gagal mengunggah batch indeks ${i}-${i + batch.length}:`, batchError.message);
            process.exit(1);
        }

        uploadedCount += batch.length;
        process.stdout.write(`   Progress: ${uploadedCount}/${unifiedList.length} item selesai\r`);
    }

    console.log(`\n🎉 SELESAI! Seluruh ${uploadedCount} rumus logat berhasil dimigrasikan ke Supabase.`);
}

uploadToSupabase().catch(err => {
    console.error('❌ Terjadi kesalahan fatal:', err);
    process.exit(1);
});
