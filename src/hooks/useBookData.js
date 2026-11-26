import { useState, useEffect, useMemo, useCallback } from 'react';
import { appConfig } from '../config/app-config';
import { supabase } from '../lib/supabaseClient';
import { fetchChaptersFromSupabase, normalizeBookFeatures } from '../utils/supabaseBookService';

export const useBookData = (bookSlug) => {
    const targetSlug = bookSlug || 'matan-taqrib';
    const activeSlug = targetSlug;

    const [currentBook, setCurrentBook] = useState({
        id: activeSlug,
        slug: activeSlug,
        title: activeSlug.replace(/-/g, ' ').toUpperCase(),
        titleArabic: '',
        fan: 'Kitab Kuning',
        storage: 'supabase',
        isRemote: true,
        isVisible: true,
        visibility: 'public',
        features: normalizeBookFeatures(null)
    });

    const [remoteChapters, setRemoteChapters] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadBookAndChapters = useCallback(async () => {
        setIsLoading(true);
        try {
            // 1. Ambil info metadata kitab dari Supabase
            if (supabase) {
                const { data: bookData } = await supabase
                    .from('books')
                    .select('*')
                    .eq('slug', activeSlug)
                    .single();

                if (bookData) {
                    setCurrentBook({
                        id: bookData.slug,
                        slug: bookData.slug,
                        title: bookData.title,
                        titleArabic: bookData.title_arabic || '',
                        author: bookData.author,
                        fan: bookData.fan || 'Turats',
                        description: bookData.description || '',
                        order: bookData.display_order ?? 1,
                        isFree: Boolean(bookData.is_free),
                        isRentalOnly: Boolean(bookData.is_rental_only),
                        isComingSoon: Boolean(bookData.is_coming_soon),
                        isVisible: bookData.is_visible !== false,
                        visibility: bookData.visibility || (bookData.is_visible === false ? 'hidden' : 'public'),
                        releaseInfo: bookData.release_info || '',
                        releaseDate: bookData.release_date || undefined,
                        totalChapters: bookData.total_chapters || 0,
                        coverUrl: bookData.cover_url || null,
                        price: bookData.price || 0,
                        pricing: bookData.pricing_data || null,
                        pricing_data: bookData.pricing_data || null,
                        features: normalizeBookFeatures(bookData.pricing_data?.features),
                        storage: 'supabase',
                        isRemote: true
                    });
                }
            }

            // 2. Ambil seluruh bab naskah dari Supabase
            const chapters = await fetchChaptersFromSupabase(activeSlug);
            setRemoteChapters(chapters);
        } catch (err) {
            console.error(`Gagal memuat naskah bab ${activeSlug} dari Supabase:`, err);
        } finally {
            setIsLoading(false);
        }
    }, [activeSlug]);

    useEffect(() => {
        loadBookAndChapters();
    }, [loadBookAndChapters]);

    const chapters = useMemo(() => {
        const result = [...remoteChapters];

        // Tambahkan bab Kamus Rumus Logat jika diaktifkan di konfigurasi
        const isRumuzLogatEnabled = appConfig.includeRumuzLogatInBook ?? appConfig.defaultFeatures?.includeRumuzLogatInBook ?? false;
        if (isRumuzLogatEnabled && !result.some(c => c.id === 'rumus-logat')) {
            result.push({
                id: 'rumus-logat',
                title: 'Kamus Rumus Logat',
                titleArabic: 'رُمُوزُ الْمَعَانِي',
                isRumuzLogat: true,
                isSubChapter: false,
                isParent: false,
                groupId: null,
                _path: 'data/rumus-logat-unified.json',
                _filename: 'rumus-logat-unified.json',
            });
        }
        return result;
    }, [remoteChapters]);

    return {
        allChapters: chapters,
        currentBook,
        bookSlug: activeSlug,
        isLoading,
        refreshBookData: loadBookAndChapters
    };
};
