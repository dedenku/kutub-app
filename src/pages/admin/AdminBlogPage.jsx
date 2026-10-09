import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    Newspaper, 
    Plus, 
    Search, 
    Eye, 
    Edit3, 
    Trash2, 
    ExternalLink, 
    Calendar, 
    Clock, 
    CheckCircle2, 
    FileText, 
    Loader2, 
    RefreshCw, 
    AlertCircle,
    ArrowUpRight,
    Tag,
    Share2
} from 'lucide-react';
import { 
    fetchAllAdminPosts, 
    deleteBlogPost, 
    togglePublishPost 
} from '../../utils/blogService';
import { useDialog } from '../../contexts/DialogContext';

const AdminBlogPage = () => {
    const navigate = useNavigate();
    const { showConfirm, showAlert } = useDialog();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [actionLoadingId, setActionLoadingId] = useState(null);

    const loadPosts = useCallback(async () => {
        setLoading(true);
        try {
            const data = await fetchAllAdminPosts({
                search: searchQuery,
                status: statusFilter,
                category: categoryFilter
            });
            setPosts(data);
        } catch (err) {
            console.error('Gagal memuat artikel blog:', err);
            showAlert({
                title: 'Gagal Memuat Data',
                message: 'Terjadi kesalahan saat memuat artikel: ' + err.message,
                variant: 'destructive'
            });
        } finally {
            setLoading(false);
        }
    }, [searchQuery, statusFilter, categoryFilter, showAlert]);

    useEffect(() => {
        loadPosts();
    }, [loadPosts]);

    const handleDelete = async (post) => {
        const confirmed = await showConfirm({
            title: 'Hapus Artikel?',
            message: `Apakah Anda yakin ingin menghapus artikel "${post.title}"? Tindakan ini tidak dapat dibatalkan.`,
            confirmLabel: 'Hapus Permanen',
            confirmVariant: 'destructive'
        });

        if (!confirmed) return;

        setActionLoadingId(post.id);
        const res = await deleteBlogPost(post.id);
        setActionLoadingId(null);

        if (res.success) {
            setPosts(prev => prev.filter(p => p.id !== post.id));
            showAlert({
                title: 'Berhasil',
                message: 'Artikel berhasil dihapus dari sistem.'
            });
        } else {
            showAlert({
                title: 'Gagal Menghapus',
                message: res.error,
                variant: 'destructive'
            });
        }
    };

    const handleTogglePublish = async (post) => {
        setActionLoadingId(post.id);
        const res = await togglePublishPost(post.id, post.status);
        setActionLoadingId(null);

        if (res.success) {
            setPosts(prev => prev.map(p => p.id === post.id ? res.data : p));
        } else {
            showAlert({
                title: 'Gagal Mengubah Status',
                message: res.error,
                variant: 'destructive'
            });
        }
    };

    // Statistik Ringkas
    const totalCount = posts.length;
    const publishedCount = posts.filter(p => p.status === 'published').length;
    const draftCount = posts.filter(p => p.status === 'draft').length;
    const totalViews = posts.reduce((sum, p) => sum + (p.views_count || 0), 0);

    const categories = ['all', ...Array.from(new Set(posts.map(p => p.category).filter(Boolean)))];

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
            {/* Header & Tombol Tulis */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-2xl bg-primary/10 text-primary">
                            <Newspaper className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground">
                                Kelola Artikel & Blog
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Publikasikan tulisan ilmiah, wawasan nahwu, syarah kitab, dan artikel pesantren berformat MDX.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadPosts}
                        disabled={loading}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <Link
                        to="/admin/blog/new"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-xs hover:bg-primary/90 transition"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Tulis Artikel Baru</span>
                    </Link>
                </div>
            </div>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
                <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Artikel</p>
                    <p className="text-2xl font-black text-foreground">{totalCount}</p>
                </div>
                <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Terbit (Live)</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{publishedCount}</p>
                </div>
                <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Konsep (Draft)</p>
                    <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{draftCount}</p>
                </div>
                <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                    <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">Total Pembaca</p>
                    <p className="text-2xl font-black text-primary">{totalViews.toLocaleString('id-ID')}</p>
                </div>
            </div>

            {/* Bilah Filter & Pencarian */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-card border border-border p-3 rounded-2xl">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Cari judul artikel atau slug..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground placeholder:text-muted-foreground/60 focus:outline-hidden focus:ring-1 focus:ring-primary"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground font-medium cursor-pointer"
                    >
                        <option value="all">Semua Status</option>
                        <option value="published">Terbit (Live)</option>
                        <option value="draft">Draft</option>
                    </select>

                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl bg-background border border-border text-foreground font-medium cursor-pointer"
                    >
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat === 'all' ? 'Semua Kategori' : cat}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Tabel Daftar Artikel */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center space-y-3">
                        <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        <p className="text-xs text-muted-foreground font-medium">Memuat daftar artikel blog...</p>
                    </div>
                ) : posts.length === 0 ? (
                    <div className="py-16 text-center space-y-3 px-4">
                        <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                            <FileText className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground">Belum Ada Artikel</h3>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                            Mulai tulis artikel perdana Anda menggunakan format naskah MDX untuk dibagikan kepada para santri dan pembaca.
                        </p>
                        <Link
                            to="/admin/blog/new"
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl mt-2"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tulis Artikel Pertama</span>
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border bg-muted/30 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                    <th className="py-3 px-4">Artikel</th>
                                    <th className="py-3 px-4">Kategori</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Statistik</th>
                                    <th className="py-3 px-4">Tanggal</th>
                                    <th className="py-3 px-4 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border text-xs">
                                {posts.map((post) => {
                                    const isPublished = post.status === 'published';
                                    const isLoadingAction = actionLoadingId === post.id;

                                    return (
                                        <tr key={post.id} className="hover:bg-muted/30 transition">
                                            {/* Artikel: Cover & Title */}
                                            <td className="py-3.5 px-4 max-w-md">
                                                <div className="flex items-center gap-3">
                                                    {post.cover_image_url ? (
                                                        <img
                                                            src={post.cover_image_url}
                                                            alt={post.title}
                                                            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-border"
                                                            onError={(e) => { e.target.style.display = 'none'; }}
                                                        />
                                                    ) : (
                                                        <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 font-black text-sm">
                                                            📄
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-foreground text-xs line-clamp-1 hover:text-primary transition">
                                                            {post.title}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground font-mono truncate">
                                                            /blog/{post.slug}
                                                        </p>
                                                        {post.tags && post.tags.length > 0 && (
                                                            <div className="flex items-center gap-1 mt-1 flex-wrap">
                                                                {post.tags.slice(0, 3).map((tag, i) => (
                                                                    <span key={i} className="text-[9px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                                                                        #{tag}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Kategori */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-muted text-foreground border border-border">
                                                    {post.category || 'Umum'}
                                                </span>
                                            </td>

                                            {/* Status */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <button
                                                    onClick={() => handleTogglePublish(post)}
                                                    disabled={isLoadingAction}
                                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                                                        isPublished
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                                                    }`}
                                                    title="Klik untuk mengubah status terbit"
                                                >
                                                    {isLoadingAction ? (
                                                        <Loader2 className="w-3 h-3 animate-spin" />
                                                    ) : isPublished ? (
                                                        <CheckCircle2 className="w-3 h-3" />
                                                    ) : (
                                                        <Clock className="w-3 h-3" />
                                                    )}
                                                    <span>{isPublished ? 'Terbit' : 'Draft'}</span>
                                                </button>
                                            </td>

                                            {/* Statistik */}
                                            <td className="py-3.5 px-4 whitespace-nowrap text-muted-foreground">
                                                <div className="space-y-0.5">
                                                    <div className="flex items-center gap-1 font-semibold text-foreground">
                                                        <Eye className="w-3 h-3 text-muted-foreground" />
                                                        <span>{post.views_count || 0} views</span>
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        ~{post.read_time_minutes || 3} mnt baca
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Tanggal */}
                                            <td className="py-3.5 px-4 whitespace-nowrap text-muted-foreground text-[11px]">
                                                {post.published_at ? (
                                                    new Date(post.published_at).toLocaleDateString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })
                                                ) : (
                                                    <span className="italic text-muted-foreground/60">Belum terbit</span>
                                                )}
                                            </td>

                                            {/* Aksi */}
                                            <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {isPublished && (
                                                        <a
                                                            href={`/blog/${post.slug}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                                                            title="Buka Halaman Artikel"
                                                        >
                                                            <ExternalLink className="w-4 h-4" />
                                                        </a>
                                                    )}
                                                    <Link
                                                        to={`/admin/blog/edit/${post.id}`}
                                                        className="p-2 rounded-xl text-primary hover:bg-primary/10 transition"
                                                        title="Edit Artikel"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDelete(post)}
                                                        disabled={isLoadingAction}
                                                        className="p-2 rounded-xl text-destructive hover:bg-destructive/10 transition cursor-pointer"
                                                        title="Hapus Artikel"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminBlogPage;
