import { supabase } from '../lib/supabaseClient';

/**
 * Utilitas untuk membuat slug URL ramah SEO dari string judul
 */
export const slugify = (text = '') => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[\s\W-]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

/**
 * Hitung perkiraan waktu baca dalam menit (asumsi 180 kata/menit)
 */
export const calculateReadTime = (content = '') => {
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
};

// ==============================================================================
// 1. PUBLIC API (Bisa diakses santri & umum)
// ==============================================================================

/**
 * Mengambil daftar artikel blog yang sudah terpublikasi (Published)
 */
export const fetchPublishedPosts = async ({
    page = 1,
    limit = 9,
    category = 'Semua',
    search = ''
} = {}) => {
    try {
        let query = supabase
            .from('blog_posts')
            .select('id, title, slug, excerpt, cover_image_url, category, tags, author_name, read_time_minutes, views_count, published_at, created_at', { count: 'exact' })
            .eq('status', 'published')
            .order('published_at', { ascending: false });

        if (category && category !== 'Semua') {
            query = query.eq('category', category);
        }

        if (search && search.trim()) {
            query = query.or(`title.ilike.%${search.trim()}%,excerpt.ilike.%${search.trim()}%`);
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;
        query = query.range(from, to);

        const { data, error, count } = await query;
        if (error) throw error;

        return {
            posts: data || [],
            total: count || 0,
            page,
            totalPages: Math.ceil((count || 0) / limit)
        };
    } catch (err) {
        console.error('fetchPublishedPosts error:', err);
        throw err;
    }
};

/**
 * Mengambil artikel tunggal berdasarkan slug untuk halaman baca publik
 */
export const fetchPostBySlug = async (slug) => {
    try {
        const { data, error } = await supabase
            .from('blog_posts')
            .select('*')
            .eq('slug', slug)
            .maybeSingle();

        if (error) throw error;
        return data;
    } catch (err) {
        console.error('fetchPostBySlug error:', err);
        throw err;
    }
};

/**
 * Menambah counter pembaca (views) artikel secara anonim melalui RPC
 */
export const incrementPostViews = async (postId) => {
    if (!postId) return;
    try {
        await supabase.rpc('increment_blog_post_views', { p_post_id: postId });
    } catch (err) {
        // Abaikan error view count agar tidak menghalangi proses render
        console.warn('Gagal menambah view count:', err.message);
    }
};

/**
 * Mengambil kategori blog unik yang tersedia
 */
export const fetchBlogCategories = async () => {
    try {
        const { data, error } = await supabase
            .from('blog_posts')
            .select('category')
            .eq('status', 'published');

        if (error) throw error;
        const set = new Set((data || []).map(d => d.category).filter(Boolean));
        return ['Semua', ...Array.from(set)];
    } catch {
        return ['Semua', 'Kajian', 'Nahwu & Shorof', 'Fikih', 'Kisah Ulama', 'Tips Belajar', 'Wawasan'];
    }
};

// ==============================================================================
// 2. ADMIN API (Khusus Super Admin & Admin dengan Izin Blog)
// ==============================================================================

/**
 * Mengambil seluruh artikel blog untuk tabel pengelolaan admin
 */
export const fetchAllAdminPosts = async ({ search = '', status = 'all', category = 'all' } = {}) => {
    try {
        let query = supabase
            .from('blog_posts')
            .select('*')
            .order('created_at', { ascending: false });

        if (status && status !== 'all') {
            query = query.eq('status', status);
        }

        if (category && category !== 'all') {
            query = query.eq('category', category);
        }

        if (search && search.trim()) {
            query = query.or(`title.ilike.%${search.trim()}%,slug.ilike.%${search.trim()}%`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('fetchAllAdminPosts error:', err);
        throw err;
    }
};

/**
 * Mengambil satu artikel lengkap untuk editor admin berdasarkan ID
 */
export const fetchAdminPostById = async (id) => {
    try {
        const { data, error } = await supabase
            .from('blog_posts')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data;
    } catch (err) {
        console.error('fetchAdminPostById error:', err);
        throw err;
    }
};

/**
 * Menyimpan artikel blog (Insert baru atau Update yang ada)
 */
export const saveBlogPost = async (postData, userId = null) => {
    try {
        const isEdit = Boolean(postData.id);
        const autoSlug = postData.slug?.trim() ? slugify(postData.slug) : slugify(postData.title);
        const readTime = calculateReadTime(postData.content_mdx || '');

        const payload = {
            title: postData.title?.trim(),
            slug: autoSlug,
            excerpt: postData.excerpt?.trim() || null,
            content_mdx: postData.content_mdx || '',
            cover_image_url: postData.cover_image_url?.trim() || null,
            category: postData.category || 'Kajian',
            tags: Array.isArray(postData.tags) ? postData.tags : (postData.tags || '').split(',').map(t => t.trim()).filter(Boolean),
            author_name: postData.author_name?.trim() || 'Redaksi Sorogan',
            status: postData.status || 'draft',
            read_time_minutes: readTime,
            published_at: postData.status === 'published' ? (postData.published_at || new Date().toISOString()) : null
        };

        if (userId && !isEdit) {
            payload.author_id = userId;
        }

        let result;
        if (isEdit) {
            const { data, error } = await supabase
                .from('blog_posts')
                .update(payload)
                .eq('id', postData.id)
                .select()
                .single();
            if (error) throw error;
            result = data;
        } else {
            const { data, error } = await supabase
                .from('blog_posts')
                .insert([payload])
                .select()
                .single();
            if (error) throw error;
            result = data;
        }

        return { success: true, data: result };
    } catch (err) {
        console.error('saveBlogPost error:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Menghapus artikel blog
 */
export const deleteBlogPost = async (id) => {
    try {
        const { error } = await supabase
            .from('blog_posts')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return { success: true };
    } catch (err) {
        console.error('deleteBlogPost error:', err);
        return { success: false, error: err.message };
    }
};

/**
 * Toggle status publikasi artikel antara 'published' dan 'draft'
 */
export const togglePublishPost = async (id, currentStatus) => {
    try {
        const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
        const payload = {
            status: nextStatus,
            published_at: nextStatus === 'published' ? new Date().toISOString() : null
        };

        const { data, error } = await supabase
            .from('blog_posts')
            .update(payload)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return { success: true, data };
    } catch (err) {
        console.error('togglePublishPost error:', err);
        return { success: false, error: err.message };
    }
};
