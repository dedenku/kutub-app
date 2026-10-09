import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
    ArrowLeft, 
    Calendar, 
    Clock, 
    Eye, 
    Share2, 
    Check, 
    BookOpen, 
    User, 
    Sparkles, 
    Tag, 
    MessageCircle,
    Loader2
} from 'lucide-react';
import FullTranslation from '../../components/learning/FullTranslation';
import { fetchPostBySlug, incrementPostViews } from '../../utils/blogService';

const BlogPostPage = () => {
    const { slug } = useParams();
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const loadPost = async () => {
            setLoading(true);
            try {
                const data = await fetchPostBySlug(slug);
                if (data) {
                    setPost(data);
                    // Tambah hit view secara pasif di latar belakang
                    incrementPostViews(data.id);
                } else {
                    setPost(null);
                }
            } catch (err) {
                console.error('Gagal mengambil artikel:', err);
                setPost(null);
            } finally {
                setLoading(false);
            }
        };

        if (slug) {
            loadPost();
        }
    }, [slug]);

    const handleCopyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShareWhatsapp = () => {
        const shareText = `*${post?.title}*\n\nBaca artikel selengkapnya di Sorogan App:\n${window.location.href}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
    };

    const handleShareTwitter = () => {
        const shareText = `${post?.title} - Sorogan App`;
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(window.location.href)}`, '_blank');
    };

    if (loading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 space-y-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-xs text-muted-foreground font-semibold">Memuat naskah artikel...</p>
            </div>
        );
    }

    if (!post) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center space-y-4">
                <div className="w-14 h-14 rounded-3xl bg-muted text-muted-foreground flex items-center justify-center text-2xl">
                    📜
                </div>
                <h2 className="text-lg font-bold text-foreground">Artikel Tidak Ditemukan</h2>
                <p className="text-xs text-muted-foreground max-w-sm">
                    Artikel yang Anda tuju mungkin belum dipublikasikan atau tautannya telah berubah.
                </p>
                <Link
                    to="/blog"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Indeks Blog</span>
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground pb-20">
            {/* Header / Breadcrumb */}
            <div className="max-w-4xl mx-auto px-4 pt-6 pb-2">
                <div className="flex items-center justify-between gap-4">
                    <Link
                        to="/blog"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Indeks Jurnal & Blog</span>
                    </Link>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={handleShareWhatsapp}
                            className="p-2 rounded-xl border border-border bg-card hover:bg-emerald-500/10 hover:text-emerald-600 transition cursor-pointer text-muted-foreground text-xs flex items-center gap-1"
                            title="Bagikan ke WhatsApp"
                        >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">WhatsApp</span>
                        </button>
                        <button
                            onClick={handleCopyLink}
                            className="p-2 rounded-xl border border-border bg-card hover:bg-muted transition cursor-pointer text-muted-foreground text-xs flex items-center gap-1"
                            title="Salin Tautan"
                        >
                            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                            <span className="hidden sm:inline">{copied ? 'Tersalin' : 'Salin Link'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Article Header */}
            <header className="max-w-4xl mx-auto px-4 pt-6 pb-8 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-xl text-xs font-black bg-primary/10 text-primary border border-primary/20">
                        {post.category || 'Kajian'}
                    </span>
                    <span className="text-muted-foreground text-xs">•</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        ~{post.read_time_minutes || 3} menit baca
                    </span>
                    <span className="text-muted-foreground text-xs">•</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Eye className="w-3.5 h-3.5" />
                        {(post.views_count || 0) + 1} pembaca
                    </span>
                </div>

                <h1 className="text-2xl md:text-4xl lg:text-5xl font-black text-foreground tracking-tight leading-tight">
                    {post.title}
                </h1>

                {post.excerpt && (
                    <p className="text-sm md:text-base text-muted-foreground leading-relaxed italic border-l-2 border-primary/40 pl-3">
                        {post.excerpt}
                    </p>
                )}

                <div className="flex items-center gap-3 pt-2 text-xs text-muted-foreground border-t border-border/60">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        ✍️
                    </div>
                    <div>
                        <p className="font-bold text-foreground">{post.author_name || 'Redaksi Sorogan'}</p>
                        <p className="text-[11px] text-muted-foreground">
                            {new Date(post.published_at || post.created_at).toLocaleDateString('id-ID', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            })}
                        </p>
                    </div>
                </div>
            </header>

            {/* Cover Image */}
            {post.cover_image_url && (
                <div className="max-w-4xl mx-auto px-4 mb-8">
                    <div className="rounded-3xl overflow-hidden border border-border shadow-md bg-muted aspect-video md:aspect-[21/9]">
                        <img
                            src={post.cover_image_url}
                            alt={post.title}
                            className="w-full h-full object-cover"
                        />
                    </div>
                </div>
            )}

            {/* Article Body (Markdown / MDX Rendered) */}
            <main className="max-w-4xl mx-auto px-4">
                <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-10 shadow-xs">
                    <FullTranslation
                        text={post.content_mdx}
                        isVisible={true}
                        variant="embedded"
                    />
                </div>

                {/* Tags */}
                {post.tags && post.tags.length > 0 && (
                    <div className="pt-6 flex items-center gap-2 flex-wrap">
                        <Tag className="w-4 h-4 text-muted-foreground" />
                        {post.tags.map((tag, i) => (
                            <span
                                key={i}
                                className="px-3 py-1 rounded-xl bg-muted text-muted-foreground text-xs font-semibold"
                            >
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* Call to Action Banner */}
                <div className="mt-12 p-6 md:p-8 rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-muted border border-primary/20 text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mx-auto text-xl shadow-xs">
                        📖
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-lg md:text-xl font-black text-foreground">
                            Ingin Mempelajari Kitab Kuning Interaktif?
                        </h3>
                        <p className="text-xs md:text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                            Buka koleksi matan dan syarah lengkap dengan makna gandul pegon, harakat interaktif, dan rumus logat nahwu di Sorogan App.
                        </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-2">
                        <Link
                            to="/katalog"
                            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 transition"
                        >
                            Buka Katalog Kitab
                        </Link>
                        <Link
                            to="/blog"
                            className="px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-xs font-semibold hover:bg-muted transition"
                        >
                            Baca Artikel Lainnya
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default BlogPostPage;
