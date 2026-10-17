import { supabase } from '../lib/supabaseClient';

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

    const payload = {
        slug: bookData.slug,
        title: bookData.title,
        title_arabic: bookData.titleArabic || '',
        author: bookData.author,
        fan: bookData.fan || 'Turats',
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
        pricing_data: bookData.pricing || null,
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
 * Memperbarui Harga dan Status Visibilitas Kitab secara Cepat dari Admin Portal
 */
export const updateBookPricingAndVisibility = async (bookSlug, {
    price,
    pricing,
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
    if (pricing !== undefined) payload.pricing_data = pricing;
    if (isFree !== undefined) payload.is_free = Boolean(isFree);
    if (isRentalOnly !== undefined) payload.is_rental_only = Boolean(isRentalOnly);
    if (isComingSoon !== undefined) payload.is_coming_soon = Boolean(isComingSoon);
    if (isVisible !== undefined) payload.is_visible = Boolean(isVisible);
    if (visibility !== undefined) {
        payload.visibility = visibility;
        payload.is_visible = visibility !== 'hidden';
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
