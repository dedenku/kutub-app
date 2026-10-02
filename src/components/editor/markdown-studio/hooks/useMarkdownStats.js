import { useMemo } from 'react';

export function useMarkdownStats(text = '') {
    return useMemo(() => {
        const clean = (text || '')
            .replace(/[#*>`|\-\_\~]/g, ' ')
            .replace(/[\s\n\r]+/g, ' ')
            .trim();
            
        const words = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
        const chars = (text || '').length;
        const readTime = Math.max(1, Math.ceil(words / 180));

        return { words, chars, readTime };
    }, [text]);
}
