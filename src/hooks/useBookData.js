import { useMemo } from 'react';
import { appConfig } from '../config/app-config';

// Load static maps
const chaptersMap = import.meta.glob('../data/**/*.{json,mdx}', { eager: true });
const manifestMap = import.meta.glob('../data/books/*/manifest.json', { eager: true });

const extractNumber = (filename) => {
    const match = filename.match(/^(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
};

const ignoreFiles = ['master-index.json', 'ngalogat-symbol-colors.json', 'sponsors-contributors.json', 'rumus-logat.json', 'manifest.json'];

// Parse all manifest metadata
const booksMetadata = {};
Object.keys(manifestMap).forEach((path) => {
    const mod = manifestMap[path];
    const data = mod.default || mod;
    const parts = path.split('/');
    const folder = parts[parts.length - 2];
    const slug = data.slug || data.id || folder;
    booksMetadata[slug] = { ...data, slug, folderSlug: folder };
    if (folder !== slug) {
        booksMetadata[folder] = booksMetadata[slug];
    }
});

// Process chapters per book
const processedBookChapters = {};

Object.keys(chaptersMap)
    .filter((path) => {
        const filename = path.split('/').pop();
        return !ignoreFiles.includes(filename);
    })
    .forEach((path) => {
        const module = chaptersMap[path];
        const filename = path.split('/').pop();
        const ext = filename.split('.').pop();
        const baseName = filename.substring(0, filename.lastIndexOf('.'));
        const dirPath = path.substring(0, path.lastIndexOf('/'));

        // Deteksi buku pemilik file ini
        // Pola: ../data/books/[bookSlug]/... atau ../data/...
        let bookKey = 'matan-taqrib';
        const matchBook = path.match(/\/books\/([^\/]+)\//);
        if (matchBook) {
            bookKey = matchBook[1];
        }

        if (!processedBookChapters[bookKey]) {
            processedBookChapters[bookKey] = {};
        }

        const fullBaseName = `${dirPath}/${baseName}`;
        if (!processedBookChapters[bookKey][fullBaseName]) {
            processedBookChapters[bookKey][fullBaseName] = {
                _path: path,
                _filename: filename,
                _order: extractNumber(filename),
            };
        }

        const chap = processedBookChapters[bookKey][fullBaseName];

        if (ext === 'json') {
            const content = module.default || module;
            Object.assign(chap, content);
            if (!chap.textData && chap.content?.text) {
                chap.textData = chap.content.text;
            }
            if (!chap.quizData && (chap.content?.quiz || chap.quiz)) {
                chap.quizData = chap.content?.quiz || chap.quiz;
            }
            chap._path = path;
            chap._filename = filename;
        } else if (ext === 'mdx') {
            chap.MdxComponent = module.default;
            if (module.frontmatter) {
                Object.assign(chap, module.frontmatter);
            }
            if (!chap.title) {
                chap.title = baseName.replace(/-/g, ' ').replace(/^\d+\s*/, '');
            }
        }
    });

// Finalize chapters list per book with hierarchy & sort
const finalizedBooks = {};
const availableBookKeys = Object.keys(processedBookChapters);

availableBookKeys.forEach((bookKey) => {
    const list = Object.values(processedBookChapters[bookKey]);
    // Sort naturally by file path
    list.sort((a, b) => a._path.localeCompare(b._path, undefined, { numeric: true, sensitivity: 'base' }));

    // Detect hierarchy inside sub-folders
    let currentDir = null;
    list.forEach((chapter) => {
        const dirPath = chapter._path.substring(0, chapter._path.lastIndexOf('/'));
        const parts = dirPath.split('/');
        // Check if there is subfolder within the book directory
        const isSubFolder = parts.length > 4; // e.g. ['..', 'data', 'books', 'matan-taqrib', '2-kitab-thaharah']

        if (isSubFolder) {
            if (currentDir !== dirPath) {
                currentDir = dirPath;
                chapter.isSubChapter = false;
                chapter.isParent = true;
                chapter.groupId = dirPath;
            } else {
                chapter.isSubChapter = true;
                chapter.isParent = false;
                chapter.groupId = dirPath;
            }
        } else {
            chapter.isSubChapter = false;
            chapter.isParent = false;
            chapter.groupId = null;
            currentDir = dirPath;
        }
    });

    finalizedBooks[bookKey] = list;
});

export const useBookData = (bookSlug) => {
    const targetSlug = bookSlug || 'matan-taqrib';
    const activeSlug = finalizedBooks[targetSlug] ? targetSlug : (availableBookKeys[0] || 'matan-taqrib');
    
    const chapters = useMemo(() => {
        const rawChapters = finalizedBooks[activeSlug] || [];
        const result = [...rawChapters];

        // Tambahkan bab Rumus Logat jika diaktifkan di config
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
                _path: '../data/rumus-logat.json',
                _filename: 'rumus-logat.json',
            });
        }
        return result;
    }, [activeSlug]);

    const currentBook = booksMetadata[activeSlug] || {
        id: activeSlug,
        slug: activeSlug,
        title: activeSlug.replace(/-/g, ' ').toUpperCase(),
        titleArabic: '',
        fan: 'Kitab Kuning',
        level: 'Ibtida’i',
    };

    return {
        allChapters: chapters,
        currentBook,
        bookSlug: activeSlug,
        availableBooks: availableBookKeys
    };
};
