import { useCallback } from 'react';

export function useTextCommands(textareaRef, onChange) {
    const wrapSelection = useCallback((before, after = '', placeholder = '') => {
        const ta = textareaRef.current;
        if (!ta) return;
        const s = ta.selectionStart;
        const e = ta.selectionEnd;
        const val = ta.value || '';
        const selected = val.slice(s, e) || placeholder;
        const newVal = val.slice(0, s) + before + selected + after + val.slice(e);
        
        if (onChange) {
            onChange(newVal);
        }
        
        // Atur posisi kursor setelah state diperbarui
        requestAnimationFrame(() => {
            if (ta) {
                ta.focus();
                const newStart = s + before.length;
                const newEnd = newStart + selected.length;
                ta.setSelectionRange(newStart, newEnd);
            }
        });
    }, [textareaRef, onChange]);

    const toggleLinePrefix = useCallback((prefix, placeholder = 'teks') => {
        const ta = textareaRef.current;
        if (!ta) return;
        const { selectionStart: s, selectionEnd: e, value: val = '' } = ta;
        const lineStart = val.lastIndexOf('\n', s - 1) + 1;
        const lineEndIdx = val.indexOf('\n', e);
        const lineEnd = lineEndIdx === -1 ? val.length : lineEndIdx;
        const selectedText = val.slice(lineStart, lineEnd) || placeholder;
        const lines = selectedText.split('\n');
        const allHave = lines.every(l => l.startsWith(prefix));
        
        const next = lines
            .map(l => allHave ? l.slice(prefix.length) : prefix + l)
            .join('\n');
            
        const newVal = val.slice(0, lineStart) + next + val.slice(lineEnd);
        
        if (onChange) {
            onChange(newVal);
        }
        
        requestAnimationFrame(() => {
            if (ta) {
                ta.focus();
                ta.setSelectionRange(lineStart, lineStart + next.length);
            }
        });
    }, [textareaRef, onChange]);

    const insertBlock = useCallback((blockText) => {
        const ta = textareaRef.current;
        if (!ta) return;
        const s = ta.selectionStart;
        const e = ta.selectionEnd;
        const val = ta.value || '';
        const newVal = val.slice(0, s) + blockText + val.slice(e);
        
        if (onChange) {
            onChange(newVal);
        }
        
        requestAnimationFrame(() => {
            if (ta) {
                ta.focus();
                const newPos = s + blockText.length;
                ta.setSelectionRange(newPos, newPos);
            }
        });
    }, [textareaRef, onChange]);

    const undo = useCallback(() => {
        const ta = textareaRef.current;
        if (!ta) return;
        ta.focus();
        document.execCommand?.('undo');
    }, [textareaRef]);

    const redo = useCallback(() => {
        const ta = textareaRef.current;
        if (!ta) return;
        ta.focus();
        document.execCommand?.('redo');
    }, [textareaRef]);

    return {
        wrapSelection,
        toggleLinePrefix,
        insertBlock,
        undo,
        redo
    };
}
