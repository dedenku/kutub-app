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
import { fromDb, toDb, toArabicDigits } from '../lib/logat/adapter';
import { normalizeLogatPosition } from '../lib/logat/positions';
import { setActiveRumuzList } from '../lib/logat/index';

const CACHE_KEY = 'sorogan_rumus_logat_cache_v2';
const CACHE_META_KEY = 'sorogan_rumus_metadata_cache_v2';
const TTL_MS = 5 * 60 * 1000;
const CACHE_VERSION = 3;

function readCache(key) {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === CACHE_VERSION && parsed.data !== undefined) {
            return parsed;
        }
        // Kompatibilitas cache lama (array atau objek langsung) -> anggap basi agar segera disegarkan
        if (Array.isArray(parsed) || (parsed && typeof parsed === 'object' && parsed.title !== undefined)) {
            return { data: parsed, savedAt: 0, version: 1 };
        }
        return null;
    } catch {
        return null;
    }
}

function writeCache(key, data) {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify({ data, savedAt: Date.now(), version: CACHE_VERSION }));
    } catch {
        // ignore quota exceeded
    }
}

function invalidateRumusListCache() {
    if (typeof window === 'undefined') return;
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch {
        // ignore
    }
}

/**
 * Mengambil daftar seluruh rumus logat beserta sumber datanya ('cloud' | 'cache' | 'local')
 * Menggunakan pola stale-while-revalidate dengan TTL 5 menit.
 */
export async function fetchRumusLogatListWithSource(options = {}) {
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

    const fetchFromCloud = async () => {
        if (!isSupabaseConfigured || !supabase) return null;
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
                if (!paletteOnly && !tableOnly) {
                    writeCache(CACHE_KEY, data);
                    setActiveRumuzList(data);
                }
                return data;
            }
        } catch (err) {
            console.warn('⚠️ Gagal mengambil rumus logat dari Supabase:', err);
        }
        return null;
    };

    // 1. Cek Local Cache dengan TTL
    if (!forceRefresh) {
        const cached = readCache(CACHE_KEY);
        if (cached && Array.isArray(cached.data) && cached.data.length > 0) {
            const isFresh = (Date.now() - (cached.savedAt || 0)) < TTL_MS;
            if (!isFresh && !paletteOnly && !tableOnly) {
                // Stale-while-revalidate di latar belakang
                fetchFromCloud().catch(() => {});
            }
            setActiveRumuzList(cached.data);
            return { items: filterList(cached.data), source: 'cache' };
        }
    }

    // 2. Fetch dari Supabase
    const cloudData = await fetchFromCloud();
    if (cloudData) {
        return { items: filterList(cloudData), source: 'cloud' };
    }

    // 3. Fallback ke file JSON lokal terpadu
    return { items: filterList(fallbackList), source: 'local' };
}

/**
 * Mengambil daftar seluruh rumus logat (diurutkan berdasarkan order_index)
 * @param {Object} options - { forceRefresh: boolean, paletteOnly: boolean, tableOnly: boolean }
 */
export async function fetchRumusLogatList(options = {}) {
    const { items } = await fetchRumusLogatListWithSource(options);
    return items;
}

/**
 * Mengambil metadata panduan rujukan kitab (title, author, marjiGuide)
 */
export async function fetchRumusLogatMetadata(forceRefresh = false) {
    const fetchCloudMeta = async () => {
        if (!isSupabaseConfigured || !supabase) return null;
        try {
            const { data, error } = await supabase
                .from('rumus_logat_metadata')
                .select('*')
                .eq('id', 'default')
                .single();

            if (!error && data) {
                writeCache(CACHE_META_KEY, data);
                return data;
            }
        } catch {
            console.warn('⚠️ Gagal mengambil metadata dari Supabase, beralih ke data lokal');
        }
        return null;
    };

    if (!forceRefresh) {
        const cached = readCache(CACHE_META_KEY);
        if (cached?.data) {
            const isFresh = (Date.now() - (cached.savedAt || 0)) < TTL_MS;
            if (!isFresh) {
                fetchCloudMeta().catch(() => {});
            }
            return cached.data;
        }
    }

    const cloudMeta = await fetchCloudMeta();
    if (cloudMeta) return cloudMeta;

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
    const existingMarji = metadata.marji_guide || metadata.marjiGuide;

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
    };

    if (existingMarji && typeof existingMarji === 'object' && Object.keys(existingMarji).length > 0) {
        payload.marji_guide = {
            ...existingMarji,
            showDownloadPdf: showPdfVal,
            showSimbolLogat: showSimbolVal
        };
    }

    if (isSupabaseConfigured && supabase) {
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

        if (error) {
            throw error;
        }

        if (data) {
            writeCache(CACHE_META_KEY, data);
            return data;
        }
    }

    writeCache(CACHE_META_KEY, payload);
    return payload;
}

/**
 * Menyimpan atau memperbarui 1 rumus logat ke Supabase
 */
export async function saveRumusLogatItem(item) {
    const canonical = fromDb(item, item?.orderIndex ?? item?.order_index ?? 0);
    // Jika item sudah punya field camelCase dari editor, gunakan toDb langsung pada item agar editan menang
    const source = item && (item.maknaPegonIndo !== undefined || item.alMusyarIlaih !== undefined)
        ? { ...canonical, ...item }
        : canonical;
    const payload = toDb(source, source.orderIndex ?? 0);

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
        invalidateRumusListCache();
        return data;
    }

    // Jika offline / tanpa supabase, update cache lokal saja
    const cached = readCache(CACHE_KEY);
    const list = cached && Array.isArray(cached.data)
        ? [...cached.data]
        : [...(localUnifiedData?.rumuzList || [])];
    const idx = list.findIndex(i => i.id === payload.id);
    if (idx !== -1) {
        list[idx] = payload;
    } else {
        list.push(payload);
    }
    writeCache(CACHE_KEY, list);
    setActiveRumuzList(list);

    return payload;
}

/**
 * Menyimpan seluruh daftar rumus logat (hasil reset master) ke Supabase secara batch
 */
export async function syncAllRumusLogatToCloud(rumuzList = [], metadata = null) {
    const payloads = (rumuzList || []).map((item, idx) => {
        const canonical = fromDb(item, idx);
        const source = item && (item.maknaPegonIndo !== undefined || item.alMusyarIlaih !== undefined)
            ? { ...canonical, ...item }
            : canonical;
        return toDb(source, idx);
    });

    const uniquePayloadsMap = new Map();
    payloads.forEach((p, idx) => {
        const key = p.id || `rumuz-${idx + 1}`;
        uniquePayloadsMap.set(key, { ...p, id: key });
    });
    const dedupedPayloads = Array.from(uniquePayloadsMap.values());

    if (isSupabaseConfigured && supabase && dedupedPayloads.length > 0) {
        let { error } = await supabase
            .from('rumus_logat')
            .upsert(dedupedPayloads, { onConflict: 'id' });

        if (error && error.message && (error.message.includes('show_in_table') || error.message.includes('kedudukan_id'))) {
            const fallbackPayloads = dedupedPayloads.map(p => {
                const copy = { ...p };
                if (error.message.includes('show_in_table')) delete copy.show_in_table;
                if (error.message.includes('kedudukan_id')) delete copy.kedudukan_id;
                return copy;
            });
            const retry = await supabase
                .from('rumus_logat')
                .upsert(fallbackPayloads, { onConflict: 'id' });
            error = retry.error;
        }

        if (error) throw error;

        // Bersihkan baris lama di Supabase yang sudah tidak ada di daftar master (mis. ID lama sebelum penomoran dirapikan)
        const { data: existingRows } = await supabase.from('rumus_logat').select('id');
        if (Array.isArray(existingRows)) {
            const validIds = new Set(dedupedPayloads.map(p => p.id));
            const staleIds = existingRows.map(r => r.id).filter(id => !validIds.has(id));
            if (staleIds.length > 0) {
                await supabase.from('rumus_logat').delete().in('id', staleIds);
            }
        }
    }

    if (metadata) {
        await saveRumusLogatMetadata(metadata);
    }

    writeCache(CACHE_KEY, dedupedPayloads);
    setActiveRumuzList(dedupedPayloads);

    return dedupedPayloads;
}

/**
 * Menyimpan urutan baru (reorder) ke Supabase
 */
export async function reorderRumusLogat(orderedList) {
    const updates = orderedList.map((item, idx) => {
        const no = idx + 1;
        return {
            id: item.id,
            no,
            no_arabic: toArabicDigits(no),
            order_index: idx
        };
    });

    if (isSupabaseConfigured && supabase) {
        for (const u of updates) {
            const { error } = await supabase
                .from('rumus_logat')
                .update({ no: u.no, no_arabic: u.no_arabic, order_index: u.order_index })
                .eq('id', u.id);
            if (error) throw error;
        }
    }

    writeCache(CACHE_KEY, orderedList);
    setActiveRumuzList(orderedList);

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

    const cached = readCache(CACHE_KEY);
    if (cached && Array.isArray(cached.data)) {
        const nextList = cached.data.filter(i => i.id !== id);
        writeCache(CACHE_KEY, nextList);
        setActiveRumuzList(nextList);
    }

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
            const cachedCloud = readCache(CACHE_KEY);
            if (cachedCloud && Array.isArray(cachedCloud.data) && cachedCloud.data.length > 0) {
                rumuzList = cachedCloud.data;
            }
        }
    } catch {
        // fallback ke JSON master
    }

    if (!rumuzList) {
        rumuzList = localUnifiedData?.rumuzList || [];
    }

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
        "Ruju' / Marji' (Kembalinya Dhamir)",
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
        "ruju":     { icon: '🧭', color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/30' },
    };

    const getCatStyle = (catName) => {
        const lower = (catName || '').toLowerCase();
        for (const [key, style] of Object.entries(CAT_STYLE)) {
            if (lower.includes(key)) return style;
        }
        return { icon: '📋', color: 'text-slate-600 dark:text-slate-400 bg-slate-500/10 hover:bg-slate-500/20 border-slate-500/30' };
    };

    const toPos = (pos) => normalizeLogatPosition(pos, 'top-right');

    // Indeks kategori master hanya dipakai untuk migrasi nama gabungan lama ("Majrurat & Tawabi'")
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

    const LEGACY_CATEGORIES = new Set(["Majrurat & Tawabi'", "Lainnya", ""]);
    const groupMap = new Map();

    rumuzList.forEach(item => {
        const sym = (item.symbol || '').trim();
        if (!sym) return;

        const isActive = item.isInPalette !== undefined
            ? Boolean(item.isInPalette)
            : (item.is_in_palette !== undefined ? Boolean(item.is_in_palette) : true);

        if (!isActive) return;

        const pos = toPos(item.position || item.makan_arab);
        let cat = (item.kategori || 'Lainnya').trim();
        if (LEGACY_CATEGORIES.has(cat)) {
            const masterCat = masterCatById.get(item.id) || masterCatByVal.get(`${pos}:${sym}`);
            if (masterCat) cat = masterCat;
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

    // Sertakan grup marji_ruju dari JSON master jika belum ada di rumuzList
    const marjiGroup = (localUnifiedData?.paletteGroups || []).find(g => g.id === 'marji_ruju');
    if (marjiGroup && Array.isArray(marjiGroup.items) && marjiGroup.items.length > 0) {
        const marjiCat = marjiGroup.category || "Ruju' / Marji' (Kembalinya Dhamir)";
        if (!groupMap.has(marjiCat)) {
            groupMap.set(
                marjiCat,
                marjiGroup.items.map(it => {
                    const pos = toPos(it.position);
                    return {
                        label: it.label || it.symbol,
                        symbol: it.symbol,
                        position: pos,
                        val: `${pos}:${it.symbol}`,
                        name: it.name || it.symbol,
                        maknaPegon: it.maknaPegon || '',
                    };
                })
            );
        }
    }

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
