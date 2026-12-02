import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    X, 
    User, 
    BookOpen, 
    Crown, 
    History, 
    Clock, 
    CheckCircle2, 
    XCircle, 
    ShieldAlert, 
    Mail, 
    MessageSquare, 
    ExternalLink, 
    Copy, 
    Check, 
    Plus, 
    RotateCcw, 
    AlertTriangle,
    Calendar,
    Sparkles,
    KeyRound,
    Phone,
    Edit2,
    Save,
    Loader2,
    Megaphone
} from 'lucide-react';
import { VIPBadge, StatusBadge } from './StatusBadge';
import UserAvatarWithCrown from '../profile/UserAvatarWithCrown';
import { getAccessMeta, formatBookTitleLatin, formatDateTimeIndo, calculateNewEndsAt } from '../../utils/accessMeta';
import { 
    grantVipAccess, 
    revokeVipAccess, 
    extendBookAccess, 
    revokeBookAccess, 
    reactivateBookAccess,
    fetchAuditLogs,
    updateUserPhone
} from '../../utils/adminService';
import ExtendAccessModal from './ExtendAccessModal';
import RevokeAccessModal from './RevokeAccessModal';
import ConfirmDialog from './ConfirmDialog';
import GrantAccessModal from './GrantAccessModal';
import { openWhatsApp, openGmailWeb, formatWhatsAppNumber } from '../../utils/whatsappTemplates';
import { useDialog } from '../../contexts/DialogContext';

/**
 * UserDrawer Component
 * Panel samping interaktif untuk pengelolaan sentral satu santri:
 * - Tab 1: Ringkasan Profil
 * - Tab 2: Akses Kitab Mandiri
 * - Tab 3: Langganan Perpustakaan (VIP)
 * - Tab 4: Riwayat Audit Log Santri
 */
const UserDrawer = ({
    isOpen,
    onClose,
    user,
    onUserUpdated
}) => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'books' | 'vip' | 'logs'
    const [copiedId, setCopiedId] = useState(false);
    const [loading, setLoading] = useState(false);

    // State Edit Nomor WhatsApp
    const [isEditingPhone, setIsEditingPhone] = useState(false);
    const [phoneInput, setPhoneInput] = useState('');
    const [savingPhone, setSavingPhone] = useState(false);
    const [phoneSavedFeedback, setPhoneSavedFeedback] = useState(false);

    // Sinkronisasi nomor telepon saat data santri berganti
    useEffect(() => {
        if (user) {
            setPhoneInput(user.phone_number || user.phone || '');
            setIsEditingPhone(false);
            setPhoneSavedFeedback(false);
        }
    }, [user?.id, user?.phone_number, user?.phone]);

    const { showAlert, showConfirm } = useDialog();

    const handleSavePhone = async () => {
        if (!user?.id) return;
        setSavingPhone(true);
        try {
            const formattedPhone = formatWhatsAppNumber(phoneInput);
            const res = await updateUserPhone(user.id, formattedPhone);
            if (res.success) {
                user.phone_number = formattedPhone;
                user.phone = formattedPhone;
                setPhoneInput(formattedPhone);
                setIsEditingPhone(false);
                setPhoneSavedFeedback(true);
                setTimeout(() => setPhoneSavedFeedback(false), 3000);
                if (onUserUpdated) onUserUpdated();
            } else {
                showAlert({
                    title: 'Gagal Menyimpan',
                    message: 'Gagal menyimpan nomor WhatsApp: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setSavingPhone(false);
        }
    };

    const handleGoToDispatcher = (channel) => {
        onClose?.();
        const params = new URLSearchParams();
        params.set('channel', channel); // 'wa' | 'email' | 'broadcast'
        
        const currentPhone = user?.phone_number || user?.phone || '';
        if (currentPhone) params.set('phone', currentPhone);
        if (user?.email) params.set('email', user.email);
        
        const name = user?.full_name || user?.display_name || user?.email || 'Santri';
        if (name) params.set('name', name);
        if (user?.id) params.set('userId', user.id);

        if (channel === 'broadcast') {
            params.set('target', 'single');
        }

        const firstBook = (user?.ownedBooks && user.ownedBooks[0]) || (user?.rentedBooks && user.rentedBooks[0]);
        if (firstBook?.book_slug) {
            params.set('book', firstBook.book_slug);
        }

        navigate(`/admin/notifications?${params.toString()}`);
    };

    // Sub-modals for actions within drawer
    const [selectedForExtend, setSelectedForExtend] = useState(null);
    const [selectedForRevoke, setSelectedForRevoke] = useState(null);
    const [selectedForReactivate, setSelectedForReactivate] = useState(null);
    const [isGrantBookOpen, setIsGrantBookOpen] = useState(false);

    // VIP Form State
    const [vipDays, setVipDays] = useState(30);
    const [isPermanentVip, setIsPermanentVip] = useState(false);
    const [vipNotes, setVipNotes] = useState('');
    const [confirmRevokeVip, setConfirmRevokeVip] = useState(false);

    // Audit logs state
    const [userLogs, setUserLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);

    useEffect(() => {
        if (isOpen && user) {
            setActiveTab('summary');
            setVipDays(30);
            setIsPermanentVip(false);
            setVipNotes('');
            loadUserLogs();
        }
    }, [isOpen, user?.id]);

    const loadUserLogs = async () => {
        if (!user?.id) return;
        setLogsLoading(true);
        try {
            const allLogs = await fetchAuditLogs({ limit: 100 });
            // Filter logs related to this user
            const filtered = (allLogs || []).filter(l => 
                l.target_id === user.id || 
                (l.details && (JSON.stringify(l.details).includes(user.id) || JSON.stringify(l.details).includes(user.email)))
            );
            setUserLogs(filtered);
        } catch (err) {
            console.error('Error loading user logs:', err);
        } finally {
            setLogsLoading(false);
        }
    };

    const handleCopyId = () => {
        if (!user?.id) return;
        navigator.clipboard.writeText(user.id);
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
    };

    // VIP Action Handlers
    const handleSaveVip = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await grantVipAccess({
                userId: user.id,
                durationDays: vipDays,
                isPermanent: isPermanentVip,
                notes: vipNotes || (isPermanentVip ? 'Aktivasi VIP Permanen' : `Aktivasi VIP ${vipDays} Hari`)
            });
            if (res.success) {
                if (onUserUpdated) onUserUpdated();
                showAlert({
                    title: 'Status VIP Diperbarui',
                    message: `Status VIP santri berhasil diperbarui (${isPermanentVip ? 'Permanen' : `${vipDays} Hari`}).`,
                    variant: 'success'
                });
            } else {
                showAlert({
                    title: 'Gagal Memperbarui VIP',
                    message: 'Terjadi kesalahan: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRevokeVip = async () => {
        setLoading(true);
        try {
            const res = await revokeVipAccess({
                userId: user.id,
                reason: 'Dicabut melalui panel santri'
            });
            if (res.success) {
                setConfirmRevokeVip(false);
                if (onUserUpdated) onUserUpdated();
                showAlert({
                    title: 'VIP Berhasil Dicabut',
                    message: 'Status VIP santri telah dinonaktifkan.',
                    variant: 'info'
                });
            } else {
                showAlert({
                    title: 'Gagal Mencabut VIP',
                    message: 'Terjadi kesalahan: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    // Book Entitlement Action Handlers
    const handleExtendBook = async ({ days, reason, entitlementId }) => {
        setLoading(true);
        try {
            const res = await extendBookAccess({ entitlementId, addDays: days, reason });
            if (res.success) {
                setSelectedForExtend(null);
                if (onUserUpdated) onUserUpdated();
                showAlert({
                    title: 'Perpanjangan Berhasil',
                    message: `Masa sewa kitab berhasil diperpanjang (+${days} hari).`,
                    variant: 'success'
                });
            } else {
                showAlert({
                    title: 'Gagal Memperpanjang',
                    message: 'Terjadi kesalahan: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRevokeBook = async ({ reason, entitlementId }) => {
        setLoading(true);
        try {
            const res = await revokeBookAccess({ entitlementId, reason });
            if (res.success) {
                setSelectedForRevoke(null);
                if (onUserUpdated) onUserUpdated();
                showAlert({
                    title: 'Akses Dicabut',
                    message: 'Hak akses kitab santri telah berhasil dicabut.',
                    variant: 'info'
                });
            } else {
                showAlert({
                    title: 'Gagal Mencabut Akses',
                    message: 'Terjadi kesalahan: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleReactivateBook = async () => {
        if (!selectedForReactivate) return;
        setLoading(true);
        try {
            const res = await reactivateBookAccess({
                entitlementId: selectedForReactivate.id,
                reason: 'Diaktifkan kembali oleh admin via Drawer Santri'
            });
            if (res.success) {
                setSelectedForReactivate(null);
                if (onUserUpdated) onUserUpdated();
                showAlert({
                    title: 'Akses Diaktifkan Kembali',
                    message: 'Hak akses kitab santri telah berhasil diaktifkan kembali.',
                    variant: 'success'
                });
            } else {
                showAlert({
                    title: 'Gagal Mengaktifkan Kembali',
                    message: 'Terjadi kesalahan: ' + res.error,
                    variant: 'danger'
                });
            }
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen || !user) return null;

    const displayName = user.full_name || user.display_name || user.email || 'Santri';
    const userEntitlements = user.entitlements || [];
    const activeBooksCount = (user.ownedBooks || []).length;
    const activeRentalsCount = (user.rentedBooks || []).length;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-background/80 backdrop-blur-xs transition-opacity" 
                onClick={onClose}
            />

            <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                <div className="w-screen max-w-xl md:max-w-2xl bg-card border-l border-border shadow-2xl flex flex-col justify-between">
                    {/* Header */}
                    <div className="p-6 border-b border-border/80 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <UserAvatarWithCrown
                                    avatarUrl={user.avatar_url}
                                    displayName={displayName}
                                    isPro={user.is_pro}
                                    proExpiresAt={user.pro_expires_at}
                                    size="md"
                                />
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-base font-black text-foreground">{displayName}</h2>
                                        <VIPBadge isPro={user.is_pro} proExpiresAt={user.pro_expires_at} />
                                    </div>
                                    <p className="text-xs text-muted-foreground font-mono">{user.email}</p>
                                </div>
                            </div>

                            <button
                                onClick={onClose}
                                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Navigation Tabs */}
                        <div className="flex items-center gap-1 p-1 rounded-2xl bg-muted/50 border border-border/60 text-xs font-bold">
                            <button
                                onClick={() => setActiveTab('summary')}
                                className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                    activeTab === 'summary'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <User size={14} />
                                <span>Ringkasan</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('books')}
                                className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                    activeTab === 'books'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <BookOpen size={14} />
                                <span>Akses Kitab ({userEntitlements.length})</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('vip')}
                                className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                    activeTab === 'vip'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Crown size={14} />
                                <span>VIP ({user.is_pro ? 'Aktif' : 'Nonaktif'})</span>
                            </button>

                            <button
                                onClick={() => setActiveTab('logs')}
                                className={`flex-1 py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                    activeTab === 'logs'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <History size={14} />
                                <span>Log ({userLogs.length})</span>
                            </button>
                        </div>
                    </div>

                    {/* Body Content */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* TAB 1: RINGKASAN */}
                        {activeTab === 'summary' && (
                            <div className="space-y-5 animate-in fade-in duration-150">
                                {/* Profil Identity Card */}
                                <div className="p-4 rounded-3xl bg-muted/30 border border-border/80 space-y-3">
                                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                                        Identitas Pengguna
                                    </h4>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        <div className="space-y-0.5">
                                            <span className="text-[10px] text-muted-foreground block">User ID:</span>
                                            <div className="flex items-center gap-1.5 font-mono text-foreground font-semibold">
                                                <span className="truncate max-w-[140px]">{user.id}</span>
                                                <button
                                                    onClick={handleCopyId}
                                                    className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition"
                                                    title="Salin User ID"
                                                >
                                                    {copiedId ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-0.5">
                                            <span className="text-[10px] text-muted-foreground block">Tanggal Terdaftar:</span>
                                            <span className="text-foreground font-semibold">
                                                {formatDateTimeIndo(user.created_at, 'Tidak Diketahui')}
                                            </span>
                                        </div>

                                        <div className="space-y-0.5">
                                            <span className="text-[10px] text-muted-foreground block">Role Akun:</span>
                                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                                {user.role || 'Santri (User)'}
                                            </span>
                                        </div>

                                        <div className="space-y-1.5 col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-background/60 border border-border/80">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                                                    <Phone size={11} className="text-primary" />
                                                    <span>Nomor WhatsApp</span>
                                                </span>
                                                {!isEditingPhone ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setPhoneInput(user.phone_number || user.phone || '');
                                                            setIsEditingPhone(true);
                                                        }}
                                                        className="text-[10px] text-primary hover:underline font-bold flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <Edit2 size={10} />
                                                        <span>Edit</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsEditingPhone(false)}
                                                        className="text-[10px] text-muted-foreground hover:text-foreground font-semibold cursor-pointer"
                                                    >
                                                        Batal
                                                    </button>
                                                )}
                                            </div>

                                            {!isEditingPhone ? (
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs font-bold text-foreground font-mono">
                                                            {user.phone_number || user.phone || <span className="text-muted-foreground font-sans font-normal italic">Belum diisi</span>}
                                                        </span>
                                                        {(user.phone_number || user.phone) && (
                                                            <a
                                                                href={`https://wa.me/${formatWhatsAppNumber(user.phone_number || user.phone)}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20 inline-flex items-center gap-1 transition"
                                                                title="Buka Chat WhatsApp"
                                                            >
                                                                <span>WA</span>
                                                                <ExternalLink size={9} />
                                                            </a>
                                                        )}
                                                    </div>
                                                    {phoneSavedFeedback && (
                                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                                                            <CheckCircle2 size={11} /> Tersimpan (62xxxx)
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="space-y-1 pt-0.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="text"
                                                            value={phoneInput}
                                                            onChange={(e) => setPhoneInput(e.target.value)}
                                                            placeholder="Contoh: 6281234567890 atau 081234567890"
                                                            className="w-full px-2.5 py-1 bg-background border border-primary/50 rounded-lg text-xs font-mono font-bold text-foreground focus:outline-hidden focus:border-primary"
                                                            autoFocus
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={handleSavePhone}
                                                            disabled={savingPhone}
                                                            className="px-2.5 py-1 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-2xs transition flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                                                        >
                                                            {savingPhone ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                                                            <span>Simpan</span>
                                                        </button>
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Otomatis dikonversi ke format standar <strong>62xxxx</strong> tanpa spasi.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Ringkasan Status Hak Akses */}
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="p-3.5 rounded-2xl bg-card border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold text-muted-foreground block">Kitab Dimiliki</span>
                                        <strong className="text-lg font-black text-emerald-600">{activeBooksCount}</strong>
                                        <span className="text-[9px] text-muted-foreground block">Akses Permanen</span>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-card border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold text-muted-foreground block">Sewa Aktif</span>
                                        <strong className="text-lg font-black text-amber-600">{activeRentalsCount}</strong>
                                        <span className="text-[9px] text-muted-foreground block">Masa Waktu</span>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-card border border-border text-center space-y-1">
                                        <span className="text-[10px] font-bold text-muted-foreground block">Perpustakaan VIP</span>
                                        <strong className="text-xs font-black text-indigo-600 block truncate mt-1">
                                            {user.is_pro ? (user.pro_expires_at ? 'Berwaktu' : 'Permanen') : 'Nonaktif'}
                                        </strong>
                                        <span className="text-[9px] text-muted-foreground block">Semua Naskah</span>
                                    </div>
                                </div>

                                {/* Hubungi Santri Quick Actions */}
                                <div className="p-4 rounded-3xl bg-card border border-border space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-black text-foreground">Kirim Pesan & Notifikasi</h4>
                                        <span className="text-[10px] text-muted-foreground">Pilih template di Dispatcher</span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleGoToDispatcher('wa')}
                                            className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            title="Buka Tab Notifikasi dengan template WhatsApp untuk santri ini"
                                        >
                                            <MessageSquare size={14} />
                                            <span>WhatsApp</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleGoToDispatcher('email')}
                                            className="py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs border border-border transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            title="Buka Tab Notifikasi dengan template Email untuk santri ini"
                                        >
                                            <Mail size={14} />
                                            <span>Email Santri</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleGoToDispatcher('broadcast')}
                                            className="py-2.5 rounded-xl bg-purple-600/10 hover:bg-purple-600/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                                            title="Kirim Notifikasi In-App Langsung ke Santri Ini"
                                        >
                                            <Megaphone size={14} />
                                            <span>Notif In-App</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: AKSES KITAB */}
                        {activeTab === 'books' && (
                            <div className="space-y-4 animate-in fade-in duration-150">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-black text-foreground">Daftar Hak Akses Kitab</h3>
                                        <p className="text-[11px] text-muted-foreground">Seluruh naskah kitab yang terdaftar atas akun ini.</p>
                                    </div>
                                    <button
                                        onClick={() => setIsGrantBookOpen(true)}
                                        className="px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                                    >
                                        <Plus size={14} />
                                        <span>Beri Kitab</span>
                                    </button>
                                </div>

                                {userEntitlements.length === 0 ? (
                                    <div className="p-8 text-center bg-muted/20 border border-dashed border-border rounded-3xl space-y-2">
                                        <BookOpen size={28} className="text-muted-foreground/50 mx-auto" />
                                        <p className="text-xs font-bold text-foreground">Belum Memiliki Hak Akses Kitab</p>
                                        <p className="text-[11px] text-muted-foreground">Klik tombol "Beri Kitab" di atas untuk menambahkan hak akses.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {userEntitlements.map(ent => {
                                            const meta = getAccessMeta(ent);
                                            const isRevoked = meta.statusKey === 'revoked';

                                            return (
                                                <div key={ent.id} className="p-3.5 rounded-2xl bg-card border border-border shadow-xs space-y-2">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="space-y-0.5">
                                                            <strong className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                                <BookOpen size={13} className="text-primary" />
                                                                <span>{meta.bookTitleLatin}</span>
                                                            </strong>
                                                            <span className="text-[10px] text-muted-foreground font-mono block">
                                                                {ent.book_slug}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-center gap-1">
                                                            <StatusBadge item={ent} variant="type" />
                                                            <StatusBadge item={ent} variant="status" />
                                                        </div>
                                                    </div>

                                                    <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-1 border-t border-border/40">
                                                        <span>
                                                            {meta.hasEnd ? `Berakhir: ${meta.formattedEndsAt}` : 'Akses Kitab Permanen'}
                                                        </span>

                                                        <div className="flex items-center gap-1">
                                                            {isRevoked ? (
                                                                <button
                                                                    onClick={() => setSelectedForReactivate(ent)}
                                                                    className="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 font-bold text-[10px] border border-emerald-500/20 hover:bg-emerald-500/20 transition cursor-pointer"
                                                                >
                                                                    Aktifkan Kembali
                                                                </button>
                                                            ) : (
                                                                <>
                                                                    {meta.hasEnd && (
                                                                        <button
                                                                            onClick={() => setSelectedForExtend(ent)}
                                                                            className="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold text-[10px] border border-amber-500/20 hover:bg-amber-500/20 transition cursor-pointer"
                                                                        >
                                                                            Perpanjang
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        onClick={() => setSelectedForRevoke(ent)}
                                                                        className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 font-bold text-[10px] border border-rose-500/20 hover:bg-rose-500/20 transition cursor-pointer"
                                                                    >
                                                                        Cabut
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 3: LANGGANAN VIP */}
                        {activeTab === 'vip' && (
                            <div className="space-y-5 animate-in fade-in duration-150">
                                {/* Current VIP Status Box */}
                                <div className="p-4 rounded-3xl bg-card border border-border space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600">
                                                <Crown size={20} />
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-black text-foreground">Status VIP Perpustakaan</h4>
                                                <span className="text-[11px] text-muted-foreground">Akses bebas ke seluruh kitab</span>
                                            </div>
                                        </div>
                                        <VIPBadge isPro={user.is_pro} proExpiresAt={user.pro_expires_at} />
                                    </div>

                                    <div className="text-xs text-muted-foreground p-3 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
                                        {user.is_pro ? (
                                            <>
                                                <span className="font-bold text-foreground block">
                                                    {user.pro_expires_at 
                                                        ? `Berlaku hingga ${formatDateTimeIndo(user.pro_expires_at)}` 
                                                        : 'Status VIP Permanen (Aktif Selamanya)'}
                                                </span>
                                                <p className="text-[10px]">Santri dapat membuka dan membaca seluruh matan, syarah, dan terjemahan tanpa batasan.</p>
                                            </>
                                        ) : (
                                            <p className="text-[11px]">Saat ini akun ini berstatus reguler dan hanya dapat mengakses kitab yang dibeli/disewa mandiri.</p>
                                        )}
                                    </div>

                                    {user.is_pro && (
                                        <button
                                            type="button"
                                            onClick={() => setConfirmRevokeVip(true)}
                                            className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 font-bold text-xs border border-rose-500/20 transition cursor-pointer flex items-center gap-1.5"
                                        >
                                            <ShieldAlert size={13} />
                                            <span>Cabut Langganan VIP</span>
                                        </button>
                                    )}
                                </div>

                                {/* VIP Activation / Extension Form */}
                                <form onSubmit={handleSaveVip} className="p-4 rounded-3xl bg-card border border-border space-y-4">
                                    <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                                        <Sparkles size={14} className="text-amber-500" />
                                        <span>{user.is_pro ? 'Perbarui / Perpanjang Masa VIP' : 'Aktifkan Status VIP Santri'}</span>
                                    </h4>

                                    {/* Mode Permanen vs Berwaktu */}
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsPermanentVip(false)}
                                            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                                                !isPermanentVip
                                                    ? 'bg-amber-500/10 border-amber-500/40 text-foreground font-bold'
                                                    : 'bg-muted/30 border-border text-muted-foreground'
                                            }`}
                                        >
                                            <span className="text-xs font-bold block flex items-center gap-1">
                                                <Clock size={12} /> VIP Berwaktu
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">Masa sewa bulanan/tahunan</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setIsPermanentVip(true)}
                                            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                                                isPermanentVip
                                                    ? 'bg-indigo-500/10 border-indigo-500/40 text-foreground font-bold'
                                                    : 'bg-muted/30 border-border text-muted-foreground'
                                            }`}
                                        >
                                            <span className="text-xs font-bold block flex items-center gap-1">
                                                <Crown size={12} /> VIP Permanen
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">Akses seumur hidup</span>
                                        </button>
                                    </div>

                                    {!isPermanentVip && (
                                        <div className="space-y-3">
                                            {/* Quick Duration Buttons */}
                                            <div className="space-y-1.5">
                                                <label className="text-xs font-bold text-foreground block">Pilih Durasi Hari</label>
                                                <div className="grid grid-cols-4 gap-2">
                                                    {[30, 90, 180, 365].map(d => (
                                                        <button
                                                            key={d}
                                                            type="button"
                                                            onClick={() => setVipDays(d)}
                                                            className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                                                vipDays === d
                                                                    ? 'bg-amber-600 text-white border-amber-600'
                                                                    : 'bg-background hover:bg-muted border-border text-foreground'
                                                            }`}
                                                        >
                                                            {d === 365 ? '1 Tahun' : `+${d} Hari`}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Live Preview VIP Expiry */}
                                            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-950 dark:text-amber-200">
                                                <span className="text-[10px] text-amber-700 dark:text-amber-400 block font-bold">
                                                    Perkiraan Masa Aktif Baru:
                                                </span>
                                                <strong className="text-amber-900 dark:text-amber-200">
                                                    {formatDateTimeIndo(calculateNewEndsAt(user.pro_expires_at, vipDays))}
                                                </strong>
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <label className="text-xs font-bold text-muted-foreground block mb-1">Catatan / Alasan</label>
                                        <input
                                            type="text"
                                            value={vipNotes}
                                            onChange={(e) => setVipNotes(e.target.value)}
                                            placeholder="Contoh: Paket santri berprestasi / Berlangganan via admin"
                                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-lg shadow-primary/20 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                        <span>Simpan Perubahan VIP</span>
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* TAB 4: RIWAYAT LOG */}
                        {activeTab === 'logs' && (
                            <div className="space-y-4 animate-in fade-in duration-150">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-sm font-black text-foreground">Log Audit Santri</h3>
                                        <p className="text-[11px] text-muted-foreground">Catatan aktivitas dan tindakan admin atas akun ini.</p>
                                    </div>
                                    <button
                                        onClick={loadUserLogs}
                                        disabled={logsLoading}
                                        className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground transition"
                                        title="Segarkan Log"
                                    >
                                        <RotateCcw size={13} className={logsLoading ? 'animate-spin' : ''} />
                                    </button>
                                </div>

                                {logsLoading ? (
                                    <p className="text-xs text-muted-foreground text-center py-6">Memuat log aktivitas...</p>
                                ) : userLogs.length === 0 ? (
                                    <div className="p-8 text-center bg-muted/20 border border-dashed border-border rounded-3xl space-y-2">
                                        <History size={28} className="text-muted-foreground/50 mx-auto" />
                                        <p className="text-xs font-bold text-foreground">Belum Ada Riwayat Log Khusus</p>
                                        <p className="text-[11px] text-muted-foreground">Semua tindakan admin atas akun ini akan otomatis tercatat di sini.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {userLogs.map(log => (
                                            <div key={log.id} className="p-3 rounded-2xl bg-card border border-border/80 text-xs space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-foreground capitalize">
                                                        {log.action?.replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground font-mono">
                                                        {formatDateTimeIndo(log.created_at)}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    Oleh: <strong>{log.admin_email || 'Admin'}</strong>
                                                </p>
                                                {log.details && (
                                                    <div className="p-2 rounded-xl bg-muted/40 font-mono text-[10px] text-muted-foreground overflow-x-auto">
                                                        {JSON.stringify(log.details)}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Sub Modals */}
            <ExtendAccessModal
                isOpen={Boolean(selectedForExtend)}
                onClose={() => setSelectedForExtend(null)}
                onExtend={handleExtendBook}
                entitlement={selectedForExtend}
                loading={loading}
            />

            <RevokeAccessModal
                isOpen={Boolean(selectedForRevoke)}
                onClose={() => setSelectedForRevoke(null)}
                onRevoke={handleRevokeBook}
                entitlement={selectedForRevoke}
                loading={loading}
            />

            <ConfirmDialog
                isOpen={Boolean(selectedForReactivate)}
                onClose={() => setSelectedForReactivate(null)}
                onConfirm={handleReactivateBook}
                title="Aktifkan Kembali Hak Akses?"
                message={`Aktifkan kembali hak akses kitab ${formatBookTitleLatin(selectedForReactivate?.book_slug)} untuk ${displayName}?`}
                confirmText="Ya, Aktifkan"
                variant="success"
                loading={loading}
            />

            <ConfirmDialog
                isOpen={confirmRevokeVip}
                onClose={() => setConfirmRevokeVip(false)}
                onConfirm={handleRevokeVip}
                title="Cabut Langganan VIP Perpustakaan?"
                message={`Apakah Anda yakin ingin mencabut seluruh hak akses VIP untuk ${displayName}? Santri tidak akan bisa lagi mengakses seluruh naskah perpustakaan.`}
                confirmText="Ya, Cabut VIP"
                variant="danger"
                loading={loading}
            />

            <GrantAccessModal
                isOpen={isGrantBookOpen}
                onClose={() => setIsGrantBookOpen(false)}
                initialUser={user}
                initialMode="book"
                onSuccess={() => {
                    setIsGrantBookOpen(false);
                    if (onUserUpdated) onUserUpdated();
                }}
            />
        </div>
    );
};

export default UserDrawer;
