import React from 'react';
import MarkdownStudio from '../editor/markdown-studio/MarkdownStudio';
import { translationPreset } from '../editor/markdown-studio/presets/translationPreset';

const FullTranslationStudioEditor = ({
    value = '',
    onChange,
    chapterTitle = 'Terjemah Bab'
}) => {
    return (
        <MarkdownStudio
            value={value}
            onChange={onChange}
            preset={translationPreset}
            chapterTitle={chapterTitle}
            minHeight="320px"
        />
    );
};

export default FullTranslationStudioEditor;
