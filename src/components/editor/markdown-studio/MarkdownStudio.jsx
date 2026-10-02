import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Columns, Edit3, Eye, Upload, Download, FileText, Plus, X, Sparkles, Check, Copy, Puzzle, FileSpreadsheet } from 'lucide-react';
import FullTranslation from '../../learning/FullTranslation';
import MarkdownToolbar from './toolbar/MarkdownToolbar';
import { useTextCommands } from './hooks/useTextCommands';
import { useMarkdownStats } from './hooks/useMarkdownStats';
import { useFileIO } from './hooks/useFileIO';
import { getAllTemplates, saveCustomTemplate } from './templates';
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
    const [templatesList, setTemplatesList] = useState(() => getAllTemplates());
    const [isAddTemplateOpen, setIsAddTemplateOpen] = useState(false);
    
    // State form tambah template
    const [newTplName, setNewTplName] = useState('');
    const [newTplIcon, setNewTplIcon] = useState('🧩');
    const [newTplType, setNewTplType] = useState('component'); // 'component' | 'article'
    const [newTplCategory, setNewTplCategory] = useState('Interaktif');
    const [newTplContent, setNewTplContent] = useState('');
    const [newTplScope, setNewTplScope] = useState('general');

    const commandsApi = useTextCommands(textareaRef, onChange);
    const stats = useMarkdownStats(value);
    const { handleFileUpload, handleExport } = useFileIO({
        value,
        onChange,
        defaultFileName: chapterTitle
    });

    const refreshTemplates = () => {
        setTemplatesList(getAllTemplates());
    };

    // Saring templat sesuai scope preset
    const availableTemplates = useMemo(() => {
        return templatesList.filter(t => 
            !preset?.scope || !t.scope || t.scope.includes(preset.scope) || t.scope.includes('general')
        );
    }, [templatesList, preset?.scope]);

    const componentTemplates = useMemo(() => {
        return availableTemplates.filter(t => t.type !== 'article');
    }, [availableTemplates]);

    const articleTemplates = useMemo(() => {
        return availableTemplates.filter(t => t.type === 'article');
    }, [availableTemplates]);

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

    // Eksekusi pemilihan template komponen (Disisipkan di posisi kursor)
    const handleComponentSelect = (templateId) => {
        if (!templateId) return;
        const tpl = componentTemplates.find(t => t.id === templateId);
        if (tpl) {
            commandsApi.insertBlock('\n' + tpl.content + '\n');
        }
    };

    // Eksekusi pemilihan template artikel (Menimpa naskah)
    const handleArticleSelect = (templateId) => {
        if (!templateId) return;
        const tpl = articleTemplates.find(t => t.id === templateId);
        if (tpl) {
            if (!value?.trim() || window.confirm(`Gunakan templat artikel "${tpl.name}"?\n\nPerhatian: Seluruh isi naskah saat ini akan digantikan.`)) {
                onChange(tpl.content);
            }
        }
    };

    const handleSaveNewTemplate = (e) => {
        e.preventDefault();
        if (!newTplName.trim() || !newTplContent.trim()) {
            alert('Mohon lengkapi Nama Templat dan Isi Konten Markdown.');
            return;
        }

        saveCustomTemplate({
            name: newTplName.trim(),
            icon: newTplIcon || (newTplType === 'article' ? '📖' : '🧩'),
            type: newTplType,
            category: newTplCategory,
            content: newTplContent,
            scope: newTplScope === 'general' ? ['general', 'syarah', 'translation'] : [newTplScope, 'general']
        });

        refreshTemplates();
        setIsAddTemplateOpen(false);
        setNewTplName('');
        setNewTplContent('');
        alert(`Templat "${newTplName}" berhasil disimpan ke koleksi!`);
    };

    const handleDownloadTemplateFile = () => {
        if (!newTplName.trim() || !newTplContent.trim()) {
            alert('Mohon lengkapi Nama Templat dan Isi Konten terlebih dahulu.');
            return;
        }

        const slug = newTplName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'template-baru';
        const fileContent = `export default {
    id: '${slug}',
    name: '${newTplIcon} ${newTplName.trim()}',
    icon: '${newTplIcon}',
    type: '${newTplType}',
    category: '${newTplCategory}',
    scope: ['${newTplScope}', 'general'],
    description: 'Templat ${newTplType === 'article' ? 'artikel' : 'komponen'} untuk ${newTplName.trim()}.',
    content: \`${newTplContent.replace(/\`/g, '\\\\`')}\`
};
`;

        const blob = new Blob([fileContent], { type: 'text/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}.jsx`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col h-full bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
            {/* Top Toolbar */}
            <div className="p-3 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2.5">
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

                    {/* Dropdown 1: TEMPLAT KOMPONEN (Sisip di Kursor) */}
                    <div className="flex items-center bg-background/80 p-1 rounded-2xl border border-border shadow-2xs">
                        <select
                            defaultValue=""
                            onChange={(e) => {
                                handleComponentSelect(e.target.value);
                                e.target.value = '';
                            }}
                            className="px-2 py-0.5 bg-transparent border-0 text-xs font-semibold text-foreground focus:outline-hidden cursor-pointer max-w-[150px] sm:max-w-[180px] truncate"
                            title="Sisipkan Komponen Interaktif di Posisi Kursor Aktif"
                        >
                            <option value="" disabled>🧩 Komponen ({componentTemplates.length})</option>
                            {componentTemplates.map(t => (
                                <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Dropdown 2: TEMPLAT ARTIKEL UTUH (Ganti Naskah) */}
                    <div className="flex items-center bg-background/80 p-1 rounded-2xl border border-border shadow-2xs">
                        <select
                            defaultValue=""
                            onChange={(e) => {
                                handleArticleSelect(e.target.value);
                                e.target.value = '';
                            }}
                            className="px-2 py-0.5 bg-transparent border-0 text-xs font-semibold text-foreground focus:outline-hidden cursor-pointer max-w-[150px] sm:max-w-[180px] truncate"
                            title="Gunakan Templat Format Naskah / Artikel Utuh"
                        >
                            <option value="" disabled>📄 Templat Artikel ({articleTemplates.length})</option>
                            {articleTemplates.map(t => (
                                <option key={t.id} value={t.id}>{t.icon} {t.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Tombol Buat Templat Baru */}
                    <button
                        type="button"
                        onClick={() => {
                            setNewTplContent(value || '');
                            setIsAddTemplateOpen(true);
                        }}
                        className="p-1.5 rounded-2xl bg-background hover:bg-muted text-primary border border-border transition flex items-center gap-1 text-xs font-bold px-2.5 shadow-2xs cursor-pointer"
                        title="Buat & Simpan Templat Baru"
                    >
                        <Plus size={14} />
                        <span className="hidden sm:inline">Buat Templat</span>
                    </button>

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
                        <span>Rendered Markdown + Islamic Callouts + Live JSX</span>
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
                    <span>Format: <strong>GFM Markdown + Live JSX Components</strong></span>
                </div>
                {extraControls}
            </div>

            {/* Modal Tambah / Buat Templat Baru */}
            {isAddTemplateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-card text-card-foreground border border-border max-w-lg w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between pb-3 border-b border-border">
                            <div className="flex items-center gap-2">
                                <span className="p-2 rounded-xl bg-primary/10 text-primary">
                                    <Sparkles size={18} />
                                </span>
                                <div>
                                    <h3 className="text-base font-bold text-foreground">Buat Templat Baru</h3>
                                    <p className="text-xs text-muted-foreground">Pilih jenis templat: Komponen sisipan atau Artikel utuh</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAddTemplateOpen(false)}
                                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveNewTemplate} className="space-y-3.5 text-xs">
                            {/* Pilihan Jenis Templat */}
                            <div className="space-y-1">
                                <label className="font-bold text-foreground">Jenis / Perilaku Templat</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setNewTplType('component');
                                            if (newTplIcon === '📖') setNewTplIcon('🧩');
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 cursor-pointer ${newTplType === 'component' ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs' : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'}`}
                                    >
                                        <Puzzle size={16} className="shrink-0" />
                                        <div>
                                            <div className="text-xs">Komponen Sisipan</div>
                                            <div className="text-[10px] opacity-75 font-normal">Disisip di kursor aktif</div>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setNewTplType('article');
                                            if (newTplIcon === '🧩') setNewTplIcon('📖');
                                        }}
                                        className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 cursor-pointer ${newTplType === 'article' ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs' : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'}`}
                                    >
                                        <FileSpreadsheet size={16} className="shrink-0" />
                                        <div>
                                            <div className="text-xs">Artikel Utuh</div>
                                            <div className="text-[10px] opacity-75 font-normal">Menimpa seluruh naskah</div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2">
                                <div className="col-span-1 space-y-1">
                                    <label className="font-bold text-foreground">Ikon Emoji</label>
                                    <input
                                        type="text"
                                        value={newTplIcon}
                                        onChange={(e) => setNewTplIcon(e.target.value)}
                                        placeholder="🧩"
                                        className="w-full p-2 bg-background border border-border rounded-xl text-center font-bold text-base focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                                <div className="col-span-3 space-y-1">
                                    <label className="font-bold text-foreground">Nama Templat</label>
                                    <input
                                        type="text"
                                        value={newTplName}
                                        onChange={(e) => setNewTplName(e.target.value)}
                                        placeholder={newTplType === 'article' ? 'Contoh: Biografi Pengarang' : 'Contoh: Kuis Pemahaman Shalat'}
                                        required
                                        className="w-full p-2 bg-background border border-border rounded-xl font-medium focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <label className="font-bold text-foreground">Kategori</label>
                                    <select
                                        value={newTplCategory}
                                        onChange={(e) => setNewTplCategory(e.target.value)}
                                        className="w-full p-2 bg-background border border-border rounded-xl font-medium cursor-pointer"
                                    >
                                        <option value="Interaktif">Interaktif / Kuis</option>
                                        <option value="Fiqih">Fiqih & Hukum</option>
                                        <option value="Syarah">Syarah & Makna</option>
                                        <option value="Sanad">Sanad & Silsilah</option>
                                        <option value="Artikel">Artikel Naskah</option>
                                        <option value="Umum">Umum</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="font-bold text-foreground">Digunakan Di</label>
                                    <select
                                        value={newTplScope}
                                        onChange={(e) => setNewTplScope(e.target.value)}
                                        className="w-full p-2 bg-background border border-border rounded-xl font-medium cursor-pointer"
                                    >
                                        <option value="general">Semua Editor</option>
                                        <option value="syarah">Editor Syarah & MDX</option>
                                        <option value="translation">Editor Terjemahan</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label className="font-bold text-foreground">Isi Konten Markdown Templat</label>
                                    <button
                                        type="button"
                                        onClick={() => setNewTplContent(value || '')}
                                        className="text-[11px] text-primary hover:underline font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                        <Copy size={11} /> Salin dari Editor Saat Ini
                                    </button>
                                </div>
                                <textarea
                                    value={newTplContent}
                                    onChange={(e) => setNewTplContent(e.target.value)}
                                    placeholder="Tuliskan struktur Markdown atau tag JSX komponen..."
                                    rows={6}
                                    required
                                    className="w-full p-3 bg-background border border-border rounded-xl font-mono text-xs leading-relaxed focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2 border-t border-border">
                                <button
                                    type="button"
                                    onClick={handleDownloadTemplateFile}
                                    className="w-full sm:w-auto px-4 py-2 bg-muted hover:bg-muted/80 text-foreground font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                                    title="Unduh file .jsx untuk disimpan ke folder src/templates/mdx-components/"
                                >
                                    <Download size={13} />
                                    <span>Unduh File .jsx</span>
                                </button>
                                <button
                                    type="submit"
                                    className="w-full sm:w-auto px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <Check size={13} />
                                    <span>Simpan ke Templat</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MarkdownStudio;
