import { useCallback } from 'react';
import { replaceRangeInTextarea, wrapSelectionInTextarea } from '../../../../utils/arabic';

export function useTextCommands(textareaRef, onChange) {
    const wrapSelection = useCallback((before, after = '', placeholder = '') => {
        if (!textareaRef.current) return;
        wrapSelectionInTextarea(textareaRef.current, before, after, placeholder);
    }, [textareaRef]);

    const toggleLinePrefix = useCallback((prefix, placeholder = 'teks') => {
        const ta = textareaRef.current;
        if (!ta) return;
        const { selectionStart: s, selectionEnd: e, value } = ta;
        const lineStart = value.lastIndexOf('\n', s - 1) + 1;
        const lineEndIdx = value.indexOf('\n', e);
        const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
        const selectedText = value.slice(lineStart, lineEnd) || placeholder;
        const lines = selectedText.split('\n');
        const allHave = lines.every(l => l.startsWith(prefix));
        
        const next = lines
            .map(l => allHave ? l.slice(prefix.length) : prefix + l)
            .join('\n');
            
        replaceRangeInTextarea(ta, lineStart, lineEnd, next);
    }, [textareaRef]);

    const insertBlock = useCallback((blockText) => {
        const ta = textareaRef.current;
        if (!ta) return;
        const s = ta.selectionStart;
        const e = ta.selectionEnd;
        replaceRangeInTextarea(ta, s, e, blockText);
    }, [textareaRef]);

    return {
        wrapSelection,
        toggleLinePrefix,
        insertBlock
    };
}
