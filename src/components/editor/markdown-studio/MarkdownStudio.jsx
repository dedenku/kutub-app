import React, { useState, useRef, useEffect } from 'react';
import { Columns, Edit3, Eye, Upload, Download, Sparkles, FileText } from 'lucide-react';
import FullTranslation from '../../learning/FullTranslation';
import MarkdownToolbar from './toolbar/MarkdownToolbar';
import { useTextCommands } from './hooks/useTextCommands';
import { useMarkdownStats } from './hooks/useMarkdownStats';
import { useFileIO } from './hooks/useFileIO';
import { MARKDOWN_TEMPLATES } from './templates';
import { ARABIC_HONORIFICS } from './toolbar/commands';

const MarkdownStudio = ({
    value = '',
    onChange,
    preset,
    chapterTitle = 'Naskah Bab',
    extraControls = null,
    minHeight = '380px'
}) => {
    const textareaRef = useRef(null);
    const [viewMode, setViewMode] = useState('split'); // 'split' | 'edit' | 'preview'
    const commandsApi = useTextCommands(textareaRef, onChange);
    const stats = useMarkdownStats(value);
    const { handleFileUpload, handleExport } = useFileIO({
        value,
        onChange,
        defaultFileName: chapterTitle
    });

    // Saring templat sesuai scope preset
    const availableTemplates = MARKDOWN_TEMPLATES.filter(t => 
        !preset?.scope || t.scope.includes(preset.scope) || t.scope.includes('general')
    );

    // Keyboard Shortcuts (Ctrl+B, Ctrl+I, Ctrl+Z, dll)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!textareaRef.current || document.activeElement !== textareaRef.current) return;
            const isMod = e.ctrlKey || e.metaKey;
            if (!isMod) return;

            if (e.key === 'b' || e.key === 'B') {
                e.preventDefault();
                commandsApi.wrapSelection('**', '**', 'teks tebal');
            } else if (e.key === 'i' || e.key === 'I') {
                e.preventDefault();
                commandsApi.wrapSelection('*', '*', 'teks miring');
            } else if (e.key === 'e' || e.key === 'E') {
                e.preventDefault();
                commandsApi.wrapSelection('`', '`', 'istilah');
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [commandsApi]);

    return (
        <div className="flex flex-col h-full bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
            {/* Top Toolbar */}
            <div className="p-3.5 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-3">
                {/* Formatting Tools dari Preset */}
                <MarkdownToolbar
                    commandList={preset?.toolbar || []}
                    commandsApi={commandsApi}
                />

                {/* Templates, Honorifics, Actions, and View Toggle */}
                <div className="flex flex-wrap items-center gap-2">
                    {/* Palet Honorifik Arab */}
                    <div className="relative">
                        <select
                            defaultValue=""
                            onChange={(e) => {
                                const h = ARABIC_HONORIFICS.find(item => item.label === e.target.value);
                                if (h) {
                                    commandsApi.insertBlock(` ${h.text} `);
                                }
                                e.target.value = '';
                            }}
                            className="px-2.5 py-1.5 rounded-2xl bg-background border border-border text-xs font-semibold text-foreground focus:outline-hidden cursor-pointer shadow-2xs"
                            title="Sisipkan Gelar / Honorifik Arab (ﷺ, ﷻ, رضي الله عنه, dll)"
                        >
                            <option value="" disabled>🕌 Honorifik</option>
                            {ARABIC_HONORIFICS.map(h => (
                                <option key={h.label} value={h.label}>{h.label} ({h.desc})</option>
                            ))}
                        </select>
                    </div>

                    {/* Starter Templates */}
                    <div className="relative">
                        <select
                            defaultValue=""
                            onChange={(e) => {
                                const tpl = availableTemplates.find(t => t.id === e.target.value);
                                if (tpl && (!value?.trim() || window.confirm(`Gunakan templat "${tpl.name}"? Naskah saat ini akan digantikan.`))) {
                                    onChange(tpl.content);
                                }
                                e.target.value = '';
                            }}
                            className="px-2.5 py-1.5 rounded-2xl bg-background border border-border text-xs font-semibold text-foreground focus:outline-hidden cursor-pointer shadow-2xs"
                        >
                            <option value="" disabled>📋 Templat</option>
                            {availableTemplates.map(t => (
                                <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Import / Export */}
                    <div className="flex items-center gap-1 bg-background/80 p-1 rounded-2xl border border-border shadow-2xs">
                        <label 
                            className="p-1.5 rounded-xl hover:bg-muted text-foreground transition cursor-pointer flex items-center gap-1 text-xs font-semibold px-2"
                            title="Unggah Naskah Markdown (.md / .txt)"
                        >
                            <Upload size={14} />
                            <span className="hidden sm:inline">Unggah</span>
                            <input type="file" accept=".md,.markdown,.txt" onChange={handleFileUpload} className="hidden" />
                        </label>
                        <button
                            type="button"
                            onClick={handleExport}
                            className="p-1.5 rounded-xl hover:bg-muted text-foreground transition cursor-pointer flex items-center gap-1 text-xs font-semibold px-2"
                            title="Unduh File Markdown (.md)"
                        >
                            <Download size={14} />
                            <span className="hidden sm:inline">Unduh</span>
                        </button>
                    </div>

                    {/* View Switcher: Icon-Only Mode (Bagi 2, Editor, Pratinjau) */}
                    <div className="flex items-center bg-background rounded-2xl border border-border p-1 shadow-2xs">
                        <button
                            type="button"
                            onClick={() => setViewMode('split')}
                            className={`p-1.5 rounded-xl transition cursor-pointer ${viewMode === 'split' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                            title="Bagi 2 (Editor + Live Preview)"
                            aria-label="Bagi 2"
                        >
                            <Columns size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('edit')}
                            className={`p-1.5 rounded-xl transition cursor-pointer ${viewMode === 'edit' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                            title="Editor Saja"
                            aria-label="Editor Saja"
                        >
                            <Edit3 size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('preview')}
                            className={`p-1.5 rounded-xl transition cursor-pointer ${viewMode === 'preview' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                            title="Pratinjau Pembaca"
                            aria-label="Pratinjau Pembaca"
                        >
                            <Eye size={15} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Editor & Preview Panes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border flex-1 min-h-[420px]">
                {/* Editor Textarea */}
                <div className={`flex flex-col p-4 bg-card ${viewMode === 'preview' ? 'hidden' : viewMode === 'edit' ? 'lg:col-span-2' : ''}`}>
                    <div className="flex items-center justify-between mb-2 text-xs text-muted-foreground">
                        <span className="font-semibold flex items-center gap-1">
                            <FileText size={13} className="text-primary" /> Editor Naskah
                        </span>
                        <span>{stats.words} kata • {stats.chars} karakter • ⏱️ {stats.readTime} mnt baca</span>
                    </div>
                    <textarea
                        ref={textareaRef}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={preset?.placeholder || 'Tuliskan naskah di sini...'}
                        style={{ minHeight }}
                        className="w-full flex-1 p-4 bg-background border border-border rounded-2xl font-mono text-xs md:text-sm leading-relaxed text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 resize-y"
                    />
                </div>

                {/* Live Preview Pane */}
                <div className={`flex flex-col p-5 sm:p-6 overflow-y-auto bg-muted/10 max-h-[650px] ${viewMode === 'edit' ? 'hidden' : viewMode === 'preview' ? 'lg:col-span-2' : ''}`}>
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-border text-xs text-muted-foreground">
                        <span className="font-semibold flex items-center gap-1.5 text-primary">
                            <Eye size={14} /> Live Pratinjau
                        </span>
                        <span>Rendered Markdown + Islamic Callouts</span>
                    </div>

                    <div className="flex-1">
                        {value?.trim() ? (
                            <FullTranslation text={value} isVisible={true} variant="embedded" />
                        ) : (
                            <div className="py-20 text-center text-muted-foreground text-xs italic">
                                Ketikkan teks Markdown di editor sebelah kiri untuk melihat pratinjau instan di sini.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Status Bar */}
            <div className="p-3 bg-muted/20 border-t border-border px-5 flex flex-wrap items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Format: <strong>GFM Markdown + Islamic Alerts + Arabic RTL</strong></span>
                </div>
                {extraControls}
            </div>
        </div>
    );
};

export default MarkdownStudio;
