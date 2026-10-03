import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
    MessageSquare, 
    Mail,
    Send, 
    Clock, 
    CheckCircle2, 
    Users, 
    BookOpen, 
    Copy, 
    ExternalLink,
    RefreshCw,
    AlertTriangle,
    BellRing,
    Smartphone,
    Globe,
    Info,
    Flame,
    Hourglass,
    Megaphone
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { fetchEntitlements } from '../../utils/adminService';
import AdminBroadcastSection from '../../components/admin/AdminBroadcastSection';
import { 
    formatDateTimeIndo,
    generateActivationMessage, 
    generateExpiryReminderMessage, 
    generateH1ReminderMessage,
    generateExtensionSuccessMessage,
    generateEmailPayload,
    openWhatsApp,
    openEmailClient,
    openGmailWeb
} from '../../utils/whatsappTemplates';

// Helper konversi Slug Kitab menjadi Judul Kitab Latin yang Rapi
export const formatBookTitleLatin = (slug) => {
    if (!slug) return 'Kitab Kuning';
    const s = String(slug).toLowerCase().trim();
    if (s === 'all' || s === 'vip' || s === 'semua') return 'Seluruh Kitab (Akses VIP)';
    if (s === 'matan-taqrib' || s === 'taqrib') return 'Matan Taqrib';
    if (s === 'safinatun-najah' || s === 'safinah') return 'Safinatun Najah';
    if (s === 'fathul-qorib' || s === 'fathul-qarib') return 'Fathul Qorib';
    if (s === 'jurumiyah' || s === 'al-jurumiyah') return 'Matan Al-Ajurrumiyyah';
    if (s === 'imrithi' || s === 'al-imrithi') return 'Nazham Al-Imrithi';
    if (s === 'alfiyah' || s === 'alfiyah-ibnu-malik') return 'Alfiyah Ibnu Malik';
    if (s === 'bulughul-maram') return 'Bulughul Maram';
    if (s === 'riyadhus-shalihin') return 'Riyadhus Shalihin';
    if (s === 'arbain-nawawi') return "Hadits Arba'in An-Nawawiyyah";
    if (s === 'aqidatul-awam') return 'Aqidatul Awam';
    if (s === 'bidayatul-hidayah') return 'Bidayatul Hidayah';
    if (s === "ta'lim-muta'allim" || s === 'talim-mutallim') return "Ta'limul Muta'allim";

    return slug
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
};

class BroadcastErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, errorInfo) {
        console.error("Broadcast section error:", error, errorInfo);
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="p-6 rounded-3xl bg-rose-500/10 border border-rose-500/25 text-center space-y-3 animate-in fade-in duration-200">
                    <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
                    <h3 className="text-sm font-bold text-foreground">Terjadi Kendala Memuat Broadcast In-App</h3>
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-mono max-w-lg mx-auto bg-background/80 p-2.5 rounded-xl border border-rose-500/20 break-words">
                        {this.state.error?.message || 'Error tidak diketahui'}
                    </p>
                    <button
                        type="button"
                        onClick={() => this.setState({ hasError: false, error: null })}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                        Coba Muat Ulang
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}

const AdminNotificationsPage = () => {
    const [entitlements, setEntitlements] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter Banner Cepat: 'expiring' (Segera Habis) | 'active_rent' (Sewa Aktif) | 'all' (Semua)
    const [quickTab, setQuickTab] = useState('expiring');

    // Saluran Pengiriman: 'wa' (WhatsApp) | 'email' (Email)
    const [channel, setChannel] = useState('wa');

    // Template types: 'h1_reminder' | 'reminder' | 'activation' | 'extension'
    const [templateType, setTemplateType] = useState('h1_reminder');
    const [phone, setPhone] = useState('');
    const [selectedEnt, setSelectedEnt] = useState(null);

    // Form inputs
    const [customName, setCustomName] = useState('');
    const [customEmail, setCustomEmail] = useState('');
    const [customBook, setCustomBook] = useState('Matan Taqrib');
    const [customDays, setCustomDays] = useState(1);
    const [customEndsAt, setCustomEndsAt] = useState('');
    const [searchParams] = useSearchParams();

    // Sinkronisasi otomatis saat dialihkan dari Drawer Santri / Halaman Lain
    useEffect(() => {
        const paramChannel = searchParams.get('channel');
        const paramPhone = searchParams.get('phone');
        const paramEmail = searchParams.get('email');
        const paramName = searchParams.get('name');
        const paramBook = searchParams.get('book');
        const paramTemplate = searchParams.get('template');

        if (paramChannel === 'email' || paramChannel === 'wa' || paramChannel === 'broadcast') {
            setChannel(paramChannel);
        }
        if (paramPhone) {
            setPhone(paramPhone);
        }
        if (paramEmail) {
            setCustomEmail(paramEmail);
        }
        if (paramName) {
            setCustomName(paramName);
        }
        if (paramBook) {
            setCustomBook(formatBookTitleLatin(paramBook));
        }
        if (paramTemplate) {
            setTemplateType(paramTemplate);
        }
    }, [searchParams]);

    const formatSafeDate = (dateStr, fallback = 'Besok') => {
        return formatDateTimeIndo(dateStr, fallback);
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const ents = await fetchEntitlements({ statusFilter: 'all' });
            
            const profileMap = new Map();
            try {
                const { data: profRes } = await supabase
                    .from('profiles')
                    .select('id, email, full_name');
                (profRes || []).forEach(p => {
                    const name = p.full_name;
                    if (p.id && name) profileMap.set(p.id, name);
                    if (p.email && name) profileMap.set(p.email.toLowerCase(), name);
                });
            } catch (pErr) {
                console.warn('Could not fetch extra profiles metadata:', pErr);
            }

            const now = new Date();
            const enriched = (ents || []).map(e => {
                let remaining_days = e.remaining_days;
                if (remaining_days == null && e.ends_at) {
                    const diffMs = new Date(e.ends_at) - now;
                    remaining_days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                }
                const name = e.user_name || e.full_name || (e.user_id && profileMap.get(e.user_id)) || (e.user_email && profileMap.get(e.user_email?.toLowerCase())) || '';

                return {
                    ...e,
                    remaining_days,
                    user_full_name: name,
                    book_title_latin: formatBookTitleLatin(e.book_slug)
                };
            });

            setEntitlements(enriched);
        } catch (err) {
            console.error('Error loading entitlements in notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // List santri berdasarkan kategori
    const expiringSoonList = entitlements.filter(e => 
        !e.is_revoked && 
        e.remaining_days != null && 
        e.remaining_days <= 7 && 
        e.remaining_days >= 0
    );

    const activeRentList = entitlements.filter(e => 
        !e.is_revoked && 
        e.access_type === 'rent' && 
        (e.remaining_days == null || e.remaining_days >= 0)
    );

    const h1List = entitlements.filter(e => 
        !e.is_revoked && 
        e.remaining_days != null && 
        e.remaining_days <= 1 && 
        e.remaining_days >= 0
    );

    const displayedQuickList = quickTab === 'expiring' 
        ? expiringSoonList 
        : quickTab === 'active_rent' 
            ? activeRentList 
            : entitlements;

    const handleSelectSantri = (ent) => {
        setSelectedEnt(ent);
        setCustomEmail(ent.user_email || '');
        
        // Gunakan nama lengkap asli, jangan memotong email
        const fullName = ent.user_full_name || ent.user_name || ent.full_name || ent.display_name || '';
        setCustomName(fullName);

        // Gunakan Judul Kitab Latin yang rapi
        setCustomBook(ent.book_title_latin || formatBookTitleLatin(ent.book_slug));
        
        setCustomDays(ent.remaining_days || 1);
        setCustomEndsAt(ent.ends_at || '');

        // Otomatis pilih template H-1 jika sisa hari <= 1, jika tidak pilih H-7
        if ((ent.remaining_days || 0) <= 1 && ent.ends_at) {
            setTemplateType('h1_reminder');
        } else if (ent.ends_at) {
            setTemplateType('reminder');
        } else {
            setTemplateType('activation');
        }
    };

    const getPayload = () => ({
        userName: customName.trim(),
        userEmail: customEmail || 'santri@example.com',
        bookTitle: customBook,
        remainingDays: customDays,
        endsAt: customEndsAt || new Date(Date.now() + customDays * 86400000).toISOString(),
        accessType: 'rent',
        addedDays: customDays,
        newEndsAt: new Date(Date.now() + customDays * 86400000).toISOString()
    });

    // Preview Teks untuk WhatsApp
    const getWaPreviewText = () => {
        const payload = getPayload();
        let encoded = '';
        if (templateType === 'h1_reminder') {
            encoded = generateH1ReminderMessage(payload);
        } else if (templateType === 'reminder') {
            encoded = generateExpiryReminderMessage(payload);
        } else if (templateType === 'activation') {
            encoded = generateActivationMessage(payload);
        } else if (templateType === 'extension') {
            encoded = generateExtensionSuccessMessage(payload);
        }
        return decodeURIComponent(encoded);
    };

    // Preview Payload untuk Email
    const getEmailData = () => {
        return generateEmailPayload(templateType, getPayload());
    };

    const handleSendWA = () => {
        const payload = getPayload();
        let encoded = '';
        if (templateType === 'h1_reminder') {
            encoded = generateH1ReminderMessage(payload);
        } else if (templateType === 'reminder') {
            encoded = generateExpiryReminderMessage(payload);
        } else if (templateType === 'activation') {
            encoded = generateActivationMessage(payload);
        } else if (templateType === 'extension') {
            encoded = generateExtensionSuccessMessage(payload);
        }
        openWhatsApp(phone, encoded);
    };

    const handleSendEmailApp = () => {
        const { subject, body } = getEmailData();
        openEmailClient(customEmail, subject, body);
    };

    const handleSendGmailWeb = () => {
        const { subject, body } = getEmailData();
        openGmailWeb(customEmail, subject, body);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <BellRing className="w-6 h-6 text-primary" />
                        <span>Dispatcher Notifikasi Santri</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Kirim pesan otomatis aktivasi, pengingat H-1 (mendesak), pengingat H-7, dan perpanjangan via <strong>WhatsApp</strong> atau <strong>Email</strong>
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Switcher Saluran (Channel WA vs Email vs Broadcast In-App) */}
                    <div className="flex items-center p-1 bg-card border border-border rounded-xl shadow-xs">
                        <button
                            onClick={() => setChannel('wa')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                channel === 'wa'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <MessageSquare size={13} />
                            <span>WhatsApp</span>
                        </button>
                        <button
                            onClick={() => setChannel('email')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                channel === 'email'
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Mail size={13} />
                            <span>Email Santri</span>
                        </button>
                        <button
                            onClick={() => setChannel('broadcast')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                channel === 'broadcast'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <Megaphone size={13} />
                            <span>Broadcast In-App</span>
                        </button>
                    </div>

                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin text-primary' : ''} />
                    </button>
                </div>
            </div>

            {/* Konten Berdasarkan Channel */}
            {channel === 'broadcast' ? (
                <BroadcastErrorBoundary>
                    <AdminBroadcastSection />
                </BroadcastErrorBoundary>
            ) : (
                <>
            {/* Metrik Notifikasi Cepat */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div 
                    onClick={() => { setQuickTab('expiring'); }}
                    className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 cursor-pointer hover:border-rose-500/50 transition"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <Flame size={14} /> H-1 Mendesak
                        </span>
                        <span className="text-lg font-black text-rose-700 dark:text-rose-300">{h1List.length}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Berakhir besok hari</p>
                </div>

                <div 
                    onClick={() => { setQuickTab('expiring'); }}
                    className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 cursor-pointer hover:border-amber-500/50 transition"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Hourglass size={14} /> Sisa &le; 7 Hari
                        </span>
                        <span className="text-lg font-black text-amber-700 dark:text-amber-300">{expiringSoonList.length}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Perlu pengingat berkala</p>
                </div>

                <div 
                    onClick={() => { setQuickTab('active_rent'); }}
                    className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 cursor-pointer hover:border-blue-500/50 transition"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                            <Clock size={14} /> Total Sewa Aktif
                        </span>
                        <span className="text-lg font-black text-blue-700 dark:text-blue-300">{activeRentList.length}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Santri masa sewa aktif</p>
                </div>

                <div 
                    onClick={() => { setQuickTab('all'); }}
                    className="p-4 rounded-2xl bg-card border border-border cursor-pointer hover:border-primary/50 transition"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1">
                            <BookOpen size={14} /> Total Hak Akses
                        </span>
                        <span className="text-lg font-black text-foreground">{entitlements.length}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Semua jenis hak akses</p>
                </div>
            </div>

            {/* Quick Selector Banner: Pilihan Santri Otomatis */}
            <div className="p-5 rounded-3xl bg-card border border-border space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2 text-foreground font-bold text-xs">
                        <BellRing size={16} className="text-primary" />
                        <span>Akses Cepat Santri Penerima Notifikasi</span>
                    </div>

                    {/* Filter Tabs Banner */}
                    <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-xl">
                        <button
                            onClick={() => setQuickTab('expiring')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                quickTab === 'expiring'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <span>⚠️ Segera Berakhir</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-black">
                                {expiringSoonList.length}
                            </span>
                        </button>
                        <button
                            onClick={() => setQuickTab('active_rent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                quickTab === 'active_rent'
                                    ? 'bg-primary/10 text-primary border border-primary/20 shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <span>👥 Sewa Aktif</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-primary/20 text-primary text-[10px] font-black">
                                {activeRentList.length}
                            </span>
                        </button>
                        <button
                            onClick={() => setQuickTab('all')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                quickTab === 'all'
                                    ? 'bg-primary/10 text-primary border border-primary/20 shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            <span>📋 Semua</span>
                            <span className="text-[10px]">({entitlements.length})</span>
                        </button>
                    </div>
                </div>

                {/* List Tombol Santri */}
                {displayedQuickList.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1 max-h-[160px] overflow-y-auto">
                        {displayedQuickList.map(item => {
                            const isH1 = (item.remaining_days != null && item.remaining_days <= 1 && item.remaining_days >= 0);
                            const displayName = item.user_full_name || item.user_email;
                            const bookLatinTitle = item.book_title_latin || formatBookTitleLatin(item.book_slug);
                            const isSelected = selectedEnt?.id === item.id;

                            return (
                                <button
                                    key={item.id}
                                    onClick={() => handleSelectSantri(item)}
                                    className={`px-3.5 py-2 rounded-2xl border text-foreground text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                                        isSelected
                                            ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                            : isH1
                                                ? 'bg-rose-500/10 border-rose-500/40 hover:border-rose-500'
                                                : 'bg-background border-border hover:border-primary/50'
                                    }`}
                                    title={`${displayName} (${item.user_email}) | Kitab: ${bookLatinTitle}`}
                                >
                                    <div className="flex flex-col text-left">
                                        <span className="font-bold truncate max-w-[170px]">{displayName}</span>
                                        <span className={`text-[10px] font-medium truncate max-w-[170px] ${
                                            isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'
                                        }`}>
                                            📖 {bookLatinTitle}
                                        </span>
                                    </div>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                        isSelected
                                            ? 'bg-primary-foreground/20 text-white'
                                            : isH1 
                                                ? 'bg-rose-500 text-white' 
                                                : item.remaining_days != null 
                                                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                    }`}>
                                        {isH1 
                                            ? '⚠️ H-1' 
                                            : item.remaining_days != null 
                                                ? `Sisa ${item.remaining_days}h` 
                                                : 'Permanen'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-3 px-4 rounded-2xl bg-muted/30 border border-dashed border-border text-center space-y-1">
                        <p className="text-xs font-bold text-muted-foreground flex items-center justify-center gap-1.5">
                            <Info size={14} />
                            <span>
                                {quickTab === 'expiring' 
                                    ? 'Alhamdulillah, saat ini tidak ada masa sewa santri yang berada dalam rentang H-7 / H-1.'
                                    : 'Tidak ada data hak akses yang ditemukan pada kategori ini.'}
                            </span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Anda dapat beralih ke tab <strong>"Sewa Aktif"</strong> di atas atau mengisi form di bawah secara mandiri.
                        </p>
                    </div>
                )}
            </div>

            {/* Dispatcher Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Form Pengaturan Pesan */}
                <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <span>1. Konfigurasi Pesan & Penerima</span>
                        </h3>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            channel === 'wa' 
                                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' 
                                : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                        }`}>
                            {channel === 'wa' ? '📱 Mode WhatsApp' : '✉️ Mode Email'}
                        </span>
                    </div>

                    {/* Template Switcher Tabs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                            { id: 'h1_reminder', label: '⚠️ Pengingat H-1' },
                            { id: 'reminder', label: '⏰ Pengingat H-7' },
                            { id: 'activation', label: '✅ Aktivasi Baru' },
                            { id: 'extension', label: '🔄 Perpanjangan' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => {
                                    setTemplateType(t.id);
                                    if (t.id === 'h1_reminder') setCustomDays(1);
                                }}
                                className={`py-2.5 px-2 rounded-xl text-xs font-bold transition text-center cursor-pointer ${
                                    templateType === t.id
                                        ? t.id === 'h1_reminder'
                                            ? 'bg-rose-600 text-white shadow-xs'
                                            : 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-3 text-xs pt-2">
                        {channel === 'wa' ? (
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nomor WhatsApp Santri (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="Contoh: 08123456789 atau 628123456789"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    Jika dikosongkan, Anda dapat memilih kontak langsung di aplikasi WhatsApp.
                                </span>
                            </div>
                        ) : (
                            <div>
                                <label className="font-bold text-foreground block mb-1">
                                    Alamat Email Santri (Tujuan)
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={customEmail}
                                    onChange={(e) => setCustomEmail(e.target.value)}
                                    placeholder="santri@example.com"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Nama Lengkap Santri</label>
                                <input
                                    type="text"
                                    value={customName}
                                    onChange={(e) => setCustomName(e.target.value)}
                                    placeholder="Nama lengkap santri..."
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    {channel === 'wa' ? 'Email Santri' : 'Masa Berakhir / Sisa'}
                                </label>
                                {channel === 'wa' ? (
                                    <input
                                        type="text"
                                        value={customEmail}
                                        onChange={(e) => setCustomEmail(e.target.value)}
                                        placeholder="santri@gmail.com"
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                    />
                                ) : (
                                    <input
                                        type="text"
                                        value={formatSafeDate(customEndsAt, 'Besok')}
                                        readOnly
                                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-muted-foreground font-semibold"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Judul Kitab (Latin)</label>
                                <input
                                    type="text"
                                    value={customBook}
                                    onChange={(e) => setCustomBook(e.target.value)}
                                    placeholder="Matan Taqrib"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    {templateType === 'h1_reminder' || templateType === 'reminder' ? 'Sisa Hari' : 'Durasi Tambahan (Hari)'}
                                </label>
                                <input
                                    type="number"
                                    value={customDays}
                                    onChange={(e) => setCustomDays(e.target.value)}
                                    min="1"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Preview Pesan & Tombol Kirim */}
                <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                <span>2. Tinjauan Pesan {channel === 'wa' ? 'WhatsApp' : 'Email'}</span>
                                {templateType === 'h1_reminder' && (
                                    <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20">
                                        Mendesak H-1
                                    </span>
                                )}
                            </h3>
                            <button
                                onClick={() => {
                                    const text = channel === 'wa' ? getWaPreviewText() : `Subjek: ${getEmailData().subject}\n\n${getEmailData().body}`;
                                    navigator.clipboard.writeText(text);
                                    alert('Teks pesan berhasil disalin ke clipboard!');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] flex items-center gap-1 cursor-pointer transition"
                            >
                                <Copy size={12} />
                                <span>Salin Teks</span>
                            </button>
                        </div>

                        {channel === 'wa' ? (
                            <div className="bg-emerald-950/20 dark:bg-emerald-950/40 border border-emerald-500/20 rounded-2xl p-4 text-xs font-mono text-foreground whitespace-pre-wrap max-h-[300px] overflow-y-auto leading-relaxed shadow-inner">
                                {getWaPreviewText()}
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs">
                                    <span className="text-muted-foreground block text-[10px] font-bold uppercase">Subjek Email:</span>
                                    <strong className="text-foreground">{getEmailData().subject}</strong>
                                </div>
                                <div className="bg-muted/30 border border-border rounded-2xl p-4 text-xs font-sans text-foreground whitespace-pre-wrap leading-relaxed shadow-inner">
                                    {getEmailData().body}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Tombol Aksi Kirim */}
                    {channel === 'wa' ? (
                        <button
                            onClick={handleSendWA}
                            className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                        >
                            <MessageSquare size={15} />
                            <span>Buka & Kirim di WhatsApp</span>
                        </button>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                                onClick={handleSendGmailWeb}
                                className="py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                            >
                                <Globe size={15} />
                                <span>Buka di Gmail Web</span>
                            </button>
                            <button
                                onClick={handleSendEmailApp}
                                className="py-3 px-4 rounded-2xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs border border-border transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                            >
                                <Mail size={15} />
                                <span>Buka Email Client (App)</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
            </>
            )}
        </div>
    );
};

export default AdminNotificationsPage;
