/**
 * SERVICE RUMUS LOGAT & PALET SIMBOL
 * 
 * Pola Hybrid (Supabase + Local Cache First):
 * 1. Jika Supabase aktif, data diambil dan disimpan ke cache lokal.
 * 2. Jika offline / gagal, otomatis fallback ke data lokal (rumus-logat-unified.json).
 * 3. Menyediakan fungsi CRUD untuk StudioRumuzEditor.
 */

import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import localUnifiedData from '../data/rumus-logat-unified.json';

const CACHE_KEY = 'sorogan_rumus_logat_cache_v2';
const CACHE_META_KEY = 'sorogan_rumus_metadata_cache_v2';

/**
 * Mengambil daftar seluruh rumus logat (diurutkan berdasarkan order_index)
 * @param {Object} options - { forceRefresh: boolean, paletteOnly: boolean }
 */
export async function fetchRumusLogatList(options = {}) {
    const { forceRefresh = false, paletteOnly = false, tableOnly = false } = options;

    const filterList = (list) => {
        if (!Array.isArray(list)) return [];
        let res = list;
        if (paletteOnly) {
            res = res.filter(item => item.is_in_palette !== false && item.isInPalette !== false);
        }
        if (tableOnly) {
            res = res.filter(item => item.show_in_table !== false && item.showInTable !== false);
        }
        return res;
    };

    const fallbackList = localUnifiedData?.rumuzList || [];

    // 1. Cek Memori / Local Cache (valid jika data tidak usang dan kolom terisi)
    if (!forceRefresh) {
        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                const list = JSON.parse(cached);
                const hasValidNames = Array.isArray(list) && list.some(item => (item.al_musyar_ilaih || item.alMusyarIlaih));
                if (Array.isArray(list) && list.length === fallbackList.length && hasValidNames) {
                    return filterList(list);
                }
            }
        } catch (e) {
            // ignore cache parse error
        }
    }

    // 2. Coba fetch dari Supabase jika terkonfigurasi
    if (isSupabaseConfigured && supabase) {
        try {
            let query = supabase
                .from('rumus_logat')
                .select('*')
                .order('order_index', { ascending: true });

            if (paletteOnly) {
                query = query.eq('is_in_palette', true);
            }
            if (tableOnly) {
                query = query.neq('show_in_table', false);
            }

            const { data, error } = await query;

            if (!error && Array.isArray(data) && data.length > 0) {
                // Simpan ke cache jika fetch semua
                if (!paletteOnly && !tableOnly) {
                    try {
                        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
                    } catch (err) {
                        // ignore quota exceeded
                    }
                }
                return filterList(data);
            }
        } catch (err) {
            console.warn('⚠️ Gagal mengambil rumus logat dari Supabase, beralih ke data lokal:', err);
        }
    }

    // 3. Fallback ke file JSON lokal terpadu
    return filterList(fallbackList);
}

/**
 * Mengambil metadata panduan rujukan kitab (title, author, marjiGuide)
 */
export async function fetchRumusLogatMetadata(forceRefresh = false) {
    if (!forceRefresh) {
        try {
            const cached = localStorage.getItem(CACHE_META_KEY);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (e) {
            // ignore
        }
    }

    if (isSupabaseConfigured && supabase) {
        try {
            const { data, error } = await supabase
                .from('rumus_logat_metadata')
                .select('*')
                .eq('id', 'default')
                .single();

            if (!error && data) {
                try {
                    localStorage.setItem(CACHE_META_KEY, JSON.stringify(data));
                } catch (e) { }
                return data;
            }
        } catch (e) {
            console.warn('⚠️ Gagal mengambil metadata dari Supabase, beralih ke data lokal');
        }
    }

    return {
        title: localUnifiedData?.metadata?.title,
        title_latin: localUnifiedData?.metadata?.titleLatin,
        author: localUnifiedData?.metadata?.author,
        author_detail: localUnifiedData?.metadata?.authorDetail,
        location: localUnifiedData?.metadata?.location,
        description: localUnifiedData?.metadata?.description,
        show_download_pdf: localUnifiedData?.metadata?.showDownloadPdf ?? true,
        show_simbol_logat: localUnifiedData?.metadata?.showSimbolLogat ?? true,
        marji_guide: localUnifiedData?.marjiGuide || {}
    };
}

/**
 * Menyimpan atau memperbarui metadata panduan rujukan kitab (termasuk status tombol download PDF & simbol logat)
 */
export async function saveRumusLogatMetadata(metadata) {
    const showPdfVal = metadata.show_download_pdf !== undefined ? metadata.show_download_pdf : (metadata.showDownloadPdf ?? true);
    const showSimbolVal = metadata.show_simbol_logat !== undefined ? metadata.show_simbol_logat : (metadata.showSimbolLogat ?? true);

    const payload = {
        id: 'default',
        title: metadata.title,
        title_latin: metadata.title_latin || metadata.titleLatin,
        author: metadata.author,
        author_detail: metadata.author_detail || metadata.authorDetail,
        location: metadata.location,
        description: metadata.description,
        show_download_pdf: showPdfVal,
        show_simbol_logat: showSimbolVal,
        marji_guide: {
            ...(metadata.marji_guide || metadata.marjiGuide || {}),
            showDownloadPdf: showPdfVal,
            showSimbolLogat: showSimbolVal
        }
    };

    if (isSupabaseConfigured && supabase) {
        try {
            let { data, error } = await supabase
                .from('rumus_logat_metadata')
                .upsert(payload, { onConflict: 'id' })
                .select()
                .single();

            // Jika kolom show_simbol_logat belum tersedia di schema tabel Supabase, simpan payload aman
            if (error && error.message && error.message.includes('show_simbol_logat')) {
                const safePayload = { ...payload };
                delete safePayload.show_simbol_logat;
                const retry = await supabase
                    .from('rumus_logat_metadata')
                    .upsert(safePayload, { onConflict: 'id' })
                    .select()
                    .single();
                data = retry.data;
                error = retry.error;
            }

            if (!error && data) {
                try {
                    localStorage.setItem(CACHE_META_KEY, JSON.stringify(data));
                } catch (e) { }
                return data;
            }
        } catch (e) {
            console.warn('⚠️ Gagal menyimpan metadata ke Supabase:', e);
        }
    }

    try {
        localStorage.setItem(CACHE_META_KEY, JSON.stringify(payload));
    } catch (e) { }

    return payload;
}

/**
 * Menyimpan atau memperbarui 1 rumus logat ke Supabase
 */
export async function saveRumusLogatItem(item) {
    // Format payload database snake_case
    const payload = {
        id: item.id || `rumuz-${Date.now()}`,
        no: Number(item.no || 1),
        no_arabic: item.no_arabic || item.noArabic || '١',
        symbol: item.symbol || '',
        position: item.position || 'fawqaha',
        position_label: item.position_label || item.positionLabel || (item.position === 'tahtaha' ? 'Bawah (تحتها)' : 'Atas (فوقها)'),
        makan_arab: item.makan_arab || item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : 'فَوْقَهَا'),
        al_musyar_ilaih: item.al_musyar_ilaih || item.alMusyarIlaih || item.kedudukan || '',
        al_musyar_ilaih_latin: item.al_musyar_ilaih_latin || item.alMusyarIlaihLatin || item.kedudukanLatin || item.name || '',
        al_irab: item.al_irab || item.alIrab || '',
        kategori: item.kategori || 'Lainnya',
        kategori_id: item.kategori_id || item.kategoriId || 'lainnya',
        kedudukan_id: item.kedudukan_id || item.kedudukanId || null,
        makna_pegon_indo: item.makna_pegon_indo || item.maknaPegonIndo || item.maknaIndo || '',
        makna_indo_latin: item.makna_indo_latin || item.maknaIndoLatin || '',
        makna_pegon_sunda: item.makna_pegon_sunda || item.maknaPegonSunda || item.maknaSundaPegon || '',
        makna_sunda_latin: item.makna_sunda_latin || item.maknaSundaLatin || '',
        makna_pegon_jawa: item.makna_pegon_jawa || item.maknaPegonJawa || '',
        makna_jawa_latin: item.makna_jawa_latin || item.maknaJawaLatin || '',
        contoh: item.contoh || '',
        contoh_words: Array.isArray(item.contoh_words || item.contohWords) ? (item.contoh_words || item.contohWords) : [],
        keterangan: item.keterangan || '',
        is_in_palette: item.is_in_palette !== undefined ? item.is_in_palette : (item.isInPalette !== undefined ? item.isInPalette : true),
        show_in_table: item.show_in_table !== undefined ? item.show_in_table : (item.showInTable !== undefined ? item.showInTable : true),
        palette_color: item.palette_color || item.paletteColor || '',
        palette_label: item.palette_label || item.paletteLabel || '',
        order_index: item.order_index !== undefined ? item.order_index : (item.orderIndex || 0)
    };

    if (isSupabaseConfigured && supabase) {
        let { data, error } = await supabase
            .from('rumus_logat')
            .upsert(payload, { onConflict: 'id' })
            .select()
            .single();

        // Jika skema kolom show_in_table atau kedudukan_id belum dibuat di Supabase, fallback simpan field aman
        if (error && error.message && (error.message.includes('show_in_table') || error.message.includes('kedudukan_id'))) {
            const fallbackPayload = { ...payload };
            if (error.message.includes('show_in_table')) delete fallbackPayload.show_in_table;
            if (error.message.includes('kedudukan_id')) delete fallbackPayload.kedudukan_id;
            const retry = await supabase
                .from('rumus_logat')
                .upsert(fallbackPayload, { onConflict: 'id' })
                .select()
                .single();
            data = retry.data;
            error = retry.error;
        }

        if (error) throw error;
        return data;
    }

    // Jika offline / tanpa supabase, update cache lokal saja
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        let list = cached ? JSON.parse(cached) : [...(localUnifiedData?.rumuzList || [])];
        const idx = list.findIndex(i => i.id === payload.id);
        if (idx !== -1) {
            list[idx] = payload;
        } else {
            list.push(payload);
        }
        localStorage.setItem(CACHE_KEY, JSON.stringify(list));
    } catch (e) { }

    return payload;
}

/**
 * Menyimpan urutan baru (reorder) ke Supabase
 */
export async function reorderRumusLogat(orderedList) {
    const updates = orderedList.map((item, idx) => ({
        id: item.id,
        no: idx + 1,
        order_index: idx
    }));

    if (isSupabaseConfigured && supabase) {
        for (const u of updates) {
            await supabase
                .from('rumus_logat')
                .update({ no: u.no, order_index: u.order_index })
                .eq('id', u.id);
        }
    }

    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(orderedList));
    } catch (e) { }

    return orderedList;
}

/**
 * Menghapus rumus logat dari Supabase
 */
export async function deleteRumusLogatItem(id) {
    if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
            .from('rumus_logat')
            .delete()
            .eq('id', id);

        if (error) throw error;
    }

    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
            const list = JSON.parse(cached).filter(i => i.id !== id);
            localStorage.setItem(CACHE_KEY, JSON.stringify(list));
        }
    } catch (e) { }

    return true;
}
