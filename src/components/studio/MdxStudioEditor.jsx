import React from 'react';
import MarkdownStudio from '../editor/markdown-studio/MarkdownStudio';
import { syarahPreset } from '../editor/markdown-studio/presets/syarahPreset';

const MdxStudioEditor = ({
    value = '',
    onChange,
    chapterType = 'mdx',
    onChapterTypeChange,
    chapterTitle = 'Naskah Syarah'
}) => {
    const extraControls = onChapterTypeChange ? (
        <div className="flex items-center gap-2">
            <span className="text-[11px]">Tipe Bab:</span>
            <select
                value={chapterType}
                onChange={(e) => onChapterTypeChange(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-background border border-border text-xs font-bold text-foreground cursor-pointer"
            >
                <option value="mdx">Artikel Mandiri (MDX)</option>
                <option value="json">Matan Interaktif (JSON)</option>
            </select>
        </div>
    ) : null;

    return (
        <MarkdownStudio
            value={value}
            onChange={onChange}
            preset={syarahPreset}
            chapterTitle={chapterTitle}
            extraControls={extraControls}
            minHeight="380px"
        />
    );
};

export default MdxStudioEditor;
