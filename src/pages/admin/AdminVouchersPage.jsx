import React, { useState, useEffect } from 'react';
import { Ticket, Plus, RefreshCw, CheckCircle2, XCircle, Loader2, X } from 'lucide-react';
import { fetchVouchers, createVoucher, toggleVoucherStatus } from '../../utils/adminService';
import { fetchBooksFromSupabase } from '../../utils/supabaseBookService';
import { useAdminRole } from '../../hooks/useAdminRole';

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
        book_slug: '',
        discount_percent: 20,
        max_uses: 100
    });
    const [actionLoading, setActionLoading] = useState(false);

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
        try {
            await createVoucher({
                code: voucherForm.code.toUpperCase().trim(),
                book_slug: voucherForm.book_slug || null,
                discount_percent: Math.min(100, Math.max(1, parseInt(voucherForm.discount_percent, 10) || 10)),
                max_uses: parseInt(voucherForm.max_uses, 10) || 50,
                is_active: true
            });
            alert('Voucher berhasil dibuat!');
            setIsCreateModalOpen(false);
            setVoucherForm({ code: '', book_slug: '', discount_percent: 20, max_uses: 100 });
            loadVouchers();
        } catch (err) {
            alert('Gagal membuat voucher: ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleToggle = async (v) => {
        try {
            await toggleVoucherStatus(v.id, !v.is_active);
            loadVouchers();
        } catch (err) {
            alert('Gagal mengubah status voucher: ' + err.message);
        }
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
                        onClick={() => setIsCreateModalOpen(true)}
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
                                        <td className="p-4 font-semibold text-foreground">
                                            {v.book_slug ? `Kitab ${v.book_slug}` : '🌐 Semua Kitab'}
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
                                            <button
                                                onClick={() => handleToggle(v)}
                                                className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-bold text-[11px] transition cursor-pointer"
                                            >
                                                {v.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Create Voucher */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-card border border-border max-w-md w-full p-6 rounded-3xl shadow-2xl space-y-4 animate-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h3 className="text-base font-bold text-foreground">Buat Voucher Promo Baru</h3>
                            <button onClick={() => setIsCreateModalOpen(false)} className="p-2 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Kode Voucher</label>
                                <input
                                    type="text"
                                    required
                                    value={voucherForm.code}
                                    onChange={(e) => setVoucherForm({ ...voucherForm, code: e.target.value.toUpperCase() })}
                                    placeholder="CONTOH: RAMADHAN2026"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-mono font-bold uppercase"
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
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="font-bold text-muted-foreground block mb-1">Maksimal Pemakaian</label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={voucherForm.max_uses}
                                        onChange={(e) => setVoucherForm({ ...voucherForm, max_uses: e.target.value })}
                                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-bold"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="font-bold text-muted-foreground block mb-1">Berlaku Khusus Kitab</label>
                                <select
                                    value={voucherForm.book_slug}
                                    onChange={(e) => setVoucherForm({ ...voucherForm, book_slug: e.target.value })}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground font-semibold"
                                >
                                    <option value="">🌐 Semua Kitab (Universal)</option>
                                    {availableBooks.map(b => (
                                        <option key={b.slug} value={b.slug}>
                                            📖 {b.title} ({b.slug})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="py-2 px-4 rounded-xl bg-muted text-foreground font-bold text-xs cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="py-2 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs cursor-pointer shadow-xs"
                                >
                                    {actionLoading ? 'Menyimpan...' : 'Simpan Voucher'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminVouchersPage;
