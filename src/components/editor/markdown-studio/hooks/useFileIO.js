import { useCallback } from 'react';
import { slugifyUnicode } from '../../../../utils/arabic';

export function useFileIO({ value = '', onChange, defaultFileName = 'naskah' }) {
    const handleFileUpload = useCallback((e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (value?.trim() && !window.confirm('Unggah file ini? Naskah di editor saat ini akan ditimpa.')) {
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target?.result;
            if (typeof content === 'string') {
                onChange(content);
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input agar file yang sama bisa diunggah ulang
    }, [value, onChange]);

    const handleExport = useCallback(() => {
        const blob = new Blob([value || ''], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const slug = slugifyUnicode(defaultFileName, 'naskah');
        a.download = `${slug}.md`;
        a.click();
        URL.revokeObjectURL(url);
    }, [value, defaultFileName]);

    return {
        handleFileUpload,
        handleExport
    };
}
