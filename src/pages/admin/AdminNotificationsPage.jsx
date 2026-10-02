import React, { useState, useEffect } from 'react';
import { 
    MessageSquare, 
    Send, 
    Clock, 
    CheckCircle2, 
    Users, 
    BookOpen, 
    Copy, 
    ExternalLink,
    RefreshCw
} from 'lucide-react';
import { fetchEntitlements } from '../../utils/adminService';
import { 
    generateActivationMessage, 
    generateExpiryReminderMessage, 
    generateExtensionSuccessMessage, 
    openWhatsApp 
} from '../../utils/whatsappTemplates';

const AdminNotificationsPage = () => {
    const [entitlements, setEntitlements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [templateType, setTemplateType] = useState('reminder'); // 'reminder' | 'activation' | 'extension'
    const [phone, setPhone] = useState('');
    const [selectedEnt, setSelectedEnt] = useState(null);

    // Form inputs
    const [customName, setCustomName] = useState('');
    const [customEmail, setCustomEmail] = useState('');
    const [customBook, setCustomBook] = useState('Matan Taqrib');
    const [customDays, setCustomDays] = useState(7);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await fetchEntitlements({ statusFilter: 'all' });
            setEntitlements(data);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const expiringSoonList = entitlements.filter(e => e.status === 'expiring_soon');

    const handleSelectSantri = (ent) => {
        setSelectedEnt(ent);
        setCustomName(ent.user_name || '');
        setCustomEmail(ent.user_email || '');
        setCustomBook(ent.book_slug);
        setCustomDays(ent.remaining_days || 7);
    };

    const getPreviewText = () => {
        if (templateType === 'reminder') {
            return decodeURIComponent(generateExpiryReminderMessage({
                userName: customName,
                userEmail: customEmail || 'santri@gmail.com',
                bookTitle: customBook,
                remainingDays: customDays,
                endsAt: new Date(Date.now() + customDays * 86400000)
            }));
        } else if (templateType === 'activation') {
            return decodeURIComponent(generateActivationMessage({
                userName: customName,
                userEmail: customEmail || 'santri@gmail.com',
                bookTitle: customBook,
                accessType: 'buy',
                endsAt: null
            }));
        } else {
            return decodeURIComponent(generateExtensionSuccessMessage({
                userName: customName,
                userEmail: customEmail || 'santri@gmail.com',
                bookTitle: customBook,
                addedDays: customDays,
                newEndsAt: new Date(Date.now() + customDays * 86400000)
            }));
        }
    };

    const handleSendWA = () => {
        let encodedText = '';
        if (templateType === 'reminder') {
            encodedText = generateExpiryReminderMessage({
                userName: customName,
                userEmail: customEmail,
                bookTitle: customBook,
                remainingDays: customDays,
                endsAt: new Date(Date.now() + customDays * 86400000)
            });
        } else if (templateType === 'activation') {
            encodedText = generateActivationMessage({
                userName: customName,
                userEmail: customEmail,
                bookTitle: customBook,
                accessType: 'buy',
                endsAt: null
            });
        } else {
            encodedText = generateExtensionSuccessMessage({
                userName: customName,
                userEmail: customEmail,
                bookTitle: customBook,
                addedDays: customDays,
                newEndsAt: new Date(Date.now() + customDays * 86400000)
            });
        }

        openWhatsApp(phone, encodedText);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <MessageSquare className="w-6 h-6 text-emerald-500" />
                        <span>WhatsApp Dispatcher & Notifikasi</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Kirim pesan resmi konfirmasi aktivasi, perpanjangan sewa, dan pengingat masa berlaku ke santri via WhatsApp
                    </p>
                </div>

                <button
                    onClick={loadData}
                    disabled={loading}
                    className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer self-start sm:self-auto"
                >
                    <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Quick Actions: Santri dengan Sewa Segera Habis */}
            {expiringSoonList.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-3xl p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <h3 className="text-xs font-bold text-foreground">
                            Antrean Santri Sewa Segera Habis ({expiringSoonList.length}) - Klik untuk Isi Otomatis
                        </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {expiringSoonList.map(item => (
                            <button
                                key={item.id}
                                onClick={() => handleSelectSantri(item)}
                                className="px-3 py-1.5 rounded-xl bg-background border border-amber-500/30 hover:border-amber-500 text-foreground text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
                            >
                                <span className="font-bold">{item.user_email}</span>
                                <span className="text-[10px] text-amber-600 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">
                                    Sisa {item.remaining_days}h
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Dispatcher Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Form Pengaturan Pesan */}
                <div className="bg-card border border-border rounded-3xl p-6 shadow-xs space-y-4">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <span>1. Pilih Template & Penerima</span>
                    </h3>

                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'reminder', label: '⏰ Pengingat H-7' },
                            { id: 'activation', label: '✅ Aktivasi Baru' },
                            { id: 'extension', label: '🔄 Perpanjangan' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setTemplateType(t.id)}
                                className={`py-2 px-3 rounded-xl text-xs font-bold transition text-center cursor-pointer ${
                                    templateType === t.id
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-3 text-xs pt-2">
                        <div>
                            <label className="font-bold text-muted-foreground block mb-1">Nomor WhatsApp Santri (Opsional)</label>
                            <input
                                type="text"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="Contoh: 08123456789 atau 628123456789"
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono"
                            />
                            <span className="text-[10px] text-muted-foreground">Jika dikosongkan, Anda dapat memilih kontak langsung di aplikasi WhatsApp.</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Nama Santri</label>
                                <input
                                    type="text"
                                    value={customName}
                                    onChange={(e) => setCustomName(e.target.value)}
                                    placeholder="Ust. Abdullah..."
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Email Santri</label>
                                <input
                                    type="text"
                                    value={customEmail}
                                    onChange={(e) => setCustomEmail(e.target.value)}
                                    placeholder="santri@gmail.com"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Judul Kitab</label>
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
                                    {templateType === 'reminder' ? 'Sisa Hari' : 'Durasi (Hari)'}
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
                            <h3 className="text-sm font-bold text-foreground">
                                2. Tinjauan Pesan WhatsApp
                            </h3>
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(getPreviewText());
                                    alert('Teks pesan berhasil disalin ke clipboard!');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                                <Copy size={12} />
                                <span>Salin Teks</span>
                            </button>
                        </div>

                        <div className="bg-emerald-950/20 dark:bg-emerald-950/40 border border-emerald-500/20 rounded-2xl p-4 text-xs font-mono text-foreground whitespace-pre-wrap max-h-[300px] overflow-y-auto leading-relaxed shadow-inner">
                            {getPreviewText()}
                        </div>
                    </div>

                    <button
                        onClick={handleSendWA}
                        className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                    >
                        <Send size={15} />
                        <span>Buka & Kirim di WhatsApp</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdminNotificationsPage;
