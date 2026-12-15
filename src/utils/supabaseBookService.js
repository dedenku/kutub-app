import { supabase } from '../lib/supabaseClient';

/**
 * Nilai default status kamus leksikon per kitab
 */
export const DEFAULT_BOOK_DICTIONARIES = {
    wasith: true,
    muhith: true,
    shihah: true,
    lisan: true
};

/**
 * Nilai default fitur pembelajaran kitab
 */
export const DEFAULT_BOOK_FEATURES = {
    irab: true,
    irabDisplayMode: 'wizard',
    irabProfileId: 'lengkap',
    latin_translation: true,
    pegon_id: true,
    pegon_su: true,
    pegon_jv: true,
    tasykil: true,
    quiz: true,
    dictionaries: { ...DEFAULT_BOOK_DICTIONARIES }
};

/**
 * Normalisasi objek fitur kitab agar selalu memiliki skema lengkap & backward-compatible
 */
export const normalizeBookFeatures = (raw) => {
    if (!raw || typeof raw !== 'object') {
        return {
            ...DEFAULT_BOOK_FEATURES,
            dictionaries: { ...DEFAULT_BOOK_DICTIONARIES }
        };
    }

    const dicts = typeof raw.dictionaries === 'object' && raw.dictionaries !== null
        ? raw.dictionaries
        : {};

    return {
        ...DEFAULT_BOOK_FEATURES,
        ...raw,
        irab: raw.irab !== false,
        irabDisplayMode: raw.irabDisplayMode || 'wizard',
        irabProfileId: raw.irabProfileId || 'lengkap',
        latin_translation: raw.latin_translation !== false,
        pegon_id: raw.pegon_id !== false,
        pegon_su: raw.pegon_su !== false,
        pegon_jv: raw.pegon_jv !== false,
        tasykil: raw.tasykil !== false,
        quiz: raw.quiz !== false,
        dictionaries: {
            wasith: dicts.wasith !== false,
            muhith: dicts.muhith !== false,
            shihah: dicts.shihah !== false,
            lisan: dicts.lisan !== false
        }
    };
};

/**
 * Mengambil daftar seluruh kitab dari Supabase Database (public.books)
 */
export const fetchBooksFromSupabase = async () => {
    if (!supabase) return [];
    try {
        const { data, error } = await supabase
            .from('books')
            .select('*')
            .order('display_order', { ascending: true });

        if (error) {
            console.error('Gagal memuat kitab dari Supabase:', error.message);
            return [];
        }

        return data.map(b => ({
            id: b.slug,
            slug: b.slug,
            title: b.title,
            titleArabic: b.title_arabic || '',
            author: b.author,
            authorArabic: b.author_arabic || '',
            fan: b.fan || 'Turats',
            fanCategory: b.fan_category || (b.fan || '').toLowerCase().replace(/[^a-z0-9]/g, '-') || 'lainnya',
            description: b.description || '',
            order: b.display_order ?? 1,
            displayOrder: b.display_order ?? 1,
            isFree: Boolean(b.is_free),
            isRentalOnly: Boolean(b.is_rental_only),
            isComingSoon: Boolean(b.is_coming_soon),
            releaseInfo: b.release_info || '',
            releaseDate: b.release_date || undefined,
            totalChapters: b.total_chapters || 0,
            isVisible: b.is_visible !== false,
            visibility: b.visibility || (b.is_visible === false ? 'hidden' : 'public'),
            coverUrl: b.cover_url || null,
            coverTheme: b.cover_theme || 'green',
            accentColor: b.accent_color || '#10b981',
            price: b.price || 0,
            pricing: b.pricing_data || null,
            features: normalizeBookFeatures(b.features_config || b.pricing_data?.features),
            storage: 'supabase',
            isRemote: true
        }));
    } catch (err) {
        console.error('Error fetching books from Supabase:', err);
        return [];
    }
};

/**
 * Menyimpan / Memperbarui Metadata Kitab ke Supabase (public.books)
 */
export const saveBookToSupabase = async (bookData) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    const normalizedFeatures = normalizeBookFeatures(bookData.features || bookData.pricing?.features);
    const existingPricing = typeof bookData.pricing === 'object' && bookData.pricing !== null ? bookData.pricing : {};

    const payload = {
        slug: bookData.slug,
        title: bookData.title,
        title_arabic: bookData.titleArabic || '',
        author: bookData.author,
        author_arabic: bookData.authorArabic || '',
        fan: bookData.fan || 'Turats',
        fan_category: bookData.fanCategory || (bookData.fan || '').toLowerCase().replace(/[^a-z0-9]/g, '-') || 'lainnya',
        description: bookData.description || '',
        display_order: parseInt(bookData.displayOrder ?? bookData.order ?? 1, 10),
        is_free: Boolean(bookData.isFree),
        is_rental_only: Boolean(bookData.isRentalOnly),
        is_coming_soon: Boolean(bookData.isComingSoon),
        release_info: bookData.releaseInfo || '',
        release_date: bookData.releaseDate || null,
        total_chapters: parseInt(bookData.totalChapters || 0, 10),
        is_visible: bookData.isVisible !== undefined ? Boolean(bookData.isVisible) : (bookData.visibility ? bookData.visibility !== 'hidden' : true),
        visibility: bookData.visibility || (bookData.isVisible === false ? 'hidden' : 'public'),
        cover_url: bookData.coverUrl || null,
        cover_theme: bookData.coverTheme || 'green',
        accent_color: bookData.accentColor || '#10b981',
        price: Number(bookData.price || existingPricing.lifetime?.price || 0),
        pricing_data: {
            ...existingPricing,
            features: normalizedFeatures
        },
        updated_at: new Date().toISOString()
    };

    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

    const { data, error } = await supabase
        .from('books')
        .upsert(payload, { onConflict: 'slug' })
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Menghapus Satu Kitab dan Seluruh Babnya dari Supabase
 */
export const deleteBookFromSupabase = async (bookSlug) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    // Hapus seluruh bab kitab terlebih dahulu
    await supabase.from('book_chapters').delete().eq('book_slug', bookSlug);

    // Hapus data kitab
    const { error } = await supabase
        .from('books')
        .delete()
        .eq('slug', bookSlug);

    if (error) throw error;
    return true;
};

/**
 * Mengambil daftar seluruh bab untuk kitab tertentu atau semua kitab dari Supabase (public.book_chapters)
 */
export const fetchChaptersFromSupabase = async (bookSlug) => {
    if (!supabase) return [];
    try {
        let query = supabase
            .from('book_chapters')
            .select('*')
            .order('chapter_index', { ascending: true });

        if (bookSlug && bookSlug !== 'all') {
            query = query.eq('book_slug', bookSlug.trim());
        }

        const { data, error } = await query;

        if (error) {
            console.error(`Gagal memuat bab ${bookSlug || 'semua kitab'} dari Supabase:`, error.message);
            return [];
        }

        if (!data || data.length === 0) {
            return [];
        }

        return data.map(row => {
            const bSlug = (row.book_slug || 'matan-taqrib').trim();
            const cSlug = (row.chapter_slug || '').trim();
            const fullId = `${bSlug}/${cSlug}`;

            const isArticle = Boolean(
                row.is_article || 
                row.chapter_type === 'article' || 
                row.chapter_type === 'mdx' || 
                row.content_data?.isArticle ||
                (!row.content_data?.textData && row.content_mdx)
            );
            
            return {
                id: fullId,
                chapterSlug: cSlug,
                bookSlug: bSlug,
                order: row.chapter_index,
                chapterIndex: row.chapter_index,
                title: row.title || (isArticle ? 'Artikel Tanpa Judul' : 'Bab Tanpa Judul'),
                titleArabic: row.title_arabic || '',
                isFree: Boolean(row.is_free_preview),
                requiresLogin: Boolean(row.requires_login || row.content_data?.requiresLogin || (!row.is_free_preview)),
                accessLevel: (!row.is_free_preview) ? 'pro' : ((row.requires_login || row.content_data?.requiresLogin) ? 'login' : 'public'),
                isPremium: !row.is_free_preview,
                isArticle: isArticle,
                                isSubChapter: Boolean(row.is_sub_chapter),
                isParent: Boolean(row.is_parent),
                groupId: row.group_id || null,
                chapterType: isArticle ? 'article' : (row.chapter_type || 'json'),
                textData: isArticle ? [] : (row.content_data?.textData || row.content_data?.text || []),
                quizData: isArticle ? [] : (row.content_data?.quizData || row.content_data?.quiz || []),
                fullTranslation: row.content_data?.fullTranslation || '',
                reference: row.content_data?.reference || '',
                rawMdxContent: row.content_mdx || '',
                contentMdx: row.content_mdx || '',
                _path: `supabase://${bSlug}/${cSlug}`,
                _filename: `${cSlug}.${isArticle ? 'md' : (row.chapter_type || 'json')}`
            };
        });
    } catch (err) {
        console.error('Error fetching chapters:', err);
        return [];
    }
};

/**
 * Menyimpan / Memperbarui Satu Bab ke Supabase (public.book_chapters)
 */
export const saveChapterToSupabase = async (chapterData) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    const accessLevel = chapterData.accessLevel || (chapterData.isPremium ? 'pro' : (chapterData.requiresLogin ? 'login' : 'public'));
    const isPremium = accessLevel === 'pro';
    const requiresLogin = accessLevel === 'pro' || accessLevel === 'login';
    const isFree = !isPremium;

    const isArticle = Boolean(chapterData.isArticle || chapterData.chapterType === 'article' || chapterData.chapterType === 'mdx');
    const chapterSlug = chapterData.chapterSlug || (chapterData.id ? String(chapterData.id).split('/').pop() : null) || (chapterData.title ? chapterData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : (isArticle ? 'artikel-' : 'bab-') + Date.now());

    const contentMdxValue = chapterData.rawMdxContent || chapterData.contentMdx || chapterData.content_mdx || null;

    // 1. Tentukan chapter_index secara aman agar tidak menabrak constraint unik bc_unique_index (book_slug, chapter_index)
    let resolvedIndex = null;
    if (chapterData.chapterIndex !== undefined && chapterData.chapterIndex !== null && !isNaN(parseInt(chapterData.chapterIndex, 10))) {
        resolvedIndex = parseInt(chapterData.chapterIndex, 10);
    } else if (chapterData.order !== undefined && chapterData.order !== null && !isNaN(parseInt(chapterData.order, 10))) {
        resolvedIndex = parseInt(chapterData.order, 10);
    }

    if (resolvedIndex === null) {
        // Cek apakah bab ini sudah pernah ada di Supabase sebelumnya
        const { data: existingChapter } = await supabase
            .from('book_chapters')
            .select('chapter_index')
            .eq('book_slug', chapterData.bookSlug)
            .eq('chapter_slug', chapterSlug)
            .maybeSingle();

        if (existingChapter && typeof existingChapter.chapter_index === 'number') {
            resolvedIndex = existingChapter.chapter_index;
        } else {
            // Bab baru: ambil index tertinggi di kitab ini lalu tambahkan 1
            const { data: maxRow } = await supabase
                .from('book_chapters')
                .select('chapter_index')
                .eq('book_slug', chapterData.bookSlug)
                .order('chapter_index', { ascending: false })
                .limit(1)
                .maybeSingle();

            resolvedIndex = (maxRow && typeof maxRow.chapter_index === 'number') ? maxRow.chapter_index + 1 : 1;
        }
    }

    const payload = {
        book_slug: chapterData.bookSlug,
        chapter_index: resolvedIndex,
        chapter_slug: chapterSlug,
        title: chapterData.title,
        title_arabic: chapterData.titleArabic || '',
        chapter_type: isArticle ? 'article' : (chapterData.chapterType || (contentMdxValue ? 'hybrid' : 'json')),
        is_free_preview: isFree,
        is_sub_chapter: Boolean(chapterData.isSubChapter),
        is_parent: Boolean(chapterData.isParent),
        group_id: chapterData.groupId || null,
        content_data: isArticle ? {
            title: chapterData.title,
            titleArabic: chapterData.titleArabic || '',
            isArticle: true,
                        requiresLogin: requiresLogin,
            accessLevel: accessLevel,
            isParent: Boolean(chapterData.isParent),
            isSubChapter: Boolean(chapterData.isSubChapter),
            groupId: chapterData.groupId || null
        } : {
            title: chapterData.title,
            titleArabic: chapterData.titleArabic,
            fullTranslation: chapterData.fullTranslation || '',
            reference: chapterData.reference || '',
            textData: chapterData.textData || [],
            quizData: chapterData.quizData || [],
            requiresLogin: requiresLogin,
            accessLevel: accessLevel,
            isParent: Boolean(chapterData.isParent),
            isSubChapter: Boolean(chapterData.isSubChapter),
            groupId: chapterData.groupId || null
        },
        content_mdx: contentMdxValue,
        updated_at: new Date().toISOString()
    };

    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

    const { data, error } = await supabase
        .from('book_chapters')
        .upsert(payload, { onConflict: 'book_slug,chapter_slug' })
        .select()
        .single();

    if (error) {
        console.error('Gagal menyimpan bab ke Supabase:', error.message);
        throw error;
    }

    return data;
};

/**
 * Menghapus Satu Bab dari Supabase
 */
export const deleteChapterFromSupabase = async (bookSlug, chapterSlug) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    const { error } = await supabase
        .from('book_chapters')
        .delete()
        .eq('book_slug', bookSlug)
        .eq('chapter_slug', chapterSlug);

    if (error) throw error;
    return true;
};

/**
 * Menghapus beberapa bab sekaligus dari Supabase berdasarkan daftar chapter_slug
 */
export const batchDeleteChaptersFromSupabase = async (bookSlug, chapterSlugs = []) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!bookSlug || !chapterSlugs || chapterSlugs.length === 0) return true;

    const { error } = await supabase
        .from('book_chapters')
        .delete()
        .eq('book_slug', bookSlug)
        .in('chapter_slug', chapterSlugs);

    if (error) {
        console.error('Gagal menghapus batch bab:', error.message);
        throw error;
    }

    return true;
};

/**
 * Export Seluruh Kitab & Bab ke File JSON Backup (One-Click Backup)
 */
export const exportAllBooksBackup = async () => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    const { data: books, error: booksErr } = await supabase.from('books').select('*');
    if (booksErr) throw booksErr;

    const { data: chapters, error: chapErr } = await supabase.from('book_chapters').select('*');
    if (chapErr) throw chapErr;

    const backupData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        totalBooks: books.length,
        totalChapters: chapters.length,
        books,
        chapters
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sorogan-backup-full-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return { success: true, booksCount: books.length, chaptersCount: chapters.length };
};

/**
 * Export Satu Kitab & Seluruh Babnya ke File JSON Backup (Per-Kitab Backup)
 */
export const exportSingleBookBackup = async (bookSlug) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!bookSlug) throw new Error('Slug kitab harus disertakan');

    // 1. Ambil data metadata kitab
    const { data: book, error: bookErr } = await supabase
        .from('books')
        .select('*')
        .eq('slug', bookSlug)
        .single();
    if (bookErr) throw bookErr;

    // 2. Ambil seluruh bab dari kitab tersebut
    const { data: chapters, error: chapErr } = await supabase
        .from('book_chapters')
        .select('*')
        .eq('book_slug', bookSlug)
        .order('chapter_index', { ascending: true });
    if (chapErr) throw chapErr;

    const backupData = {
        version: '1.0',
        type: 'single_book',
        exportedAt: new Date().toISOString(),
        bookSlug,
        bookTitle: book.title,
        totalChapters: chapters ? chapters.length : 0,
        book,
        chapters: chapters || []
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeSlug = String(book.slug || 'kitab').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `backup-${safeSlug}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return { 
        success: true, 
        bookTitle: book.title, 
        chaptersCount: chapters ? chapters.length : 0 
    };
};

/**
 * Memperbarui Seluruh Urutan Bab (chapter_index) Sekaligus ke Supabase
 */
export const updateChapterOrdersInSupabase = async (bookSlug, reorderedChapters = []) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!reorderedChapters.length) return true;

    const updates = reorderedChapters.map((chap, index) => ({
        book_slug: bookSlug || chap.bookSlug,
        chapter_slug: chap.chapterSlug || (chap.id ? String(chap.id).split('/').pop() : 'bab-' + index),
        chapter_index: index + 1,
        title: chap.title,
        updated_at: new Date().toISOString()
    }));

    for (const item of updates) {
        const { error } = await supabase
            .from('book_chapters')
            .update({ 
                chapter_index: item.chapter_index, 
                updated_at: item.updated_at 
            })
            .eq('book_slug', item.book_slug)
            .eq('chapter_slug', item.chapter_slug);

        if (error) {
            console.error(`Gagal memperbarui urutan bab ${item.chapter_slug}:`, error.message);
        }
    }

    return true;
};


/**
 * Memperbarui Seluruh Metadata Kitab dari Admin Portal
 */
export const updateBookMetadataInSupabase = async (bookSlug, updates = {}) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!bookSlug) throw new Error('Slug kitab target tidak boleh kosong');

    const payload = {
        updated_at: new Date().toISOString()
    };

    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.titleArabic !== undefined) payload.title_arabic = updates.titleArabic;
    if (updates.author !== undefined) payload.author = updates.author;
    if (updates.authorArabic !== undefined) payload.author_arabic = updates.authorArabic;
    if (updates.fan !== undefined) payload.fan = updates.fan;
    if (updates.fanCategory !== undefined) payload.fan_category = updates.fanCategory;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.displayOrder !== undefined || updates.order !== undefined) {
        payload.display_order = parseInt(updates.displayOrder ?? updates.order ?? 1, 10);
    }
    if (updates.isFree !== undefined) payload.is_free = Boolean(updates.isFree);
    if (updates.isRentalOnly !== undefined) payload.is_rental_only = Boolean(updates.isRentalOnly);
    if (updates.isComingSoon !== undefined) payload.is_coming_soon = Boolean(updates.isComingSoon);
    if (updates.releaseInfo !== undefined) payload.release_info = updates.releaseInfo;
    if (updates.coverUrl !== undefined) payload.cover_url = updates.coverUrl;
    if (updates.coverTheme !== undefined) payload.cover_theme = updates.coverTheme;
    if (updates.accentColor !== undefined) payload.accent_color = updates.accentColor;
    if (updates.price !== undefined) payload.price = Number(updates.price);

    if (updates.visibility !== undefined) {
        payload.visibility = updates.visibility;
        payload.is_visible = updates.visibility !== 'hidden';
    } else if (updates.isVisible !== undefined) {
        payload.is_visible = Boolean(updates.isVisible);
        payload.visibility = updates.isVisible ? 'public' : 'hidden';
    }

    // Normalisasi features jika disediakan
    if (updates.features !== undefined || updates.pricing !== undefined) {
        const normalizedFeatures = normalizeBookFeatures(
            updates.features || updates.pricing?.features
        );

        const basePricing = (typeof updates.pricing === 'object' && updates.pricing !== null)
            ? updates.pricing
            : {};

        payload.pricing_data = {
            ...basePricing,
            features: normalizedFeatures
        };
    }

    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);

    const { data, error } = await supabase
        .from('books')
        .update(payload)
        .eq('slug', bookSlug)
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Memperbarui Harga dan Status Visibilitas Kitab secara Cepat dari Admin Portal
 */
export const updateBookPricingAndVisibility = async (bookSlug, {
    price,
    pricing,
    features,
    isFree,
    isRentalOnly,
    isComingSoon,
    isVisible,
    visibility
}) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');

    const payload = {
        updated_at: new Date().toISOString()
    };

    if (price !== undefined) payload.price = Number(price);
    if (isFree !== undefined) payload.is_free = Boolean(isFree);
    if (isRentalOnly !== undefined) payload.is_rental_only = Boolean(isRentalOnly);
    if (isComingSoon !== undefined) payload.is_coming_soon = Boolean(isComingSoon);
    if (isVisible !== undefined) payload.is_visible = Boolean(isVisible);
    if (visibility !== undefined) {
        payload.visibility = visibility;
        payload.is_visible = visibility !== 'hidden';
    }

    if (features !== undefined || pricing !== undefined) {
        const normalizedFeatures = normalizeBookFeatures(features || pricing?.features);

        const basePricing = (typeof pricing === 'object' && pricing !== null) ? pricing : {};
        payload.pricing_data = {
            ...basePricing,
            features: normalizedFeatures
        };
    }

    const { data, error } = await supabase
        .from('books')
        .update(payload)
        .eq('slug', bookSlug)
        .select()
        .single();

    if (error) throw error;
    return data;
};

/**
 * Memperbarui Tingkat Akses Pembaca Banyak Bab Sekaligus (Batch)
 * @param {string} bookSlug - Slug kitab target
 * @param {string[]} chapterSlugs - Daftar slug bab yang akan diperbarui
 * @param {'public' | 'login' | 'pro'} newAccessLevel - Tingkat akses baru
 */
export const batchUpdateChapterAccessInSupabase = async (bookSlug, chapterSlugs, newAccessLevel) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!bookSlug || !chapterSlugs || chapterSlugs.length === 0) return true;

    const isFreePreview = newAccessLevel !== 'pro';
    const requiresLogin = newAccessLevel === 'pro' || newAccessLevel === 'login';
    const nowIso = new Date().toISOString();

    const { data: existingRows, error: fetchError } = await supabase
        .from('book_chapters')
        .select('chapter_slug, content_data')
        .eq('book_slug', bookSlug)
        .in('chapter_slug', chapterSlugs);

    if (fetchError) {
        console.error('Gagal mengambil data bab untuk pembaruan akses:', fetchError.message);
        throw fetchError;
    }

    for (const row of (existingRows || [])) {
        const nextContentData = {
            ...(row.content_data && typeof row.content_data === 'object' ? row.content_data : {}),
            requiresLogin,
            accessLevel: newAccessLevel,
        };

        const { error } = await supabase
            .from('book_chapters')
            .update({
                is_free_preview: isFreePreview,
                content_data: nextContentData,
                updated_at: nowIso,
            })
            .eq('book_slug', bookSlug)
            .eq('chapter_slug', row.chapter_slug);

        if (error) {
            console.error('Gagal memperbarui akses batch bab:', error.message);
            throw error;
        }
    }

    return true;
};

/**
 * Memasukkan (atau melepas) beberapa bab sekaligus ke dalam satu Bab Induk di Supabase
 * @param {string} bookSlug - Slug kitab
 * @param {string[]} chapterSlugs - Daftar chapter_slug yang akan diubah
 * @param {string|null} targetGroupId - groupId Bab Induk tujuan, atau null untuk menjadikan Bab Mandiri
 */
export const batchAssignParentChapterInSupabase = async (bookSlug, chapterSlugs, targetGroupId = null) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!bookSlug || !chapterSlugs || chapterSlugs.length === 0) return true;

    const isAssigningToParent = Boolean(targetGroupId);

    const { error } = await supabase
        .from('book_chapters')
        .update({
            is_parent: false,
            is_sub_chapter: isAssigningToParent,
            group_id: isAssigningToParent ? targetGroupId : null,
            updated_at: new Date().toISOString()
        })
        .eq('book_slug', bookSlug)
        .in('chapter_slug', chapterSlugs);

    if (error) {
        console.error('Gagal mengatur induk batch bab:', error.message);
        throw error;
    }

    return true;
};

/**
 * Menduplikasi (Kloning) Kitab Beserta Seluruh Babnya di Supabase
 * @param {string} sourceBookSlug - Slug kitab sumber yang akan disalin
 * @param {Object} cloneConfig - Opsi salinan { newTitle, newSlug, copyChapters, customFeatures, isDraft }
 */
export const cloneBookInSupabase = async (sourceBookSlug, cloneConfig = {}) => {
    if (!supabase) throw new Error('Supabase client tidak tersedia');
    if (!sourceBookSlug) throw new Error('Slug kitab sumber harus ditentukan');

    const {
        newTitle,
        newSlug,
        copyChapters = true,
        customFeatures = null,
        isDraft = false,
        stripDisabledFeatures = true
    } = cloneConfig;

    if (!newTitle || !newSlug) {
        throw new Error('Judul dan slug kitab baru wajib diisi');
    }

    // 1. Cek apakah slug baru sudah digunakan
    const { data: existingBook, error: checkErr } = await supabase
        .from('books')
        .select('slug')
        .eq('slug', newSlug)
        .maybeSingle();

    if (checkErr) throw checkErr;
    if (existingBook) {
        throw new Error(`Slug "${newSlug}" sudah digunakan oleh kitab lain. Silakan pilih slug lain.`);
    }

    // 2. Ambil data kitab sumber
    const { data: sourceBook, error: srcErr } = await supabase
        .from('books')
        .select('*')
        .eq('slug', sourceBookSlug)
        .single();

    if (srcErr) throw new Error(`Gagal mengambil data kitab sumber: ${srcErr.message}`);

    // Hitung order index baru
    const { data: maxBook } = await supabase
        .from('books')
        .select('display_order')
        .order('display_order', { ascending: false })
        .limit(1)
        .maybeSingle();
    const nextOrder = (maxBook && typeof maxBook.display_order === 'number') ? maxBook.display_order + 1 : 99;

    const sourcePricing = (typeof sourceBook.pricing_data === 'object' && sourceBook.pricing_data !== null)
        ? sourceBook.pricing_data
        : {};

    const featuresToUse = normalizeBookFeatures(customFeatures || sourcePricing.features || sourceBook.features_config);

    const newBookPayload = {
        slug: newSlug,
        title: newTitle,
        title_arabic: sourceBook.title_arabic || '',
        author: sourceBook.author || '',
        fan: sourceBook.fan || 'Turats',
        description: sourceBook.description || '',
        display_order: nextOrder,
        is_free: Boolean(sourceBook.is_free),
        is_rental_only: Boolean(sourceBook.is_rental_only),
        is_coming_soon: isDraft ? true : Boolean(sourceBook.is_coming_soon),
        release_info: isDraft ? 'Salinan Draf' : (sourceBook.release_info || ''),
        release_date: new Date().toISOString().slice(0, 10),
        total_chapters: 0,
        is_visible: !isDraft,
        visibility: isDraft ? 'hidden' : (sourceBook.visibility || 'public'),
        cover_url: sourceBook.cover_url || null,
        pricing_data: {
            ...sourcePricing,
            features: featuresToUse
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    // 3. Simpan buku baru ke tabel books
    const { data: createdBook, error: insertBookErr } = await supabase
        .from('books')
        .insert(newBookPayload)
        .select()
        .single();

    if (insertBookErr) throw new Error(`Gagal membuat salinan kitab: ${insertBookErr.message}`);

    let duplicatedChaptersCount = 0;

    // 4. Salin seluruh bab jika copyChapters = true
    if (copyChapters) {
        try {
            const { data: sourceChapters, error: srcChapErr } = await supabase
                .from('book_chapters')
                .select('*')
                .eq('book_slug', sourceBookSlug)
                .order('chapter_index', { ascending: true });

            if (srcChapErr) throw new Error(`Gagal mengambil bab sumber: ${srcChapErr.message}`);

            if (sourceChapters && sourceChapters.length > 0) {
                const newChapters = sourceChapters.map(chap => {
                    let cleanContentData = chap.content_data
                        ? JSON.parse(JSON.stringify(chap.content_data))
                        : null;

                    if (cleanContentData && typeof cleanContentData === 'object' && cleanContentData.requiresLogin === undefined && chap.requires_login !== undefined) {
                        cleanContentData.requiresLogin = Boolean(chap.requires_login);
                    }

                    // Jika opsi pembersihan aktif, pangkas data yang fiturnya dinonaktifkan secara permanen
                    if (stripDisabledFeatures && cleanContentData) {
                        // 1. Bersihkan per-kata di textData
                        if (Array.isArray(cleanContentData.textData)) {
                            cleanContentData.textData = cleanContentData.textData.map(paragraph => {
                                if (!Array.isArray(paragraph)) return paragraph;
                                return paragraph.map(word => {
                                    if (!word || typeof word !== 'object') return word;
                                    const w = { ...word };

                                    // Jika i'rab dinonaktifkan
                                    if (featuresToUse.irab === false) {
                                        delete w.irab;
                                        delete w.erab_data;
                                        delete w.kamus;
                                    }
                                    // Jika terjemah latin dinonaktifkan
                                    if (featuresToUse.latin_translation === false) {
                                        delete w.terjemahan;
                                    }
                                    // Jika pegon ID dinonaktifkan
                                    if (featuresToUse.pegon_id === false) {
                                        delete w.pegon_id;
                                        delete w.pegon;
                                    }
                                    // Jika pegon SU dinonaktifkan
                                    if (featuresToUse.pegon_su === false) {
                                        delete w.pegon_su;
                                    }
                                    // Jika pegon JV dinonaktifkan
                                    if (featuresToUse.pegon_jv === false) {
                                        delete w.pegon_jv;
                                    }
                                    // Jika tasykil dinonaktifkan
                                    if (featuresToUse.tasykil === false) {
                                        delete w.tasykil_options;
                                        delete w.tasykil;
                                    }

                                    return w;
                                });
                            });
                        }

                        // 2. Bersihkan fullTranslation jika terjemah latin dinonaktifkan
                        if (featuresToUse.latin_translation === false) {
                            delete cleanContentData.fullTranslation;
                            delete cleanContentData.full_translation;
                        }

                        // 3. Bersihkan quizData jika kuis dinonaktifkan
                        if (featuresToUse.quiz === false) {
                            cleanContentData.quizData = [];
                            cleanContentData.quiz = [];
                        }
                    }

                    return {
                        book_slug: newSlug,
                        chapter_slug: chap.chapter_slug,
                        chapter_index: chap.chapter_index,
                        title: chap.title,
                        title_arabic: chap.title_arabic || '',
                        chapter_type: chap.chapter_type || 'json',
                        is_free_preview: chap.is_free_preview,
                        is_sub_chapter: chap.is_sub_chapter,
                        is_parent: chap.is_parent,
                        group_id: chap.group_id,
                        content_data: cleanContentData,
                        content_mdx: chap.content_mdx,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    };
                });

                // Batch insert in chunks of 50
                const CHUNK_SIZE = 50;
                for (let i = 0; i < newChapters.length; i += CHUNK_SIZE) {
                    const chunk = newChapters.slice(i, i + CHUNK_SIZE);
                    const { error: batchErr } = await supabase
                        .from('book_chapters')
                        .insert(chunk);

                    if (batchErr) {
                        console.error('Gagal batch copy chapters:', batchErr.message);
                        throw new Error(`Gagal menyalin bab ${i + 1}-${i + chunk.length}: ${batchErr.message}`);
                    }
                }

                duplicatedChaptersCount = newChapters.length;

                // Perbarui total_chapters di tabel books
                await supabase
                    .from('books')
                    .update({ total_chapters: duplicatedChaptersCount })
                    .eq('slug', newSlug);
            }
        } catch (copyErr) {
            // Rollback kitab baru agar tidak meninggalkan kitab kosong jika penyalinan bab gagal
            await supabase.from('books').delete().eq('slug', newSlug);
            throw copyErr;
        }
    }

    return {
        book: createdBook,
        duplicatedChaptersCount
    };
};
