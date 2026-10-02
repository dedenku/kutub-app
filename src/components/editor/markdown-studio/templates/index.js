// Pustaka Pemuat Templat Otomatis (Auto-Discovery Template Loader)
// Sistem ini otomatis membaca SELURUH file templat di:
// 1. 'src/templates/mdx-components/' (Komponen JSX Interaktif)
// 2. 'src/templates/articles/' (Templat Naskah & Format Artikel Utuh)

// Auto-import semua komponen interaktif JSX
const componentModules = import.meta.glob('../../../../templates/mdx-components/**/*.{js,jsx}', { eager: true });

// Auto-import semua templat artikel
const articleModules = import.meta.glob('../../../../templates/articles/**/*.{js,jsx}', { eager: true });

// Ekstraksi komponen React murni untuk rendering langsung di FullTranslation
export const INTERACTIVE_COMPONENTS = {};

const COMPONENT_TEMPLATES = Object.entries(componentModules).map(([filePath, mod]) => {
    const data = mod.default || mod;
    const fileName = filePath.split('/').pop().replace(/\.[^/.]+$/, '');
    
    // Daftarkan komponen React ke registry jika ada
    if (data.component) {
        INTERACTIVE_COMPONENTS[data.id || fileName] = data.component;
        INTERACTIVE_COMPONENTS[(data.id || fileName).toLowerCase().replace(/[^a-z0-9]/g, '')] = data.component;
    }
    // Daftarkan juga named exports
    Object.entries(mod).forEach(([exportName, exportVal]) => {
        if (typeof exportVal === 'function' || (typeof exportVal === 'object' && exportVal.$$typeof)) {
            INTERACTIVE_COMPONENTS[exportName] = exportVal;
            INTERACTIVE_COMPONENTS[exportName.toLowerCase().replace(/[^a-z0-9]/g, '')] = exportVal;
        }
    });

    return {
        id: data.id || fileName,
        name: data.name || fileName,
        icon: data.icon || '🧩',
        category: data.category || 'Interaktif',
        type: 'component',
        scope: data.scope || ['general', 'syarah', 'translation'],
        description: data.description || '',
        content: data.content || ''
    };
});

const ARTICLE_TEMPLATES = Object.entries(articleModules).map(([filePath, mod]) => {
    const data = mod.default || mod;
    const fileName = filePath.split('/').pop().replace(/\.[^/.]+$/, '');

    return {
        id: data.id || fileName,
        name: data.name || fileName,
        icon: data.icon || '📖',
        category: data.category || 'Artikel',
        type: 'article',
        scope: data.scope || ['general', 'syarah', 'translation'],
        description: data.description || '',
        content: data.content || ''
    };
});

export const BUILTIN_TEMPLATES = [...COMPONENT_TEMPLATES, ...ARTICLE_TEMPLATES];

/**
 * Mengambil semua template (bawaan file + kustom lokal)
 */
export const getAllTemplates = () => {
    let customTemplates = [];
    try {
        const saved = localStorage.getItem('custom_mdx_templates');
        if (saved) {
            customTemplates = JSON.parse(saved);
        }
    } catch (e) {
        console.error('Gagal membaca custom templates:', e);
    }

    return [...customTemplates, ...BUILTIN_TEMPLATES];
};

/**
 * Menyimpan template kustom baru ke penyimpanan lokal
 */
export const saveCustomTemplate = (newTemplate) => {
    try {
        const current = getAllTemplates().filter(t => t.isCustom);
        const updated = [
            {
                ...newTemplate,
                id: 'custom-' + Date.now(),
                isCustom: true
            },
            ...current
        ];
        localStorage.setItem('custom_mdx_templates', JSON.stringify(updated));
        return true;
    } catch (e) {
        console.error('Gagal menyimpan custom template:', e);
        return false;
    }
};

export const MARKDOWN_TEMPLATES = BUILTIN_TEMPLATES;
