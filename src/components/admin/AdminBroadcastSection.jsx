import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    Megaphone,
    Send,
    Sparkles,
    AlertTriangle,
    Info,
    Trash2,
    Calendar,
    ExternalLink,
    CheckCircle2,
    Clock,
    Loader2,
    RefreshCw,
    Users,
    Crown,
    BookOpen,
    User,
    X,
    UserCheck,
    Radio,
    Gift,
    Target,
    RotateCcw,
    Hourglass,
    UserPlus,
    BookmarkCheck,
    ArrowRight,
    Eye,
    Search
} from 'lucide-react';
import {
    createTargetedNotification,
    fetchAllNotificationsForAdmin,
    deleteNotification,
    resolveTargetAudienceProfiles
} from '../../utils/notificationService';
import { sendWebPushNotification } from '../../utils/pushNotificationService';
import { fetchBooksFromSupabase } from '../../utils/supabaseBookService';
import { useDialog } from '../../contexts/DialogContext';

// Helper pemformat tanggal yang aman dari RangeError / Invalid Date
const safeFormatDate = (dateVal, fallback = '-') => {
    if (!dateVal) return fallback;
    try {
        const d = new Date(dateVal);
        if (isNaN(d.getTime())) return fallback;
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
        return fallback;
    }
};

export const AdminBroadcastSection = () => {
    const { showConfirm, showAlert } = useDialog();
    const [searchParams] = useSearchParams();

    const [broadcasts, setBroadcasts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingBulk, setDeletingBulk] = useState(false);
    const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'active' | 'expired'

    // Daftar Kitab untuk Targeting Presisi
    const [books, setBooks] = useState([]);
    const [loadingBooks, setLoadingBooks] = useState(true);
    const [targetBookSlug, setTargetBookSlug] = useState('');

    // Target Audiens Configuration
    // 'all' | 'vip' | 'active_rent' | 'expiring_soon' | 'expired_rent' | 'regular' | 'missing_book' | 'owns_book' | 'new_users' | 'selected' | 'single'
    const [targetType, setTargetType] = useState('all');
    const [targetUsers, setTargetUsers] = useState([]);
    const [singleTargetUser, setSingleTargetUser] = useState(null);

    // Form inputs
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [type, setType] = useState('broadcast');
    const [durationMode, setDurationMode] = useState('30'); // '3', '7', '14', '30', '90', '0', 'custom_days', 'custom_date'
    const [customDays, setCustomDays] = useState(5);
    const [customDateTime, setCustomDateTime] = useState('');
    const [link, setLink] = useState('');
    const [sendPush, setSendPush] = useState(true);
    const [canClose, setCanClose] = useState(true);

    // Modal Preview Target Audiens
    const [showAudienceModal, setShowAudienceModal] = useState(false);
    const [audienceLoading, setAudienceLoading] = useState(false);
    const [audienceList, setAudienceList] = useState([]);
    const [audienceSearch, setAudienceSearch] = useState('');

    // Muat daftar kitab dari Supabase
    useEffect(() => {
        const loadBooks = async () => {
            setLoadingBooks(true);
            try {
                const data = await fetchBooksFromSupabase();
                const validBooks = (data || []).filter(b => b.slug !== 'all' && b.slug !== 'all-books-vip');
                setBooks(validBooks);
                if (validBooks.length > 0 && !targetBookSlug) {
                    const firstPaid = validBooks.find(b => !b.isFree) || validBooks[0];
                    setTargetBookSlug(firstPaid?.slug || '');
                }
            } catch (err) {
                console.warn('Gagal memuat daftar kitab untuk broadcast:', err);
            } finally {
                setLoadingBooks(false);
            }
        };
        loadBooks();
    }, []);

    const selectedBook = useMemo(() => {
        return books.find(b => b.slug === targetBookSlug) || books[0];
    }, [books, targetBookSlug]);

    // Sinkronisasi Target Audiens dari URL Search Params & SessionStorage
    useEffect(() => {
        const paramTarget = searchParams.get('target');
        if (paramTarget === 'selected') {
            try {
                const raw = sessionStorage.getItem('broadcast_target_payload');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed.users) && parsed.users.length > 0) {
                        setTargetUsers(parsed.users);
                        setTargetType('selected');
                    }
                }
            } catch (e) {
                console.warn('Gagal membaca target santri terpilih dari sessionStorage:', e);
            }
        } else if (paramTarget === 'single') {
            const uid = searchParams.get('userId');
            const uName = searchParams.get('name');
            const uEmail = searchParams.get('email');
            if (uid) {
                setSingleTargetUser({
                    id: uid,
                    name: uName ? decodeURIComponent(uName) : 'Santri',
                    email: uEmail || ''
                });
                setTargetType('single');
            }
        } else if (paramTarget) {
            setTargetType(paramTarget);
        }
    }, [searchParams]);

    // Helper label nama target yang ramah pengguna
    const getTargetAudienceLabel = (type, slug) => {
        switch (type) {
            case 'missing_book': {
                const b = books.find(item => item.slug === slug);
                return `Belum Punya Kitab: ${b?.title || slug || 'Kitab'}`;
            }
            case 'owns_book': {
                const b = books.find(item => item.slug === slug);
                return `Pemilik Kitab: ${b?.title || slug || 'Kitab'}`;
            }
            case 'all': return 'Seluruh Santri (Global)';
            case 'regular': return 'Santri Reguler (Hanya Kitab Gratis)';
            case 'vip': return 'Santri VIP Aktif';
            case 'active_rent': return 'Santri Sewa Aktif';
            case 'expiring_soon': return 'Sewa Kritis (Sisa ≤ 7 Hari)';
            case 'expired_rent': return 'Mantan Penyewa (Sewa Kedaluwarsa)';
            case 'new_users': return 'Santri Baru (Terdaftar ≤ 7 Hari)';
            case 'selected': return `Santri Terpilih (${targetUsers.length} orang)`;
            case 'single': return `1 Santri: ${singleTargetUser?.name || 'Spesifik'}`;
            default: return type;
        }
    };

    // Ambil daftar profil santri untuk preview target audiens
    const handleOpenAudiencePreview = async () => {
        setShowAudienceModal(true);
        setAudienceLoading(true);
        setAudienceSearch('');
        try {
            const profiles = await resolveTargetAudienceProfiles({
                targetType,
                targetUserIds: targetType === 'single'
                    ? (singleTargetUser ? [singleTargetUser.id] : [])
                    : targetUsers.map(u => u.id),
                targetBookSlug
            });
            setAudienceList(profiles);
        } catch (err) {
            console.error('Gagal mengambil daftar target audiens:', err);
            showAlert({
                title: 'Gagal Memuat Data',
                message: err.message || 'Terjadi kesalahan saat menganalisis daftar santri target.',
                type: 'danger'
            });
        } finally {
            setAudienceLoading(false);
        }
    };

    // Filter daftar santri di dalam modal preview
    const filteredAudienceList = useMemo(() => {
        if (!audienceSearch.trim()) return audienceList;
        const q = audienceSearch.toLowerCase();
        return audienceList.filter(u =>
            (u.name && u.name.toLowerCase().includes(q)) ||
            (u.email && u.email.toLowerCase().includes(q))
        );
    }, [audienceList, audienceSearch]);

    const handleRemoveTargetUser = (userId) => {
        const updated = targetUsers.filter(u => u.id !== userId);
        setTargetUsers(updated);
        if (updated.length === 0) {
            setTargetType('all');
            sessionStorage.removeItem('broadcast_target_payload');
        } else {
            sessionStorage.setItem('broadcast_target_payload', JSON.stringify({
                target: 'selected',
                users: updated
            }));
        }
    };

    const handleResetToAll = () => {
        setTargetType('all');
        setTargetUsers([]);
        setSingleTargetUser(null);
        sessionStorage.removeItem('broadcast_target_payload');
    };

    const handleAutoFillCatalogLink = () => {
        if (targetBookSlug) {
            setLink(`/katalog?book=${targetBookSlug}`);
        }
    };

    const getPreviewExpirationText = () => {
        if (durationMode === '0') return 'Selamanya (Tanpa Batas Waktu)';
        const now = new Date();
        let targetDate = null;

        if (durationMode === 'custom_date') {
            if (!customDateTime) return 'Pilih tanggal & waktu di bawah';
            targetDate = new Date(customDateTime);
        } else if (durationMode === 'custom_days') {
            const days = parseInt(customDays, 10) || 1;
            targetDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        } else {
            const days = parseInt(durationMode, 10);
            targetDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        }

        if (!targetDate || isNaN(targetDate.getTime())) return '-';
        return targetDate.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) + ' WIB';
    };

    const loadBroadcasts = async () => {
        setLoading(true);
        try {
            const data = await fetchAllNotificationsForAdmin();
            const adminBroadcasts = data.filter(n =>
                n.user_id === null ||
                n.type === 'broadcast' ||
                n.type === 'promo' ||
                n.type === 'warning'
            );

            // Kelompokkan siaran dari batch yang sama (agar tidak muncul kartu terpisah saat kirim ke banyak santri)
            const map = new Map();
            for (const b of adminBroadcasts) {
                const batchKey = b.metadata?.batch_id || `${b.title}__${b.created_at?.slice(0, 19)}__${b.message}`;
                if (!map.has(batchKey)) {
                    map.set(batchKey, {
                        ...b,
                        ids: [b.id],
                        recipientCount: b.user_id ? 1 : null
                    });
                } else {
                    const existing = map.get(batchKey);
                    existing.ids.push(b.id);
                    if (b.user_id) {
                        existing.recipientCount = (existing.recipientCount || 0) + 1;
                    }
                }
            }

            setBroadcasts(Array.from(map.values()));
        } catch (err) {
            console.error('Gagal memuat daftar broadcast:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBroadcasts();
    }, []);

    const getConfirmText = () => {
        const bookName = selectedBook?.title || 'kitab terpilih';
        switch (targetType) {
            case 'vip':
                return 'Pesan broadcast ini akan dikirimkan khusus ke lonceng notifikasi seluruh Santri VIP.';
            case 'active_rent':
                return 'Pesan broadcast ini akan dikirimkan ke santri dengan status sewa yang sedang aktif.';
            case 'expiring_soon':
                return 'Pesan broadcast ini akan dikirimkan ke santri yang masa sewanya tersisa ≤ 7 hari. Sangat pas untuk promo perpanjangan sewa!';
            case 'expired_rent':
                return 'Pesan broadcast ini akan dikirimkan khusus ke mantan penyewa yang sewanya sudah kedaluwarsa (Win-Back Campaign)!';
            case 'regular':
                return 'Pesan ini akan dikirimkan khusus ke santri yang BELUM memiliki akses kitab berbayar atau VIP (hanya akses kitab gratis). Sangat pas untuk promo atau diskon!';
            case 'missing_book':
                return `Pesan promosi ini akan dikirimkan khusus ke santri yang BELUM memiliki atau menyewa kitab "${bookName}". Santri yang sudah memiliki kitab ini tidak akan terganggu!`;
            case 'owns_book':
                return `Pesan ini akan dikirimkan khusus ke santri yang SUDAH memiliki atau menyewa kitab "${bookName}". Sangat pas untuk info pembahasan lanjutan atau bedah kitab!`;
            case 'new_users':
                return 'Pesan ini akan dikirimkan khusus ke santri baru yang terdaftar dalam 7 hari terakhir sebagai pesan sambutan & pengenalan aplikasi!';
            case 'selected':
                return `Pesan notifikasi ini akan dikirimkan serentak ke ${targetUsers.length} santri terpilih.`;
            case 'single':
                return `Pesan notifikasi ini akan dikirimkan langsung ke akun ${singleTargetUser?.name || 'santri'}.`;
            default:
                return 'Pesan broadcast ini akan langsung muncul di lonceng notifikasi SELURUH santri yang aktif di aplikasi.';
        }
    };

    const handleCreateBroadcast = async (e) => {
        e.preventDefault();
        if (!title.trim() || !message.trim()) {
            showAlert({
                title: 'Data Belum Lengkap',
                message: 'Judul dan isi pengumuman tidak boleh kosong.',
                variant: 'danger'
            });
            return;
        }

        if ((targetType === 'missing_book' || targetType === 'owns_book') && !targetBookSlug) {
            showAlert({
                title: 'Kitab Belum Dipilih',
                message: 'Silakan pilih kitab yang menjadi target audiens terlebih dahulu.',
                variant: 'danger'
            });
            return;
        }

        if (targetType === 'selected' && targetUsers.length === 0) {
            showAlert({
                title: 'Penerima Belum Dipilih',
                message: 'Daftar santri terpilih kosong. Silakan pilih santri dari menu Santri & Pengguna.',
                variant: 'danger'
            });
            return;
        }

        if (targetType === 'single' && !singleTargetUser?.id) {
            showAlert({
                title: 'Penerima Belum Ditentukan',
                message: 'ID santri penerima tidak ditemukan.',
                variant: 'danger'
            });
            return;
        }

        let calculatedDuration = 0;
        let customExpiresAt = null;

        if (durationMode === 'custom_date') {
            if (!customDateTime) {
                showAlert({
                    title: 'Tanggal Belum Dipilih',
                    message: 'Silakan tentukan tanggal dan jam berakhirnya masa tayang notifikasi.',
                    variant: 'danger'
                });
                return;
            }
            const dateObj = new Date(customDateTime);
            if (dateObj <= new Date()) {
                showAlert({
                    title: 'Waktu Tidak Valid',
                    message: 'Tanggal kedaluwarsa harus berada di masa depan.',
                    variant: 'danger'
                });
                return;
            }
            customExpiresAt = dateObj.toISOString();
        } else if (durationMode === 'custom_days') {
            const daysNum = parseInt(customDays, 10);
            if (!daysNum || daysNum < 1) {
                showAlert({
                    title: 'Jumlah Hari Tidak Valid',
                    message: 'Jumlah hari minimal adalah 1 hari.',
                    variant: 'danger'
                });
                return;
            }
            calculatedDuration = daysNum;
        } else {
            calculatedDuration = parseInt(durationMode, 10);
        }

        const isConfirmed = await showConfirm({
            title: 'Kirim Notifikasi / Siaran?',
            message: getConfirmText(),
            variant: 'info',
            confirmText: 'Ya, Kirim Sekarang'
        });
        if (!isConfirmed) return;

        setSubmitting(true);
        try {
            const targetUserIds = targetType === 'single'
                ? [singleTargetUser.id]
                : targetType === 'selected'
                    ? targetUsers.map(u => u.id)
                    : undefined;

            const result = await createTargetedNotification({
                title,
                message,
                type,
                link: link.trim() || null,
                durationDays: calculatedDuration,
                customExpiresAt,
                targetType,
                targetUserIds,
                targetBookSlug: (targetType === 'missing_book' || targetType === 'owns_book') ? targetBookSlug : null,
                canClose
            });

            // Kirim Web Push Notification jika dicentang
            if (sendPush) {
                sendWebPushNotification({
                    title,
                    message,
                    link: link.trim() || '/',
                    targetType,
                    targetUserIds: result.recipientIds || targetUserIds
                }).catch(pushErr => console.warn('Peringatan pengiriman Web Push:', pushErr));
            }

            showAlert({
                title: 'Berhasil Dikirim! 📢',
                message: `Pesan berhasil dikirimkan ke target audiens (${result.count || 1} santri).`,
                variant: 'success'
            });

            // Reset form
            setTitle('');
            setMessage('');
            setLink('');
            setDurationMode('30');
            setCanClose(true);
            setCustomDays(5);
            setCustomDateTime('');
            loadBroadcasts();
        } catch (err) {
            showAlert({
                title: 'Gagal Mengirim',
                message: 'Terjadi kesalahan: ' + err.message,
                variant: 'danger'
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (item) => {
        const countText = item.recipientCount && item.recipientCount > 1
            ? ` (terkirim ke ${item.recipientCount} santri)`
            : '';
        const isConfirmed = await showConfirm({
            title: 'Hapus Notifikasi?',
            message: `Hapus pesan "${item.title}"${countText}? Notifikasi ini tidak akan lagi tampil di akun santri penerima.`,
            variant: 'danger',
            confirmText: 'Hapus'
        });
        if (!isConfirmed) return;

        try {
            await deleteNotification(item.ids || item.id);
            setBroadcasts(prev => prev.filter(b => b.id !== item.id && (!item.ids || !item.ids.includes(b.id))));
            showAlert({
                title: 'Dihapus',
                message: 'Pesan notifikasi berhasil dihapus.',
                variant: 'info'
            });
        } catch (err) {
            showAlert({
                title: 'Gagal Menghapus',
                message: 'Gagal menghapus pesan: ' + err.message,
                variant: 'danger'
            });
        }
    };

    // Filter daftar siaran berdasarkan status aktif / kedaluwarsa
    const filteredBroadcasts = useMemo(() => {
        return broadcasts.filter(b => {
            const isExpired = b.expires_at && !isNaN(new Date(b.expires_at).getTime()) && new Date(b.expires_at) < new Date();
            if (filterStatus === 'active') return !isExpired;
            if (filterStatus === 'expired') return isExpired;
            return true;
        });
    }, [broadcasts, filterStatus]);

    const activeBroadcastCount = useMemo(() => {
        return broadcasts.filter(b => !(b.expires_at && !isNaN(new Date(b.expires_at).getTime()) && new Date(b.expires_at) < new Date())).length;
    }, [broadcasts]);

    const expiredBroadcastCount = useMemo(() => {
        return broadcasts.filter(b => b.expires_at && !isNaN(new Date(b.expires_at).getTime()) && new Date(b.expires_at) < new Date()).length;
    }, [broadcasts]);

    // Hapus seluruh notifikasi sekaligus mengikuti kategori filter yang sedang aktif
    const handleDeleteFiltered = async () => {
        if (filteredBroadcasts.length === 0) return;

        const targetIds = filteredBroadcasts.flatMap(b => (Array.isArray(b.ids) && b.ids.length > 0 ? b.ids : [b.id]));
        const statusLabel = filterStatus === 'active' 
            ? 'Aktif Tayang' 
            : filterStatus === 'expired' 
                ? 'Kedaluwarsa / Arsip' 
                : 'Semua';

        const isConfirmed = await showConfirm({
            title: `Hapus Semua Notifikasi (${statusLabel})?`,
            message: `Apakah Anda yakin ingin menghapus ${filteredBroadcasts.length} siaran (${targetIds.length} data penerima) dalam kategori "${statusLabel}"? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.`,
            variant: 'danger',
            confirmText: 'Ya, Hapus Semua'
        });
        if (!isConfirmed) return;

        setDeletingBulk(true);
        try {
            await deleteNotification(targetIds);
            setBroadcasts(prev => prev.filter(b => {
                const bIds = Array.isArray(b.ids) && b.ids.length > 0 ? b.ids : [b.id];
                return !bIds.some(id => targetIds.includes(id));
            }));

            showAlert({
                title: 'Berhasil Dihapus',
                message: `${filteredBroadcasts.length} siaran berhasil dihapus dari sistem.`,
                variant: 'info'
            });
        } catch (err) {
            showAlert({
                title: 'Gagal Menghapus',
                message: 'Terjadi kesalahan saat menghapus data: ' + err.message,
                variant: 'danger'
            });
        } finally {
            setDeletingBulk(false);
        }
    };

    const getTypeBadge = (bType) => {
        switch (bType) {
            case 'promo':
                return {
                    label: '🏷️ Promo Kitab',
                    classes: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30'
                };
            case 'warning':
                return {
                    label: '⚠️ Penting / Pengumuman',
                    classes: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                };
            default:
                return {
                    label: '📢 Informasi Umum',
                    classes: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30'
                };
        }
    };

    return (
        <div className="space-y-6">
            {/* Header info */}
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/25 flex items-start justify-between gap-3.5 flex-wrap sm:flex-nowrap">
                <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Megaphone className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-foreground">Sistem Notifikasi In-App & Siaran Santri</h3>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            Kirim pesan langsung ke lonceng notifikasi dan push HP/desktop santri. Didukung filter audiens cerdas untuk promosi kitab baru, pengingat perpanjangan, hingga penawaran santri reguler.
                        </p>
                    </div>
                </div>

                {(targetType === 'selected' || targetType === 'single') && (
                    <button
                        type="button"
                        onClick={handleResetToAll}
                        className="px-3 py-1.5 rounded-xl border border-purple-500/30 bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 font-bold text-xs shrink-0 transition flex items-center gap-1.5 cursor-pointer self-center"
                    >
                        <X size={13} />
                        <span>Reset ke Seluruh Santri</span>
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Kirim Broadcast */}
                <div className="lg:col-span-5 bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-border/80 pb-3">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <span>Tulis Pesan Siaran</span>
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 flex items-center gap-1">
                            {targetType === 'all' && <><Users size={11} /> Seluruh Santri</>}
                            {targetType === 'vip' && <><Crown size={11} /> Santri VIP</>}
                            {targetType === 'active_rent' && <><BookOpen size={11} /> Sewa Aktif</>}
                            {targetType === 'expiring_soon' && <><Hourglass size={11} /> Sewa Kritis (≤7h)</>}
                            {targetType === 'expired_rent' && <><RotateCcw size={11} /> Mantan Penyewa</>}
                            {targetType === 'regular' && <><Gift size={11} /> Hanya Kitab Gratis</>}
                            {targetType === 'missing_book' && <><Target size={11} /> Belum Punya Kitab</>}
                            {targetType === 'owns_book' && <><BookmarkCheck size={11} /> Pemilik Kitab</>}
                            {targetType === 'new_users' && <><UserPlus size={11} /> Santri Baru</>}
                            {targetType === 'selected' && <><UserCheck size={11} /> {targetUsers.length} Terpilih</>}
                            {targetType === 'single' && <><User size={11} /> 1 Santri</>}
                        </span>
                    </div>

                    <form onSubmit={handleCreateBroadcast} className="space-y-3.5">
                        {/* Pengaturan Target Audiens */}
                        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/80 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                    <Target size={13} className="text-purple-600 dark:text-purple-400" />
                                    <span>Target Audiens Penerima</span>
                                </label>
                                <div className="flex items-center gap-2">
                                    {(targetType === 'selected' || targetType === 'single') && (
                                        <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold hidden sm:inline">
                                            Dialihkan dari Tab Santri
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleOpenAudiencePreview}
                                        className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline flex items-center gap-1 cursor-pointer bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20 transition shrink-0"
                                        title="Buka daftar santri yang memenuhi target ini"
                                    >
                                        <Eye size={12} />
                                        <span>Lihat Daftar Santri</span>
                                    </button>
                                </div>
                            </div>

                            {/* Dropdown Pemilihan Segmen Audiens */}
                            <div className="space-y-1.5">
                                <select
                                    value={targetType}
                                    onChange={(e) => setTargetType(e.target.value)}
                                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-input bg-background text-foreground cursor-pointer focus:ring-2 focus:ring-purple-500/40 shadow-2xs transition"
                                >
                                    <optgroup label="🎯 Targeting Kitab (Promosi & Penjualan)">
                                        <option value="missing_book">🎯 Belum Memiliki Kitab Tertentu (Target Promo)</option>
                                        <option value="owns_book">📚 Pemilik Kitab Tertentu (Tawarkan Lanjutan)</option>
                                    </optgroup>
                                    <optgroup label="🌐 Segmen Status Akun & Waktu">
                                        <option value="all">🌐 Seluruh Santri (Global)</option>
                                        <option value="regular">🎁 Santri Reguler (Hanya Kitab Gratis)</option>
                                        <option value="vip">👑 Santri VIP</option>
                                        <option value="active_rent">📖 Santri Sewa Aktif</option>
                                        <option value="expiring_soon">⏳ Sewa Kritis (Masa Aktif ≤ 7 Hari)</option>
                                        <option value="expired_rent">🔄 Mantan Penyewa (Sewa Kedaluwarsa)</option>
                                        <option value="new_users">🐣 Santri Baru (Terdaftar ≤ 7 Hari)</option>
                                    </optgroup>
                                    {(targetUsers.length > 0 || singleTargetUser) && (
                                        <optgroup label="👥 Penerima Spesifik / Terpilih">
                                            {targetUsers.length > 0 && (
                                                <option value="selected">👥 Santri Terpilih ({targetUsers.length} orang)</option>
                                            )}
                                            {singleTargetUser && (
                                                <option value="single">👤 {singleTargetUser.name} (1 Santri)</option>
                                            )}
                                        </optgroup>
                                    )}
                                </select>

                                {/* Keterangan Singkat Target yang Sedang Dipilih */}
                                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 px-1">
                                    <Info size={11} className="shrink-0 text-purple-600 dark:text-purple-400" />
                                    <span className="truncate">
                                        {targetType === 'all' && 'Pesan akan terkirim ke seluruh santri terdaftar di Kutub App.'}
                                        {targetType === 'regular' && 'Target santri yang belum pernah sewa/beli kitab (hanya baca kitab gratis).'}
                                        {targetType === 'vip' && 'Khusus santri dengan status membership VIP yang aktif.'}
                                        {targetType === 'active_rent' && 'Santri yang saat ini sedang memiliki minimal 1 sewa kitab aktif.'}
                                        {targetType === 'expiring_soon' && 'Santri yang masa sewanya akan habis dalam waktu 7 hari ke depan.'}
                                        {targetType === 'expired_rent' && 'Mantan penyewa yang masa sewanya sudah kedaluwarsa (retargeting).'}
                                        {targetType === 'new_users' && 'Santri yang baru mendaftar dalam kurun waktu 7 hari terakhir.'}
                                        {targetType === 'missing_book' && 'Kirim promosi ke santri yang belum memiliki kitab tertentu.'}
                                        {targetType === 'owns_book' && 'Kirim kabar/penawaran lanjutan ke pemilik kitab tertentu.'}
                                        {targetType === 'selected' && `Khusus ${targetUsers.length} santri yang dipilih manual dari tab santri.`}
                                        {targetType === 'single' && `Pesan ditujukan khusus untuk ${singleTargetUser?.name || 'santri'}.`}
                                    </span>
                                </div>
                            </div>

                            {/* Dropdown Pemilihan Kitab jika Missing / Owns Book dipilih */}
                            {(targetType === 'missing_book' || targetType === 'owns_book') && (
                                <div className="p-3 bg-purple-500/10 border border-purple-500/25 rounded-2xl space-y-2 animate-in fade-in duration-150">
                                    <div className="flex items-center justify-between text-xs">
                                        <label className="font-bold text-foreground flex items-center gap-1">
                                            <BookOpen size={12} className="text-purple-600 dark:text-purple-400" />
                                            <span>
                                                {targetType === 'missing_book' ? 'Pilih Kitab yang Ditargetkan:' : 'Pilih Kitab yang Dimiliki:'}
                                            </span>
                                        </label>
                                        <span className="text-[10px] text-muted-foreground">{books.length} kitab</span>
                                    </div>

                                    <select
                                        value={targetBookSlug}
                                        onChange={(e) => setTargetBookSlug(e.target.value)}
                                        className="w-full px-3 py-2 text-xs rounded-xl border border-input bg-background text-foreground font-semibold cursor-pointer focus:ring-2 focus:ring-purple-500/40"
                                    >
                                        {books.map(b => (
                                            <option key={b.slug} value={b.slug}>
                                                {b.title} {b.titleArabic ? `(${b.titleArabic})` : ''} {b.isFree ? '• Gratis' : '• Berbayar'}
                                            </option>
                                        ))}
                                    </select>

                                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                                        <span className="truncate">
                                            {targetType === 'missing_book'
                                                ? `Target: Santri yang belum punya ${selectedBook?.title || 'kitab ini'}`
                                                : `Target: Santri yang sudah memiliki ${selectedBook?.title || 'kitab ini'}`}
                                        </span>
                                        {targetType === 'missing_book' && targetBookSlug && (
                                            <button
                                                type="button"
                                                onClick={handleAutoFillCatalogLink}
                                                className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                                                title="Pasang tautan aksi ke katalog kitab ini"
                                            >
                                                <span>Isi Tautan</span>
                                                <ArrowRight size={10} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Chips Santri Terpilih jika targetType === 'selected' */}
                            {targetType === 'selected' && targetUsers.length > 0 && (
                                <div className="pt-2 border-t border-border/60 space-y-1.5 animate-in fade-in duration-150">
                                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                        <span>Daftar {targetUsers.length} santri yang akan menerima pesan:</span>
                                        <button
                                            type="button"
                                            onClick={handleResetToAll}
                                            className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                        >
                                            Hapus Semua
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto pr-1">
                                        {targetUsers.map((u) => (
                                            <span
                                                key={u.id}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-background border border-border text-[11px] text-foreground font-medium shadow-2xs"
                                            >
                                                <span className="truncate max-w-[130px]">{u.name}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTargetUser(u.id)}
                                                    className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                                                    title="Hapus santri ini dari target"
                                                >
                                                    <X size={10} />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Banner Santri Tunggal jika targetType === 'single' */}
                            {targetType === 'single' && singleTargetUser && (
                                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between gap-2 text-xs animate-in fade-in duration-150">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-lg bg-purple-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                                            {(singleTargetUser?.name || 'S').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="truncate">
                                            <strong className="block text-foreground truncate">{singleTargetUser?.name || 'Santri'}</strong>
                                            <span className="text-[10px] text-muted-foreground block truncate">{singleTargetUser?.email || singleTargetUser?.id}</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleResetToAll}
                                        className="text-[10px] font-bold text-muted-foreground hover:text-foreground underline cursor-pointer shrink-0"
                                    >
                                        Batal
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Judul */}
                        <div>
                            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                Judul Pengumuman *
                            </label>
                            <input
                                type="text"
                                placeholder="Contoh: Rilis Kitab Fathul Qorib & Diskon Ramadhan!"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                                className="w-full px-3.5 py-2 text-xs rounded-xl border border-input bg-background text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition"
                            />
                        </div>

                        {/* Kategori & Batas Waktu */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                    Kategori
                                </label>
                                <select
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    className="w-full px-3 py-2 text-xs rounded-xl border border-input bg-background text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition cursor-pointer"
                                >
                                    <option value="broadcast">📢 Informasi Umum</option>
                                    <option value="promo">🏷️ Promo / Diskon</option>
                                    <option value="warning">⚠️ Peringatan Penting</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                    Masa Tayang (Kedaluwarsa)
                                </label>
                                <select
                                    value={durationMode}
                                    onChange={(e) => setDurationMode(e.target.value)}
                                    className="w-full px-3 py-2 text-xs rounded-xl border border-input bg-background text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition cursor-pointer font-medium"
                                >
                                    <optgroup label="Pilihan Cepat">
                                        <option value="3">3 Hari</option>
                                        <option value="7">7 Hari</option>
                                        <option value="14">14 Hari</option>
                                        <option value="30">30 Hari (Standar)</option>
                                        <option value="90">90 Hari</option>
                                        <option value="0">Selamanya (Tanpa Batas)</option>
                                    </optgroup>
                                    <optgroup label="Kustom Admin">
                                        <option value="custom_days">⏳ Kustom (Tentukan Jumlah Hari)</option>
                                        <option value="custom_date">📅 Kustom (Pilih Tanggal & Jam Berakhir)</option>
                                    </optgroup>
                                </select>
                            </div>
                        </div>

                        {/* Input Kustom Tambahan jika Mode Kustom Dipilih */}
                        {durationMode === 'custom_days' && (
                            <div className="p-3 rounded-2xl bg-muted/40 border border-border/80 space-y-1.5 animate-in fade-in duration-200">
                                <label className="block text-xs font-semibold text-foreground">
                                    Tentukan Berapa Hari Pesan Ditayangkan:
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min="1"
                                        max="730"
                                        value={customDays}
                                        onChange={(e) => setCustomDays(e.target.value)}
                                        className="w-full px-3.5 py-1.5 text-xs rounded-xl border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                                        placeholder="Contoh: 5"
                                        required
                                    />
                                    <span className="text-xs font-bold text-muted-foreground shrink-0">Hari</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                    Pesan otomatis berhenti tayang setelah {customDays || 0} hari.
                                </p>
                            </div>
                        )}

                        {durationMode === 'custom_date' && (
                            <div className="p-3 rounded-2xl bg-muted/40 border border-border/80 space-y-1.5 animate-in fade-in duration-200">
                                <label className="block text-xs font-semibold text-foreground">
                                    Pilih Tanggal & Jam Berakhir:
                                </label>
                                <input
                                    type="datetime-local"
                                    value={customDateTime}
                                    onChange={(e) => setCustomDateTime(e.target.value)}
                                    className="w-full px-3.5 py-1.5 text-xs rounded-xl border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                                    required
                                />
                                <p className="text-[10px] text-muted-foreground">
                                    Pesan akan otomatis kedaluwarsa pada tanggal dan jam tersebut.
                                </p>
                            </div>
                        )}

                        {/* Live Preview Estimasi Waktu Berakhir */}
                        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-[11px]">
                            <span className="text-purple-700 dark:text-purple-300 font-semibold flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Perkiraan Berakhir:</span>
                            </span>
                            <span className="font-bold text-foreground truncate max-w-[55%] text-right">
                                {getPreviewExpirationText()}
                            </span>
                        </div>

                        {/* Link Opsional */}
                        <div>
                            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center justify-between">
                                <span>Tautan Tombol Aksi (Opsional)</span>
                                <span className="text-[10px] text-muted-foreground font-normal">Internal Path</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Contoh: /katalog atau /katalog?book=fathul-qorib"
                                value={link}
                                onChange={(e) => setLink(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs rounded-xl border border-input bg-background text-foreground font-mono focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition"
                            />
                        </div>

                        {/* Isi Pesan */}
                        <div>
                            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                Isi Pesan Notifikasi *
                            </label>
                            <textarea
                                rows={4}
                                placeholder="Tuliskan isi pesan pengumuman lengkap untuk santri..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                required
                                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-input bg-background text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/40 transition leading-relaxed resize-none"
                            />
                        </div>

                        {/* Opsi Switch: Notifikasi In-App Bisa di-Close (X) oleh User */}
                        <div className="p-3 rounded-2xl bg-card border border-border transition hover:border-primary/40">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={canClose}
                                    onChange={(e) => setCanClose(e.target.checked)}
                                    className="w-4 h-4 rounded text-primary accent-primary cursor-pointer mt-0.5"
                                />
                                <div className="space-y-0.5 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-xs text-foreground">
                                            Bisa di-close (X) oleh santri
                                        </span>
                                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${canClose ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'}`}>
                                            {canClose ? 'Tampil Tombol (X)' : 'Terkunci / Wajib'}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                                        {canClose 
                                            ? 'Santri dapat menutup / menghapus pesan ini dari lonceng notifikasi mereka.' 
                                            : 'Pesan akan terkunci di lonceng notifikasi dan tidak bisa ditutup sampai masa berlaku habis.'}
                                    </p>
                                </div>
                            </label>
                        </div>

                        {/* Opsi Kirim Push Notification HP / Layar PWA */}
                        <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-purple-500/10 border border-purple-500/25 cursor-pointer text-xs hover:bg-purple-500/15 transition">
                            <input
                                type="checkbox"
                                checked={sendPush}
                                onChange={(e) => setSendPush(e.target.checked)}
                                className="w-4 h-4 rounded text-purple-600 accent-purple-600 cursor-pointer mt-0.5"
                            />
                            <div className="space-y-0.5">
                                <span className="font-bold text-foreground block">
                                    Kirimkan juga sebagai Web Push Notification (Layar HP/Desktop)
                                </span>
                                <span className="text-[10px] text-muted-foreground block leading-relaxed">
                                    Pesan akan memicu notifikasi pop-up sistem di perangkat santri yang telah berlangganan push.
                                </span>
                            </div>
                        </label>

                        {/* Tombol Kirim */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Mengirimkan Pesan...</span>
                                </>
                            ) : (
                                <>
                                    <Send className="w-4 h-4" />
                                    <span>
                                        {targetType === 'all' && 'Kirim Broadcast ke Seluruh Santri'}
                                        {targetType === 'vip' && 'Kirim Notifikasi ke Santri VIP'}
                                        {targetType === 'active_rent' && 'Kirim Notifikasi ke Sewa Aktif'}
                                        {targetType === 'expiring_soon' && 'Kirim Pengingat ke Sewa Kritis (≤7 Hari)'}
                                        {targetType === 'expired_rent' && 'Kirim Promo ke Mantan Penyewa'}
                                        {targetType === 'regular' && 'Kirim Promo ke Santri Reguler (Kitab Gratis)'}
                                        {targetType === 'missing_book' && `Kirim Promo ke Santri Belum Punya ${selectedBook?.title || 'Kitab'}`}
                                        {targetType === 'owns_book' && `Kirim Notif ke Pemilik Kitab ${selectedBook?.title || 'Kitab'}`}
                                        {targetType === 'new_users' && 'Kirim Sambutan ke Santri Baru (≤7 Hari)'}
                                        {targetType === 'selected' && `Kirim ke ${targetUsers.length} Santri Terpilih`}
                                        {targetType === 'single' && `Kirim ke ${singleTargetUser?.name || 'Santri'}`}
                                    </span>
                                </>
                            )}
                        </button>
                    </form>
                </div>

                {/* List Riwayat Broadcast Aktif */}
                <div className="lg:col-span-7 bg-card border border-border rounded-3xl p-6 shadow-xs flex flex-col">
                    <div className="flex flex-col gap-3 border-b border-border/80 pb-3 mb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-foreground">Daftar Notifikasi Disiarkan</h4>
                                <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-extrabold">
                                    {broadcasts.length}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={loadBroadcasts}
                                disabled={loading}
                                className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                                title="Segarkan Riwayat"
                            >
                                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>

                        {/* Filter Status & Tombol Hapus Semua Sesuai Filter */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                                <button
                                    type="button"
                                    onClick={() => setFilterStatus('all')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                                        filterStatus === 'all'
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    Semua ({broadcasts.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilterStatus('active')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                                        filterStatus === 'active'
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <CheckCircle2 size={11} />
                                    <span>Aktif ({activeBroadcastCount})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFilterStatus('expired')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                                        filterStatus === 'expired'
                                            ? 'bg-amber-600 text-white shadow-xs'
                                            : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Clock size={11} />
                                    <span>Kedaluwarsa / Arsip ({expiredBroadcastCount})</span>
                                </button>
                            </div>

                            {/* Tombol Hapus Semua Sesuai Filter yang Aktif */}
                            {filteredBroadcasts.length > 0 && (
                                <button
                                    type="button"
                                    onClick={handleDeleteFiltered}
                                    disabled={deletingBulk || loading}
                                    className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition flex items-center gap-1.5 cursor-pointer shrink-0 ml-auto disabled:opacity-50"
                                    title={`Hapus seluruh notifikasi dalam kategori ${filterStatus === 'active' ? 'aktif' : filterStatus === 'expired' ? 'kedaluwarsa' : 'ini'}`}
                                >
                                    {deletingBulk ? (
                                        <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                        <Trash2 size={12} />
                                    )}
                                    <span>
                                        {filterStatus === 'expired'
                                            ? `Bersihkan Arsip (${filteredBroadcasts.length})`
                                            : filterStatus === 'active'
                                                ? `Hapus Semua Aktif (${filteredBroadcasts.length})`
                                                : `Hapus Semua (${filteredBroadcasts.length})`}
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-3 max-h-[550px] pr-1">
                        {loading && broadcasts.length === 0 ? (
                            <div className="py-12 text-center text-xs text-muted-foreground">
                                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                                <span>Memuat riwayat broadcast...</span>
                            </div>
                        ) : filteredBroadcasts.length === 0 ? (
                            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl p-6">
                                <Megaphone className="w-8 h-8 opacity-30 mx-auto mb-2" />
                                <p className="font-semibold text-foreground">
                                    {filterStatus === 'active'
                                        ? 'Tidak Ada Notifikasi yang Sedang Aktif'
                                        : filterStatus === 'expired'
                                            ? 'Tidak Ada Notifikasi yang Kedaluwarsa'
                                            : 'Belum Ada Notifikasi Disiarkan'}
                                </p>
                                <p className="text-[11px] mt-0.5">
                                    {filterStatus === 'all'
                                        ? 'Kirimkan pesan pengumuman pertama Anda menggunakan formulir di sebelah kiri.'
                                        : 'Gunakan tab filter di atas untuk melihat riwayat lainnya.'}
                                </p>
                            </div>
                        ) : (
                            filteredBroadcasts.map((b) => {
                                const badge = getTypeBadge(b.type);
                                const isExpired = b.expires_at && !isNaN(new Date(b.expires_at).getTime()) && new Date(b.expires_at) < new Date();
                                const createdDate = safeFormatDate(b.created_at, '-');
                                const expiresDate = b.expires_at ? safeFormatDate(b.expires_at, 'Selamanya') : 'Selamanya';

                                return (
                                    <div
                                        key={b.id}
                                        className={`p-4 rounded-2xl border transition relative group ${isExpired
                                            ? 'bg-muted/30 border-border/60 opacity-60'
                                            : 'bg-card border-border hover:border-purple-500/40 shadow-xs'
                                            }`}
                                    >
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.classes}`}>
                                                    {badge.label}
                                                </span>

                                                {/* Target badge dengan jumlah santri jika terkirim ke kelompok santri */}
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                                                    {b.recipientCount && b.recipientCount > 1
                                                        ? `👥 ${b.recipientCount} Santri Terpilih`
                                                        : b.user_id ? '👤 Santri Spesifik' : '🌐 Seluruh Santri'}
                                                </span>

                                                {isExpired ? (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                                                        Kedaluwarsa
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                                        <CheckCircle2 size={10} /> Aktif Tayang
                                                    </span>
                                                )}

                                                {b.metadata?.can_close !== false ? (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1" title="Santri dapat menutup notifikasi ini">
                                                        <span>✕</span> Bisa Di-close
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1" title="Notifikasi terkunci / wajib, tanpa tombol X">
                                                        <span>🔒</span> Terkunci
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleDelete(b)}
                                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition cursor-pointer"
                                                title="Hapus Notifikasi Ini"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>

                                        <h5 className="text-xs font-bold text-foreground mb-1 leading-snug">
                                            {b.title}
                                        </h5>

                                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                            {b.message}
                                        </p>

                                        {b.link && (
                                            <div className="mt-2 text-[11px] font-semibold text-primary flex items-center gap-1">
                                                <span>Aksi tautan:</span>
                                                <span className="font-mono bg-primary/10 px-1.5 py-0.5 rounded">{b.link}</span>
                                            </div>
                                        )}

                                        <div className="mt-3 pt-2.5 border-t border-border/50 flex flex-wrap items-center justify-between text-[10px] text-muted-foreground gap-2">
                                            <span className="flex items-center gap-1">
                                                <Calendar size={11} /> Disiarkan: {createdDate}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock size={11} /> Berakhir: {expiresDate}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* Modal Preview Target Audiens */}
            {showAudienceModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
                    onClick={() => setShowAudienceModal(false)}
                >
                    <div
                        className="w-full max-w-xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Modal */}
                        <div className="p-4 sm:p-5 border-b border-border/80 flex items-start justify-between gap-3 bg-muted/30">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-500/20">
                                    <Users size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                                        <span>Daftar Santri Target</span>
                                        {!audienceLoading && (
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold border border-purple-500/20">
                                                {audienceList.length} Santri
                                            </span>
                                        )}
                                    </h3>
                                    <p className="text-xs text-muted-foreground line-clamp-1 font-medium">
                                        Segmen: <strong className="text-foreground">{getTargetAudienceLabel(targetType, targetBookSlug)}</strong>
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowAudienceModal(false)}
                                className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Search & Refresh Bar */}
                        <div className="p-3 border-b border-border/60 bg-background/50 flex items-center gap-2">
                            <div className="relative flex-1">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="text"
                                    value={audienceSearch}
                                    onChange={(e) => setAudienceSearch(e.target.value)}
                                    placeholder="Cari nama atau email santri..."
                                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-input bg-background text-foreground focus:ring-2 focus:ring-purple-500/40"
                                    autoFocus
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleOpenAudiencePreview}
                                disabled={audienceLoading}
                                className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer disabled:opacity-50"
                                title="Segarkan data santri"
                            >
                                <RefreshCw size={13} className={audienceLoading ? 'animate-spin' : ''} />
                            </button>
                        </div>

                        {/* List Santri */}
                        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1.5">
                            {audienceLoading ? (
                                <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-muted-foreground">
                                    <Loader2 size={24} className="animate-spin text-purple-600 dark:text-purple-400" />
                                    <span className="text-xs font-semibold">Menganalisis kriteria & memuat santri...</span>
                                </div>
                            ) : filteredAudienceList.length === 0 ? (
                                <div className="py-16 text-center text-muted-foreground space-y-1.5">
                                    <UserCheck size={32} className="mx-auto opacity-30 text-purple-500" />
                                    <p className="text-xs font-bold text-foreground">Tidak Ada Santri Ditemukan</p>
                                    <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                                        {audienceSearch
                                            ? 'Tidak ada santri yang cocok dengan kata kunci pencarian.'
                                            : 'Belum ada santri terdaftar yang memenuhi kriteria segmen ini.'}
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-border/40">
                                    {filteredAudienceList.map((user, idx) => (
                                        <div key={user.id || idx} className="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-muted/40 rounded-xl transition">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                                                    {user.avatar_url ? (
                                                        <img src={user.avatar_url} alt={user.name} className="w-full h-full rounded-full object-cover" />
                                                    ) : (
                                                        (user.name || 'S').charAt(0).toUpperCase()
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-xs font-bold text-foreground truncate">{user.name}</span>
                                                        {user.is_vip && (
                                                            <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                                                VIP
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] text-muted-foreground block truncate">
                                                        {user.email || 'Tanpa email'}
                                                    </span>
                                                </div>
                                            </div>

                                            {user.created_at && (
                                                <span className="text-[10px] text-muted-foreground shrink-0 hidden sm:inline">
                                                    Gabung: {safeFormatDate(user.created_at)}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer Modal */}
                        <div className="p-3 sm:p-4 border-t border-border/80 bg-muted/20 flex items-center justify-between gap-2 text-xs">
                            <span className="text-[11px] text-muted-foreground">
                                Menampilkan <strong className="text-foreground">{filteredAudienceList.length}</strong> dari {audienceList.length} santri
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowAudienceModal(false)}
                                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                            >
                                Tutup Pratinjau
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminBroadcastSection;
