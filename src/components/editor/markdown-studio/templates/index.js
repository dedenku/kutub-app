// Pustaka Pemuat Templat Otomatis (Auto-Discovery Template Loader)
// Sistem ini otomatis membaca SELURUH file templat di folder 'src/templates/mdx-components/'
// tanpa perlu mengedit kode ini lagi setiap kali menambah file templat baru!

const templateModules = import.meta.glob('/src/templates/mdx-components/**/*.{js,jsx,json}', { eager: true });

export const MARKDOWN_TEMPLATES = Object.entries(templateModules).map(([filePath, mod]) => {
    const data = mod.default || mod;
    const fileName = filePath.split('/').pop().replace(/\.[^/.]+$/, '');
    
    return {
        id: data.id || fileName,
        name: data.name || fileName,
        icon: data.icon || '📋',
        category: data.category || 'Umum',
        scope: data.scope || ['general', 'syarah', 'translation'],
        description: data.description || '',
        content: data.content || ''
    };
});

/**
 * Mendapatkan daftar templat yang sesuai dengan scope aktif (misal: 'syarah' atau 'translation')
 */
export const getTemplatesForScope = (scope) => {
    return MARKDOWN_TEMPLATES.filter(t => 
        !scope || t.scope.includes(scope) || t.scope.includes('general')
    );
};
