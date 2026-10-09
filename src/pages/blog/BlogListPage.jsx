import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
    Search, 
    BookOpen, 
    Calendar, 
    Clock, 
    Eye, 
    ArrowRight, 
    Sparkles, 
    Newspaper, 
    Tag, 
    Loader2 
} from 'lucide-react';
import { fetchPublishedPosts, fetchBlogCategories } from '../../utils/blogService';

const BlogListPage = () => {
    const [posts, setPosts] = useState([]);
    const [categories, setCategories] = useState(['Semua']);
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    useEffect(() => {
        const loadCategories = async () => {
            const cats = await fetchBlogCategories();
            setCategories(cats);
        };
        loadCategories();
    }, []);

    useEffect(() => {
        const loadPosts = async () => {
            setLoading(true);
            try {
                const res = await fetchPublishedPosts({
                    page,
                    limit: 9,
                    category: selectedCategory,
                    search: searchQuery
                });
                setPosts(res.posts);
                setTotalPages(res.totalPages);
                setTotalCount(res.total);
            } catch (err) {
                console.error('Gagal memuat artikel blog:', err);
            } finally {
                setLoading(false);
            }
        };

        const timer = setTimeout(loadPosts, 200);
        return () => clearTimeout(timer);
    }, [page, selectedCategory, searchQuery]);

    const featuredPost = page === 1 && selectedCategory === 'Semua' && !searchQuery.trim() && posts.length > 0 
        ? posts[0] 
        : null;

    const listPosts = featuredPost ? posts.slice(1) : posts;

    return (
        <div className="min-h-screen bg-background text-foreground pb-16">
            {/* Hero Section */}
            <section className="relative overflow-hidden py-12 md:py-16 border-b border-border bg-gradient-to-b from-primary/5 via-background to-background">
                <div className="max-w-6xl mx-auto px-4 text-center space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Khazanah Ilmiah & Wawasan Pesantren</span>
                    </div>

                    <h1 className="text-3xl md:text-5xl font-black tracking-tight text-foreground max-w-3xl mx-auto leading-tight">
                        Jurnal & Artikel <span className="text-primary">Sorogan</span>
                    </h1>

                    <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                        Mengkaji kaidah nahwu & shorof, rahasia makna gandul aksara pegon, serta mutiara hikmah dari literatur kitab kuning salaf Nusantara.
                    </p>

                    {/* Search & Category Filter Bar */}
                    <div className="pt-4 max-w-xl mx-auto">
                        <div className="relative">
                            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Cari topik pembahasan atau judul artikel..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full pl-10 pr-4 py-2.5 text-xs md:text-sm rounded-2xl bg-card border border-border text-foreground placeholder:text-muted-foreground/60 shadow-xs focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                            />
                        </div>
                    </div>

                    {/* Kategori Pills */}
                    <div className="flex items-center justify-center gap-1.5 flex-wrap pt-2">
                        {categories.map((cat) => {
                            const isSelected = selectedCategory === cat;
                            return (
                                <button
                                    key={cat}
                                    onClick={() => {
                                        setSelectedCategory(cat);
                                        setPage(1);
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                                        isSelected
                                            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                            : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Content Section */}
            <div className="max-w-6xl mx-auto px-4 pt-10 space-y-10">
                {loading ? (
                    <div className="py-24 flex flex-col items-center justify-center space-y-3">
                        <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        <p className="text-xs text-muted-foreground font-semibold">Memuat naskah artikel...</p>
                    </div>
                ) : posts.length === 0 ? (
                    <div className="py-20 text-center space-y-3 bg-card border border-border rounded-3xl p-8 max-w-md mx-auto">
                        <div className="w-12 h-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                            <Newspaper className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground">Artikel Tidak Ditemukan</h3>
                        <p className="text-xs text-muted-foreground">
                            {searchQuery ? `Tidak ada artikel dengan kata kunci "${searchQuery}".` : 'Belum ada artikel yang dipublikasikan dalam kategori ini.'}
                        </p>
                        {(searchQuery || selectedCategory !== 'Semua') && (
                            <button
                                onClick={() => {
                                    setSearchQuery('');
                                    setSelectedCategory('Semua');
                                    setPage(1);
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold mt-2 cursor-pointer"
                            >
                                Reset Filter
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Featured Article Card */}
                        {featuredPost && (
                            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs hover:border-primary/40 transition group">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
                                    <div className="relative aspect-video md:aspect-auto overflow-hidden bg-muted">
                                        {featuredPost.cover_image_url ? (
                                            <img
                                                src={featuredPost.cover_image_url}
                                                alt={featuredPost.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                                            />
                                        ) : (
                                            <div className="w-full h-full min-h-[220px] bg-gradient-to-tr from-primary/20 via-primary/5 to-muted flex items-center justify-center text-4xl">
                                                📖
                                            </div>
                                        )}
                                        <div className="absolute top-3 left-3">
                                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow-xs">
                                                Artikel Utama
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-6 md:p-8 flex flex-col justify-between space-y-4">
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                                <span className="font-bold text-primary">{featuredPost.category}</span>
                                                <span>•</span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {featuredPost.read_time_minutes || 3} menit baca
                                                </span>
                                            </div>

                                            <Link to={`/blog/${featuredPost.slug}`}>
                                                <h2 className="text-xl md:text-2xl font-black text-foreground group-hover:text-primary transition leading-tight">
                                                    {featuredPost.title}
                                                </h2>
                                            </Link>

                                            <p className="text-xs md:text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                                                {featuredPost.excerpt}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between pt-4 border-t border-border">
                                            <div className="text-[11px] text-muted-foreground">
                                                <span className="font-semibold text-foreground">{featuredPost.author_name}</span>
                                                <span className="mx-1.5">•</span>
                                                <span>
                                                    {new Date(featuredPost.published_at || featuredPost.created_at).toLocaleDateString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </span>
                                            </div>

                                            <Link
                                                to={`/blog/${featuredPost.slug}`}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary group-hover:translate-x-1 transition"
                                            >
                                                <span>Baca Lengkap</span>
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Grid Artikel */}
                        {listPosts.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {listPosts.map((post) => (
                                    <article
                                        key={post.id}
                                        className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs hover:border-primary/40 hover:shadow-md transition group flex flex-col justify-between"
                                    >
                                        <div>
                                            <Link to={`/blog/${post.slug}`} className="block relative aspect-video overflow-hidden bg-muted">
                                                {post.cover_image_url ? (
                                                    <img
                                                        src={post.cover_image_url}
                                                        alt={post.title}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-to-tr from-primary/10 via-primary/5 to-muted flex items-center justify-center text-3xl">
                                                        📄
                                                    </div>
                                                )}
                                                <div className="absolute top-2.5 left-2.5">
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-background/90 backdrop-blur-xs text-foreground border border-border shadow-xs">
                                                        {post.category}
                                                    </span>
                                                </div>
                                            </Link>

                                            <div className="p-5 space-y-2.5">
                                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="w-3 h-3" />
                                                        {post.read_time_minutes || 3} mnt
                                                    </span>
                                                    <span>•</span>
                                                    <span>
                                                        {new Date(post.published_at || post.created_at).toLocaleDateString('id-ID', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            year: 'numeric'
                                                        })}
                                                    </span>
                                                </div>

                                                <Link to={`/blog/${post.slug}`}>
                                                    <h3 className="text-base font-bold text-foreground group-hover:text-primary transition line-clamp-2 leading-snug">
                                                        {post.title}
                                                    </h3>
                                                </Link>

                                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                    {post.excerpt}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-5 pt-0 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground mt-4">
                                            <span className="font-medium truncate max-w-[150px]">
                                                {post.author_name}
                                            </span>
                                            <Link
                                                to={`/blog/${post.slug}`}
                                                className="inline-flex items-center gap-1 font-bold text-primary group-hover:translate-x-0.5 transition"
                                            >
                                                <span>Baca</span>
                                                <ArrowRight className="w-3 h-3" />
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        {/* Pagination Bar */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-2 pt-8">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-3.5 py-1.5 rounded-xl border border-border bg-card text-xs font-bold text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-muted transition cursor-pointer"
                                >
                                    Sebelumnya
                                </button>
                                <span className="text-xs text-muted-foreground px-2">
                                    Halaman {page} dari {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="px-3.5 py-1.5 rounded-xl border border-border bg-card text-xs font-bold text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-muted transition cursor-pointer"
                                >
                                    Selanjutnya
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default BlogListPage;
