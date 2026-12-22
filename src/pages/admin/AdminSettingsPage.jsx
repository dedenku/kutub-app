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
    QrCode,
    Lock,
    Sliders,
    Type,
    Feather,
    Flag,
    ShieldCheck,
    RotateCcw,
    Sparkles,
    AlertTriangle,
    BookMarked
} from 'lucide-react';
import { fetchAppSettings, saveAppSettings, fetchSystemConfig, saveSystemConfig } from '../../utils/adminService';
import { rawDefaultConfig } from '../../config/app-config';
import { useAdminRole } from '../../hooks/useAdminRole';
import { useDialog } from '../../contexts/DialogContext';

// Sub-komponen tab & kanvas live preview
import LiveLogatPreview from '../../components/admin/settings/LiveLogatPreview';
import RumuzLogatSettingsTab from '../../components/admin/settings/RumuzLogatSettingsTab';
import TypographySettingsTab from '../../components/admin/settings/TypographySettingsTab';
import SyairSettingsTab from '../../components/admin/settings/SyairSettingsTab';
import ReportSettingsTab from '../../components/admin/settings/ReportSettingsTab';
import IdentitySettingsTab from '../../components/admin/settings/IdentitySettingsTab';
import DictionarySettingsTab from '../../components/admin/settings/DictionarySettingsTab';

const defaultBankAccounts = [
    { id: 'bca', name: 'Bank Central Asia (BCA)', number: '123-456-7890', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
    { id: 'bri', name: 'Bank BRI', number: '0987-6543-2109', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
    { id: 'bsi', name: 'Bank Syariah Indonesia (BSI)', number: '7123-456-789', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🕌' },
    { id: 'qris', name: 'QRIS All Payment', number: 'SCAN QRIS', holder: 'KUTUB SOROGAN DIGITAL', icon: '📱', qrisImage: '/QRIS/QRIS-Gopay.png' }
];

const AdminSettingsPage = () => {
    const { isSuperAdmin, loading: roleLoading } = useAdminRole();
    const { showAlert, showConfirm } = useDialog();

    // Tab aktif
    const [activeTab, setActiveTab] = useState('payment');

    // State 1: Setelan Rekening & Monetisasi (Key: 'general')
    const [settings, setSettings] = useState({
        adminWaNumber: '6283116969991',
        bankName: 'Bank Central Asia (BCA)',
        accountNumber: '123-456-7890',
        accountHolder: 'Pondok Pesantren / Pengelola Sorogan',
        bankAccounts: defaultBankAccounts,
        appName: 'Sorogan Taqrib OS',
        supportEmail: 'admin@sorogan.pphijaz.net'
    });

    // State 2: Konfigurasi Sistem, Tipografi & Rumuz (Key: 'system_config')
    const [systemConfig, setSystemConfig] = useState(rawDefaultConfig);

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
                // 1. Ambil setelan rekening
                const generalData = await fetchAppSettings();
                if (generalData) {
                    let accounts = generalData.bankAccounts;
                    if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
                        if (generalData.bankName) {
                            accounts = [
                                {
                                    id: 'primary',
                                    name: generalData.bankName,
                                    number: generalData.accountNumber || '',
                                    holder: generalData.accountHolder || '',
                                    icon: '🏦'
                                }
                            ];
                        } else {
                            accounts = defaultBankAccounts;
                        }
                    }
                    setSettings(prev => ({ 
                        ...prev, 
                        ...generalData,
                        bankAccounts: accounts
                    }));
                }

                // 2. Ambil konfigurasi sistem (khusus tipografi & rumuz)
                const sysData = await fetchSystemConfig();
                if (sysData) {
                    setSystemConfig({
                        ...rawDefaultConfig,
                        ...sysData,
                        defaultTextSettings: {
                            ...rawDefaultConfig.defaultTextSettings,
                            ...(sysData.defaultTextSettings || {})
                        },
                        defaultFeatures: {
                            ...rawDefaultConfig.defaultFeatures,
                            ...(sysData.defaultFeatures || {})
                        },
                        syair: {
                            ...rawDefaultConfig.syair,
                            ...(sysData.syair || {})
                        },
                        dictionaries: {
                            ...rawDefaultConfig.dictionaries,
                            ...(sysData.dictionaries || {})
                        },
                        reportIssue: {
                            ...rawDefaultConfig.reportIssue,
                            ...(sysData.reportIssue || {})
                        },
                        tutorial: {
                            ...rawDefaultConfig.tutorial,
                            ...(sysData.tutorial || {})
                        },
                        quizConfig: {
                            ...rawDefaultConfig.quizConfig,
                            ...(sysData.quizConfig || {}),
                            erabLevels: {
                                ...(rawDefaultConfig.quizConfig?.erabLevels || {}),
                                ...(sysData.quizConfig?.erabLevels || {})
                            },
                            erabSubModes: {
                                basic: {
                                    ...(rawDefaultConfig.quizConfig?.erabSubModes?.basic || {}),
                                    ...(sysData.quizConfig?.erabSubModes?.basic || {})
                                },
                                intermediate: {
                                    ...(rawDefaultConfig.quizConfig?.erabSubModes?.intermediate || {}),
                                    ...(sysData.quizConfig?.erabSubModes?.intermediate || {})
                                },
                                advanced: {
                                    ...(rawDefaultConfig.quizConfig?.erabSubModes?.advanced || {}),
                                    ...(sysData.quizConfig?.erabSubModes?.advanced || {})
                                },
                                jumlah: {
                                    ...(rawDefaultConfig.quizConfig?.erabSubModes?.jumlah || {}),
                                    ...(sysData.quizConfig?.erabSubModes?.jumlah || {})
                                }
                            },
                            erabLanguagePolicy: {
                                ...(rawDefaultConfig.quizConfig?.erabLanguagePolicy || {}),
                                ...(sysData.quizConfig?.erabLanguagePolicy || {})
                            }
                        }
                    });
                }
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // Tab list definition
    const tabs = [
        { id: 'payment', label: 'Rekening & CS', icon: Building, isSuperOnly: false },
        { id: 'dictionary', label: 'Kamus Arab-Arab', icon: BookMarked, isSuperOnly: true },
        { id: 'rumuz', label: 'Rumuz & Simbol Logat', icon: Sliders, isSuperOnly: true },
        { id: 'typography', label: 'Tipografi & Naskah', icon: Type, isSuperOnly: true },
        { id: 'syair', label: 'Nazham & Syair', icon: Feather, isSuperOnly: true },
        { id: 'report', label: 'Tashih & Laporan', icon: Flag, isSuperOnly: true },
        { id: 'identity', label: 'Identitas & Fitur', icon: ShieldCheck, isSuperOnly: true }
    ];

    // Handler Tambah / Edit Rekening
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

    // Handler Reset Seluruh Sistem ke Default Pabrik (Super Admin Only)
    const handleResetAllToFactory = async () => {
        if (!isSuperAdmin) return;
        const isConfirmed = await showConfirm({
            title: 'Reset Seluruh Setelan Sistem ke Bawaan?',
            message: 'Tindakan ini akan mengembalikan seluruh tipografi, posisi simbol logat fawqaha & tahtaha, ornamen nazham, dan identitas sistem ke setelan awal pabrik (rawDefaultConfig). Lanjutkan?',
            variant: 'danger',
            confirmText: 'Ya, Reset ke Bawaan'
        });

        if (isConfirmed) {
            setSystemConfig(rawDefaultConfig);
            showAlert({
                title: 'Setelan Dikembalikan ke Bawaan',
                message: 'Setelan telah dikembalikan ke bawaan pabrik. Klik tombol "Simpan Perubahan" untuk menerapkannya ke Supabase dan seluruh santri.',
                variant: 'success'
            });
        }
    };

    // Handler Reset Tab Spesifik
    const handleResetTab = (tabKey) => {
        if (!isSuperAdmin) return;
        switch (tabKey) {
            case 'rumuz':
                setSystemConfig(prev => ({
                    ...prev,
                    defaultTextSettings: {
                        ...prev.defaultTextSettings,
                        simbolLogatOffsetYTop: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetYTop,
                        simbolLogatOffsetYBottom: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetYBottom,
                        simbolLogatOffsetXTopRight: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetXTopRight,
                        simbolLogatOffsetXTopLeft: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetXTopLeft,
                        simbolLogatOffsetXBottomRight: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetXBottomRight,
                        simbolLogatOffsetXBottomLeft: rawDefaultConfig.defaultTextSettings.simbolLogatOffsetXBottomLeft,
                        simbolLogatSizeScale: rawDefaultConfig.defaultTextSettings.simbolLogatSizeScale,
                        pegonSymbolOffsetYTop: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetYTop,
                        pegonSymbolOffsetYBottom: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetYBottom,
                        pegonSymbolOffsetXTopRight: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetXTopRight,
                        pegonSymbolOffsetXTopLeft: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetXTopLeft,
                        pegonSymbolOffsetXBottomRight: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetXBottomRight,
                        pegonSymbolOffsetXBottomLeft: rawDefaultConfig.defaultTextSettings.pegonSymbolOffsetXBottomLeft,
                        pegonSymbolScale: rawDefaultConfig.defaultTextSettings.pegonSymbolScale,
                        pegonSymbolUseColor: rawDefaultConfig.defaultTextSettings.pegonSymbolUseColor,
                        pegonSymbolBold: rawDefaultConfig.defaultTextSettings.pegonSymbolBold
                    }
                }));
                break;
            case 'typography':
                setSystemConfig(prev => ({
                    ...prev,
                    defaultTextSettings: {
                        ...prev.defaultTextSettings,
                        arabicSize: rawDefaultConfig.defaultTextSettings.arabicSize,
                        lineHeight: rawDefaultConfig.defaultTextSettings.lineHeight,
                        wordSpacing: rawDefaultConfig.defaultTextSettings.wordSpacing,
                        arabicFontFamily: rawDefaultConfig.defaultTextSettings.arabicFontFamily,
                        pegonSize: rawDefaultConfig.defaultTextSettings.pegonSize,
                        pegonAngle: rawDefaultConfig.defaultTextSettings.pegonAngle,
                        pegonMaxWrapWidth: rawDefaultConfig.defaultTextSettings.pegonMaxWrapWidth,
                        pegonLineHeight: rawDefaultConfig.defaultTextSettings.pegonLineHeight,
                        tooltipSize: rawDefaultConfig.defaultTextSettings.tooltipSize,
                        translationDisplayMode: rawDefaultConfig.defaultTextSettings.translationDisplayMode,
                        fullTranslationSize: rawDefaultConfig.defaultTextSettings.fullTranslationSize,
                        pegonTranslateY: rawDefaultConfig.defaultTextSettings.pegonTranslateY,
                        pegonMarginBottom: rawDefaultConfig.defaultTextSettings.pegonMarginBottom,
                        translationMarginTop: rawDefaultConfig.defaultTextSettings.translationMarginTop,
                        translationMarginBottom: rawDefaultConfig.defaultTextSettings.translationMarginBottom,
                        showRowDivider: rawDefaultConfig.defaultTextSettings.showRowDivider
                    }
                }));
                break;
            case 'syair':
                setSystemConfig(prev => ({
                    ...prev,
                    syair: { ...rawDefaultConfig.syair }
                }));
                break;
            case 'report':
                setSystemConfig(prev => ({
                    ...prev,
                    reportIssue: { ...rawDefaultConfig.reportIssue }
                }));
                break;
            case 'dictionary':
                setSystemConfig(prev => ({
                    ...prev,
                    dictionaries: { ...rawDefaultConfig.dictionaries }
                }));
                break;
            case 'identity':
                setSystemConfig(prev => ({
                    ...prev,
                    appName: rawDefaultConfig.appName,
                    appLongName: rawDefaultConfig.appLongName,
                    tagline: rawDefaultConfig.tagline,
                    defaultFeatures: { ...rawDefaultConfig.defaultFeatures },
                    tutorial: { ...rawDefaultConfig.tutorial },
                    quizConfig: {
                        ...rawDefaultConfig.quizConfig,
                        erabLevels: { ...(rawDefaultConfig.quizConfig?.erabLevels || {}) },
                        erabSubModes: {
                            basic: { ...(rawDefaultConfig.quizConfig?.erabSubModes?.basic || {}) },
                            intermediate: { ...(rawDefaultConfig.quizConfig?.erabSubModes?.intermediate || {}) },
                            advanced: { ...(rawDefaultConfig.quizConfig?.erabSubModes?.advanced || {}) },
                            jumlah: { ...(rawDefaultConfig.quizConfig?.erabSubModes?.jumlah || {}) }
                        },
                        erabLanguagePolicy: { ...(rawDefaultConfig.quizConfig?.erabLanguagePolicy || {}) }
                    }
                }));
                break;
            default:
                break;
        }
    };

    // Handler Simpan Keseluruhan
    const handleSave = async (e) => {
        if (e) e.preventDefault();
        setSaving(true);
        try {
            // 1. Simpan setelan rekening & CS
            const firstAcc = settings.bankAccounts?.[0];
            const generalPayload = {
                ...settings,
                bankName: firstAcc?.name || settings.bankName,
                accountNumber: firstAcc?.number || settings.accountNumber,
                accountHolder: firstAcc?.holder || settings.accountHolder
            };
            await saveAppSettings(generalPayload);

            // 2. Jika Super Admin, simpan konfigurasi sistem
            if (isSuperAdmin) {
                await saveSystemConfig(systemConfig);
            }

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
            {/* Header Halaman */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <Settings className="w-6 h-6 text-primary" />
                        <span>Pengaturan Sistem & Konfigurasi Naskah</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Konfigurasi rekening pembayaran, saluran CS, tipografi Arab & Pegon, serta koordinat simbol rumuz nahwu
                    </p>
                </div>

                {isSuperAdmin && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleResetAllToFactory}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-destructive/30 hover:bg-destructive/10 text-destructive text-xs font-bold transition cursor-pointer"
                            title="Kembalikan semua nilai sistem ke default bawaan app-config.js"
                        >
                            <RotateCcw size={14} />
                            <span>Reset ke Setelan Pabrik</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Navigasi Tab */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border scrollbar-none">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const isRestricted = tab.isSuperOnly && !isSuperAdmin;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            disabled={isRestricted}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer relative ${
                                isActive
                                    ? 'bg-primary text-primary-foreground shadow-xs'
                                    : isRestricted
                                        ? 'opacity-40 cursor-not-allowed text-muted-foreground'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                            }`}
                        >
                            <Icon size={15} />
                            <span>{tab.label}</span>
                            {tab.isSuperOnly && (
                                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono uppercase ${
                                    isActive 
                                        ? 'bg-primary-foreground/20 text-primary-foreground' 
                                        : 'bg-muted text-muted-foreground'
                                }`}>
                                    Super
                                </span>
                            )}
                            {isRestricted && <Lock size={12} className="ml-0.5 text-muted-foreground" />}
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="p-12 text-center text-muted-foreground bg-card rounded-3xl border border-border">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    <span>Memuat seluruh pengaturan sistem...</span>
                </div>
            ) : (
                <form onSubmit={handleSave} className="space-y-6">
                    {/* TAB 1: REKENING & PEMBAYARAN */}
                    {activeTab === 'payment' && (
                        <div className="space-y-6 max-w-4xl">
                            {/* Kartu Kelola Rekening Bank */}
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
                                                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                                                        title="Hapus Rekening"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                                                <span className="truncate">a.n. <strong className="text-foreground">{acc.holder}</strong></span>
                                                {acc.qrisImage && (
                                                    <span className="shrink-0 flex items-center gap-1 text-primary font-bold">
                                                        <QrCode size={11} /> QRIS Ada
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Kartu WhatsApp Konfirmasi Pesanan */}
                            <div className="bg-card border border-border p-6 rounded-3xl shadow-xs space-y-4">
                                <div className="flex items-center gap-2 text-primary font-bold text-sm border-b border-border pb-3">
                                    <Phone size={16} />
                                    <span>Saluran Layanan Santri & WhatsApp CS Penjualan</span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-foreground">
                                            Nomor WhatsApp Admin Konfirmasi Pesanan
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Contoh: 6283116969991"
                                            value={settings.adminWaNumber || ''}
                                            onChange={(e) => setSettings({ ...settings, adminWaNumber: e.target.value })}
                                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono font-semibold text-foreground focus:ring-2 focus:ring-primary/20"
                                        />
                                        <p className="text-[11px] text-muted-foreground">
                                            Nomor WA penerima bukti transfer santri dari tombol "Konfirmasi Pembayaran via WhatsApp".
                                        </p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-foreground">
                                            Email Bantuan Layanan Santri
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="admin@sorogan.pphijaz.net"
                                            value={settings.supportEmail || ''}
                                            onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB BARU: KAMUS ARAB-ARAB GLOBAL */}
                    {activeTab === 'dictionary' && (
                        isSuperAdmin ? (
                            <div className="max-w-4xl">
                                <DictionarySettingsTab 
                                    config={systemConfig}
                                    onChange={setSystemConfig}
                                    onResetTab={() => handleResetTab('dictionary')}
                                />
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* TAB 2: RUMUZ & SIMBOL LOGAT (SPLIT SCREEN DENGAN LIVE PREVIEW) */}
                    {activeTab === 'rumuz' && (
                        isSuperAdmin ? (
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                                {/* Kolom Kiri: Slider & Controls (7 Kolom pada layar besar) */}
                                <div className="xl:col-span-7 space-y-6">
                                    <RumuzLogatSettingsTab 
                                        config={systemConfig}
                                        onChange={setSystemConfig}
                                        onResetTab={() => handleResetTab('rumuz')}
                                        rawDefaultConfig={rawDefaultConfig}
                                    />
                                </div>

                                {/* Kolom Kanan: Live Preview Canvas (5 Kolom Sticky) */}
                                <div className="xl:col-span-5 sticky top-20 space-y-4">
                                    <LiveLogatPreview config={systemConfig} onConfigChange={setSystemConfig} />
                                </div>
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* TAB 3: TIPOGRAFI & TEKS */}
                    {activeTab === 'typography' && (
                        isSuperAdmin ? (
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                                <div className="xl:col-span-7 space-y-6">
                                    <TypographySettingsTab 
                                        config={systemConfig}
                                        onChange={setSystemConfig}
                                        onResetTab={() => handleResetTab('typography')}
                                    />
                                </div>
                                <div className="xl:col-span-5 sticky top-20 space-y-4">
                                    <LiveLogatPreview config={systemConfig} onConfigChange={setSystemConfig} />
                                </div>
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* TAB 4: NAZHAM & SYAIR */}
                    {activeTab === 'syair' && (
                        isSuperAdmin ? (
                            <div className="max-w-3xl">
                                <SyairSettingsTab 
                                    config={systemConfig}
                                    onChange={setSystemConfig}
                                    onResetTab={() => handleResetTab('syair')}
                                />
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* TAB 5: TASHIH & LAPORAN */}
                    {activeTab === 'report' && (
                        isSuperAdmin ? (
                            <div className="max-w-3xl">
                                <ReportSettingsTab 
                                    config={systemConfig}
                                    onChange={setSystemConfig}
                                    onResetTab={() => handleResetTab('report')}
                                />
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* TAB 6: IDENTITAS & SISTEM */}
                    {activeTab === 'identity' && (
                        isSuperAdmin ? (
                            <div className="max-w-3xl">
                                <IdentitySettingsTab 
                                    config={systemConfig}
                                    onChange={setSystemConfig}
                                    onResetTab={() => handleResetTab('identity')}
                                />
                            </div>
                        ) : (
                            <RestrictedAlert />
                        )
                    )}

                    {/* Floating Sticky Save Bar */}
                    <div className="sticky bottom-4 z-40 bg-card/90 backdrop-blur-md border border-border p-4 rounded-3xl shadow-lg flex flex-wrap items-center justify-between gap-3 max-w-4xl mx-auto">
                        <div className="flex items-center gap-2">
                            {saved ? (
                                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold animate-in fade-in">
                                    <CheckCircle2 size={16} />
                                    <span>Seluruh setelan berhasil disimpan ke Cloud Supabase!</span>
                                </span>
                            ) : (
                                <span className="text-xs text-muted-foreground">
                                    Pastikan menekan tombol simpan agar konfigurasi tersimpan permanen.
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                disabled={saving}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 shadow-md transition disabled:opacity-50 cursor-pointer"
                            >
                                {saving ? (
                                    <>
                                        <Loader2 size={15} className="animate-spin" />
                                        <span>Menyimpan ke Cloud...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save size={15} />
                                        <span>Simpan Perubahan</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            )}

            {/* Modal Tambah / Edit Rekening Bank */}
            {isAccountModalOpen && (
                <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4 animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="font-black text-sm text-foreground flex items-center gap-2">
                                <CreditCard size={16} className="text-primary" />
                                <span>{editingAccountId ? 'Edit Rekening Pembayaran' : 'Tambah Rekening Baru'}</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsAccountModalOpen(false)}
                                className="p-1 rounded-lg text-muted-foreground hover:bg-muted"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAccountForm} className="space-y-3.5 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nama Bank / Provider E-Wallet
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: Bank Central Asia (BCA)"
                                    value={accountForm.name}
                                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nomor Rekening / No. HP E-Wallet
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Contoh: 123-456-7890"
                                    value={accountForm.number}
                                    onChange={(e) => setAccountForm({ ...accountForm, number: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono font-bold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">
                                    Nama Pemilik Rekening (Atas Nama)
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
                                    className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted text-xs font-semibold cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-xs cursor-pointer"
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

// Peringatan jika bukan super admin
const RestrictedAlert = () => (
    <div className="p-8 text-center bg-card border border-border rounded-3xl space-y-3 max-w-xl mx-auto my-6">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Lock size={22} />
        </div>
        <h3 className="font-bold text-base text-foreground">Akses Khusus Super Admin</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
            Halaman pengaturan sistem naskah, koordinat rumuz, dan tipografi hanya dapat diakses serta dikonfigurasi oleh Super Admin aplikasi.
        </p>
    </div>
);

export default AdminSettingsPage;
