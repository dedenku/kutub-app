import React, { useState, useEffect } from 'react';
import { 
    Settings, 
    Save, 
    CheckCircle2, 
    Building, 
    Phone, 
    Mail, 
    Loader2, 
    Plus, 
    Trash2, 
    Edit2, 
    X,
    CreditCard,
    QrCode
} from 'lucide-react';
import { fetchAppSettings, saveAppSettings } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';
import { useDialog } from '../../contexts/DialogContext';

const defaultBankAccounts = [
    { id: 'bca', name: 'Bank Central Asia (BCA)', number: '123-456-7890', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
    { id: 'bri', name: 'Bank BRI', number: '0987-6543-2109', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
    { id: 'bsi', name: 'Bank Syariah Indonesia (BSI)', number: '7123-456-789', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🕌' },
    { id: 'qris', name: 'QRIS All Payment', number: 'SCAN QRIS', holder: 'KUTUB SOROGAN DIGITAL', icon: '📱', qrisImage: '/QRIS/QRIS-Gopay.png' }
];

const AdminSettingsPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [settings, setSettings] = useState({
        adminWaNumber: '6283116969991',
        bankName: 'Bank Central Asia (BCA)',
        accountNumber: '123-456-7890',
        accountHolder: 'Pondok Pesantren / Pengelola Sorogan',
        bankAccounts: defaultBankAccounts,
        appName: 'Sorogan Taqrib OS',
        supportEmail: 'admin@sorogan.pphijaz.net'
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    // Modal state untuk Tambah / Edit Rekening
    const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
    const [editingAccountId, setEditingAccountId] = useState(null);
    const [accountForm, setAccountForm] = useState({
        name: '',
        number: '',
        holder: '',
        icon: '🏦',
        qrisImage: ''
    });

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const data = await fetchAppSettings();
                if (data) {
                    let accounts = data.bankAccounts;
                    if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
                        if (data.bankName) {
                            accounts = [
                                {
                                    id: 'primary',
                                    name: data.bankName,
                                    number: data.accountNumber || '',
                                    holder: data.accountHolder || '',
                                    icon: '🏦'
                                }
                            ];
                        } else {
                            accounts = defaultBankAccounts;
                        }
                    }
                    setSettings(prev => ({ 
                        ...prev, 
                        ...data,
                        bankAccounts: accounts
                    }));
                }
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleOpenAddAccount = () => {
        setEditingAccountId(null);
        setAccountForm({
            name: '',
            number: '',
            holder: settings.bankAccounts?.[0]?.holder || settings.accountHolder || '',
            icon: '🏦',
            qrisImage: ''
        });
        setIsAccountModalOpen(true);
    };

    const handleOpenEditAccount = (acc) => {
        setEditingAccountId(acc.id);
        setAccountForm({
            name: acc.name || '',
            number: acc.number || '',
            holder: acc.holder || '',
            icon: acc.icon || '🏦',
            qrisImage: acc.qrisImage || ''
        });
        setIsAccountModalOpen(true);
    };

    const handleSaveAccountForm = (e) => {
        e.preventDefault();
        if (!accountForm.name.trim() || !accountForm.number.trim()) return;

        if (editingAccountId) {
            setSettings(prev => ({
                ...prev,
                bankAccounts: prev.bankAccounts.map(a => 
                    a.id === editingAccountId ? { ...a, ...accountForm } : a
                )
            }));
        } else {
            const newAcc = {
                id: 'acc_' + Date.now(),
                ...accountForm
            };
            setSettings(prev => ({
                ...prev,
                bankAccounts: [...(prev.bankAccounts || []), newAcc]
            }));
        }
        setIsAccountModalOpen(false);
    };

    const { showAlert, showConfirm } = useDialog();

    const handleDeleteAccount = async (id) => {
        if ((settings.bankAccounts || []).length <= 1) {
            showAlert({
                title: 'Tidak Dapat Menghapus',
                message: 'Minimal harus ada 1 rekening tujuan transfer aktif dalam sistem!',
                variant: 'warning'
            });
            return;
        }
        const isConfirmed = await showConfirm({
            title: 'Hapus Rekening Tujuan?',
            message: 'Apakah Anda yakin ingin menghapus rekening tujuan transfer ini dari daftar pilihan pembayaran santri?',
            variant: 'danger',
            confirmText: 'Ya, Hapus Rekening'
        });

        if (isConfirmed) {
            setSettings(prev => ({
                ...prev,
                bankAccounts: prev.bankAccounts.filter(a => a.id !== id)
            }));
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const firstAcc = settings.bankAccounts?.[0];
            const payload = {
                ...settings,
                bankName: firstAcc?.name || settings.bankName,
                accountNumber: firstAcc?.number || settings.accountNumber,
                accountHolder: firstAcc?.holder || settings.accountHolder
            };
            await saveAppSettings(payload);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            showAlert({
                title: 'Gagal Menyimpan',
                message: 'Gagal menyimpan setelan sistem: ' + err.message,
                variant: 'danger'
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                    <Settings className="w-6 h-6 text-primary" />
                    <span>Pengaturan Sistem & Monetisasi</span>
                </h1>
                <p className="text-xs text-muted-foreground mt-1">
                    Konfigurasi multi-rekening penerima transfer santri, WhatsApp konfirmasi pesanan, dan identitas aplikasi
                </p>
            </div>

            {loading ? (
                <div className="p-12 text-center text-muted-foreground bg-card rounded-3xl border border-border">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    <span>Memuat pengaturan sistem...</span>
                </div>
            ) : (
                <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
                    {/* Kartu Kelola Rekening Bank & Saluran Pembayaran */}
                    <div className="bg-card border border-border p-6 rounded-3xl shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2 text-primary font-bold text-sm">
                                <Building size={16} />
                                <span>Rekening & Saluran Transfer Pembayaran</span>
                            </div>
                            <button
                                type="button"
                                onClick={handleOpenAddAccount}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs transition cursor-pointer"
                            >
                                <Plus size={14} />
                                <span>Tambah Rekening</span>
                            </button>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Semua rekening di bawah akan otomatis tampil sebagai pilihan saat santri melakukan checkout pemesanan kitab.
                        </p>

                        {/* Daftar Rekening */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {(settings.bankAccounts || []).map((acc, index) => (
                                <div 
                                    key={acc.id || index}
                                    className="p-3.5 rounded-2xl border border-border bg-background hover:border-primary/40 transition-colors flex flex-col justify-between space-y-2.5 relative group"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-xl p-1.5 rounded-xl bg-muted/60">{acc.icon || '🏦'}</span>
                                            <div className="min-w-0">
                                                <h4 className="font-bold text-xs text-foreground truncate">{acc.name}</h4>
                                                <div className="font-mono font-bold text-xs text-primary truncate mt-0.5">{acc.number}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenEditAccount(acc)}
                                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
                                                title="Edit Rekening"
                                            >
                                                <Edit2 size={13} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteAccount(acc.id)}
                                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition"
                                                title="Hapus Rekening"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="text-[11px] text-muted-foreground pt-1.5 border-t border-border/50 flex items-center justify-between gap-1">
                                        <div className="truncate">
                                            A.N: <strong className="text-foreground">{acc.holder}</strong>
                                        </div>
                                        {acc.qrisImage && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 shrink-0">
                                                <QrCode size={10} />
                                                <span>QRIS Aktif</span>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Kartu Kontak WhatsApp & Aplikasi */}
                    <div className="bg-card border border-border p-6 rounded-3xl shadow-xs space-y-4">
                        <div className="flex items-center gap-2 text-primary font-bold text-sm border-b border-border pb-3">
                            <Phone size={16} />
                            <span>Kontak CS & Identitas Aplikasi</span>
                        </div>

                        <div className="space-y-3 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nomor WhatsApp Admin / CS (Format: 628...)
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={settings.adminWaNumber}
                                    onChange={(e) => setSettings({ ...settings, adminWaNumber: e.target.value.replace(/[^0-9]/g, '') })}
                                    className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-mono font-bold focus:ring-2 focus:ring-primary/20"
                                />
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    Nomor ini yang akan menerima konfirmasi dan bukti transfer santri dari checkout.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Nama Aplikasi</label>
                                    <input
                                        type="text"
                                        required
                                        value={settings.appName}
                                        onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
                                        className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Email Layanan</label>
                                    <input
                                        type="email"
                                        required
                                        value={settings.supportEmail}
                                        onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                                        className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                        {saved ? (
                            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
                                <CheckCircle2 size={15} />
                                <span>Pengaturan berhasil disimpan ke database sistem!</span>
                            </span>
                        ) : <div />}

                        <button
                            type="submit"
                            disabled={saving}
                            className="py-2.5 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={15} />}
                            <span>Simpan Semua Perubahan</span>
                        </button>
                    </div>
                </form>
            )}

            {/* Modal Tambah / Edit Rekening */}
            {isAccountModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
                    <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-primary" />
                                <span>{editingAccountId ? 'Edit Rekening Tujuan' : 'Tambah Rekening Baru'}</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsAccountModalOpen(false)}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAccountForm} className="space-y-3.5 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nama Bank / Saluran Pembayaran
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: Bank BCA, Bank Mandiri, QRIS All Payment"
                                    value={accountForm.name}
                                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nomor Rekening / Kode Pembayaran
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: 123-456-7890 atau SCAN QRIS"
                                    value={accountForm.number}
                                    onChange={(e) => setAccountForm({ ...accountForm, number: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono font-bold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Atas Nama (Pemilik Rekening)
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: Pondok Pesantren / Pengelola Sorogan"
                                    value={accountForm.holder}
                                    onChange={(e) => setAccountForm({ ...accountForm, holder: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Pilih Ikon Tampilan
                                </label>
                                <div className="flex gap-2">
                                    {[
                                        { icon: '🏦', label: 'Bank' },
                                        { icon: '🕌', label: 'Syariah' },
                                        { icon: '📱', label: 'QRIS/E-Wallet' },
                                        { icon: '💳', label: 'Kartu' },
                                        { icon: '💎', label: 'Khusus' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.icon}
                                            type="button"
                                            onClick={() => setAccountForm({ ...accountForm, icon: opt.icon })}
                                            className={`flex-1 py-1.5 rounded-xl border text-center text-sm transition ${
                                                accountForm.icon === opt.icon
                                                    ? 'bg-primary/10 border-primary ring-1 ring-primary'
                                                    : 'bg-muted/40 border-border hover:bg-muted'
                                            }`}
                                            title={opt.label}
                                        >
                                            <span>{opt.icon}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="font-bold text-muted-foreground block">
                                        Path / URL Gambar QRIS (Opsional)
                                    </label>
                                    {(!accountForm.qrisImage || accountForm.qrisImage !== '/QRIS/QRIS-Gopay.png') && (
                                        <button
                                            type="button"
                                            onClick={() => setAccountForm(prev => ({ ...prev, qrisImage: '/QRIS/QRIS-Gopay.png', icon: '📱' }))}
                                            className="text-[10px] text-primary hover:underline font-bold"
                                        >
                                            Gunakan /QRIS/QRIS-Gopay.png
                                        </button>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    placeholder="Contoh: /QRIS/QRIS-Gopay.png"
                                    value={accountForm.qrisImage || ''}
                                    onChange={(e) => setAccountForm({ ...accountForm, qrisImage: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono text-xs focus:ring-2 focus:ring-primary/20"
                                />
                                <p className="text-[10px] text-muted-foreground mt-1">
                                    Santri dapat melihat dan mendownload gambar QRIS ini langsung di halaman checkout.
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setIsAccountModalOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted text-xs font-semibold"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-xs"
                                >
                                    {editingAccountId ? 'Perbarui Rekening' : 'Tambahkan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminSettingsPage;
