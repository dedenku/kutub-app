import React, { useState, useEffect, useMemo } from 'react';
import { 
    ArrowLeft,
    ChevronDown,
    ChevronUp, 
    Save, 
    Layers, 
    CheckCircle2, 
    AlertTriangle,
    Loader2,
    BookOpen,
    ShieldCheck,
    Unlock,
    Lock,
    Sparkles,
    FolderTree
} from 'lucide-react';
import MarkdownStudio from '../../components/editor/markdown-studio/MarkdownStudio';
import ReorderChaptersModal from '../../components/studio/ReorderChaptersModal';
import { updateChapterOrdersInSupabase } from '../../utils/supabaseBookService';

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
    const [chapterSlug, setChapterSlug] = useState(initialData?.chapterSlug || '');
    const [bookSlug, setBookSlug] = useState(initialData?.bookSlug || availableBooks[0]?.slug || 'matan-taqrib');
    const [order, setOrder] = useState(initialData?.order || initialData?.chapterIndex || 1);
    const [accessLevel, setAccessLevel] = useState(initialData?.accessLevel || (initialData?.isPremium ? 'pro' : (initialData?.requiresLogin ? 'login' : 'public')));
    const [contentMdx, setContentMdx] = useState(initialData?.rawMdxContent || initialData?.contentMdx || initialData?.content_mdx || '');

    // Kategori Hierarki (Mandiri, Induk, Sub-Bab)
    const [isParent, setIsParent] = useState(Boolean(initialData?.isParent));
    const [isSubChapter, setIsSubChapter] = useState(Boolean(initialData?.isSubChapter));
    const [groupId, setGroupId] = useState(initialData?.groupId || null);
    const [isHierarchyOpen, setIsHierarchyOpen] = useState(false);

    // Status Simpan & Peringatan Keluar
    const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'unsaved' | 'saving'
    const [isSaving, setIsSaving] = useState(false);
    const [isUnsavedPromptOpen, setIsUnsavedPromptOpen] = useState(false);
    const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);

    const bookChaptersForReorder = useMemo(() => {
        const list = allLessons.filter(l => (l.bookSlug || '').trim().toLowerCase() === (bookSlug || '').trim().toLowerCase());
        const currentSlug = chapterSlug || (title ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '');
        const currentId = lessonId || currentSlug;
        const currentData = {
            id: currentId,
            chapterSlug: currentSlug,
            bookSlug,
            order: parseInt(order, 10) || (list.length + 1),
            chapterIndex: parseInt(order, 10) || (list.length + 1),
            title: title.trim() || 'Artikel Tanpa Judul',
            titleArabic: titleArabic.trim(),
            isArticle: true,
            chapterType: 'article',
            isParent: Boolean(isParent),
            isSubChapter: Boolean(isSubChapter),
            groupId: isParent ? (currentSlug || currentId) : (isSubChapter ? groupId : null)
        };

        const exists = list.some(l => (l.chapterSlug || l.id) === (currentSlug || currentId));
        if (!exists) {
            return [...list, currentData];
        }
        return list.map(l => (l.chapterSlug || l.id) === (currentSlug || currentId) ? { ...l, ...currentData } : l);
    }, [allLessons, bookSlug, chapterSlug, lessonId, order, title, titleArabic, isParent, isSubChapter, groupId]);

    const parentCandidates = useMemo(() => {
        return bookChaptersForReorder.filter(c => 
            c.isParent && (c.chapterSlug || c.id) !== (chapterSlug || lessonId)
        );
    }, [bookChaptersForReorder, chapterSlug, lessonId]);

    // Peringatan jika pengguna menutup tab/browser saat ada perubahan belum disimpan
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            if (saveStatus === 'unsaved') {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [saveStatus]);

    const handleBackClick = () => {
        if (saveStatus === 'unsaved') {
            setIsUnsavedPromptOpen(true);
        } else {
            onBack?.();
        }
    };

    const handleContentChange = (newVal) => {
        setContentMdx(newVal);
        setSaveStatus('unsaved');
    };

    const handleManualSave = async () => {
        if (!onSave || isSaving) return;
        setIsSaving(true);
        setSaveStatus('saving');

        try {
            const currentSlug = chapterSlug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
            const finalGroupId = isParent 
                ? (currentSlug || lessonId) 
                : (isSubChapter ? (groupId || parentCandidates[0]?.chapterSlug || parentCandidates[0]?.id || null) : null);

            const chapterData = {
                id: lessonId,
                chapterSlug: currentSlug,
                bookSlug,
                order: parseInt(order, 10),
                chapterIndex: parseInt(order, 10),
                title: title.trim() || 'Artikel Tanpa Judul',
                titleArabic: titleArabic.trim(),
                isArticle: true,
                chapterType: 'article',
                
                // Hierarki
                isParent: Boolean(isParent),
                isSubChapter: Boolean(isSubChapter),
                groupId: finalGroupId,

                // Akses
                accessLevel,
                isPremium: accessLevel === 'pro',
                requiresLogin: accessLevel === 'pro' || accessLevel === 'login',
                isFree: accessLevel === 'public',
                
                rawMdxContent: contentMdx,
                contentMdx: contentMdx,
                content_mdx: contentMdx,
                textData: []
            };

            await onSave(lessonId, chapterData);
            setSaveStatus('saved');
        } catch (err) {
            console.error('Save failed:', err);
            setSaveStatus('unsaved');
            alert('Gagal menyimpan artikel ke server.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveAndBack = async () => {
        await handleManualSave();
        setIsUnsavedPromptOpen(false);
        onBack?.();
    };

    const handleDiscardAndBack = () => {
        setIsUnsavedPromptOpen(false);
        onBack?.();
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Header Sticky */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-4 rounded-3xl shadow-xs sticky top-4 z-40 backdrop-blur-md bg-card/90">
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleBackClick}
                        className="p-2 rounded-2xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Kembali ke Daftar Bab"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-bold text-foreground truncate max-w-[240px] sm:max-w-md">
                                {title || 'Artikel Tanpa Judul'}
                            </h2>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                saveStatus === 'saved'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : saveStatus === 'saving'
                                        ? 'bg-primary/10 text-primary animate-pulse'
                                        : 'bg-amber-500/10 text-amber-600'
                            }`}>
                                {saveStatus === 'saved' ? '✓ Tersimpan' : saveStatus === 'saving' ? 'Menyimpan...' : '● Belum Simpan'}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                📑 Artikel Mandiri
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground font-arabic truncate">
                            {titleArabic || 'العنوان بالعربية'}
                        </p>
                    </div>
                </div>

                {/* Toolbar Header */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setIsReorderModalOpen(true)}
                        className="p-2.5 rounded-2xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                        title="Atur Urutan Daftar Isi Kitab"
                    >
                        <Layers className="w-4 h-4 text-primary" />
                        <span className="hidden md:inline">Atur Urutan</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleManualSave}
                        disabled={isSaving}
                        className="py-2 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-2xl shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        <span>Simpan Artikel</span>
                    </button>
                </div>
            </div>

            {/* Metadata Ringkas Artikel */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-6">
                {/* 1. Baris Informasi Pokok */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="lg:col-span-2">
                        <label className="font-bold text-muted-foreground block mb-1">Judul Artikel (Latin)</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => {
                                const newTitle = e.target.value;
                                setTitle(newTitle);
                                if (!chapterSlug || chapterSlug.startsWith('artikel-') || chapterSlug.startsWith('bab-')) {
                                    setChapterSlug(newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
                                }
                                setSaveStatus('unsaved');
                            }}
                            placeholder="Contoh: Biografi Pengarang"
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <label className="font-bold text-muted-foreground block mb-1">Judul Artikel (Arab)</label>
                        <input
                            type="text"
                            value={titleArabic}
                            onChange={(e) => {
                                setTitleArabic(e.target.value);
                                setSaveStatus('unsaved');
                            }}
                            placeholder="مثال: ترجمة المؤلف"
                            dir="rtl"
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-arabic focus:ring-2 focus:ring-primary/20 text-right"
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                            <label className="font-bold text-muted-foreground">Slug URL Artikel</label>
                            <span className="text-[10px] text-muted-foreground font-mono">/kitab/{bookSlug}/[slug]</span>
                        </div>
                        <input
                            type="text"
                            value={chapterSlug}
                            onChange={(e) => {
                                setChapterSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]+/g, ''));
                                setSaveStatus('unsaved');
                            }}
                            placeholder="contoh: biografi-pengarang"
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-mono font-medium focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <div>
                        <label className="font-bold text-muted-foreground block mb-1">Nomor Urut Bab</label>
                        <input
                            type="number"
                            value={order}
                            onChange={(e) => {
                                setOrder(e.target.value);
                                setSaveStatus('unsaved');
                            }}
                            min="1"
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    <div>
                        <label className="font-bold text-muted-foreground block mb-1">Tingkat Akses</label>
                        <select
                            value={accessLevel}
                            onChange={(e) => {
                                setAccessLevel(e.target.value);
                                setSaveStatus('unsaved');
                            }}
                            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold cursor-pointer"
                        >
                            <option value="public">🌐 Full Gratis (Publik)</option>
                            <option value="login">🔑 Khusus Member (Perlu Login)</option>
                            <option value="pro">⭐ Pro / Premium</option>
                        </select>
                    </div>
                </div>

                {/* 2. Kategori Hierarki Bab (Accordion Default Tertutup) */}
                <div className="pt-3 border-t border-border">
                    <button
                        type="button"
                        onClick={() => setIsHierarchyOpen(!isHierarchyOpen)}
                        className="w-full flex items-center justify-between p-3 rounded-2xl bg-muted/30 hover:bg-muted/50 border border-border transition text-left cursor-pointer group"
                    >
                        <div className="flex items-center gap-2.5">
                            <span className="p-1.5 rounded-xl bg-primary/10 text-primary group-hover:scale-105 transition shrink-0">
                                <FolderTree size={15} />
                            </span>
                            <div>
                                <div className="text-xs font-bold text-foreground flex items-center gap-2">
                                    <span>Kategori Hierarki Bab</span>
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-background border border-border text-primary">
                                        {isParent 
                                            ? '📁 Bab Induk' 
                                            : isSubChapter 
                                                ? `📑 Sub-Bab (${parentCandidates.find(p => (p.chapterSlug || p.id) === groupId)?.title || 'Pasal'})` 
                                                : '📖 Bab Mandiri'}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                    Atur apakah artikel ini Bab Mandiri, Bab Induk, atau Sub-Bab turunan
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 text-muted-foreground group-hover:text-foreground">
                            <span className="text-[11px] font-semibold hidden sm:inline">
                                {isHierarchyOpen ? 'Tutup' : 'Ubah Hierarki'}
                            </span>
                            {isHierarchyOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                    </button>

                    {/* Konten Accordion yang Dapat Terbuka */}
                    {isHierarchyOpen && (
                        <div className="mt-3 p-4 bg-muted/20 border border-border rounded-2xl space-y-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsParent(false);
                                        setIsSubChapter(false);
                                        setGroupId(null);
                                        setSaveStatus('unsaved');
                                    }}
                                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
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
                                            <CheckCircle2 size={15} className="text-primary" />
                                        )}
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-foreground">Bab Mandiri (Default)</div>
                                        <div className="text-[10px] text-muted-foreground">Bab tunggal tanpa sub-pasal</div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsParent(true);
                                        setIsSubChapter(false);
                                        setGroupId(chapterSlug || lessonId || 'group-' + Date.now());
                                        setSaveStatus('unsaved');
                                    }}
                                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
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
                                            <CheckCircle2 size={15} className="text-indigo-500" />
                                        )}
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-foreground">Bab Induk</div>
                                        <div className="text-[10px] text-muted-foreground">Kepala bab yang membawahi sub-bab</div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsParent(false);
                                        setIsSubChapter(true);
                                        const defaultParent = parentCandidates[0]?.chapterSlug || parentCandidates[0]?.id || null;
                                        setGroupId(groupId || defaultParent);
                                        setSaveStatus('unsaved');
                                    }}
                                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                                        isSubChapter
                                            ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20 shadow-xs'
                                            : 'bg-background border-border hover:border-border/80'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                            <FolderTree size={14} />
                                        </span>
                                        {isSubChapter && (
                                            <CheckCircle2 size={15} className="text-amber-500" />
                                        )}
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-foreground">Sub-Bab (Pasal)</div>
                                        <div className="text-[10px] text-muted-foreground">Turunan bagian dari Bab Induk</div>
                                    </div>
                                </button>
                            </div>

                            {/* Pemilihan Bab Induk jika Sub-Bab aktif */}
                            {isSubChapter && (
                                <div className="p-3.5 bg-background border border-border rounded-xl space-y-2">
                                    <label className="text-xs font-bold text-foreground block">
                                        Terhubung ke Bab Induk:
                                    </label>
                                    {parentCandidates.length > 0 ? (
                                        <select
                                            value={groupId || ''}
                                            onChange={(e) => {
                                                setGroupId(e.target.value);
                                                setSaveStatus('unsaved');
                                            }}
                                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/20 cursor-pointer"
                                        >
                                            <option value="" disabled>-- Pilih Bab Induk --</option>
                                            {parentCandidates.map((parent) => (
                                                <option key={parent.chapterSlug || parent.id} value={parent.chapterSlug || parent.id}>
                                                    📁 {parent.title} ({parent.chapterSlug || parent.id})
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                                            ⚠️ Belum ada Bab Induk di kitab ini. Jadikan salah satu bab sebagai "Bab Induk" terlebih dahulu.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Editor Markdown/MDX Tingkat Lanjut */}
            <div className="min-h-[550px]">
                <MarkdownStudio
                    value={contentMdx}
                    onChange={handleContentChange}
                    chapterTitle={title || 'artikel'}
                    minHeight="480px"
                />
            </div>

            {/* Modal Konfirmasi Perubahan Belum Disimpan */}
            {isUnsavedPromptOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
                    <div className="bg-card text-card-foreground border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-5 animate-in zoom-in-95">
                        <div className="flex items-start gap-3.5">
                            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                                <AlertTriangle className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-base font-bold text-foreground">Perubahan Belum Disimpan</h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Ada perubahan naskah artikel yang belum Anda simpan ke server. Apa yang ingin Anda lakukan?
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={handleSaveAndBack}
                                disabled={isSaving}
                                className="w-full sm:flex-1 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                <span>Simpan & Kembali</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDiscardAndBack}
                                disabled={isSaving}
                                className="w-full sm:flex-1 py-2.5 px-4 bg-destructive/10 hover:bg-destructive/20 text-destructive font-bold text-xs rounded-xl transition cursor-pointer"
                            >
                                Buang Perubahan
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsUnsavedPromptOpen(false)}
                                disabled={isSaving}
                                className="w-full sm:w-auto py-2.5 px-4 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl transition cursor-pointer"
                            >
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Atur Urutan Daftar Isi */}
            <ReorderChaptersModal
                isOpen={isReorderModalOpen}
                onClose={() => setIsReorderModalOpen(false)}
                bookTitle={availableBooks.find(b => b.slug === bookSlug)?.title || bookSlug}
                bookSlug={bookSlug}
                initialChapters={bookChaptersForReorder.length > 0 ? bookChaptersForReorder : [{ id: lessonId, title, chapterSlug, bookSlug, chapterIndex: order, order, isArticle: true }]}
                onSaveOrders={async (bSlug, reorderedList) => {
                    await updateChapterOrdersInSupabase(bSlug, reorderedList);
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
