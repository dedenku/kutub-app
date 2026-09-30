import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
    Heading1, Heading2, Heading3, Bold, Italic, Strikethrough, 
    List, ListOrdered, Quote, Table, Link2, Minus, Upload, 
    Download, Sparkles, BookOpen, AlertCircle, HelpCircle, 
    Check, Eye, Code, FileText, SplitSquareVertical, Maximize2
} from 'lucide-react';

const starterTemplates = {
    biografi: `# Biografi & Sanad Kitab

## Profil Pengarang
**Syaikh Al-Alim Al-Allamah Ahmad bin Husain bin Ahmad Al-Ashfahani** (wafat 593 H), yang lebih masyhur dengan sebutan **Al-Qadhi Abu Syuja'**.

> قَالَ الْقَاضِي أَبُو شُجَاعٍ رَحِمَهُ اللهُ تَعَالَى:
> "سَأَلَنِي بَعْضُ الْأَصْدِقَاءِ حَفِظَهُمُ اللهُ تَعَالَى أَنْ أَعْمَلَ مُخْتَصَرًا فِي الْفِقْهِ عَلَى مَذْهَبِ الْإِمَامِ الشَّافِعِيِّ"

### Latar Belakang Penulisan
Kitab ini disusun atas permohonan murid-murid dan sahabat beliau agar dibuatkan sebuah ringkasan fiqih madzhab Syafi'i yang sangat ringkas, mudah dihafal, dan sistematis dalam pembagian cabang hukumnya.

---

### Silsilah Sanad Keilmuan
1. **Abu Syuja' Ahmad bin Al-Husain**
2. *Para Masyayikh & Ulama Syafi'iyyah*
3. Hingga bersambung kepada **Al-Imam Muhammad bin Idris Asy-Syafi'i** (150 - 204 H)
`,
    syarah: `# Syarah & Penjelasan Bab

## Uraian Makna Global
Dalam pasal ini, mushannif menerangkan tentang fardhu-fardhu dan rukun pokok yang harus dipenuhi dalam ibadah bersuci (wudhu).

> فُرُوْضُ الْوُضُوْءِ سِتَّةُ أَشْيَاءَ: النِّيَّةُ عِنْدَ غَسْلِ الْوَجْهِ، وَغَسْلُ الْوَجْهِ...

### Faedah & Rincian Hukum
- **Niat (النِّيَّةُ)**: Bertempat di dalam hati (*mahalluha al-qalb*). Wajib berbarengan (*muqaranah*) dengan awal basuhan bagian wajah.
- **Membasuh Wajah**: Batas panjang dari tempat tumbuhnya rambut kepala hingga bawah dagu; batas lebar antara kedua anak telinga.

> [!NOTE]
> **Catatan Kaidah Fiqih:**
> Niat membedakan antara rutinitas kebiasaan (*'adah*) dengan ibadah (*'ibadah*), serta membedakan derajat ibadah satu dengan lainnya.
`,
    matriks: `# Matriks Perbandingan & Ketentuan Hukum

Berikut adalah tabel ikhtisar perbandingan syarat, rukun, dan pembatal:

| No | Perkara | Kedudukan | Dalil / Dasar Hukum |
| :--- | :--- | :--- | :--- |
| **1** | Niat saat basuh wajah | Rukun Pokok | Hadits *"Innamal a'malu bin-niyyat"* |
| **2** | Membasuh seluruh wajah | Rukun | QS. Al-Maidah ayat 6 |
| **3** | Membasuh tangan s/d siku | Rukun | QS. Al-Maidah ayat 6 |
| **4** | Mengusap sebagian kepala | Rukun | QS. Al-Maidah ayat 6 |
| **5** | Membasuh kaki s/d mata kaki | Rukun | QS. Al-Maidah ayat 6 |
| **6** | Tertib (*At-Tartib*) | Rukun | Sunnah Fi'liyyah Nabi SAW |

---

> [!TIP]
> **Rumus Menghafal:**
> *"Niat basuh muka, tangan, kepala, kaki, serta tertibnya."*
`
};

const customMarkdownComponents = {
    h1: ({ node, ...props }) => (
        <h1 className="font-bold text-primary text-xl md:text-2xl mt-5 mb-3 pb-2 border-b border-border font-sans tracking-tight" {...props} />
    ),
    h2: ({ node, ...props }) => (
        <h2 className="font-bold text-foreground text-lg md:text-xl mt-4 mb-2 font-sans tracking-tight" {...props} />
    ),
    h3: ({ node, ...props }) => (
        <h3 className="font-semibold text-primary/90 text-base mt-3 mb-1.5 font-sans" {...props} />
    ),
    p: ({ node, ...props }) => (
        <p className="leading-relaxed text-foreground/90 text-sm mb-3.5 font-sans" {...props} />
    ),
    blockquote: ({ node, children, ...props }) => {
        // Cek apakah blockquote berisi kutipan Arab
        const rawContent = Array.isArray(children) ? children.map(c => typeof c === 'string' ? c : c?.props?.children || '').join(' ') : String(children || '');
        const isArabic = /[؀-ۿ]/.test(rawContent);

        return (
            <blockquote 
                dir={isArabic ? 'rtl' : 'ltr'}
                className={`my-3.5 p-3.5 rounded-2xl border-l-4 ${
                    isArabic 
                        ? 'border-r-4 border-l-0 border-primary bg-primary/5 text-right font-arabic text-lg font-bold text-primary leading-loose' 
                        : 'border-primary bg-primary/5 text-left font-sans text-xs md:text-sm text-foreground/90 italic leading-relaxed'
                }`} 
                {...props}
            >
                {children}
            </blockquote>
        );
    },
    table: ({ node, ...props }) => (
        <div className="overflow-x-auto my-4 border border-border rounded-2xl">
            <table className="w-full text-left text-xs" {...props} />
        </div>
    ),
    thead: ({ node, ...props }) => (
        <thead className="bg-muted text-muted-foreground font-bold border-b border-border" {...props} />
    ),
    tbody: ({ node, ...props }) => (
        <tbody className="divide-y divide-border/60 font-medium" {...props} />
    ),
    tr: ({ node, ...props }) => (
        <tr className="hover:bg-muted/30 transition-colors" {...props} />
    ),
    th: ({ node, ...props }) => (
        <th className="p-2.5 font-bold text-foreground" {...props} />
    ),
    td: ({ node, ...props }) => (
        <td className="p-2.5" {...props} />
    ),
    ul: ({ node, ...props }) => (
        <ul className="list-disc pl-5 mb-3.5 space-y-1 text-sm text-foreground/90 font-sans" {...props} />
    ),
    ol: ({ node, ...props }) => (
        <ol className="list-decimal pl-5 mb-3.5 space-y-1 text-sm text-foreground/90 font-sans" {...props} />
    ),
    li: ({ node, ...props }) => (
        <li className="leading-relaxed" {...props} />
    ),
    hr: ({ node, ...props }) => (
        <hr className="my-5 border-border" {...props} />
    ),
    code: ({ node, inline, ...props }) => (
        inline 
            ? <code className="px-1.5 py-0.5 rounded-md bg-muted font-mono text-[11px] text-primary font-semibold" {...props} />
            : <code className="block p-3 rounded-xl bg-muted font-mono text-xs overflow-x-auto my-2" {...props} />
    )
};

const MdxStudioEditor = ({
    value = '',
    onChange,
    chapterType = 'json',
    onChapterTypeChange
}) => {
    const textareaRef = useRef(null);
    const [viewMode, setViewMode] = useState('split'); // 'split' | 'code' | 'preview'
    const [templateModalOpen, setTemplateModalOpen] = useState(false);

    // Sisip format ke posisi kursor teks
    const insertFormat = (before, after = '', placeholder = '') => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = value.substring(start, end) || placeholder;

        const replacement = before + selectedText + after;
        const nextValue = value.substring(0, start) + replacement + value.substring(end);

        onChange(nextValue);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + before.length, start + before.length + selectedText.length);
        }, 10);
    };

    // Unggah berkas .md / .mdx lokal
    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target?.result;
            if (typeof content === 'string') {
                onChange(content);
            }
        };
        reader.readAsText(file);
    };

    // Unduh berkas .md lokal
    const handleDownloadMd = () => {
        const blob = new Blob([value || ''], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dokumen-syarah.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const wordCount = (value || '').trim().split(/\s+/).filter(Boolean).length;
    const charCount = (value || '').length;

    return (
        <div className="bg-card border border-border rounded-3xl p-4 md:p-5 shadow-xs space-y-4">
            {/* Header Toolbar & Mode Penulisan */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                {/* Selector Tipe Bab */}
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-primary" />
                        <span>Format Dokumen:</span>
                    </span>
                    <div className="flex items-center p-0.5 bg-muted rounded-xl text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => onChapterTypeChange && onChapterTypeChange('json')}
                            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                chapterType === 'json' ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Bab naskah kata-per-kata standar"
                        >
                            Sorogan + Syarah (Hybrid)
                        </button>
                        <button
                            type="button"
                            onClick={() => onChapterTypeChange && onChapterTypeChange('mdx')}
                            className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                                chapterType === 'mdx' ? 'bg-purple-600 text-white shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Bab artikel mandiri utuh tanpa naskah kata"
                        >
                            Artikel Mandiri (MDX)
                        </button>
                    </div>
                </div>

                {/* View Split Switcher & Template */}
                <div className="flex items-center gap-1.5">
                    {/* Templat Cepat */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setTemplateModalOpen(prev => !prev)}
                            className="px-2.5 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Gunakan Templat</span>
                        </button>

                        {templateModalOpen && (
                            <div className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-2xl shadow-xl p-2 z-30 space-y-1 animate-in fade-in">
                                <span className="text-[10px] font-bold text-muted-foreground px-2 py-1 block uppercase tracking-wider">
                                    Pilih Templat Cepat:
                                </span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!value || window.confirm('Gantikan teks yang ada dengan templat Biografi?')) {
                                            onChange(starterTemplates.biografi);
                                        }
                                        setTemplateModalOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-muted transition font-medium text-foreground block cursor-pointer"
                                >
                                    📜 Biografi & Sanad Kitab
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!value || window.confirm('Gantikan teks yang ada dengan templat Syarah Bab?')) {
                                            onChange(starterTemplates.syarah);
                                        }
                                        setTemplateModalOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-muted transition font-medium text-foreground block cursor-pointer"
                                >
                                    📖 Syarah Bab Fiqih Lengkap
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!value || window.confirm('Gantikan teks yang ada dengan templat Matriks Tabel?')) {
                                            onChange(starterTemplates.matriks);
                                        }
                                        setTemplateModalOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-muted transition font-medium text-foreground block cursor-pointer"
                                >
                                    📊 Matriks Perbandingan & Kaidah
                                </button>
                            </div>
                        )}
                    </div>

                    {/* View Switcher: Split / Code / Preview */}
                    <div className="flex items-center p-0.5 bg-muted rounded-xl text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setViewMode('split')}
                            className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                                viewMode === 'split' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Tampilan Editor & Preview Berdampingan"
                        >
                            Split
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('code')}
                            className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                                viewMode === 'code' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Tampilan Editor Kode Penuh"
                        >
                            Editor
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('preview')}
                            className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                                viewMode === 'preview' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                            title="Tampilan Pratinjau Render Penuh"
                        >
                            Preview
                        </button>
                    </div>
                </div>
            </div>

            {/* Markdown Academic Toolbar */}
            <div className="flex flex-wrap items-center gap-1 p-2 bg-muted/40 rounded-2xl border border-border">
                {/* Headings */}
                <button
                    type="button"
                    onClick={() => insertFormat('# ', '', 'Judul Bab Utama')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Heading 1 (# Judul)"
                >
                    <Heading1 className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => insertFormat('## ', '', 'Sub Judul Pasal')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Heading 2 (## Sub Judul)"
                >
                    <Heading2 className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => insertFormat('### ', '', 'Poin Pembahasan')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Heading 3 (### Poin)"
                >
                    <Heading3 className="w-4 h-4" />
                </button>

                <div className="w-px h-4 bg-border mx-1" />

                {/* Inline Styles */}
                <button
                    type="button"
                    onClick={() => insertFormat('**', '**', 'teks tebal')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Tebal (**teks**)"
                >
                    <Bold className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => insertFormat('*', '*', 'teks miring')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Miring (*teks*)"
                >
                    <Italic className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={() => insertFormat('~~', '~~', 'teks coret')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Coret (~~teks~~)"
                >
                    <Strikethrough className="w-4 h-4" />
                </button>

                <div className="w-px h-4 bg-border mx-1" />

                {/* Islamic & Scholarly Blocks */}
                <button
                    type="button"
                    onClick={() => insertFormat('> ', '', 'قَالَ الْمُصَنِّفُ رَحِمَهُ اللهُ: ')}
                    className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    title="Kutipan Teks Arab / Matan"
                >
                    <span className="font-arabic text-sm">نص</span>
                    <span className="text-[10px]">Kutipan Arab</span>
                </button>

                <button
                    type="button"
                    onClick={() => insertFormat('> [!NOTE]\n> **Catatan Faedah:**\n> ', '', 'Tuliskan keterangan penting di sini.')}
                    className="px-2 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    title="Kotak Catatan / Faedah Fiqih"
                >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span className="text-[10px]">Faedah</span>
                </button>

                <button
                    type="button"
                    onClick={() => insertFormat('\n| No | Masalah / Perkara | Ketentuan Hukum |\n| :--- | :--- | :--- |\n| 1 | ', ' | Wajib |\n', 'Contoh Kasus')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Sisip Tabel GFM"
                >
                    <Table className="w-4 h-4" />
                </button>

                <button
                    type="button"
                    onClick={() => insertFormat('- ', '', 'Poin daftar')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Daftar Poin (List)"
                >
                    <List className="w-4 h-4" />
                </button>

                <button
                    type="button"
                    onClick={() => insertFormat('1. ', '', 'Poin berurutan')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Daftar Nomor"
                >
                    <ListOrdered className="w-4 h-4" />
                </button>

                <button
                    type="button"
                    onClick={() => insertFormat('\n---\n')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition cursor-pointer"
                    title="Garis Pemisah (---)"
                >
                    <Minus className="w-4 h-4" />
                </button>

                <div className="ml-auto flex items-center gap-1">
                    {/* Unggah Berkas .md */}
                    <label 
                        htmlFor="upload-md-file"
                        className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-background rounded-lg transition cursor-pointer"
                        title="Unggah berkas .md atau .mdx lokal"
                    >
                        <Upload className="w-4 h-4" />
                        <input
                            type="file"
                            id="upload-md-file"
                            accept=".md, .mdx, .txt"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                    </label>

                    {/* Unduh Berkas .md */}
                    <button
                        type="button"
                        onClick={handleDownloadMd}
                        className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-background rounded-lg transition cursor-pointer"
                        title="Unduh berkas .md ke komputer"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Editor Workspace (Split / Code / Preview) */}
            <div className={`grid gap-4 ${
                viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}>
                {/* Kode Editor Markdown (Kiri) */}
                {(viewMode === 'split' || viewMode === 'code') && (
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground px-1">
                            <span>Kode Markdown / MDX</span>
                            <span>{wordCount} Kata • {charCount} Karakter</span>
                        </div>
                        <textarea
                            ref={textareaRef}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder="Tuliskan materi naskah Markdown / Syarah bab di sini...\n\nContoh:\n# Judul Bab\n> قَالَ الشَّيْخُ رَحِمَهُ اللهُ\n\nPenjelasan hukum fiqih..."
                            rows={18}
                            className="w-full p-4 bg-background border border-border rounded-2xl font-mono text-xs text-foreground leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y min-h-[380px]"
                        />
                    </div>
                )}

                {/* Rendered Live Preview (Kanan) */}
                {(viewMode === 'split' || viewMode === 'preview') && (
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground px-1">
                            <span className="flex items-center gap-1 text-primary">
                                <Eye className="w-3.5 h-3.5" />
                                <span>Pratinjau Hasil Render</span>
                            </span>
                            <span className="text-[10px] text-muted-foreground">Tampilan Pembaca</span>
                        </div>
                        <div className="w-full p-5 bg-background/60 border border-border rounded-2xl overflow-y-auto max-h-[550px] min-h-[380px] space-y-2 prose dark:prose-invert max-w-none">
                            {value ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]} components={customMarkdownComponents}>
                                    {value}
                                </ReactMarkdown>
                            ) : (
                                <div className="p-12 text-center text-muted-foreground italic text-xs">
                                    Belum ada teks naskah Markdown. Ketik di editor sebelah kiri atau gunakan tombol templat untuk memulai.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MdxStudioEditor;
