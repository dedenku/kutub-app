import { useMemo } from 'react';

// Memindai seluruh manifest buku secara statis
const manifestModules = import.meta.glob('../data/books/*/manifest.json', { eager: true });
const allBookFiles = import.meta.glob('../data/books/**/*.{json,mdx}', { eager: true });

// Ekstrak manifest & hitung total chapter riil per buku
const parsedBooks = Object.keys(manifestModules).map((path) => {
    const manifest = manifestModules[path].default || manifestModules[path];
    const pathParts = path.split('/');
    // path: '../data/books/matan-taqrib/manifest.json'
    const folderSlug = pathParts[pathParts.length - 2];
    const bookSlug = manifest.slug || manifest.id || folderSlug;

    // Hitung total file bab yang ada di folder buku ini
    const chapterCount = Object.keys(allBookFiles).filter((filePath) => {
        const isUnderThisBook = filePath.includes(`/books/${folderSlug}/`);
        const filename = filePath.split('/').pop();
        const isIgnored = ['manifest.json', 'master-index.json'].includes(filename);
        return isUnderThisBook && !isIgnored;
    }).length;

    return {
        ...manifest,
        slug: bookSlug,
        folderSlug,
        totalChapters: chapterCount || manifest.totalChapters || 1,
    };
});

// Urutkan: Kitab yang sudah tersedia (isComingSoon: false) didahulukan berdasarkan 'order',
// sedangkan kitab yang 'segera hadir' (isComingSoon: true) otomatis diletakkan di akhir
parsedBooks.sort((a, b) => {
    const aComingSoon = Boolean(a.isComingSoon);
    const bComingSoon = Boolean(b.isComingSoon);

    if (aComingSoon !== bComingSoon) {
        return aComingSoon ? 1 : -1;
    }

    return (a.order || 99) - (b.order || 99);
});

export const useLibrary = () => {
    const books = useMemo(() => parsedBooks, []);

    const getBookBySlug = (slug) => {
        if (!slug) return parsedBooks[0];
        return parsedBooks.find(b => b.slug === slug || b.folderSlug === slug) || parsedBooks[0];
    };

    const categories = useMemo(() => {
        const cats = new Set(parsedBooks.map(b => b.fanCategory || 'lainnya').filter(Boolean));
        return ['all', ...Array.from(cats)];
    }, []);

    const fanLabels = useMemo(() => {
        const fans = new Set(parsedBooks.map(b => b.fan).filter(Boolean));
        return ['Semua Fan', ...Array.from(fans)];
    }, []);

    return {
        books,
        getBookBySlug,
        categories,
        fanLabels,
        defaultBook: parsedBooks[0]
    };
};
