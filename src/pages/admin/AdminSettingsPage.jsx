import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle2, Building, Phone, ShieldCheck, Mail, Loader2 } from 'lucide-react';
import { fetchAppSettings, saveAppSettings } from '../../utils/adminService';
import { useAdminRole } from '../../hooks/useAdminRole';

const AdminSettingsPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [settings, setSettings] = useState({
        adminWaNumber: '6283116969991',
        bankName: 'Bank Central Asia (BCA)',
        accountNumber: '123-456-7890',
        accountHolder: 'Pondok Pesantren / Pengelola Sorogan',
        appName: 'Sorogan Taqrib OS',
        vipPrice: 49000,
        vipOriginalPrice: 99000,
        supportEmail: 'admin@sorogan.pphijaz.net'
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const data = await fetchAppSettings();
                if (data) {
                    setSettings(prev => ({ ...prev, ...data }));
                }
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await saveAppSettings(settings);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            alert('Gagal menyimpan: ' + err.message);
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
                    Konfigurasi nomor rekening penerima transfer santri, WhatsApp layanan, dan informasi aplikasi
                </p>
            </div>

            {loading ? (
                <div className="p-12 text-center text-muted-foreground bg-card rounded-3xl border border-border">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    <span>Memuat pengaturan sistem...</span>
                </div>
            ) : (
                <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
                    {/* Kartu Rekening Bank */}
                    <div className="bg-card border border-border p-6 rounded-3xl shadow-xs space-y-4">
                        <div className="flex items-center gap-2 text-primary font-bold text-sm border-b border-border pb-3">
                            <Building size={16} />
                            <span>Rekening Bank Penerima Pembayaran</span>
                        </div>

                        <div className="space-y-3 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Nama Bank</label>
                                <input
                                    type="text"
                                    required
                                    value={settings.bankName}
                                    onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                                    className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Nomor Rekening</label>
                                    <input
                                        type="text"
                                        required
                                        value={settings.accountNumber}
                                        onChange={(e) => setSettings({ ...settings, accountNumber: e.target.value })}
                                        className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-mono font-bold focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Atas Nama (Pemilik Rekening)</label>
                                    <input
                                        type="text"
                                        required
                                        value={settings.accountHolder}
                                        onChange={(e) => setSettings({ ...settings, accountHolder: e.target.value })}
                                        className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-foreground font-semibold focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>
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
                                    Nomor ini yang akan dihubungi oleh santri saat checkout pemesanan paket kitab.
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
                                <span>Pengaturan tersimpan di database sistem!</span>
                            </span>
                        ) : <div />}

                        <button
                            type="submit"
                            disabled={saving}
                            className="py-2.5 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
                        >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={15} />}
                            <span>Simpan Perubahan</span>
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default AdminSettingsPage;
