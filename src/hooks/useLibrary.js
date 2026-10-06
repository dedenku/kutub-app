import { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchBooksFromSupabase } from '../utils/supabaseBookService';

const sortBooks = (list) => {
    return [...list].sort((a, b) => {
        const aComingSoon = Boolean(a.isComingSoon);
        const bComingSoon = Boolean(b.isComingSoon);

        if (aComingSoon !== bComingSoon) {
            return aComingSoon ? 1 : -1;
        }

        return (a.order || 99) - (b.order || 99);
    });
};

export const useLibrary = () => {
    const [books, setBooks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadBooks = useCallback(async () => {
        setIsLoading(true);
        try {
            const remoteBooks = await fetchBooksFromSupabase();
            if (remoteBooks && remoteBooks.length > 0) {
                const sorted = sortBooks(remoteBooks);
                setBooks(sorted);
                try {
                    localStorage.setItem('kutub_books_cache', JSON.stringify(sorted));
                } catch (_) {}
            }
        } catch (err) {
            console.error('Gagal memuat daftar kitab dari Supabase:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBooks();
    }, [loadBooks]);

    const getBookBySlug = useCallback((slug) => {
        if (!slug) return books[0];
        return books.find(b => b.slug === slug) || books[0];
    }, [books]);

    const categories = useMemo(() => {
        const cats = new Set(books.map(b => b.fanCategory || 'lainnya').filter(Boolean));
        return ['all', ...Array.from(cats)];
    }, [books]);

    const fanLabels = useMemo(() => {
        const fans = new Set(books.map(b => b.fan).filter(Boolean));
        return ['Semua Fan', ...Array.from(fans)];
    }, [books]);

    return {
        books,
        getBookBySlug,
        categories,
        fanLabels,
        defaultBook: books[0],
        isLoading,
        refreshBooks: loadBooks
    };
};
