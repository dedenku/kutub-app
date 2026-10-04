import React, { useState, useEffect } from 'react';
import { Ticket, Plus, RefreshCw, CheckCircle2, XCircle, Loader2, X, Trash2 } from 'lucide-react';
import { fetchVouchers, createVoucher, toggleVoucherStatus, deleteVoucher } from '../../utils/adminService';
import { fetchBooksFromSupabase } from '../../utils/supabaseBookService';
import { useAdminRole } from '../../hooks/useAdminRole';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import BookMultiSelector from '../../components/admin/BookMultiSelector';

const AdminVouchersPage = () => {
    const { isSuperAdmin } = useAdminRole();
    const [vouchers, setVouchers] = useState([]);
    const [availableBooks, setAvailableBooks] = useState([
        { slug: 'matan-taqrib', title: 'Matan Taqrib (Ghayah wa al-Taqrib)' }
    ]);
    const [loading, setLoading] = useState(true);

    // Modal Create
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [voucherForm, setVoucherForm] = useState({
        code: '',
        scope_type: 'universal',
        book_slugs: [],
        allowed_vip_durations: [],
        discount_percent: 20,
        max_discount_amount: '',
        min_purchase_amount: '',
        max_uses: 100
    });
    const [actionLoading, setActionLoading] = useState(false);

    // State untuk Modal Alert & Konfirmasi Modern
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        message: '',
        variant: 'info',
        isAlert: true,
        confirmText: 'Saya Mengerti',
        cancelText: 'Batal',
        onConfirm: () => {},
        onCancel: () => {}
    });

    const showAlertModal = (title, message, variant = 'info') => {
        setModalConfig({
            isOpen: true,
            title,
            message,
            variant,
            isAlert: true,
            confirmText: 'Saya Mengerti',
            cancelText: null,
            onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false })),
            onCancel: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
        });
    };

    const showConfirmModal = ({ title, message, variant = 'danger', confirmText = 'Ya, Lanjutkan', onConfirm }) => {
        setModalConfig({
            isOpen: true,
            title,
            message,
            variant,
            isAlert: false,
            confirmText,
            cancelText: 'Batal',
            onConfirm: async () => {
                setModalConfig(prev => ({ ...prev, isOpen: false }));
                if (onConfirm) await onConfirm();
            },
            onCancel: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
        });
    };

    const loadVouchers = async () => {
        setLoading(true);
        try {
            const [data, booksData] = await Promise.all([
                fetchVouchers(),
                fetchBooksFromSupabase()
            ]);
            setVouchers(data || []);
            if (booksData && booksData.length > 0) {
                setAvailableBooks(booksData);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadVouchers();
    }, []);

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        const codeClean = voucherForm.code.toUpperCase().trim();
        const discPercent = Math.min(100, Math.max(1, parseInt(voucherForm.discount_percent, 10) || 10));
        const bookSlugsPayload = voucherForm.book_slugs && voucherForm.book_slugs.length > 0 
            ? voucherForm.book_slugs 
            : null;

        try {
            await createVoucher({
                code: codeClean,
                scope_type: voucherForm.scope_type,
                book_slugs: voucherForm.scope_type === 'books' ? bookSlugsPayload : null,
                allowed_vip_durations: voucherForm.scope_type === 'vip' && voucherForm.allowed_vip_durations.length > 0
                    ? voucherForm.allowed_vip_durations
                    : null,
                discount_percent: discPercent,
                max_discount_amount: voucherForm.max_discount_amount ? Number(voucherForm.max_discount_amount) : null,
                min_purchase_amount: voucherForm.min_purchase_amount ? Number(voucherForm.min_purchase_amount) : 0,
                max_uses: parseInt(voucherForm.max_uses, 10) || 50,
                is_active: true
            });
            setIsCreateModalOpen(false);
            setVoucherForm({ 
                code: '', 
                scope_type: 'universal', 
                book_slugs: [], 
                allowed_vip_durations: [], 
                discount_percent: 20, 
                max_discount_amount: '',
                min_purchase_amount: '',
                max_uses: 100 
            });
            loadVouchers();
            showAlertModal(
                'Voucher Berhasil Dibuat',
                `Kode voucher "${codeClean}" dengan diskon ${discPercent}% berhasil disimpan dan siap digunakan santri.`,
                'success'
            );
        } catch (err) {
            showAlertModal(
                'Gagal Membuat Voucher',
                err.message || 'Terjadi kendala saat menyimpan voucher ke database.',
                'danger'
            );
        } finally {
            setActionLoading(false);
        }
    };

    const handleToggle = async (v) => {
        try {
            await toggleVoucherStatus(v.id, !v.is_active);
            loadVouchers();
        } catch (err) {
            showAlertModal(
                'Gagal Mengubah Status',
                err.message || 'Terjadi kesalahan saat mengubah status voucher.',
                'danger'
            );
        }
    };

    const handleDelete = (v) => {
        showConfirmModal({
            title: 'Hapus Voucher Promo',
            message: `Apakah Anda yakin ingin menghapus voucher "${v.code}" secara permanen? Tindakan ini tidak dapat dibatalkan.`,
            variant: 'danger',
            confirmText: 'Ya, Hapus Voucher',
            onConfirm: async () => {
                try {
                    await deleteVoucher(v.id);
                    showAlertModal('Voucher Dihapus', `Voucher "${v.code}" telah berhasil dihapus.`, 'success');
                    loadVouchers();
                } catch (err) {
                    showAlertModal('Gagal Menghapus Voucher', err.message, 'danger');
                }
            }
        });
    };

    // Helper render badge cakupan kitab di tabel
    const renderScopeBadge = (v) => {
        const slugs = Array.isArray(v.book_slugs) 
            ? v.book_slugs 
            : (v.book_slug ? v.book_slug.split(',').map(s => s.trim()) : []);

        if (slugs.length === 0) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                    <span>🌐 Semua Kitab</span>
                </span>
            );
        }
        if (slugs.length === 1) {
            const book = availableBooks.find(b => b.slug === slugs[0]);
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-[11px]" title={book?.title || slugs[0]}>
                    <span className="truncate max-w-[170px]">📖 {book?.title || slugs[0]}</span>
                </span>
            );
        }
        const bookTitles = slugs.map(s => {
            const b = availableBooks.find(bk => bk.slug === s);
            return b?.title || s;
        });
        return (
            <span 
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-[11px] cursor-help"
                title={`Berlaku untuk ${slugs.length} kitab:\n• ${bookTitles.join('\n• ')}`}
            >
                <span>📚 {slugs.length} Kitab Spesifik</span>
            </span>
        );
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
                        <Ticket className="w-6 h-6 text-primary" />
                        <span>Voucher & Kupon Diskon</span>
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">
                        Kelola kode promosi potongan harga pembelian atau sewa kitab untuk santri
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={loadVouchers}
                        disabled={loading}
                        className="p-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
                        title="Segarkan Data"
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={() => {
                            setVoucherForm({ 
                                code: '', 
                                scope_type: 'universal', 
                                book_slugs: [], 
                                allowed_vip_durations: [], 
                                discount_percent: 20, 
                                max_discount_amount: '',
                                min_purchase_amount: '',
                                max_uses: 100 
                            });
                            setIsCreateModalOpen(true);
                        }}
                        className="py-2.5 px-4 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus size={15} />
                        <span>Buat Voucher Baru</span>
                    </button>
                </div>
            </div>

            {/* Vouchers Table */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold">
                            <tr>
                                <th className="p-4">Kode Voucher</th>
                                <th className="p-4">Diskon</th>
                                <th className="p-4">Berlaku Untuk</th>
                                <th className="p-4">Kuota / Terpakai</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-muted-foreground">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                                        <span>Memuat daftar voucher...</span>
                                    </td>
                                </tr>
                            ) : vouchers.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-8 text-center text-muted-foreground">
                                        Belum ada voucher diskon yang dibuat.
                                    </td>
                                </tr>
                            ) : (
                                vouchers.map((v) => (
                                    <tr key={v.id} className="hover:bg-muted/30 transition">
                                        <td className="p-4">
                                            <span className="font-mono font-bold text-foreground px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs">
                                                {v.code}
                                            </span>
                                        </td>
                                        <td className="p-4 font-bold text-foreground text-sm">
                                            {v.discount_percent}%
                                        </td>
                                        <td className="p-4">
                                            {renderScopeBadge(v)}
                                        </td>
                                        <td className="p-4 text-muted-foreground">
                                            {v.used_count || 0} / {v.max_uses || '∞'} kali
                                        </td>
                                        <td className="p-4">
                                            <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                                                v.is_active ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'
                                            }`}>
                                                {v.is_active ? '● Aktif' : '○ Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    onClick={() => handleToggle(v)}
                                                    className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] transition cursor-pointer"
                                                >
                                                    {v.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(v)}
                                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                                                    title="Hapus Voucher"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Create Voucher dengan BookMultiSelector */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-xl sm:max-w-2xl w-full max-h-[92vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-border p-5 shrink-0 bg-muted/20">
                            <div>
                                <h3 className="text-base font-bold text-foreground">Buat Voucher Promo Baru</h3>
                                <p className="text-[11px] text-muted-foreground">Tentukan kode kupon, potongan harga, dan cakupan kitab yang berlaku.</p>
                            </div>
                            <button onClick={() => setIsCreateModalOpen(false)} className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Kode Voucher</label>
                                <input
                                    type="text"
                                    required
                                    value={voucherForm.code}
                                    onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })}
                                    placeholder="CONTOH: RAMADHAN2026 atau DISKONFIQIH"
                                    className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-primary/20"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Diskon (%)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        required
                                        value={voucherForm.discount_percent}
                                        onChange={(e) => setVoucherForm({ ...voucherForm, discount_percent: e.target.value })}
                                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Maksimal Pemakaian (Kali)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={voucherForm.max_uses}
                                        onChange={(e) => setVoucherForm({ ...voucherForm, max_uses: e.target.value })}
                                        className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            </div>

                            {/* Plafon Diskon & Minimal Belanja (Instrumen Perlindungan Margin) */}
                            <div className="grid grid-cols-2 gap-3 p-3.5 bg-muted/20 border border-border rounded-2xl">
                                <div>
                                    <label className="font-bold text-foreground block mb-1 text-[11px]">
                                        Plafon Maks. Diskon (Rp)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1000"
                                        value={voucherForm.max_discount_amount}
                                        onChange={(e) => setVoucherForm({ ...voucherForm, max_discount_amount: e.target.value })}
                                        placeholder="Contoh: 50000 (opsional)"
                                        className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-foreground text-xs"
                                    />
                                    <span className="text-[10px] text-muted-foreground mt-0.5 block">
                                        Membatasi nominal rupiah agar paket 1 tahun tidak rugi.
                                    </span>
                                </div>
                                <div>
                                    <label className="font-bold text-foreground block mb-1 text-[11px]">
                                        Min. Transaksi (Rp)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1000"
                                        value={voucherForm.min_purchase_amount}
                                        onChange={(e) => setVoucherForm({ ...voucherForm, min_purchase_amount: e.target.value })}
                                        placeholder="Contoh: 100000 (opsional)"
                                        className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-foreground text-xs"
                                    />
                                    <span className="text-[10px] text-muted-foreground mt-0.5 block">
                                        Syarat nilai belanja minimal untuk menggunakan kupon.
                                    </span>
                                </div>
                            </div>

                            {/* Pilihan Target Cakupan Voucher (Universal, Kitab Tertentu, Khusus VIP) */}
                            <div className="pt-2 border-t border-border/60 space-y-3">
                                <label className="font-bold text-foreground block">
                                    Target Cakupan Voucher
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { id: 'universal', label: '🌐 Universal', desc: 'Semua Transaksi' },
                                        { id: 'books', label: '📚 Kitab Tertentu', desc: 'Pilih Buku' },
                                        { id: 'vip', label: '👑 Khusus VIP', desc: 'Langganan Perpustakaan' }
                                    ].map(type => (
                                        <button
                                            key={type.id}
                                            type="button"
                                            onClick={() => setVoucherForm(prev => ({ ...prev, scope_type: type.id }))}
                                            className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
                                                voucherForm.scope_type === type.id
                                                    ? 'bg-primary/10 border-primary text-primary font-bold shadow-xs'
                                                    : 'bg-background border-border text-muted-foreground hover:bg-muted/30'
                                            }`}
                                        >
                                            <span className="text-xs">{type.label}</span>
                                            <span className="text-[10px] opacity-75 font-normal">{type.desc}</span>
                                        </button>
                                    ))}
                                </div>

                                {/* Opsi Jika Khusus VIP: Batasan Durasi Hari */}
                                {voucherForm.scope_type === 'vip' && (
                                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-2 animate-in fade-in">
                                        <label className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                                            Pilih Durasi Paket VIP yang Diizinkan:
                                        </label>
                                        <p className="text-[11px] text-muted-foreground">
                                            Centang durasi paket yang berhak mendapatkan diskon ini. Biarkan kosong jika berlaku untuk semua durasi.
                                        </p>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                                            {[
                                                { days: 30, label: '30 Hari (1 Bulan)' },
                                                { days: 90, label: '90 Hari (3 Bulan)' },
                                                { days: 180, label: '180 Hari (6 Bulan)' },
                                                { days: 365, label: '365 Hari (1 Tahun)' }
                                            ].map(tier => {
                                                const isChecked = voucherForm.allowed_vip_durations.includes(tier.days);
                                                return (
                                                    <label
                                                        key={tier.days}
                                                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                                                            isChecked 
                                                                ? 'bg-amber-500/20 border-amber-500 text-amber-900 dark:text-amber-200' 
                                                                : 'bg-card border-border text-muted-foreground'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setVoucherForm(prev => ({
                                                                        ...prev,
                                                                        allowed_vip_durations: [...prev.allowed_vip_durations, tier.days]
                                                                    }));
                                                                } else {
                                                                    setVoucherForm(prev => ({
                                                                        ...prev,
                                                                        allowed_vip_durations: prev.allowed_vip_durations.filter(d => d !== tier.days)
                                                                    }));
                                                                }
                                                            }}
                                                            className="rounded accent-amber-500 cursor-pointer"
                                                        />
                                                        <span>{tier.label}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Opsi Jika Kitab Tertentu: Tampilkan BookMultiSelector */}
                                {voucherForm.scope_type === 'books' && (
                                    <div className="pt-2 animate-in fade-in">
                                        <BookMultiSelector
                                            availableBooks={availableBooks}
                                            selectedSlugs={voucherForm.book_slugs}
                                            onChange={(slugs) => setVoucherForm(prev => ({ ...prev, book_slugs: slugs }))}
                                            allowUniversal={false}
                                            label="Pilih Kitab yang Berhak Menerima Kupon"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="py-2.5 px-4 rounded-xl bg-muted text-foreground font-bold text-xs hover:bg-muted/80 transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="py-2.5 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                                >
                                    {actionLoading && <Loader2 size={14} className="animate-spin" />}
                                    <span>{actionLoading ? 'Menyimpan...' : 'Simpan Voucher'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Alert & Konfirmasi Modern */}
            <ConfirmationModal
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                message={modalConfig.message}
                variant={modalConfig.variant}
                isAlert={modalConfig.isAlert}
                confirmText={modalConfig.confirmText}
                cancelText={modalConfig.cancelText}
                onConfirm={modalConfig.onConfirm}
                onCancel={modalConfig.onCancel}
            />
        </div>
    );
};

export default AdminVouchersPage;
