import React from 'react';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import MarkdownStudio from '../editor/markdown-studio/MarkdownStudio';
import { syarahPreset } from '../editor/markdown-studio/presets/syarahPreset';

const MdxStudioEditor = ({
    value = '',
    onChange,
    chapterType = 'mdx',
    onChapterTypeChange,
    chapterTitle = 'Naskah Syarah',
    onNavigatePrevChapter,
    onNavigateNextChapter,
    prevChapterTitle,
    nextChapterTitle,
    currentChapterIndex,
    totalChapters
}) => {
    const hasChapterNav = Boolean(onNavigatePrevChapter || onNavigateNextChapter);

    const extraControls = (
        <div className="flex items-center gap-3 flex-wrap">
            {hasChapterNav && (
                <div className="flex items-center gap-0.5 p-0.5 bg-background border border-border rounded-xl" title="Navigasi Bab/Pasal">
                    <button
                        type="button"
                        onClick={onNavigatePrevChapter}
                        disabled={!onNavigatePrevChapter}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                        title={prevChapterTitle ? `Bab Sebelumnya: ${prevChapterTitle}` : 'Sudah di bab pertama'}
                    >
                        <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] font-bold text-muted-foreground px-1.5 select-none flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-primary" />
                        {typeof currentChapterIndex === 'number' && typeof totalChapters === 'number'
                            ? `${currentChapterIndex + 1}/${totalChapters}`
                            : 'Bab'}
                    </span>
                    <button
                        type="button"
                        onClick={onNavigateNextChapter}
                        disabled={!onNavigateNextChapter}
                        className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-25 transition cursor-pointer disabled:cursor-not-allowed"
                        title={nextChapterTitle ? `Bab Berikutnya: ${nextChapterTitle}` : 'Sudah di bab terakhir'}
                    >
                        <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}
            {onChapterTypeChange && (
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
            )}
        </div>
    );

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
