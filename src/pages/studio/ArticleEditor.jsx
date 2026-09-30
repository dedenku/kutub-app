import React, { useState, useEffect, useMemo } from 'react';
import { 
    ArrowLeft, Save, Sparkles, BookOpen, Clock, FileText, CheckCircle2,
    Eye, Edit3, Columns, Hash, Globe, Lock, Unlock, Download, Upload,
    Layers, AlertCircle, ShieldCheck, UserCheck, Shield
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getParentCandidates } from '../../utils/chapterHierarchy';
import ReorderChaptersModal from '../../components/studio/ReorderChaptersModal';
import { updateChapterOrdersInSupabase } from '../../utils/supabaseBookService';

const ARTICLE_CATEGORIES = [
    { id: 'muqaddimah', label: '📖 Muqaddimah / Pengantar', prefix: 'Pengantar' },
    { id: 'biografi', label: '📜 Biografi Pengarang (Tarjamah)', prefix: 'Tarjamah' },
    { id: 'syarah', label: '💡 Syarah & Penjelasan Khusus', prefix: 'Syarah' },
    { id: 'matriks', label: '📊 Matriks & Komparasi Madzhab', prefix: 'Komparasi' },
    { id: 'faidah', label: '💎 Faidah & Catatan Penting', prefix: 'Faidah' },
    { id: 'lampiran', label: '📑 Lampiran & Penutup', prefix: 'Lampiran' },
    { id: 'artikel', label: '📄 Artikel Mandiri / Naskah Buku', prefix: 'Artikel' }
];

const STARTER_TEMPLATES = [
    {
        name: 'Biografi Pengarang',
        icon: '📜',
        content: `# Biografi Pengarang: Al-Imam Abu Syuja'

> **هو الإمام الفقيه شهاب الدين أحمد بن الحسين بن أحمد الأصفهاني، الشهير بأبي شجاع**
> *Beliau adalah Al-Imam Al-Faqih Syihabuddin Ahmad bin Al-Husain bin Ahmad Al-Ashfahani, yang termasyhur dengan julukan Abu Syuja'.*

---

## 1. Nasab dan Kelahiran
Al-Qadhi Abu Syuja' dilahirkan di kota Bashrah pada tahun 433 H. Beliau menuntut ilmu fiqih madzhab Syafi'i selama lebih dari 40 tahun hingga menjadi salah satu rujukan utama dalam madzhab.

## 2. Karya Monumental
Karya beliau yang paling masyhur di seluruh penjuru dunia Islam adalah:
- **Ghayat al-Ikhtishar** (*Matan Taqrib*)
- **Syarh Al-Iqna'**

> 💡 **Faidah Penting:**
> Matan Taqrib ditulis atas permintaan para santri dan sahabat beliau agar dibuatkan kitab fiqih ringkas yang mudah dihafal oleh pemula.

## 3. Matriks Perjalanan Hidup
| Fase | Tahun Hijriyah | Peristiwa Penting |
| :--- | :--- | :--- |
| Kelahiran | 433 H | Lahir di Bashrah |
| Menjabat Qadhi | 470 H - 500 H | Hakim Agung di Bashrah |
| Hijrah ke Madinah | 500 H | Menetap & Berkhidmah di Masjid Nabawi |
| Wafat | 593 H | Dimakamkan di Baqi', Madinah |

## 4. Akhir Hayat
Di akhir hayatnya, beliau berhijrah ke Madinah Al-Munawwarah dan mewakafkan dirinya untuk melayani makam Rasulullah ﷺ hingga wafat pada usia 160 tahun dalam keadaan sehat dan akal yang sempurna.
`
    },
    {
        name: 'Muqaddimah & Pengantar',
        icon: '🕌',
        content: `# Muqaddimah & Pengantar Kajian

> **بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ • الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ**
> *Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang. Segala puji bagi Allah Tuhan semesta alam.*

---

## Urgensi Mempelajari Fiqih
Mempelajari hukum-hukum syariat adalah kewajiban bagi setiap muslim untuk memastikan seluruh ibadah dan muamalahnya sesuai dengan tuntunan Rasulullah ﷺ.

### Manfaat Belajar Berurutan:
1. **Memahami Rukun dan Syarat Ibadah secara sistematis**.
2. **Mengetahui Hal-hal yang Membatalkan Amal**.
3. **Membiasakan nalar dalil & pemahaman madzhab**.

> 📌 **Petunjuk Belajar di Aplikasi Sorogan:**
> - Baca teks Arab per kata dengan makna gandul logat pesantren.
> - Klik setiap kata untuk melihat status i'rab dan morfologi nahwu.
> - Buka syarah & artikel pendukung untuk memperdalam wawasan.
`
    },
    {
        name: 'Matriks Komparasi Fiqih',
        icon: '📊',
        content: `# Matriks Komparasi Hukum & Pendapat Ulama

Artikel ini memuat ringkasan perbandingan hukum dan dalil dalam bab kajian.

---

## Tabel Komparasi Rukun & Syarat

| Masalah Fiqih | Pendapat Mu'tamad | Dalil Pokok | Konsekuensi Hukum |
| :--- | :--- | :--- | :--- |
| **Niat Wudhu** | Wajib di awal basuh wajah | Hadits *Innamal a'malu bin-niyyat* | Wudhu batal bila niat tertinggal |
| **Membasuh Kepala** | Cukup sebagian kecil rambut | Surah Al-Ma'idah: 6 | Sah meski hanya 1 helai rambut |
| **Tertib (Berurutan)** | Rukun / Wajib | Praktik Wudhu Nabi ﷺ | Mengulang basuhan yang mendahului |

> ⚖️ **Kesimpulan Kaidah:**
> *"Al-Ashlu fil 'Ibadati at-Tauqif"* — Hukum asal ibadah adalah patuh mengikuti dalil yang diajarkan Rasulullah ﷺ.
`
    }
];

const ArticleEditor = ({ 
    initialData, 
    lessonId, 
    availableBooks = [], 
    allLessons = [],
    onBack, 
    onSave 
}) => {
    const [title, setTitle] = useState(initialData?.title || '');
    const [titleArabic, setTitleArabic] = useState(initialData?.titleArabic || '');
    const [chapterSlug, setChapterSlug] = useState(initialData?.chapterSlug || (lessonId ? lessonId.split('/').pop() : ''));
    const [bookSlug, setBookSlug] = useState(initialData?.bookSlug || availableBooks[0]?.slug || 'matan-taqrib');
    const [articleCategory, setArticleCategory] = useState(initialData?.articleCategory || 'artikel');
    const [order, setOrder] = useState(initialData?.order ?? initialData?.chapterIndex ?? 1);
    
    // 3 Tingkat Akses
    const [accessLevel, setAccessLevel] = useState(
        initialData?.accessLevel || (initialData?.isPremium ? 'pro' : (initialData?.requiresLogin ? 'login' : 'public'))
    );

    // Hierarki Bab
    const [isParent, setIsParent] = useState(Boolean(initialData?.isParent));
    const [isSubChapter, setIsSubChapter] = useState(Boolean(initialData?.isSubChapter));
    const [groupId, setGroupId] = useState(initialData?.groupId || '');

    const [contentMdx, setContentMdx] = useState(initialData?.rawMdxContent || initialData?.contentMdx || initialData?.content_mdx || '');

    const [viewMode, setViewMode] = useState('split');
    const [isReorderModalOpen, setIsReorderModalOpen] = useState(false); // 'split' | 'edit' | 'preview'
    const [isSaving, setIsSaving] = useState(false);
    const [statusMsg, setStatusMsg] = useState('');

    // Kandidat Bab Induk
    const bookChaptersForReorder = useMemo(() => {
        return allLessons.filter(l => (l.bookSlug || '').trim().toLowerCase() === (bookSlug || '').trim().toLowerCase());
    }, [allLessons, bookSlug]);

    const parentCandidates = useMemo(() => {
        return getParentCandidates(allLessons, lessonId, bookSlug);
    }, [allLessons, lessonId, bookSlug]);

    // Auto-generate slug jika membuat baru
    useEffect(() => {
        if (!lessonId && title && !chapterSlug) {
            const generated = title.toLowerCase()
                .replace(/[^a-z0-9\s-]/g, '')
                .trim()
                .replace(/\s+/g, '-');
            setChapterSlug(generated);
        }
    }, [title, lessonId, chapterSlug]);

    // Word count & Read time
    const stats = useMemo(() => {
        const text = contentMdx.trim();
        const words = text ? text.split(/\s+/).length : 0;
        const chars = text.length;
        const readTime = Math.max(1, Math.ceil(words / 180));
        return { words, chars, readTime };
    }, [contentMdx]);

    const handleSave = async () => {
        if (!title.trim()) {
            alert('Silakan masukkan judul artikel / naskah!');
            return;
        }
        setIsSaving(true);
        setStatusMsg('Menyimpan ke cloud...');
        try {
            const isPremium = accessLevel === 'pro';
            const requiresLogin = accessLevel === 'pro' || accessLevel === 'login';

            const payload = {
                id: `${bookSlug}/${chapterSlug || 'artikel-' + Date.now()}`,
                chapterSlug: chapterSlug || 'artikel-' + Date.now(),
                bookSlug: bookSlug,
                title: title.trim(),
                titleArabic: titleArabic.trim(),
                isArticle: true,
                articleCategory: articleCategory,
                chapterType: 'article',
                order: parseInt(order, 10),
                chapterIndex: parseInt(order, 10),
                accessLevel: accessLevel,
                isPremium: isPremium,
                requiresLogin: requiresLogin,
                isFree: !isPremium,
                isParent: isParent,
                isSubChapter: isSubChapter,
                groupId: isSubChapter ? (groupId || null) : (isParent ? (chapterSlug || 'g-' + Date.now()) : null),
                rawMdxContent: contentMdx,
                contentMdx: contentMdx,
                textData: [],
                quizData: []
            };

            await onSave(payload.id, payload);
            setStatusMsg('Berhasil disimpan!');
            setTimeout(() => setStatusMsg(''), 3000);
        } catch (err) {
            setStatusMsg('Gagal: ' + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const insertText = (before, after = '', placeholder = '') => {
        const textarea = document.getElementById('mdx-article-textarea');
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = contentMdx.substring(start, end) || placeholder;
        const replacement = before + selected + after;
        const nextContent = contentMdx.substring(0, start) + replacement + contentMdx.substring(end);
        setContentMdx(nextContent);
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
        }, 50);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result;
            if (typeof text === 'string') {
                setContentMdx(text);
            }
        };
        reader.readAsText(file);
    };

    const handleExport = () => {
        const blob = new Blob([contentMdx], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${chapterSlug || 'naskah'}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans pb-16">
            {/* Top Bar / Metadata Header */}
            <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-border shadow-xs px-4 sm:px-6 py-3.5">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={onBack}
                            className="p-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground transition cursor-pointer"
                            title="Kembali ke Dashboard"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                <FileText size={18} />
                            </span>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                                        Editor Naskah & Artikel (MDX)
                                    </span>
                                    <span className="text-xs text-muted-foreground hidden sm:inline">
                                        • Kitab: <strong>{availableBooks.find(b => b.slug === bookSlug)?.title || bookSlug}</strong>
                                    </span>
                                </div>
                                <h2 className="text-sm sm:text-base font-bold text-foreground truncate max-w-md">
                                    {title || 'Naskah Baru Tanpa Judul'}
                                </h2>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {statusMsg && (
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 animate-fade-in hidden md:inline">
                                {statusMsg}
                            </span>
                        )}

                        <button
                            type="button"
                            onClick={() => setIsReorderModalOpen(true)}
                            className="px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            title="Atur Urutan Susunan Seluruh Bab di Daftar Isi Kitab Ini"
                        >
                            <Layers size={14} className="text-primary" />
                            <span className="hidden sm:inline">Atur Urutan</span>
                        </button>

                        <button
                            onClick={handleExport}
                            className="px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                            title="Export Markdown File (.md)"
                        >
                            <Download size={14} />
                            <span className="hidden sm:inline">Export .md</span>
                        </button>

                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center gap-2 shadow-md shadow-primary/20 transition cursor-pointer disabled:opacity-50"
                        >
                            <Save size={16} />
                            <span>{isSaving ? 'Menyimpan...' : 'Simpan Naskah'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Metadata & Hierarchy & Access Level Section */}
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-5 space-y-5">
                {/* 1. Form Judul & URL */}
                <div className="bg-card rounded-3xl border border-border p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        {/* Judul Latin */}
                        <div className="md:col-span-6 space-y-1.5">
                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                <FileText size={13} className="text-primary" />
                                Judul Naskah / Artikel (Latin) *
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Contoh: Pengantar Ilmu Fiqih atau Biografi Pengarang"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-semibold text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                            />
                        </div>

                        {/* Judul Arab */}
                        <div className="md:col-span-6 space-y-1.5">
                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                <Globe size={13} className="text-primary" />
                                Judul Arab (Khath)
                            </label>
                            <input
                                type="text"
                                value={titleArabic}
                                onChange={(e) => setTitleArabic(e.target.value)}
                                placeholder="مثال: ترجمة المؤلف الإمام أبي شجاع رحمه الله"
                                dir="rtl"
                                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border text-base font-arabic font-bold text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden text-right"
                            />
                        </div>

                        {/* Kategori */}
                        <div className="md:col-span-4 space-y-1.5">
                            <label className="text-xs font-bold text-foreground">
                                Kategori Naskah
                            </label>
                            <select
                                value={articleCategory}
                                onChange={(e) => setArticleCategory(e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                            >
                                {ARTICLE_CATEGORIES.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* URL Slug */}
                        <div className="md:col-span-4 space-y-1.5">
                            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                <Hash size={13} className="text-primary" />
                                URL Slug
                            </label>
                            <input
                                type="text"
                                value={chapterSlug}
                                onChange={(e) => setChapterSlug(e.target.value)}
                                placeholder="pengantar-fiqih"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                            />
                        </div>

                        {/* Urutan Index */}
                        <div className="md:col-span-4 space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-foreground">
                                    Urutan di Daftar Isi
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setIsReorderModalOpen(true)}
                                    className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                >
                                    ↕️ Atur Urutan
                                </button>
                            </div>
                            <input
                                type="number"
                                value={order}
                                onChange={(e) => setOrder(e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs font-bold text-center text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                            />
                        </div>
                    </div>
                </div>

                {/* 2. Grid: Tingkat Akses (3 Tiers) & Hierarki Bab */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Tingkat Akses Konten (3 Pilihan) */}
                    <div className="bg-card p-5 sm:p-6 rounded-3xl border border-border space-y-3 shadow-xs">
                        <div>
                            <h4 className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-primary" />
                                <span>Tingkat Akses Pembaca</span>
                            </h4>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Tentukan siapa saja yang berhak membaca naskah/artikel ini.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                            {/* 1. Publik / Full Gratis */}
                            <button
                                type="button"
                                onClick={() => setAccessLevel('public')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    accessLevel === 'public'
                                        ? 'bg-emerald-500/10 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        <Unlock size={14} />
                                    </span>
                                    {accessLevel === 'public' && (
                                        <CheckCircle2 size={14} className="text-emerald-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Full Gratis</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Bebas dibaca tanpa perlu login
                                    </div>
                                </div>
                            </button>

                            {/* 2. Wajib Login */}
                            <button
                                type="button"
                                onClick={() => setAccessLevel('login')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    accessLevel === 'login'
                                        ? 'bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                        <UserCheck size={14} />
                                    </span>
                                    {accessLevel === 'login' && (
                                        <CheckCircle2 size={14} className="text-blue-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Wajib Login</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Gratis, harus masuk akun
                                    </div>
                                </div>
                            </button>

                            {/* 3. PRO / Premium */}
                            <button
                                type="button"
                                onClick={() => setAccessLevel('pro')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    accessLevel === 'pro'
                                        ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                        <Lock size={14} />
                                    </span>
                                    {accessLevel === 'pro' && (
                                        <CheckCircle2 size={14} className="text-amber-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">PRO / Premium</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Khusus sewa / beli kitab
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Tipe & Hierarki Bab (3 Pilihan) */}
                    <div className="bg-card p-5 sm:p-6 rounded-3xl border border-border space-y-3 shadow-xs">
                        <div>
                            <h4 className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-2">
                                <Layers className="w-4 h-4 text-primary" />
                                <span>Tipe & Hierarki Bab</span>
                            </h4>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Tentukan posisi struktural naskah ini di dalam daftar isi.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                            {/* 1. Bab Utama Mandiri */}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsParent(false);
                                    setIsSubChapter(false);
                                    setGroupId('');
                                }}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    !isParent && !isSubChapter
                                        ? 'bg-primary/10 border-primary ring-2 ring-primary/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                        <BookOpen size={14} />
                                    </span>
                                    {!isParent && !isSubChapter && (
                                        <CheckCircle2 size={14} className="text-primary" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Bab Mandiri</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Berdiri sendiri (Bab 1, 2, dll)
                                    </div>
                                </div>
                            </button>

                            {/* 2. Bab Induk (Kepala Bab) */}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsParent(true);
                                    setIsSubChapter(false);
                                    setGroupId(chapterSlug || 'group-' + Date.now());
                                }}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    isParent
                                        ? 'bg-indigo-500/10 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                        <Layers size={14} />
                                    </span>
                                    {isParent && (
                                        <CheckCircle2 size={14} className="text-indigo-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Bab Induk</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Menaungi pasal/sub-bab
                                    </div>
                                </div>
                            </button>

                            {/* 3. Sub-bab / Pasal */}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsParent(false);
                                    setIsSubChapter(true);
                                    if (!groupId && parentCandidates.length > 0) {
                                        setGroupId(parentCandidates[0].chapterSlug || parentCandidates[0].id);
                                    }
                                }}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                                    isSubChapter
                                        ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                                        : 'bg-background border-border hover:border-border/80'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                        <FileText size={14} />
                                    </span>
                                    {isSubChapter && (
                                        <CheckCircle2 size={14} className="text-amber-500" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-foreground">Sub-bab (Pasal)</div>
                                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                                        Bagian dari Bab Induk
                                    </div>
                                </div>
                            </button>
                        </div>

                        {/* Dropdown Bab Induk jika Sub-bab */}
                        {isSubChapter && (
                            <div className="pt-2 border-t border-border">
                                <label className="text-[11px] font-bold text-foreground block mb-1">
                                    Pilih Bab Induk Payung:
                                </label>
                                {parentCandidates.length > 0 ? (
                                    <select
                                        value={groupId}
                                        onChange={(e) => setGroupId(e.target.value)}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary focus:outline-hidden"
                                    >
                                        <option value="" disabled>-- Pilih Bab Induk --</option>
                                        {parentCandidates.map((p) => (
                                            <option key={p.id} value={p.chapterSlug || p.id}>
                                                {p.displayNumber ? `Bab ${p.displayNumber}: ` : ''}{p.title}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300">
                                        ⚠️ Belum ada Bab Induk pada kitab ini. Buat Bab Induk terlebih dahulu atau gunakan Bab Mandiri.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Editor & Live Preview Body */}
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-5 flex-1 flex flex-col">
                <div className="bg-card rounded-3xl border border-border shadow-xs flex-1 flex flex-col overflow-hidden">
                    {/* Toolbar */}
                    <div className="p-3 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2.5">
                        {/* Formatting Buttons */}
                        <div className="flex flex-wrap items-center gap-1 text-xs">
                            <button
                                type="button"
                                onClick={() => insertText('# ', '', 'Judul H1')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted font-bold text-foreground border border-border transition cursor-pointer"
                                title="Heading 1"
                            >
                                H1
                            </button>
                            <button
                                type="button"
                                onClick={() => insertText('## ', '', 'Judul H2')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted font-bold text-foreground border border-border transition cursor-pointer"
                                title="Heading 2"
                            >
                                H2
                            </button>
                            <button
                                type="button"
                                onClick={() => insertText('### ', '', 'Judul H3')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted font-bold text-foreground border border-border transition cursor-pointer"
                                title="Heading 3"
                            >
                                H3
                            </button>
                            <div className="h-4 w-px bg-border mx-1" />

                            <button
                                type="button"
                                onClick={() => insertText('**', '**', 'teks tebal')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted font-black text-foreground border border-border transition cursor-pointer"
                                title="Tebal (Bold)"
                            >
                                B
                            </button>
                            <button
                                type="button"
                                onClick={() => insertText('*', '*', 'teks miring')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted italic text-foreground border border-border transition cursor-pointer"
                                title="Miring (Italic)"
                            >
                                I
                            </button>
                            <div className="h-4 w-px bg-border mx-1" />

                            <button
                                type="button"
                                onClick={() => insertText('> **النص العربي...**\n> *Terjemahan / makna...*\n')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20 flex items-center gap-1 transition cursor-pointer"
                                title="Kutipan Teks Arab / Hadits"
                            >
                                <span>🕌 Kutipan Arab</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => insertText('> 💡 **Faidah / Catatan Penting:**\n> Tuliskan penjelasan atau faedah di sini...\n')}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold border border-amber-500/20 flex items-center gap-1 transition cursor-pointer"
                                title="Kotak Catatan Faidah"
                            >
                                <span>💡 Faidah Box</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => insertText('\n| Kolom 1 | Kolom 2 | Kolom 3 |\n| :--- | :--- | :--- |\n| Data 1 | Data 2 | Data 3 |\n')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition cursor-pointer"
                                title="Tabel GFM"
                            >
                                📊 Tabel
                            </button>

                            <button
                                type="button"
                                onClick={() => insertText('- ', '', 'Poin list')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition cursor-pointer"
                                title="Bullet List"
                            >
                                • List
                            </button>

                            <button
                                type="button"
                                onClick={() => insertText('1. ', '', 'Poin terurut')}
                                className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border transition cursor-pointer"
                                title="Numbered List"
                            >
                                1. List
                            </button>
                        </div>

                        {/* Mode View & Templates */}
                        <div className="flex items-center gap-2">
                            {/* Template selector */}
                            <select
                                onChange={(e) => {
                                    const tpl = STARTER_TEMPLATES.find(t => t.name === e.target.value);
                                    if (tpl) {
                                        if (contentMdx && !confirm('Ganti isi artikel dengan template ' + tpl.name + '?')) return;
                                        setContentMdx(tpl.content);
                                    }
                                }}
                                defaultValue=""
                                className="px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold text-foreground focus:outline-hidden cursor-pointer"
                            >
                                <option value="" disabled>📋 Pilih Template Instan</option>
                                {STARTER_TEMPLATES.map(t => (
                                    <option key={t.name} value={t.name}>{t.icon} {t.name}</option>
                                ))}
                            </select>

                            {/* Import File */}
                            <label className="px-2.5 py-1.5 rounded-lg bg-background hover:bg-muted text-foreground border border-border text-xs font-semibold flex items-center gap-1 transition cursor-pointer">
                                <Upload size={13} />
                                <span className="hidden sm:inline">Import .md</span>
                                <input type="file" accept=".md,.txt" onChange={handleFileUpload} className="hidden" />
                            </label>

                            {/* View Switcher */}
                            <div className="flex items-center bg-background rounded-lg border border-border p-0.5">
                                <button
                                    onClick={() => setViewMode('split')}
                                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${viewMode === 'split' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                    title="Split View"
                                >
                                    <Columns size={14} />
                                </button>
                                <button
                                    onClick={() => setViewMode('edit')}
                                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${viewMode === 'edit' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                    title="Editor Only"
                                >
                                    <Edit3 size={14} />
                                </button>
                                <button
                                    onClick={() => setViewMode('preview')}
                                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${viewMode === 'preview' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                    title="Preview Only"
                                >
                                    <Eye size={14} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Editor & Preview Split Panels */}
                    <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border flex-1 min-h-[500px]">
                        {/* Editor Panel */}
                        <div className={`flex flex-col p-4 ${viewMode === 'preview' ? 'hidden' : viewMode === 'edit' ? 'col-span-2' : ''}`}>
                            <textarea
                                id="mdx-article-textarea"
                                value={contentMdx}
                                onChange={(e) => setContentMdx(e.target.value)}
                                placeholder="Tuliskan naskah artikel Anda di sini menggunakan Markdown...\n\nGunakan heading, kutipan Arab, tabel perbandingan, dan catatan faidah sesuka Anda."
                                className="w-full flex-1 min-h-[450px] p-4 bg-background border border-border rounded-2xl font-mono text-sm leading-relaxed text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary resize-y"
                            />
                        </div>

                        {/* Live Preview Panel (Natural Reader Style) */}
                        <div className={`flex flex-col p-6 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/30 ${viewMode === 'edit' ? 'hidden' : viewMode === 'preview' ? 'col-span-2' : ''}`}>
                            <div className="mb-4 pb-3 border-b border-border flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <Eye size={14} className="text-primary" /> Live Rendered Preview
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    ⏱️ {stats.readTime} mnt baca • {stats.words} kata
                                </span>
                            </div>

                            {/* Simulated Reader Natural View */}
                            <div className="bg-card rounded-2xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
                                {contentMdx.trim() ? (
                                    <div className="prose dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed space-y-4">
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {contentMdx}
                                        </ReactMarkdown>
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-muted-foreground text-sm italic">
                                        Ketikkan naskah di editor sebelah kiri untuk melihat live preview natural di sini...
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Stats Footer */}
                    <div className="p-3 bg-muted/40 border-t border-border px-6 flex flex-wrap items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-4">
                            <span>📝 <strong>{stats.words}</strong> kata</span>
                            <span>🔤 <strong>{stats.chars}</strong> karakter</span>
                            <span>⏱️ <strong>{stats.readTime}</strong> menit estimasi baca</span>
                        </div>
                        <div className="flex items-center gap-2 font-semibold">
                            <span>Format: Markdown + GFM Tables + Arabic RTL</span>
                        </div>
                    </div>
                </div>
            </div>
        
            {/* Modal Atur Urutan Daftar Isi */}
            <ReorderChaptersModal
                isOpen={isReorderModalOpen}
                onClose={() => setIsReorderModalOpen(false)}
                bookTitle={availableBooks.find(b => b.slug === bookSlug)?.title || bookSlug}
                bookSlug={bookSlug}
                initialChapters={bookChaptersForReorder.length > 0 ? bookChaptersForReorder : [{ id: lessonId, title, chapterSlug, bookSlug, chapterIndex: order, order, isArticle: true }]}
                onSaveOrders={async (bSlug, reorderedList) => {
                    await updateChapterOrdersInSupabase(bSlug, reorderedList);
                    // Update local order state
                    const currentIdx = reorderedList.findIndex(c => (c.chapterSlug || c.id) === (chapterSlug || lessonId));
                    if (currentIdx !== -1) {
                        setOrder(currentIdx + 1);
                    }
                    alert('Urutan daftar isi kitab berhasil diperbarui di cloud!');
                }}
            />
        </div>
    );
};

export default ArticleEditor;
