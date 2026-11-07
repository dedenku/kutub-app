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

/**
 * Mengambil grup palet cepat yang efektif dengan mematuhi preferensi isInPalette
 * yang dikonfigurasi melalui StudioRumuzEditor (draft localStorage atau cache Supabase).
 */
export function getEffectivePaletteGroups() {
    // Ambil rumuzList dari sumber terpercaya (draft localStorage → cache Supabase → JSON master)
    let rumuzList = null;
    try {
        const savedDraft = typeof window !== 'undefined' ? localStorage.getItem('sorogan_studio_rumuz_draft_v2') : null;
        if (savedDraft) {
            const parsed = JSON.parse(savedDraft);
            if (Array.isArray(parsed?.rumuzList) && parsed.rumuzList.length > 0) {
                rumuzList = parsed.rumuzList;
            }
        }
        if (!rumuzList && typeof window !== 'undefined') {
            const cachedCloud = localStorage.getItem(CACHE_KEY);
            if (cachedCloud) {
                const parsed = JSON.parse(cachedCloud);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    rumuzList = parsed;
                }
            }
        }
    } catch (e) {
        // fallback ke JSON master
    }

    if (!rumuzList) {
        rumuzList = localUnifiedData?.rumuzList || [];
    }

    // Metadata warna & ikon per kategori — diambil dari paletteGroups JSON sebagai referensi visual
    const categoryMeta = {};
    (localUnifiedData?.paletteGroups || []).forEach(grp => {
        // Petakan nama kategori paletteGroups ke nama kategori rumuzList
        // Contoh: "Majrurat (Khafadh/Jar)" → cocok dengan rumuzList "Majrurat" atau "Majrurat & Tawabi'"
        categoryMeta[grp.category] = { icon: grp.icon, color: grp.color };
    });

    // Peta urutan tampilan kategori
    const CATEGORY_ORDER = [
        "Marfu'at",
        'Manshubat',
        'Majrurat',
        "Majrurat & Tawabi'",   // fallback jika admin belum memisah
        "Tawabi'",
        "Fi'il",
        'Huruf, Amil & Syarat',
        'Istilah Kitab & Singkatan',
    ];

    // Metadata warna & ikon per kata kunci kategori
    const CAT_STYLE = {
        "marfu":    { icon: '📘', color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30' },
        "manshub":  { icon: '📗', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30' },
        "majrur":   { icon: '📕', color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30' },
        "tawabi":   { icon: '📙', color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30' },
        "fi'il":    { icon: '⚡', color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/30' },
        "huruf":    { icon: '🔗', color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30' },
        "istilah":  { icon: '🎯', color: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 hover:bg-teal-500/20 border-teal-500/30' },
    };

    const getCatStyle = (catName) => {
        const lower = (catName || '').toLowerCase();
        for (const [key, style] of Object.entries(CAT_STYLE)) {
            if (lower.includes(key)) return style;
        }
        return { icon: '📋', color: 'text-slate-600 dark:text-slate-400 bg-slate-500/10 hover:bg-slate-500/20 border-slate-500/30' };
    };

    // Konversi posisi rumuzList ke format palet
    const toPos = (pos) => {
        if (!pos) return 'top-right';
        if (pos === 'tahtaha' || pos === 'bottom' || pos === 'bottom-right') return 'bottom-right';
        return 'top-right';
    };

    // Buat indeks kategori dari JSON master (by id, fallback by symbol+position)
    // Dipakai untuk mengoreksi kategori lama di localStorage yang belum ter-update
    const masterCatById = new Map();
    const masterCatByVal = new Map();
    (localUnifiedData?.rumuzList || []).forEach(masterItem => {
        const cat = masterItem.kategori;
        if (!cat) return;
        if (masterItem.id) masterCatById.set(masterItem.id, cat);
        const pos = toPos(masterItem.position || masterItem.makan_arab);
        const sym = (masterItem.symbol || '').trim();
        if (sym) masterCatByVal.set(`${pos}:${sym}`, cat);
    });

    // Bangun grup LANGSUNG dari rumuzList yang ditandai aktif di RumuzEditor.
    // Urutan dan keunikan data sepenuhnya dipercayakan ke admin melalui StudioRumuzEditor.
    const groupMap = new Map(); // kategori → items[]

    rumuzList.forEach(item => {
        const sym = (item.symbol || '').trim();
        if (!sym) return;

        // Cek status aktif: is_in_palette (snake_case dari DB/JSON) atau isInPalette (camelCase dari editor)
        const isActive = item.isInPalette !== undefined
            ? Boolean(item.isInPalette)
            : (item.is_in_palette !== undefined ? Boolean(item.is_in_palette) : true);

        if (!isActive) return; // skip simbol yang dinonaktifkan

        const pos = toPos(item.position || item.makan_arab);

        // Gunakan kategori dari item localStorage,
        // tapi jika masih memakai nama gabungan lama ("Majrurat & Tawabi'"),
        // coba ambil dari JSON master yang sudah diperbarui
        let cat = (item.kategori || 'Lainnya').trim();
        const masterCat = masterCatById.get(item.id) || masterCatByVal.get(`${pos}:${sym}`);
        if (masterCat && cat !== masterCat) {
            // JSON master punya kategori lebih spesifik — pakai itu
            cat = masterCat;
        }

        const paletItem = {
            label: `${sym} (${item.al_musyar_ilaih || item.alMusyarIlaih || sym})`,
            symbol: sym,
            position: pos,
            val: `${pos}:${sym}`,
            name: item.al_musyar_ilaih_latin || item.alMusyarIlaihLatin || item.kedudukanLatin || sym,
            maknaPegon: item.makna_pegon_indo || item.maknaPegonIndo || '',
        };

        if (!groupMap.has(cat)) {
            groupMap.set(cat, []);
        }
        groupMap.get(cat).push(paletItem);
    });

    if (groupMap.size === 0) return [];

    // Susun grup sesuai urutan CATEGORY_ORDER, sisanya di belakang
    const orderedKeys = [
        ...CATEGORY_ORDER.filter(k => groupMap.has(k)),
        ...[...groupMap.keys()].filter(k => !CATEGORY_ORDER.includes(k))
    ];

    return orderedKeys.map(cat => {
        const style = getCatStyle(cat);
        return {
            category: cat,
            icon: style.icon,
            color: style.color,
            items: groupMap.get(cat) || []
        };
    }).filter(grp => grp.items.length > 0);
}
