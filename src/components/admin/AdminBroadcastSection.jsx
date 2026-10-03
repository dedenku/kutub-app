import React, { useState, useEffect } from 'react';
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
    Gift
} from 'lucide-react';
import { 
    createTargetedNotification, 
    fetchAllNotificationsForAdmin, 
    deleteNotification 
} from '../../utils/notificationService';
import { sendWebPushNotification } from '../../utils/pushNotificationService';
import { useDialog } from '../../contexts/DialogContext';

export const AdminBroadcastSection = () => {
    const { showConfirm, showAlert } = useDialog();
    const [searchParams] = useSearchParams();

    const [broadcasts, setBroadcasts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Target Audiens Configuration
    // 'all' | 'vip' | 'active_rent' | 'selected' | 'single'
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
        } else if (paramTarget === 'vip') {
            setTargetType('vip');
        } else if (paramTarget === 'active_rent') {
            setTargetType('active_rent');
        } else if (paramTarget === 'regular' || paramTarget === 'free_only') {
            setTargetType('regular');
        }
    }, [searchParams]);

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
            // Tampilkan notifikasi yang disiarkan oleh admin (global atau tipe broadcast/promo/warning)
            const adminBroadcasts = data.filter(n => 
                n.user_id === null || 
                n.type === 'broadcast' || 
                n.type === 'promo' || 
                n.type === 'warning'
            );
            setBroadcasts(adminBroadcasts);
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
        switch (targetType) {
            case 'vip':
                return 'Pesan broadcast ini akan dikirimkan ke lonceng notifikasi seluruh Santri VIP.';
            case 'active_rent':
                return 'Pesan broadcast ini akan dikirimkan ke lonceng notifikasi santri dengan status sewa aktif.';
            case 'regular':
                return 'Pesan ini akan dikirimkan khusus ke santri yang BELUM memiliki akses kitab berbayar/VIP (hanya akses kitab gratis). Sangat pas untuk promo atau diskon!';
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
                targetUserIds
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
        const isConfirmed = await showConfirm({
            title: 'Hapus Notifikasi?',
            message: `Hapus pesan "${item.title}"? Notifikasi ini tidak akan lagi tampil di akun santri.`,
            variant: 'danger',
            confirmText: 'Hapus'
        });
        if (!isConfirmed) return;

        try {
            await deleteNotification(item.id);
            setBroadcasts(prev => prev.filter(b => b.id !== item.id));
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
                            Kirim pesan instan langsung ke lonceng notifikasi santri. Anda dapat memilih target audiens spesifik (Global, Santri VIP, Santri Sewa Aktif, atau Santri Terpilih).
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
                            {targetType === 'regular' && <><Gift size={11} /> Hanya Kitab Gratis</>}
                            {targetType === 'selected' && <><UserCheck size={11} /> {targetUsers.length} Terpilih</>}
                            {targetType === 'single' && <><User size={11} /> 1 Santri</>}
                        </span>
                    </div>

                    <form onSubmit={handleCreateBroadcast} className="space-y-3.5">
                        {/* Pengaturan Target Audiens */}
                        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/80 space-y-2.5">
                            <label className="block text-xs font-bold text-foreground flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                    <Users size={13} className="text-purple-600 dark:text-purple-400" />
                                    <span>Target Audiens Penerima</span>
                                </span>
                                {(targetType === 'selected' || targetType === 'single') && (
                                    <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">
                                        Dialihkan dari Tab Santri
                                    </span>
                                )}
                            </label>

                            {/* Pilihan Target Radio Tabs */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setTargetType('all')}
                                    className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer ${
                                        targetType === 'all'
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                            : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                    }`}
                                >
                                    <Users size={13} className="shrink-0" />
                                    <span className="truncate">🌐 Semua Santri</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTargetType('vip')}
                                    className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer ${
                                        targetType === 'vip'
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                            : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                    }`}
                                >
                                    <Crown size={13} className="shrink-0" />
                                    <span className="truncate">👑 Santri VIP</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTargetType('active_rent')}
                                    className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer ${
                                        targetType === 'active_rent'
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                            : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                    }`}
                                >
                                    <BookOpen size={13} className="shrink-0" />
                                    <span className="truncate">📖 Sewa Aktif</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTargetType('regular')}
                                    className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer ${
                                        targetType === 'regular'
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                            : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                    }`}
                                >
                                    <Gift size={13} className="shrink-0" />
                                    <span className="truncate">🎁 Hanya Kitab Gratis</span>
                                </button>

                                {targetUsers.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setTargetType('selected')}
                                        className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer col-span-2 sm:col-span-3 ${
                                            targetType === 'selected'
                                                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                                : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                        }`}
                                    >
                                        <UserCheck size={13} className="shrink-0" />
                                        <span className="truncate">👥 Santri Terpilih ({targetUsers.length} orang)</span>
                                    </button>
                                )}

                                {singleTargetUser && (
                                    <button
                                        type="button"
                                        onClick={() => setTargetType('single')}
                                        className={`p-2 rounded-xl border text-left transition flex items-center gap-1.5 cursor-pointer col-span-2 sm:col-span-3 ${
                                            targetType === 'single'
                                                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                                : 'bg-background border-border text-foreground hover:border-purple-500/50'
                                        }`}
                                    >
                                        <User size={13} className="shrink-0" />
                                        <span className="truncate">👤 {singleTargetUser.name}</span>
                                    </button>
                                )}
                            </div>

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
                                            {singleTargetUser.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="truncate">
                                            <strong className="block text-foreground truncate">{singleTargetUser.name}</strong>
                                            <span className="text-[10px] text-muted-foreground block truncate">{singleTargetUser.email || singleTargetUser.id}</span>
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
                                placeholder="Contoh: /katalog atau /profil"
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
                    <div className="flex items-center justify-between border-b border-border/80 pb-3 mb-4">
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

                    <div className="flex-1 overflow-y-auto space-y-3 max-h-[500px] pr-1">
                        {loading && broadcasts.length === 0 ? (
                            <div className="py-12 text-center text-xs text-muted-foreground">
                                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
                                <span>Memuat riwayat broadcast...</span>
                            </div>
                        ) : broadcasts.length === 0 ? (
                            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl p-6">
                                <Megaphone className="w-8 h-8 opacity-30 mx-auto mb-2" />
                                <p className="font-semibold text-foreground">Belum Ada Notifikasi Disiarkan</p>
                                <p className="text-[11px] mt-0.5">Kirimkan pesan pengumuman pertama Anda menggunakan formulir di sebelah kiri.</p>
                            </div>
                        ) : (
                            broadcasts.map((b) => {
                                const badge = getTypeBadge(b.type);
                                const isExpired = b.expires_at && new Date(b.expires_at) < new Date();
                                const createdDate = new Date(b.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                                const expiresDate = b.expires_at 
                                    ? new Date(b.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                                    : 'Selamanya';

                                return (
                                    <div
                                        key={b.id}
                                        className={`p-4 rounded-2xl border transition relative group ${
                                            isExpired 
                                                ? 'bg-muted/30 border-border/60 opacity-60' 
                                                : 'bg-card border-border hover:border-purple-500/40 shadow-xs'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.classes}`}>
                                                    {badge.label}
                                                </span>

                                                {/* Target badge */}
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                                                    {b.user_id ? '👤 Santri Spesifik' : '🌐 Seluruh Santri'}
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
        </div>
    );
};

export default AdminBroadcastSection;
