import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
    ArrowLeft, 
    Save, 
    CheckCircle2, 
    Eye, 
    Clock, 
    Image, 
    Tag, 
    Folder, 
    User, 
    FileText, 
    Sparkles, 
    AlertCircle, 
    Loader2,
    ExternalLink
} from 'lucide-react';
import MarkdownStudio from '../../components/editor/markdown-studio/MarkdownStudio';
import { syarahPreset } from '../../components/editor/markdown-studio/presets/syarahPreset';
import { 
    fetchAdminPostById, 
    saveBlogPost, 
    slugify, 
    calculateReadTime 
} from '../../utils/blogService';
import { useAuth } from '../../contexts/AuthContext';
import { useDialog } from '../../contexts/DialogContext';

const DEFAULT_TEMPLATE = `# Judul Artikel

Tuliskan pengantar artikel yang menarik di sini...

---

## Pembahasan Utama

Tuliskan poin-poin penjelasan di sini:
- Poin pertama
- Poin kedua

> [!faidah]
> **Faedah Penting:**
> Tuliskan kesimpulan hukum, dalil, atau catatan penting di sini.

\`\`\`arabic
بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
\`\`\`

Tutup artikel dengan nasihat atau kesimpulan ringkas.
`;

const AdminBlogEditorPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showAlert, showConfirm } = useDialog();

    const isEditMode = Boolean(id);

    const [loading, setLoading] = useState(isEditMode);
    const [saving, setSaving] = useState(false);
    const [isSlugManual, setIsSlugManual] = useState(false);

    // Form Fields
    const [title, setTitle] = useState('');
    const [slug, setSlug] = useState('');
    const [category, setCategory] = useState('Kajian');
    const [tags, setTags] = useState('');
    const [excerpt, setExcerpt] = useState('');
    const [coverImageUrl, setCoverImageUrl] = useState('');
    const [authorName, setAuthorName] = useState('Redaksi Sorogan');
    const [status, setStatus] = useState('draft');
    const [contentMdx, setContentMdx] = useState(DEFAULT_TEMPLATE);

    // Load data if edit mode
    useEffect(() => {
        if (!isEditMode) return;

        const loadPost = async () => {
            setLoading(true);
            try {
                const data = await fetchAdminPostById(id);
                if (data) {
                    setTitle(data.title || '');
                    setSlug(data.slug || '');
                    setIsSlugManual(true);
                    setCategory(data.category || 'Kajian');
                    setTags(Array.isArray(data.tags) ? data.tags.join(', ') : '');
                    setExcerpt(data.excerpt || '');
                    setCoverImageUrl(data.cover_image_url || '');
                    setAuthorName(data.author_name || 'Redaksi Sorogan');
                    setStatus(data.status || 'draft');
                    setContentMdx(data.content_mdx || DEFAULT_TEMPLATE);
                }
            } catch (err) {
                showAlert({
                    title: 'Gagal Memuat Artikel',
                    message: err.message,
                    variant: 'destructive'
                });
                navigate('/admin/blog');
            } finally {
                setLoading(false);
            }
        };

        loadPost();
    }, [id, isEditMode, navigate, showAlert]);

    // Handle Title Change (auto slug update if not manual)
    const handleTitleChange = (e) => {
        const val = e.target.value;
        setTitle(val);
        if (!isSlugManual) {
            setSlug(slugify(val));
        }
    };

    const handleSave = async (targetStatus = status) => {
        if (!title.trim()) {
            showAlert({
                title: 'Judul Wajib Diisi',
                message: 'Silakan masukkan judul artikel terlebih dahulu.',
                variant: 'destructive'
            });
            return;
        }

        if (!contentMdx.trim()) {
            showAlert({
                title: 'Naskah Kosong',
                message: 'Silakan isi naskah artikel sebelum menyimpan.',
                variant: 'destructive'
            });
            return;
        }

        setSaving(true);
        const payload = {
            id: isEditMode ? id : undefined,
            title,
            slug: slug.trim() ? slugify(slug) : slugify(title),
            category,
            tags: tags.split(',').map(t => t.trim()).filter(Boolean),
            excerpt: excerpt.trim(),
            cover_image_url: coverImageUrl.trim(),
            author_name: authorName.trim(),
            status: targetStatus,
            content_mdx: contentMdx
        };

        const res = await saveBlogPost(payload, user?.id);
        setSaving(false);

        if (res.success) {
            showAlert({
                title: 'Berhasil Disimpan',
                message: targetStatus === 'published' 
                    ? 'Artikel telah resmi dipublikasikan dan live!' 
                    : 'Konsep artikel berhasil disimpan sebagai draft.'
            });

            if (!isEditMode && res.data?.id) {
                navigate(`/admin/blog/edit/${res.data.id}`, { replace: true });
            }
        } else {
            showAlert({
                title: 'Gagal Menyimpan',
                message: res.error,
                variant: 'destructive'
            });
        }
    };

    const estimatedReadTime = calculateReadTime(contentMdx);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 space-y-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs text-muted-foreground font-semibold">Memuat naskah artikel...</p>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
            {/* Top Bar Navigation & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                    <Link
                        to="/admin/blog"
                        className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div>
                        <h1 className="text-lg md:text-xl font-black text-foreground flex items-center gap-2">
                            <span>{isEditMode ? 'Edit Artikel Blog' : 'Tulis Artikel Blog Baru'}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                status === 'published' 
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            }`}>
                                {status === 'published' ? 'Live' : 'Draft'}
                            </span>
                        </h1>
                        <p className="text-[11px] text-muted-foreground">
                            Format Markdown / MDX Islami dengan live preview & dukungan teks Arab.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {status === 'published' && slug && (
                        <a
                            href={`/blog/${slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground transition"
                        >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Lihat Live</span>
                        </a>
                    )}

                    <button
                        onClick={() => handleSave('draft')}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition cursor-pointer"
                    >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Draft</span>
                    </button>

                    <button
                        onClick={() => handleSave('published')}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-xs hover:bg-primary/90 transition cursor-pointer"
                    >
                        {saving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{status === 'published' ? 'Perbarui Publikasi' : 'Publikasikan Sekarang'}</span>
                    </button>
                </div>
            </div>

            {/* Form Metadata Artikel */}
            <div className="bg-card border border-border rounded-3xl p-5 space-y-4 shadow-xs">
                <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Judul Artikel *</label>
                    <input
                        type="text"
                        placeholder="Contoh: Mengenal Tradisi Sorogan dan Makna Gandul Pegon..."
                        value={title}
                        onChange={handleTitleChange}
                        className="w-full px-3.5 py-2.5 text-sm md:text-base font-bold rounded-xl bg-background border border-border text-foreground placeholder:text-muted-foreground/50 focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Slug URL */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground flex items-center justify-between">
                            <span>Slug URL (Permalink)</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsSlugManual(false);
                                    setSlug(slugify(title));
                                }}
                                className="text-[10px] text-primary hover:underline cursor-pointer"
                            >
                                Reset Otomatis
                            </button>
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-muted-foreground/60 select-none">
                                /blog/
                            </span>
                            <input
                                type="text"
                                placeholder="judul-artikel"
                                value={slug}
                                onChange={(e) => {
                                    setIsSlugManual(true);
                                    setSlug(e.target.value);
                                }}
                                className="w-full pl-14 pr-3 py-2 text-xs font-mono rounded-xl bg-background border border-border text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                            />
                        </div>
                    </div>

                    {/* Kategori */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">Kategori</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground font-semibold cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-primary"
                        >
                            <option value="Kajian">Kajian Kitab</option>
                            <option value="Nahwu & Shorof">Nahwu & Shorof</option>
                            <option value="Fikih">Fikih & Ibadah</option>
                            <option value="Kisah Ulama">Kisah & Biografi Ulama</option>
                            <option value="Tips Belajar">Tips Belajar & Menghafal</option>
                            <option value="Wawasan">Wawasan Pesantren</option>
                            <option value="Umum">Umum</option>
                        </select>
                    </div>

                    {/* Nama Penulis */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">Penulis / Kontributor</label>
                        <input
                            type="text"
                            placeholder="Redaksi Sorogan"
                            value={authorName}
                            onChange={(e) => setAuthorName(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Ringkasan Singkat (Excerpt / SEO Meta) */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                            Ringkasan Singkat (Snippet Card & Meta Deskripsi)
                        </label>
                        <textarea
                            rows={2}
                            placeholder="Tuliskan 1-2 kalimat ringkasan tentang isi artikel ini..."
                            value={excerpt}
                            onChange={(e) => setExcerpt(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground placeholder:text-muted-foreground/50 focus:outline-hidden focus:ring-1 focus:ring-primary"
                        />
                    </div>

                    {/* Cover Image URL & Tags */}
                    <div className="space-y-3">
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-muted-foreground">Cover Image URL (Opsional)</label>
                            <input
                                type="url"
                                placeholder="https://images.unsplash.com/..."
                                value={coverImageUrl}
                                onChange={(e) => setCoverImageUrl(e.target.value)}
                                className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-muted-foreground">
                                Tags (Pisahkan dengan koma)
                            </label>
                            <input
                                type="text"
                                placeholder="Sorogan, Pesantren, Nahwu, Makna Gandul"
                                value={tags}
                                onChange={(e) => setTags(e.target.value)}
                                className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                            />
                        </div>
                    </div>
                </div>

                {/* Info Bar */}
                <div className="flex items-center gap-4 pt-1 text-[11px] text-muted-foreground font-medium">
                    <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Perkiraan Waktu Baca: ~{estimatedReadTime} menit
                    </span>
                    <span>•</span>
                    <span>Format: Markdown & MDX Islami</span>
                </div>
            </div>

            {/* Editor Naskah Markdown / MDX */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" />
                        <span>Naskah Artikel (Editor MDX & Live Preview)</span>
                    </label>
                    <span className="text-[11px] text-muted-foreground">
                        Mendukung callout Islami: [!faidah], [!dalil], [!khilaf], [!tanbih], teks Arab, dll.
                    </span>
                </div>

                <div className="rounded-2xl overflow-hidden border border-border bg-card">
                    <MarkdownStudio
                        value={contentMdx}
                        onChange={setContentMdx}
                        preset={syarahPreset}
                        chapterTitle={title || 'Naskah Artikel'}
                        minHeight="550px"
                    />
                </div>
            </div>
        </div>
    );
};

export default AdminBlogEditorPage;
