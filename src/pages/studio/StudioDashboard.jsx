import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
    Plus,
    FileText,
    ScrollText,
    Search,
    Edit3,
    Trash2,
    Download,
    FileSpreadsheet,
    HelpCircle,
    Settings2,
    Sparkles,
    BookOpen,
    Layers,
    CheckCircle2,
    Clock,
    AlertTriangle,
    MoreVertical,
    ChevronDown,
    ChevronRight,
    ArrowLeft,
    ArrowRight,
    ShieldCheck,
    Lock,
    FolderPlus,
    BookMarked,
    ArrowUp,
    ArrowDown,
    ChevronsUp,
    ChevronsDown,
    RotateCcw,
    Save,
    Loader2,
    Palette,
    Gamepad2,
    CheckSquare,
    Square,
    Globe,
    UserCheck,
    Check,
    X,
    Copy
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAdminRole } from '../../hooks/useAdminRole';
import ManifestEditorModal from '../../components/studio/ManifestEditorModal';
import CloneBookModal from '../../components/studio/CloneBookModal';
import ImportExcelModal from '../../components/studio/ImportExcelModal';
import ReorderChaptersModal from '../../components/studio/ReorderChaptersModal';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import StudioGuideModal from '../../components/studio/StudioGuideModal';
import { 
    exportAllBooksBackup, 
    exportSingleBookBackup, 
    deleteBookFromSupabase, 
    updateChapterOrdersInSupabase,
    batchUpdateChapterAccessInSupabase,
    batchAssignParentChapterInSupabase,
    batchDeleteChaptersFromSupabase
} from '../../utils/supabaseBookService';
import { getChapterCompleteness } from '../../utils/studioMetrics';
import { computeChapterNumbers, getParentCandidates, moveHierarchicalItem, canMoveHierarchical, moveItemToOrder } from '../../utils/chapterHierarchy';

const StudioDashboard = ({
    lessons = [],
    lessonsMap = {},
    availableBooks = [],
    isLoading = false,
    activeBookSlug: activeBookSlugProp,
    onSelectBook,
    onEdit,
    onCreate,
    onDelete,
    onSaveManifest,
    onRefresh
}) => {
    const { isSuperAdmin, isAdminStudio } = useAdminRole();

    // Navigasi Level: null = Koleksi Kartu Kitab (Beranda), slug = Workspace Fokus Kitab
    const [localActiveBookSlug, setLocalActiveBookSlug] = useState(null);
    const activeBookSlug = activeBookSlugProp !== undefined ? activeBookSlugProp : localActiveBookSlug;
    const setActiveBookSlug = onSelectBook || setLocalActiveBookSlug;

    const [toast, setToast] = useState({ show: false, message: '', type: 'info' });
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: 'lesson', id: null, title: '', bookSlug: null });
    const [manifestModal, setManifestModal] = useState({ isOpen: false, bookSlug: null, isNew: false });
    const [cloneModal, setCloneModal] = useState({ isOpen: false, book: null });
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
    const [guideModalTab, setGuideModalTab] = useState('content');

    const [searchQuery, setSearchQuery] = useState('');
    const [isReorderMode, setIsReorderMode] = useState(false);
    const [reorderItems, setReorderItems] = useState([]);
    const [isSavingReorder, setIsSavingReorder] = useState(false);
    const [selectedReorderIdx, setSelectedReorderIdx] = useState(null);
    const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'ready' | 'draft' | 'pro' | 'free'
    const [contentTypeFilter, setContentTypeFilter] = useState('all');
    const [titleLanguageMode, setTitleLanguageMode] = useState('both'); // 'both' | 'arabic' | 'latin'
    const [collapsedParents, setCollapsedParents] = useState(new Set());

    // Batch Selection State untuk Pengubahan Akses Bab Massal
    const [selectedChapterSlugs, setSelectedChapterSlugs] = useState(new Set());
    const [isUpdatingBatchAccess, setIsUpdatingBatchAccess] = useState(false);

    // Reset pilihan saat berganti buku
    useEffect(() => {
        setSelectedChapterSlugs(new Set());
    }, [activeBookSlug]);

    const toggleParentCollapse = (parentGid, e) => {
        if (e) e.stopPropagation();
        setCollapsedParents(prev => {
            const next = new Set(prev);
            if (next.has(parentGid)) {
                next.delete(parentGid);
            } else {
                next.add(parentGid);
            }
            return next;
        });
    };

    const toggleCollapseAll = () => {
        const allParentGids = activeBookLessons
            .filter(l => l.isParent)
            .map(l => l.groupId || l.chapterSlug || l.id);

        if (collapsedParents.size >= allParentGids.length && allParentGids.length > 0) {
            setCollapsedParents(new Set());
        } else {
            setCollapsedParents(new Set(allParentGids));
        }
    }; // 'all' | 'chapter' | 'article'
    const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
    const moreMenuRef = useRef(null);

    // Close more menu on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
                setIsMoreMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Enrich lessons with metrics
    const enrichedLessons = useMemo(() => {
        return lessons.map(lesson => {
            const fullId = lesson.id && String(lesson.id).includes('/')
                ? lesson.id
                : `${lesson.bookSlug}/${lesson.chapterSlug || lesson.id}`;
            const fullContent = lessonsMap[fullId] || lesson;
            const metrics = getChapterCompleteness(fullContent);
            return {
                ...fullContent,
                ...lesson,
                id: fullId,
                bookSlug: lesson.bookSlug,
                chapterSlug: lesson.chapterSlug || (fullId.split('/').pop()),
                metrics
            };
        });
    }, [lessons, lessonsMap]);

    // Compute Book Metadata and Counts for Cards
    const booksWithCounts = useMemo(() => {
        return availableBooks.map(book => {
            const bookLessons = enrichedLessons.filter(l => (l.bookSlug || '').trim().toLowerCase() === (book.slug || '').trim().toLowerCase());
            const proCount = bookLessons.filter(l => l.isPremium).length;
            const freeCount = bookLessons.length - proCount;
            const readyCount = bookLessons.filter(l => l.metrics?.isReady).length;
            const draftCount = bookLessons.length - readyCount;
            const totalWords = bookLessons.reduce((acc, l) => acc + (l.metrics?.totalWords || 0), 0);

            return {
                ...book,
                totalLessons: bookLessons.length,
                proCount,
                freeCount,
                readyCount,
                draftCount,
                totalWords
            };
        });
    }, [availableBooks, enrichedLessons]);

    // Active Selected Book Data
    const activeBook = useMemo(() => {
        if (!activeBookSlug) return null;
        return booksWithCounts.find(b => b.slug === activeBookSlug) || {
            title: activeBookSlug,
            slug: activeBookSlug,
            totalLessons: 0
        };
    }, [activeBookSlug, booksWithCounts]);

    // Active Book Lessons List
    const activeBookLessons = useMemo(() => {
        if (!activeBookSlug) return [];
        const filtered = enrichedLessons.filter(l => (l.bookSlug || '').trim().toLowerCase() === (activeBookSlug || '').trim().toLowerCase());
        return computeChapterNumbers(filtered);
    }, [enrichedLessons, activeBookSlug]);

    // Filtered Lessons in Focused View

    const [reorderOrderInputs, setReorderOrderInputs] = useState({});

    const startReorderMode = () => {
        const structured = computeChapterNumbers(activeBookLessons);
        setReorderItems(structured);
        setIsReorderMode(true);
        setSelectedReorderIdx(null);
        setReorderOrderInputs({});
    };

    const resetReorderItems = () => {
        const structured = computeChapterNumbers(activeBookLessons);
        setReorderItems(structured);
        setSelectedReorderIdx(null);
        setReorderOrderInputs({});
    };

    const cancelReorderMode = () => {
        setIsReorderMode(false);
        setReorderItems([]);
        setSelectedReorderIdx(null);
        setReorderOrderInputs({});
    };

    const moveReorderItem = (fromIdx, direction) => {
        const updated = moveHierarchicalItem(reorderItems, fromIdx, direction);
        const renumbered = computeChapterNumbers(updated);
        setReorderItems(renumbered);
        setReorderOrderInputs({});
        // Track new position of moved item
        const movedItem = reorderItems[fromIdx];
        if (movedItem) {
            const movedId = movedItem.id || movedItem.chapterSlug;
            const newPos = renumbered.findIndex(c => (c.id || c.chapterSlug) === movedId);
            if (newPos !== -1) setSelectedReorderIdx(newPos);
        }
    };

    const moveReorderToOrder = (fromIdx, targetOrderNum) => {
        const renumbered = moveItemToOrder(reorderItems, fromIdx, targetOrderNum);
        setReorderItems(renumbered);
        setReorderOrderInputs({});
        const movedItem = reorderItems[fromIdx];
        if (movedItem) {
            const movedId = movedItem.id || movedItem.chapterSlug;
            const newPos = renumbered.findIndex(c => (c.id || c.chapterSlug) === movedId);
            if (newPos !== -1) setSelectedReorderIdx(newPos);
        }
    };

    const jumpReorderExtreme = (fromIdx, extreme) => {
        if (extreme === 'top') {
            moveReorderToOrder(fromIdx, 1);
        } else if (extreme === 'bottom') {
            moveReorderToOrder(fromIdx, reorderItems.length);
        }
    };

    const saveReorderChanges = async () => {
        setIsSavingReorder(true);
        try {
            await updateChapterOrdersInSupabase(activeBookSlug, reorderItems);
            if (onRefresh) onRefresh();
            setToast({
                show: true,
                message: 'Urutan susunan daftar isi berhasil disimpan ke cloud!',
                type: 'success'
            });
            setIsReorderMode(false);
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
        } catch (err) {
            setToast({
                show: true,
                message: 'Gagal menyimpan urutan: ' + err.message,
                type: 'error'
            });
        } finally {
            setIsSavingReorder(false);
        }
    };

    const dynamicReorderedNumbered = useMemo(() => {
        if (!isReorderMode) return [];
        return computeChapterNumbers(reorderItems);
    }, [isReorderMode, reorderItems]);

    const filteredActiveLessons = useMemo(() => {
        return activeBookLessons.filter(l => {
            // Filter Tipe Konten
            const isArt = Boolean(l.isArticle || l.chapterType === 'article' || l.chapterType === 'mdx');
            if (contentTypeFilter === 'chapter' && isArt) return false;
            if (contentTypeFilter === 'article' && !isArt) return false;

            // Filter Status Kesiapan / Akses
            let matchesStatus = true;
            if (statusFilter === 'ready') matchesStatus = Boolean(l.metrics?.isReady);
            else if (statusFilter === 'draft') matchesStatus = !l.metrics?.isReady;
            else if (statusFilter === 'pro') matchesStatus = Boolean(l.isPremium);
            else if (statusFilter === 'free') matchesStatus = !l.isPremium;

            const q = searchQuery.toLowerCase().trim();
            const matchesSearch = !q ||
                (l.title && l.title.toLowerCase().includes(q)) ||
                (l.titleArabic && l.titleArabic.includes(q));

            return matchesStatus && matchesSearch;
        });
    }, [activeBookLessons, statusFilter, contentTypeFilter, searchQuery]);

    const showToast = (msg, type = 'info') => {
        setToast({ show: true, message: msg, type });
    };

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => {
                setToast(prev => ({ ...prev, show: false }));
            }, 3500);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    // Handle Delete Chapter
    const handleDeleteLesson = (lessonId, lessonTitle, e) => {
        if (e) e.stopPropagation();
        setDeleteModal({
            isOpen: true,
            type: 'lesson',
            id: lessonId,
            title: lessonTitle || 'Bab ini'
        });
    };

    // Handle Delete Book
    const handleDeleteBook = (bookSlug, bookTitle, e) => {
        if (e) e.stopPropagation();
        setDeleteModal({
            isOpen: true,
            type: 'book',
            id: bookSlug,
            title: bookTitle || bookSlug
        });
    };

    // Selection Handlers untuk Batch Ubah Akses & Induk Bab
    const toggleSelectChapter = (slug, e) => {
        if (e) e.stopPropagation();
        const skipChildren = Boolean(e?.altKey);
        const targetLesson = activeBookLessons.find(l => (l.chapterSlug || l.id) === slug);
        const childSlugs = (!skipChildren && targetLesson?.isParent)
            ? activeBookLessons
                .filter(l => l.isSubChapter && l.groupId === (targetLesson.groupId || targetLesson.chapterSlug || targetLesson.id))
                .map(l => l.chapterSlug || l.id)
            : [];

        setSelectedChapterSlugs(prev => {
            const next = new Set(prev);
            if (next.has(slug)) {
                next.delete(slug);
                childSlugs.forEach(cSlug => next.delete(cSlug));
            } else {
                next.add(slug);
                childSlugs.forEach(cSlug => next.add(cSlug));
            }
            return next;
        });
    };

    const toggleSelectAllFiltered = () => {
        const visibleSlugs = filteredActiveLessons.map(l => l.chapterSlug || l.id);
        const allSelected = visibleSlugs.length > 0 && visibleSlugs.every(slug => selectedChapterSlugs.has(slug));

        setSelectedChapterSlugs(prev => {
            const next = new Set(prev);
            if (allSelected) {
                visibleSlugs.forEach(slug => next.delete(slug));
            } else {
                visibleSlugs.forEach(slug => next.add(slug));
            }
            return next;
        });
    };

    const handleBatchUpdateAccess = async (newLevel) => {
        if (selectedChapterSlugs.size === 0 || !activeBookSlug) return;
        setIsUpdatingBatchAccess(true);
        const slugsArray = Array.from(selectedChapterSlugs);
        try {
            await batchUpdateChapterAccessInSupabase(activeBookSlug, slugsArray, newLevel);
            const levelLabels = {
                public: '🟢 Bebas (Publik)',
                login: '👤 Perlu Login',
                pro: '🔒 Santri Pro'
            };
            showToast(`Berhasil mengubah akses ${slugsArray.length} bab menjadi "${levelLabels[newLevel] || newLevel}"!`, 'success');
            setSelectedChapterSlugs(new Set());
            if (onRefresh) onRefresh();
        } catch (err) {
            showToast('Gagal mengubah tingkat akses: ' + err.message, 'error');
        } finally {
            setIsUpdatingBatchAccess(false);
        }
    };

    const handleBatchAssignParent = async (targetGroupId) => {
        if (selectedChapterSlugs.size === 0 || !activeBookSlug) return;
        const parentSlugSet = new Set(
            activeBookLessons.filter(l => l.isParent).map(l => l.chapterSlug || l.id)
        );
        const slugsToAssign = Array.from(selectedChapterSlugs).filter(slug => !parentSlugSet.has(slug));

        if (slugsToAssign.length === 0) {
            showToast('Bab Induk tidak dapat dimasukkan sebagai sub-bab. Pilih bab mandiri atau pasal terlebih dahulu.', 'error');
            return;
        }

        setIsUpdatingBatchAccess(true);
        try {
            const normalizedGroupId = targetGroupId || null;
            await batchAssignParentChapterInSupabase(activeBookSlug, slugsToAssign, normalizedGroupId);
            if (normalizedGroupId) {
                const parentObj = activeBookLessons.find(
                    l => l.isParent && (l.groupId || l.chapterSlug || l.id) === normalizedGroupId
                );
                showToast(`Berhasil memasukkan ${slugsToAssign.length} bab ke induk "${parentObj?.title || normalizedGroupId}"!`, 'success');
            } else {
                showToast(`Berhasil menjadikan ${slugsToAssign.length} bab sebagai Bab Mandiri!`, 'success');
            }
            setSelectedChapterSlugs(new Set());
            if (onRefresh) onRefresh();
        } catch (err) {
            showToast('Gagal mengatur induk bab: ' + err.message, 'error');
        } finally {
            setIsUpdatingBatchAccess(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (deleteModal.type === 'lesson' && deleteModal.id) {
            onDelete(deleteModal.id);
            setDeleteModal({ isOpen: false, type: 'lesson', id: null, title: '' });
        } else if (deleteModal.type === 'batch-lessons' && selectedChapterSlugs.size > 0 && activeBookSlug) {
            const slugsArray = Array.from(selectedChapterSlugs);
            setIsUpdatingBatchAccess(true);
            try {
                await batchDeleteChaptersFromSupabase(activeBookSlug, slugsArray);
                showToast(`Berhasil menghapus ${slugsArray.length} bab dari Supabase!`, 'success');
                setSelectedChapterSlugs(new Set());
                if (onRefresh) onRefresh();
            } catch (err) {
                showToast(`Gagal menghapus bab terpilih: ${err.message}`, 'error');
            } finally {
                setIsUpdatingBatchAccess(false);
            }
            setDeleteModal({ isOpen: false, type: 'lesson', id: null, title: '' });
        } else if (deleteModal.type === 'book' && deleteModal.id) {
            try {
                await deleteBookFromSupabase(deleteModal.id);
                showToast(`Kitab "${deleteModal.title}" berhasil dihapus dari Supabase!`, 'success');
                setActiveBookSlug(null);
                if (onRefresh) onRefresh();
            } catch (err) {
                showToast(`Gagal menghapus kitab: ${err.message}`, 'error');
            }
            setDeleteModal({ isOpen: false, type: 'book', id: null, title: '' });
        }
    };

    // Download Backup JSON per-kitab
    const [downloadingBookSlug, setDownloadingBookSlug] = useState(null);

    const handleDownloadBookBackup = async (bookSlug, bookTitle, e) => {
        if (e) e.stopPropagation();
        if (!bookSlug) return;
        setDownloadingBookSlug(bookSlug);
        showToast(`Menyiapkan cadangan kitab ${bookTitle || bookSlug}...`, 'info');
        try {
            const res = await exportSingleBookBackup(bookSlug);
            showToast(`Cadangan kitab "${res.bookTitle || bookTitle}" (${res.chaptersCount} bab) berhasil diunduh!`, 'success');
        } catch (err) {
            console.error('Error exporting book backup:', err);
            showToast(`Gagal mengunduh backup kitab: ${err.message}`, 'error');
        } finally {
            setDownloadingBookSlug(null);
        }
    };

    // Download XLSX for Chapter
    const handleDownloadXLSX = (lessonId, e) => {
        if (e) e.stopPropagation();
        const lesson = lessonsMap[lessonId] || lessons.find(l => l.id === lessonId);
        if (!lesson) return;

        try {
            const wb = XLSX.utils.book_new();

            const metaRows = [
                ['Key', 'Value'],
                ['Judul Latin', lesson.title || ''],
                ['Judul Arab', lesson.titleArabic || ''],
                ['Kitab Slug', lesson.bookSlug || 'matan-taqrib'],
                ['Status Berbayar (Pro)', lesson.isPremium ? 'Ya' : 'Gratis'],
                ['Terjemahan Lengkap', lesson.fullTranslation || ''],
                ['Referensi', lesson.reference || '']
            ];
            const wsMeta = XLSX.utils.aoa_to_sheet(metaRows);
            XLSX.utils.book_append_sheet(wb, wsMeta, 'Info Bab');

            const materiRows = [
                ['Teks Arab (Harakat)', 'Terjemahan Kata', 'Rumus Logat', 'Makna Pegon', "I'rab & Nahwu", 'Tasykil', 'Kamus']
            ];

            (lesson.textData || []).forEach(p => {
                p.forEach(w => {
                    if (w.isNewLine) materiRows.push([]);
                    else if (w.isShatrDivider) materiRows.push(['||']);
                    else {
                        materiRows.push([
                            w.arab || w.arabic || w.gundul || '',
                            w.terjemahan || '',
                            w.simbolLogat || '',
                            w.pegon || '',
                            w.irab || '',
                            w.tasykil || '',
                            w.kamus || ''
                        ]);
                    }
                });
                materiRows.push([]);
            });

            const wsMateri = XLSX.utils.aoa_to_sheet(materiRows);
            XLSX.utils.book_append_sheet(wb, wsMateri, 'Materi');

            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/octet-stream' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${lesson.title || 'bab'}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast(`File Excel untuk "${lesson.title}" berhasil diunduh!`, 'success');
        } catch (err) {
            showToast(`Gagal membuat Excel: ${err.message}`, 'error');
        }
    };

    return (
        <div className="space-y-6">
            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-xs font-bold shadow-2xl border flex items-center gap-2.5 animate-in slide-in-from-bottom-5 ${toast.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
                    : toast.type === 'error'
                        ? 'bg-red-50 dark:bg-red-950 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800'
                        : 'bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-800'
                    }`}>
                    {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    {toast.type === 'error' && <AlertTriangle className="w-4 h-4 text-red-600" />}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* Confirmation Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                title={
                    deleteModal.type === 'book'
                        ? "Hapus Kitab & Seluruh Babnya?"
                        : deleteModal.type === 'batch-lessons'
                            ? `Hapus ${deleteModal.count || 0} Bab Terpilih?`
                            : "Hapus Bab dari Database?"
                }
                message={
                    deleteModal.type === 'batch-lessons'
                        ? `Apakah Anda yakin ingin menghapus ${deleteModal.count || 0} bab terpilih dari database Supabase? Tindakan ini tidak dapat dibatalkan.`
                        : `Apakah Anda yakin ingin menghapus "${deleteModal.title}" dari database Supabase? Tindakan ini tidak dapat dibatalkan.`
                }
                confirmText={
                    deleteModal.type === 'book'
                        ? "Hapus Seluruh Kitab"
                        : deleteModal.type === 'batch-lessons'
                            ? `Hapus ${deleteModal.count || 0} Bab`
                            : "Hapus Bab"
                }
                cancelText="Batal"
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteModal({ isOpen: false, type: 'lesson', id: null, title: '' })}
            />

            {/* ========================================================================= */}
            {/* LEVEL 1: BERANDA KOLEKSI KITAB (GRID KARTU KITAB + TOMBOL + KITAB BARU)   */}
            {/* ========================================================================= */}
            {!activeBookSlug ? (
                <div className="space-y-6">
                    {/* Header Beranda Kitab */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-border">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black text-foreground flex items-center gap-2.5">
                                <span>📚 Koleksi Kitab Digital</span>
                                <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                                    {availableBooks.length} Kitab
                                </span>
                            </h2>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Pilih salah satu kitab untuk menyunting naskah bab, atau buat kitab baru.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {/* Tombol Editor Rumus Logat (Khusus Super Admin & Admin Studio) */}
                            {(isSuperAdmin || isAdminStudio) && (
                                <Link
                                    to="/studio/rumus"
                                    className="px-3.5 py-2 rounded-xl bg-card border border-primary/30 hover:bg-primary/10 text-primary text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                                    title="Kelola Master Rumus Logat & Palet Simbol (Khusus Super Admin & Admin Studio)"
                                >
                                    <Palette className="w-3.5 h-3.5" />
                                    <span>Editor Rumus Logat</span>
                                </Link>
                            )}

                            {/* Tombol Pengelola Soal Arcade 3D (Khusus Super Admin & Admin Studio) */}
                            {(isSuperAdmin || isAdminStudio) && (
                                <Link
                                    to="/studio/arcade"
                                    className="px-3.5 py-2 rounded-xl bg-card border border-amber-500/30 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                                    title="Kelola Bank Soal Halaman Arcade 3D (/arcade)"
                                >
                                    <Gamepad2 className="w-3.5 h-3.5" />
                                    <span>Soal Arcade 3D</span>
                                </Link>
                            )}

                            {/* Tombol Alat I'rab */}
                            <Link
                                to="/erab"
                                className="px-3.5 py-2 rounded-xl bg-card border border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                                title="Alat Penyusun I'rab Baku Kalimat"
                            >
                                <ScrollText className="w-3.5 h-3.5" />
                                <span>Alat I'rab (/erab)</span>
                            </Link>

                            {/* Tombol Panduan Studio */}
                            <button
                                type="button"
                                onClick={() => {
                                    setGuideModalTab('content');
                                    setIsGuideModalOpen(true);
                                }}
                                className="px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                                title="Buku Panduan Penulisan Konten, Simbol Logat, Excel & MDX"
                            >
                                <HelpCircle className="w-3.5 h-3.5 text-primary" />
                                <span>Buku Panduan Studio</span>
                            </button>

                            {/* Backup JSON Button */}
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        showToast('Menyiapkan file cadangan...', 'info');
                                        const res = await exportAllBooksBackup();
                                        showToast(`Cadangan ${res.booksCount} kitab & ${res.chaptersCount} bab terunduh!`, 'success');
                                    } catch (err) {
                                        showToast(`Gagal backup: ${err.message}`, 'error');
                                    }
                                }}
                                className="px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
                            >
                                <Download className="w-3.5 h-3.5 text-primary" />
                                <span>Backup Semua Kitab (JSON)</span>
                            </button>
                        </div>
                    </div>

                    {/* Grid Kartu Kitab */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {booksWithCounts.map(book => (
                            <div
                                key={book.slug}
                                onClick={() => setActiveBookSlug(book.slug)}
                                className="group relative bg-card border border-border hover:border-primary/60 rounded-3xl p-6 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer space-y-4"
                            >
                                <div className="space-y-3">
                                    {/* Top Row: Fan Badge & Actions */}
                                    <div className="flex items-center justify-between">
                                        <span className="px-2.5 py-1 rounded-xl bg-primary/10 text-primary font-bold text-[11px] border border-primary/20">
                                            {book.fan || 'Turats'}
                                        </span>

                                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={(e) => handleDownloadBookBackup(book.slug, book.title, e)}
                                                disabled={downloadingBookSlug === book.slug}
                                                className="p-1.5 text-muted-foreground hover:text-primary rounded-lg hover:bg-primary/10 transition cursor-pointer disabled:opacity-50"
                                                title={`Download Backup JSON Kitab "${book.title}"`}
                                            >
                                                {downloadingBookSlug === book.slug ? (
                                                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                                ) : (
                                                    <Download className="w-4 h-4" />
                                                )}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const localCount = lessons.filter(l => (l.bookSlug || l.book_slug) === book.slug).length;
                                                    setCloneModal({
                                                        isOpen: true,
                                                        book: localCount > 0 ? { ...book, chaptersCount: localCount } : book
                                                    });
                                                }}
                                                className="p-1.5 text-muted-foreground hover:text-primary rounded-lg hover:bg-primary/10 transition cursor-pointer"
                                                title={`Duplikasi Kitab "${book.title}" (Buat Salinan)`}
                                            >
                                                <Copy className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => setManifestModal({ isOpen: true, bookSlug: book.slug })}
                                                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition cursor-pointer"
                                                title="Edit Metadata Kitab"
                                            >
                                                <Settings2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteBook(book.slug, book.title, e)}
                                                className="p-1.5 text-muted-foreground hover:text-red-600 rounded-lg hover:bg-red-500/10 transition cursor-pointer"
                                                title="Hapus Kitab Ini"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Titles */}
                                    <div className="space-y-1">
                                        <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                                            {book.title}
                                        </h3>
                                        {book.titleArabic && (
                                            <p className="font-arabic text-lg text-primary/80 font-normal leading-relaxed" dir="rtl">
                                                {book.titleArabic}
                                            </p>
                                        )}
                                        <p className="text-xs text-muted-foreground line-clamp-1">
                                            {book.author}
                                        </p>
                                    </div>
                                </div>

                                {/* Bottom Row: Stats & Open Button */}
                                <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs">
                                        <span className="font-black text-foreground">
                                            {book.totalLessons} Bab
                                        </span>
                                        <span className="text-muted-foreground text-[11px]">• {book.totalWords} kata</span>
                                    </div>

                                    <div className="flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-1 transition-transform">
                                        <span>Buka Kitab</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* KARTU TERAKHIR: + BUAT KITAB BARU */}
                        <div
                            onClick={() => setManifestModal({ isOpen: true, bookSlug: null, isNew: true })}
                            className="group border-2 border-dashed border-border hover:border-primary rounded-3xl p-6 transition-all duration-300 flex flex-col items-center justify-center text-center space-y-3 cursor-pointer bg-muted/10 hover:bg-primary/5 min-h-[200px]"
                        >
                            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                                <Plus className="w-7 h-7" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                                    + Susun Kitab Baru
                                </h3>
                                <p className="text-xs text-muted-foreground max-w-xs">
                                    Daftarkan metadata kitab baru dan mulai menyusun bab-babnya di Supabase.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* ========================================================================= */
                /* LEVEL 2: WORKSPACE FOKUS KITAB TERPILIH                                   */
                /* ========================================================================= */
                <div className="space-y-6">
                    {/* Header Workspace Kitab Terpilih */}
                    <div className="bg-card p-5 sm:p-6 rounded-3xl border border-border shadow-xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <button
                                    onClick={() => setActiveBookSlug(null)}
                                    className="p-2.5 rounded-2xl bg-muted hover:bg-muted/80 text-foreground transition cursor-pointer shrink-0"
                                    title="Kembali ke Koleksi Semua Kitab"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </button>

                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-lg sm:text-2xl font-black text-foreground">
                                            {activeBook?.title}
                                        </h2>
                                        <span className="px-2.5 py-0.5 rounded-xl bg-primary/10 text-primary font-bold text-xs border border-primary/20">
                                            {activeBook?.fan || 'Turats'}
                                        </span>
                                    </div>
                                    {activeBook?.titleArabic && (
                                        <p className="font-arabic text-base sm:text-lg text-primary/80" dir="rtl">{activeBook.titleArabic}</p>
                                    )}
                                </div>
                            </div>

                            {/* Toolbar Aksi Khusus Kitab Ini */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {/* Tambah Bab Sorogan */}
                                <button
                                    onClick={() => onCreate({
                                        title: `Bab ${activeBookLessons.filter(l => !l.isArticle && l.chapterType !== 'article').length + 1}`,
                                        titleArabic: "",
                                        bookSlug: activeBookSlug,
                                        chapterType: 'json',
                                        isArticle: false,
                                        isPremium: false,
                                        accessLevel: 'public',
                                        textData: [[]],
                                        quizData: [],
                                        fullTranslation: "",
                                        reference: "",
                                        order: activeBookLessons.length + 1,
                                        chapterIndex: activeBookLessons.length + 1
                                    })}
                                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-2xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                                    title="Tambah Bab / Pasal Baru dengan Matan Kata-per-kata & Logat"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Tambah Bab</span>
                                </button>

                                {/* Tambah Artikel Mandiri (MDX) */}
                                <button
                                    onClick={() => onCreate({
                                        title: "Artikel Baru",
                                        titleArabic: "",
                                        bookSlug: activeBookSlug,
                                        chapterType: 'article',
                                        isArticle: true,
                                        rawMdxContent: "# Judul Artikel\n\nTuliskan naskah di sini...",
                                        contentMdx: "# Judul Artikel\n\nTuliskan naskah di sini...",
                                        textData: [],
                                        quizData: [],
                                        isPremium: false,
                                        accessLevel: 'public',
                                        order: activeBookLessons.length + 1,
                                        chapterIndex: activeBookLessons.length + 1
                                    })}
                                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2.5 rounded-2xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                                    title="Tambah Naskah / Artikel Mandiri (Biografi, Muqaddimah, Penjelasan Umum)"
                                >
                                    <FileText className="w-4 h-4" />
                                    <span>Tambah Artikel (MDX)</span>
                                </button>

                                {/* Mode Atur Urutan Daftar Isi Toggle */}
                                {isReorderMode ? (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            onClick={cancelReorderMode}
                                            className="px-3 py-2.5 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-2xl border border-border transition cursor-pointer"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            onClick={saveReorderChanges}
                                            disabled={isSavingReorder}
                                            className="px-4 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-2xl transition shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                        >
                                            <Save size={15} />
                                            <span>{isSavingReorder ? 'Menyimpan...' : 'Simpan Urutan'}</span>
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={startReorderMode}
                                        className="flex items-center gap-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer shadow-xs"
                                        title="Atur Urutan Susunan Seluruh Bab & Artikel di Halaman Ini Secara Langsung"
                                    >
                                        <Layers className="w-4 h-4" />
                                        {/* <span>↕️ Atur Urutan Daftar Isi</span> */}
                                    </button>
                                )}

                                {/* Import Excel */}
                                <button
                                    onClick={() => setIsImportModalOpen(true)}
                                    className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-2.5 rounded-2xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                                >
                                    <FileSpreadsheet className="w-4 h-4" />
                                    <span>Impor XLSX</span>
                                </button>

                                {/* Edit Metadata Kitab */}
                                <button
                                    onClick={() => setManifestModal({ isOpen: true, bookSlug: activeBookSlug })}
                                    className="flex items-center gap-1.5 bg-card border border-border hover:bg-muted text-foreground px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer"
                                >
                                    <Settings2 className="w-4 h-4 text-muted-foreground" />
                                    <span>Metadata Kitab</span>
                                </button>

                                {/* Duplikasi Kitab */}
                                <button
                                    onClick={() => {
                                        const localCount = lessons.filter(l => (l.bookSlug || l.book_slug) === activeBook?.slug).length;
                                        setCloneModal({
                                            isOpen: true,
                                            book: localCount > 0 ? { ...activeBook, chaptersCount: localCount } : activeBook
                                        });
                                    }}
                                    className="flex items-center gap-1.5 bg-card border border-border hover:bg-muted text-foreground px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer"
                                    title="Buat salinan kitab ini beserta seluruh babnya"
                                >
                                    <Copy className="w-4 h-4 text-primary" />
                                    <span>Duplikasi Kitab</span>
                                </button>

                                {/* Download Backup Kitab Ini */}
                                <button
                                    type="button"
                                    onClick={(e) => handleDownloadBookBackup(activeBookSlug, activeBook?.title, e)}
                                    disabled={downloadingBookSlug === activeBookSlug}
                                    className="flex items-center gap-1.5 bg-card border border-border hover:bg-muted text-foreground px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-50"
                                    title={`Download Cadangan Seluruh Data & Bab Kitab ${activeBook?.title || ''} (JSON)`}
                                >
                                    {downloadingBookSlug === activeBookSlug ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                    ) : (
                                        <Download className="w-4 h-4 text-primary" />
                                    )}
                                    <span>Backup Kitab (JSON)</span>
                                </button>

                                {/* Buku Panduan Studio */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setGuideModalTab('content');
                                        setIsGuideModalOpen(true);
                                    }}
                                    className="flex items-center gap-1.5 bg-card border border-border hover:bg-muted text-foreground px-3.5 py-2.5 rounded-2xl font-bold text-xs transition cursor-pointer shadow-xs"
                                    title="Buku Panduan Format Naskah, Simbol Logat, Excel & MDX"
                                >
                                    <HelpCircle className="w-4 h-4 text-primary" />
                                    <span>Panduan</span>
                                </button>
                            </div>
                        </div>

                        {/* Metrik Ringkas Kitab */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/60">
                            <button
                                onClick={() => setStatusFilter('all')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'all' ? 'bg-primary/10 border-primary ring-1 ring-primary' : 'bg-muted/30 border-border'
                                    }`}
                            >
                                <span className="text-[10px] text-muted-foreground block font-bold">Total Bab</span>
                                <strong className="text-lg font-black text-foreground">{activeBookLessons.length} Bab</strong>
                            </button>

                            <button
                                onClick={() => setStatusFilter('ready')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'ready' ? 'bg-emerald-500/15 border-emerald-500 ring-1 ring-emerald-500' : 'bg-muted/30 border-border'
                                    }`}
                            >
                                <span className="text-[10px] text-emerald-600 block font-bold">Siap Terbit</span>
                                <strong className="text-lg font-black text-emerald-600">
                                    {activeBookLessons.filter(l => l.metrics?.isReady).length} Bab
                                </strong>
                            </button>

                            <button
                                onClick={() => setStatusFilter('draft')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'draft' ? 'bg-amber-500/15 border-amber-500 ring-1 ring-amber-500' : 'bg-muted/30 border-border'
                                    }`}
                            >
                                <span className="text-[10px] text-amber-600 block font-bold">Draf / Belum Lengkap</span>
                                <strong className="text-lg font-black text-amber-600">
                                    {activeBookLessons.filter(l => !l.metrics?.isReady).length} Bab
                                </strong>
                            </button>

                            <button
                                onClick={() => setStatusFilter('pro')}
                                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${statusFilter === 'pro' ? 'bg-amber-500/15 border-amber-500 ring-1 ring-amber-500' : 'bg-muted/30 border-border'
                                    }`}
                            >
                                <span className="text-[10px] text-muted-foreground block font-bold">Akses Pro</span>
                                <strong className="text-lg font-black text-foreground">
                                    {activeBookLessons.filter(l => l.isPremium).length} Pro • {activeBookLessons.filter(l => !l.isPremium).length} Gratis
                                </strong>
                            </button>
                        </div>
                    </div>

                    {/* Search & Sub-Filter Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[240px]">
                            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari judul bab atau artikel pada kitab ini..."
                                className="w-full pl-9 pr-4 py-2.5 bg-card border border-border rounded-2xl text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary shadow-xs"
                            />
                        </div>

                        {/* Tipe Konten Filter Tabs */}
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Tipe Konten Filter Tabs */}
                            <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-2xl border border-border text-xs font-bold">
                                <button
                                    onClick={() => setContentTypeFilter && setContentTypeFilter('all')}
                                    className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${(contentTypeFilter || 'all') === 'all' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    Semua ({activeBookLessons.length})
                                </button>
                                <button
                                    onClick={() => setContentTypeFilter && setContentTypeFilter('chapter')}
                                    className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${contentTypeFilter === 'chapter' ? 'bg-emerald-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    🌿 Bab Sorogan ({activeBookLessons.filter(l => !l.isArticle && l.chapterType !== 'article').length})
                                </button>
                                <button
                                    onClick={() => setContentTypeFilter && setContentTypeFilter('article')}
                                    className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${contentTypeFilter === 'article' ? 'bg-indigo-600 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    📄 Artikel MDX ({activeBookLessons.filter(l => l.isArticle || l.chapterType === 'article' || l.chapterType === 'mdx').length})
                                </button>
                            </div>

                            {/* Opsi Tampilan Judul Bahasa Arab / Latin / Keduanya */}
                            <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-2xl border border-border text-xs font-bold" title="Ubah format bahasa judul bab di daftar isi">
                                <button
                                    type="button"
                                    onClick={() => setTitleLanguageMode('both')}
                                    className={`px-2.5 py-1.5 rounded-xl transition cursor-pointer text-[11px] ${titleLanguageMode === 'both' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    Dual (ID+AR)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTitleLanguageMode('arabic')}
                                    className={`px-2.5 py-1.5 rounded-xl transition cursor-pointer font-arabic text-xs ${titleLanguageMode === 'arabic' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    عربي (Arab)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTitleLanguageMode('latin')}
                                    className={`px-2.5 py-1.5 rounded-xl transition cursor-pointer text-[11px] ${titleLanguageMode === 'latin' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    Latin
                                </button>
                            </div>

                            {/* Tombol Collapse / Expand Semua Sub-bab */}
                            {activeBookLessons.some(l => l.isParent) && (
                                <button
                                    type="button"
                                    onClick={toggleCollapseAll}
                                    className="px-3 py-1.5 rounded-2xl bg-muted/60 hover:bg-muted text-foreground border border-border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                                    title="Bungkus atau buka semua sub-bab (pasal) di bawah bab induk"
                                >
                                    {collapsedParents.size > 0 ? (
                                        <>
                                            <ChevronRight size={14} className="text-primary" />
                                            <span>Buka Semua ({collapsedParents.size} Dibungkus)</span>
                                        </>
                                    ) : (
                                        <>
                                            <ChevronDown size={14} className="text-primary" />
                                            <span>Bungkus Semua Sub-bab</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Daftar Bab Kitab Ini */}
                    {/* Banner Petunjuk Mode Atur Urutan In-Place */}
                    {isReorderMode && (
                        <div className="bg-primary/10 border border-primary/30 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-200">
                            <div className="flex items-center gap-3">
                                <span className="p-2.5 rounded-2xl bg-primary text-primary-foreground shadow-xs">
                                    <Layers size={18} />
                                </span>
                                <div>
                                    <h4 className="text-sm font-bold text-foreground">
                                        Mode Pengaturan Urutan Daftar Isi Aktif
                                    </h4>
                                    <p className="text-xs text-muted-foreground">
                                        Ketik langsung angka nomor urut lalu tekan <strong>Enter</strong>, atau gunakan tombol panah <strong>↑</strong> dan <strong>↓</strong> untuk menggeser.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsReorderModalOpen(true)}
                                    className="px-3.5 py-2 rounded-xl bg-background hover:bg-muted text-foreground text-xs font-semibold border border-border transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                    title="Buka dialog pengaturan urutan lengkap dengan fitur pencarian"
                                >
                                    <Layers size={13} className="text-primary" />
                                    <span>Tampilan Modal</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={resetReorderItems}
                                    className="px-3.5 py-2 rounded-xl bg-background hover:bg-muted text-foreground text-xs font-semibold border border-border transition flex items-center gap-1.5 cursor-pointer"
                                    title="Kembalikan urutan ke posisi semula"
                                >
                                    <RotateCcw size={13} />
                                    <span>Reset</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelReorderMode}
                                    className="px-3.5 py-2 rounded-xl bg-background hover:bg-muted text-foreground text-xs font-semibold border border-border transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={saveReorderChanges}
                                    disabled={isSavingReorder}
                                    className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center gap-1.5 shadow-md shadow-primary/20 transition cursor-pointer disabled:opacity-50"
                                >
                                    <Save size={15} />
                                    <span>{isSavingReorder ? 'Menyimpan...' : 'Simpan Urutan'}</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Daftar Bab Kitab Ini (Normal View vs Reorder View) */}
                    <div className="bg-card rounded-3xl border border-border shadow-xs divide-y divide-border/60 overflow-hidden">
                        {/* Baris Kontrol Batch Selection */}
                        {!isReorderMode && filteredActiveLessons.length > 0 && (() => {
                            const visibleSlugs = filteredActiveLessons.map(l => l.chapterSlug || l.id);
                            const selectedCount = visibleSlugs.filter(s => selectedChapterSlugs.has(s)).length;
                            const isAllSelected = visibleSlugs.length > 0 && selectedCount === visibleSlugs.length;
                            const isSomeSelected = selectedCount > 0 && !isAllSelected;

                            return (
                                <div className="flex items-center justify-between px-4 py-2.5 bg-muted/40 border-b border-border/60 text-xs">
                                    <button
                                        type="button"
                                        onClick={toggleSelectAllFiltered}
                                        className="flex items-center gap-2 font-bold text-foreground hover:text-primary transition cursor-pointer"
                                    >
                                        {isAllSelected ? (
                                            <CheckSquare className="w-4 h-4 text-primary" />
                                        ) : isSomeSelected ? (
                                            <div className="w-4 h-4 rounded border border-primary bg-primary/20 flex items-center justify-center">
                                                <div className="w-2 h-0.5 bg-primary" />
                                            </div>
                                        ) : (
                                            <Square className="w-4 h-4 text-muted-foreground/60" />
                                        )}
                                        <span>
                                            {isAllSelected
                                                ? `Batal Pilih Semua (${selectedCount} Bab Terpilih)`
                                                : selectedCount > 0
                                                ? `${selectedCount} dari ${visibleSlugs.length} Bab Terpilih (Klik untuk Pilih Semua)`
                                                : `Pilih Semua (${visibleSlugs.length} Bab)`}
                                        </span>
                                    </button>

                                    {selectedChapterSlugs.size > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSelectedChapterSlugs(new Set())}
                                            className="text-[11px] font-semibold text-muted-foreground hover:text-red-500 transition cursor-pointer"
                                        >
                                            Bersihkan Pilihan
                                        </button>
                                    )}
                                </div>
                            );
                        })()}

                        {isReorderMode ? (
                            dynamicReorderedNumbered.map((lesson, idx) => {
                                const isSelected = selectedReorderIdx === idx;
                                const isArt = Boolean(lesson.isArticle || lesson.chapterType === 'article' || lesson.chapterType === 'mdx');
                                const itemKey = lesson.id || lesson.chapterSlug || `item-${idx}`;
                                const currentInputVal = reorderOrderInputs[itemKey] !== undefined 
                                    ? reorderOrderInputs[itemKey] 
                                    : String(idx + 1);

                                const canUp = canMoveHierarchical(dynamicReorderedNumbered, idx, -1);
                                const canDown = canMoveHierarchical(dynamicReorderedNumbered, idx, 1);

                                return (
                                    <div
                                        key={itemKey}
                                        onClick={() => setSelectedReorderIdx(idx)}
                                        className={`flex items-center justify-between p-3.5 sm:p-4 transition-all cursor-pointer ${isSelected
                                            ? 'bg-primary/10 border-l-4 border-l-primary'
                                            : lesson.isSubChapter
                                                ? 'bg-muted/20 pl-8'
                                                : 'hover:bg-muted/40'
                                            }`}
                                    >
                                        <div className="flex items-center space-x-3.5 flex-1 min-w-0">
                                            {/* Direct Number Input & Hierarchy Badge */}
                                            <div 
                                                className="flex items-center gap-1.5 shrink-0"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="relative group flex items-center" title="Ketik nomor urutan baru lalu tekan Enter untuk memindahkan">
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        value={currentInputVal}
                                                        onChange={(e) => {
                                                            const val = e.target.value.replace(/[^0-9]/g, '');
                                                            setReorderOrderInputs(prev => ({ ...prev, [itemKey]: val }));
                                                        }}
                                                        onFocus={(e) => e.target.select()}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                                e.currentTarget.blur();
                                                            }
                                                        }}
                                                        onBlur={() => {
                                                            if (currentInputVal && currentInputVal !== String(idx + 1)) {
                                                                moveReorderToOrder(idx, currentInputVal);
                                                            } else {
                                                                setReorderOrderInputs(prev => {
                                                                    const next = { ...prev };
                                                                    delete next[itemKey];
                                                                    return next;
                                                                });
                                                            }
                                                        }}
                                                        className={`w-10 sm:w-11 h-8 text-center text-xs font-bold rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-primary ${
                                                            lesson.isSubChapter
                                                                ? 'bg-muted text-foreground border-border hover:border-primary/50'
                                                                : lesson.isParent
                                                                ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 hover:border-indigo-500'
                                                                : 'bg-primary/10 text-primary border-primary/20 hover:border-primary'
                                                        }`}
                                                    />
                                                </div>

                                                {/* Hierarchy indicator jika sub-bab */}
                                                {lesson.isSubChapter && lesson.displayNumber && (
                                                    <span className="text-[10px] font-semibold text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded-md border border-border/60" title={`Sub-bab nomor ${lesson.displayNumber}`}>
                                                        {lesson.displayNumber}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0 pr-4">
                                                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                                                    {titleLanguageMode === 'arabic' ? (
                                                        <h4 className="text-base font-bold text-foreground font-arabic truncate" dir="rtl">
                                                            {lesson.titleArabic || lesson.title}
                                                        </h4>
                                                    ) : (
                                                        <h4 className="text-sm font-bold text-foreground truncate">
                                                            {lesson.title}
                                                        </h4>
                                                    )}

                                                    {isArt && (
                                                        <span className="px-1.5 py-0.2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold border border-indigo-500/20">
                                                            MDX
                                                        </span>
                                                    )}
                                                    {lesson.isParent && (
                                                        <span className="px-1.5 py-0.2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold border border-indigo-500/20">
                                                            Bab Induk
                                                        </span>
                                                    )}
                                                    {lesson.isSubChapter && (
                                                        <span className="px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground text-[10px] font-bold border border-border">
                                                            Sub-bab (Pasal)
                                                        </span>
                                                    )}
                                                </div>
                                                {titleLanguageMode === 'both' && lesson.titleArabic && (
                                                    <p className="font-arabic text-xs text-primary/70 truncate" dir="rtl">
                                                        {lesson.titleArabic}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* In-Place Reorder Actions */}
                                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                            {/* Jump to Top */}
                                            <button
                                                type="button"
                                                disabled={!canUp}
                                                onClick={() => jumpReorderExtreme(idx, 'top')}
                                                className="p-2 rounded-xl bg-background hover:bg-muted text-muted-foreground hover:text-foreground border border-border transition disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed hidden sm:inline-flex shadow-2xs"
                                                title="Pindah ke Paling Atas"
                                            >
                                                <ChevronsUp size={14} />
                                            </button>

                                            {/* Move 1 Up */}
                                            <button
                                                type="button"
                                                disabled={!canUp}
                                                onClick={() => moveReorderItem(idx, -1)}
                                                className="p-2 rounded-xl bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed shadow-2xs"
                                                title="Pindah 1 Langkah ke Atas"
                                            >
                                                <ArrowUp size={15} />
                                            </button>

                                            {/* Move 1 Down */}
                                            <button
                                                type="button"
                                                disabled={!canDown}
                                                onClick={() => moveReorderItem(idx, 1)}
                                                className="p-2 rounded-xl bg-background hover:bg-muted text-foreground border border-border transition disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed shadow-2xs"
                                                title="Pindah 1 Langkah ke Bawah"
                                            >
                                                <ArrowDown size={15} />
                                            </button>

                                            {/* Jump to Bottom */}
                                            <button
                                                type="button"
                                                disabled={!canDown}
                                                onClick={() => jumpReorderExtreme(idx, 'bottom')}
                                                className="p-2 rounded-xl bg-background hover:bg-muted text-muted-foreground hover:text-foreground border border-border transition disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed hidden sm:inline-flex shadow-2xs"
                                                title="Pindah ke Paling Bawah"
                                            >
                                                <ChevronsDown size={14} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        ) : filteredActiveLessons.length === 0 ? (
                            <div className="p-12 text-center space-y-3">
                                <BookOpen className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                                <h4 className="text-sm font-bold text-foreground">Belum ada bab pada kitab ini</h4>
                                <p className="text-xs text-muted-foreground">Klik "Tambah Bab" atau "Import Excel" di atas untuk mulai mengisi materi.</p>
                            </div>
                        ) : (
                            filteredActiveLessons.map((lesson, idx) => {
                                const isSub = Boolean(lesson.isSubChapter);
                                const isParent = Boolean(lesson.isParent);
                                const parentGid = lesson.groupId || lesson.chapterSlug || lesson.id;
                                const isCollapsed = isSub && collapsedParents.has(lesson.groupId);
                                const isSelected = selectedChapterSlugs.has(lesson.chapterSlug || lesson.id);

                                // Hitung jumlah sub-bab di bawah bab induk ini
                                const subChapterCount = isParent
                                    ? activeBookLessons.filter(l => l.isSubChapter && l.groupId === parentGid).length
                                    : 0;

                                if (isCollapsed) return null;

                                return (
                                    <div
                                        key={lesson.id}
                                        onClick={() => onEdit(lesson.id)}
                                        className={`group flex items-center justify-between p-4 transition-colors cursor-pointer ${
                                            isSelected
                                                ? 'bg-primary/10 border-l-4 border-l-primary'
                                                : lesson.isSubChapter
                                                    ? 'bg-muted/15 pl-8 sm:pl-10 border-l-2 border-l-primary/40 hover:bg-muted/30'
                                                    : 'hover:bg-muted/40'
                                            }`}
                                    >
                                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                                            {/* Checkbox Batch Seleksi */}
                                            <div
                                                onClick={(e) => toggleSelectChapter(lesson.chapterSlug || lesson.id, e)}
                                                className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition cursor-pointer shrink-0"
                                                title={
                                                    isSelected
                                                        ? 'Batalkan centang bab ini'
                                                        : isParent
                                                            ? 'Klik: centang induk & sub-bab | Alt+Klik: centang induk saja'
                                                            : 'Centang bab ini untuk aksi serentak'
                                                }
                                            >
                                                {isSelected ? (
                                                    <CheckSquare className="w-4 h-4 text-primary" />
                                                ) : (
                                                    <Square className="w-4 h-4 text-muted-foreground/60 group-hover:text-muted-foreground" />
                                                )}
                                            </div>

                                            <div className={`flex shrink-0 items-center justify-center min-w-8 h-8 px-2 rounded-xl font-bold text-xs border ${lesson.isSubChapter
                                                ? 'bg-muted text-muted-foreground border-border shadow-2xs'
                                                : lesson.isParent
                                                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                                                    : lesson.isArticle || lesson.chapterType === 'article' || lesson.chapterType === 'mdx'
                                                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
                                                        : 'bg-primary/10 text-primary border-primary/20'
                                                }`}>
                                                {lesson.displayNumber || idx + 1}
                                            </div>

                                            <div className="flex-1 min-w-0 pr-4">
                                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                                    {isParent && subChapterCount > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => toggleParentCollapse(parentGid, e)}
                                                            className="px-2 py-0.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-indigo-500/20 transition flex items-center gap-1 cursor-pointer"
                                                            title={collapsedParents.has(parentGid) ? "Klik untuk membuka sub-bab" : "Klik untuk membungkus/menutup sub-bab"}
                                                        >
                                                            {collapsedParents.has(parentGid) ? (
                                                                <>
                                                                    <ChevronRight size={14} />
                                                                    {/* <span>{subChapterCount} Sub-bab (Tertutup)</span> */}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <ChevronDown size={14} />
                                                                    {/* <span>{subChapterCount} Sub-bab (Terbuka)</span> */}
                                                                </>
                                                            )}
                                                        </button>
                                                    )}
                                                    {titleLanguageMode === 'arabic' ? (
                                                        <h4 className="text-base sm:text-lg font-bold text-foreground font-arabic truncate group-hover:text-primary transition-colors" dir="rtl">
                                                            {lesson.titleArabic || lesson.title}
                                                        </h4>
                                                    ) : (
                                                        <h4 className="text-sm sm:text-base font-bold text-foreground truncate group-hover:text-primary transition-colors">
                                                            {lesson.title}
                                                        </h4>
                                                    )}

                                                    {lesson.isArticle || lesson.chapterType === 'article' || lesson.chapterType === 'mdx' ? (
                                                        <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold border border-indigo-500/25">
                                                            {lesson.isSubChapter ? '📄 Sub-bab (MDX)' : lesson.isParent ? '🗂️ Bab Induk (MDX)' : '📄 Artikel Mandiri'}
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                                                            {lesson.isSubChapter ? '🌿 Sub-bab (Pasal)' : lesson.isParent ? '🗂️ Bab Induk' : '🌿 Bab Sorogan'}
                                                        </span>
                                                    )}

                                                    {lesson.metrics?.isReady ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                                                            <CheckCircle2 className="w-3 h-3" /> Siap Terbit
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/20">
                                                            <Clock className="w-3 h-3" /> Draf
                                                        </span>
                                                    )}

                                                    {lesson.isPremium ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/30" title="Akses Khusus Santri Pro / Berbayar">
                                                            <Lock className="w-2.5 h-2.5" /> PRO
                                                        </span>
                                                    ) : lesson.requiresLogin ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-bold border border-sky-500/30" title="Gratis setelah Login Santri">
                                                            <UserCheck className="w-2.5 h-2.5" /> LOGIN
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/30" title="Bebas Akses (Publik)">
                                                            <Globe className="w-2.5 h-2.5" /> PUBLIK
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                    {titleLanguageMode === 'both' && lesson.titleArabic && (
                                                        <span className="font-arabic text-sm text-primary/80 font-medium" dir="rtl">
                                                            {lesson.titleArabic}
                                                        </span>
                                                    )}

                                                    {lesson.metrics?.totalWords > 0 && (
                                                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                            <span>📝 {lesson.metrics.totalWords} kata</span>
                                                            <span>•</span>
                                                            <span className={lesson.metrics.translationPercent >= 80 ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                                                                {lesson.metrics.translationPercent}% terjemahan
                                                            </span>
                                                        </span>
                                                    )}

                                                    {lesson.metrics?.quizCount > 0 && (
                                                        <span className="text-[11px] text-muted-foreground">
                                                            🎯 {lesson.metrics.quizCount} kuis
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex items-center space-x-1 shrink-0" onClick={(e) => e.stopPropagation()}>


                                            <button
                                                onClick={(e) => handleDownloadXLSX(lesson.id, e)}
                                                className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl transition cursor-pointer"
                                                title="Unduh format Excel (.xlsx)"
                                            >
                                                <Download className="w-4 h-4" />
                                            </button>

                                            <button
                                                onClick={() => onEdit(lesson.id)}
                                                className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl transition cursor-pointer"
                                                title="Sunting Bab di Studio"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </button>

                                            <button
                                                onClick={(e) => handleDeleteLesson(lesson.id, lesson.title, e)}
                                                className="p-2 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 rounded-xl transition cursor-pointer"
                                                title="Hapus Bab dari Database"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* Modal Import Excel */}
            <ReorderChaptersModal
                isOpen={isReorderModalOpen}
                onClose={() => setIsReorderModalOpen(false)}
                bookTitle={activeBook?.title || activeBookSlug}
                bookSlug={activeBookSlug}
                initialChapters={activeBookLessons}
                onSaveOrders={async (bSlug, reorderedList) => {
                    await updateChapterOrdersInSupabase(bSlug, reorderedList);
                    if (onRefresh) onRefresh();
                    setToast({
                        show: true,
                        message: 'Urutan daftar isi kitab berhasil diperbarui di cloud!',
                        type: 'success'
                    });
                    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
                }}
            />

            <ImportExcelModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                availableBooks={availableBooks}
                selectedBookSlug={activeBookSlug || availableBooks[0]?.slug || 'matan-taqrib'}
                onImportSuccess={(bSlug, pData) => {
                    showToast(`Bab "${pData.title}" berhasil di-import ke Supabase!`, 'success');
                    if (onRefresh) onRefresh();
                }}
                onOpenInEditor={(pData) => {
                    onCreate(pData);
                }}
            />

            {/* Modal Editor Manifest / Buat Kitab Baru */}
            <ManifestEditorModal
                isOpen={manifestModal.isOpen}
                initialBookSlug={manifestModal.bookSlug}
                availableBooks={availableBooks}
                onClose={() => setManifestModal({ isOpen: false, bookSlug: null, isNew: false })}
                onSaveManifest={onSaveManifest}
            />

            {/* Modal Duplikasi Kitab */}
            <CloneBookModal
                isOpen={cloneModal.isOpen}
                sourceBook={cloneModal.book}
                onClose={() => setCloneModal({ isOpen: false, book: null })}
                onSuccess={(newBook, duplicatedChaptersCount) => {
                    showToast(`Kitab "${newBook.title}" berhasil diduplikasi dengan ${duplicatedChaptersCount} bab!`, 'success');
                    if (onRefresh) onRefresh();
                    setActiveBookSlug(newBook.slug);
                }}
            />

            {/* Modal Buku Panduan Studio */}
            <StudioGuideModal
                isOpen={isGuideModalOpen}
                onClose={() => setIsGuideModalOpen(false)}
                initialTab={guideModalTab}
            />

            {/* Floating Action Bar untuk Batch Ubah Akses Pembaca */}
            {selectedChapterSlugs.size > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
                    <div className="bg-slate-900 text-white dark:bg-card dark:text-foreground border border-border shadow-2xl rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 max-w-[94vw] sm:max-w-2xl ring-1 ring-black/10">
                        <div className="flex items-center gap-2 pr-3 border-r border-slate-700 dark:border-border shrink-0">
                            <span className="w-6 h-6 rounded-lg bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                                {selectedChapterSlugs.size}
                            </span>
                            <span className="text-xs font-bold hidden sm:inline">Bab Terpilih</span>
                            {activeBookLessons.some(l => l.isParent && selectedChapterSlugs.has(l.chapterSlug || l.id)) &&
                             activeBookLessons.some(l => l.isSubChapter && selectedChapterSlugs.has(l.chapterSlug || l.id)) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const subSet = new Set(
                                            activeBookLessons.filter(l => l.isSubChapter).map(l => l.chapterSlug || l.id)
                                        );
                                        setSelectedChapterSlugs(prev => {
                                            const next = new Set();
                                            prev.forEach(s => {
                                                if (!subSet.has(s)) next.add(s);
                                            });
                                            return next;
                                        });
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 dark:bg-muted dark:hover:bg-muted/80 text-[10px] font-bold text-slate-200 dark:text-foreground border border-slate-700 dark:border-border transition cursor-pointer"
                                    title="Lepaskan centang semua sub-bab dan sisakan bab induknya saja"
                                >
                                    Hanya Induk
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-slate-400 dark:text-muted-foreground mr-1 hidden md:inline">Ubah Akses:</span>
                            
                            <button
                                type="button"
                                disabled={isUpdatingBatchAccess}
                                onClick={() => handleBatchUpdateAccess('public')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                title="Ubah bab terpilih menjadi bebas akses (publik)"
                            >
                                <Globe className="w-3.5 h-3.5" />
                                <span>🟢 Publik</span>
                            </button>

                            <button
                                type="button"
                                disabled={isUpdatingBatchAccess}
                                onClick={() => handleBatchUpdateAccess('login')}
                                className="px-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600 text-sky-400 hover:text-white border border-sky-500/30 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                title="Ubah bab terpilih menjadi gratis setelah login akun"
                            >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>👤 Login</span>
                            </button>

                            <button
                                type="button"
                                disabled={isUpdatingBatchAccess}
                                onClick={() => handleBatchUpdateAccess('pro')}
                                className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600 text-amber-400 hover:text-white border border-amber-500/30 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                title="Ubah bab terpilih menjadi khusus santri pro / berbayar"
                            >
                                <Lock className="w-3.5 h-3.5" />
                                <span>🔒 Santri Pro</span>
                            </button>

                            {/* Pemilih Masukkan ke Bab Induk / Jadikan Mandiri */}
                            <select
                                value=""
                                disabled={isUpdatingBatchAccess}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (!val) return;
                                    handleBatchAssignParent(val === '__MANDIRI__' ? null : val);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-200 dark:text-indigo-300 border border-indigo-500/40 font-bold text-xs transition cursor-pointer disabled:opacity-50 focus:outline-none max-w-[190px]"
                                title="Masukkan bab terpilih ke dalam satu Bab Induk atau jadikan Bab Mandiri"
                            >
                                <option value="" className="bg-slate-900 text-white">📁 Atur Induk Bab...</option>
                                <option value="__MANDIRI__" className="bg-slate-900 text-white">🌿 Jadikan Bab Mandiri</option>
                                {activeBookLessons
                                    .filter(l => l.isParent && !selectedChapterSlugs.has(l.chapterSlug || l.id))
                                    .map(parent => {
                                        const gid = parent.groupId || parent.chapterSlug || parent.id;
                                        return (
                                            <option key={gid} value={gid} className="bg-slate-900 text-white">
                                                ↳ {parent.title || gid}
                                            </option>
                                        );
                                    })}
                            </select>

                            {/* Tombol Hapus Massal */}
                            <button
                                type="button"
                                disabled={isUpdatingBatchAccess}
                                onClick={() => setDeleteModal({
                                    isOpen: true,
                                    type: 'batch-lessons',
                                    id: null,
                                    count: selectedChapterSlugs.size,
                                    title: `${selectedChapterSlugs.size} bab terpilih`
                                })}
                                className="px-3 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                title="Hapus semua bab yang tercentang dari database"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                            </button>
                        </div>

                        {isUpdatingBatchAccess && (
                            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                        )}

                        <button
                            type="button"
                            onClick={() => setSelectedChapterSlugs(new Set())}
                            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 dark:hover:bg-muted transition cursor-pointer ml-auto shrink-0"
                            title="Batal pilih semua"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioDashboard;
