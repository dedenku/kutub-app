import React, { useState, useEffect } from 'react';
import { 
    DollarSign, 
    X, 
    Calendar, 
    CheckCircle2, 
    AlertCircle, 
    Loader2, 
    Calculator, 
    FileText, 
    User, 
    BookOpen, 
    Crown, 
    Clock, 
    Hash,
    HelpCircle
} from 'lucide-react';
import { formatBookTitleLatin } from '../../utils/accessMeta';

/**
 * EditOrderModal
 * Modal khusus Super Admin untuk:
 * 1. Mengubah rincian pesanan pembukuan (nominal, diskon, tanggal transaksi, status, kitab, catatan)
 * 2. Mencatat transaksi kas/manual baru ke laporan keuangan
 */
const EditOrderModal = ({
    isOpen,
    onClose,
    onSave,
    order = null, // Jika null, mode 'create' (catat transaksi manual)
    loading = false
}) => {
    const isEditMode = !!order;

    const [formData, setFormData] = useState({
        user_email: '',
        book_slug: 'all-books-vip',
        order_type: 'buy',
        duration_days: '',
        original_amount: '',
        discount_amount: 0,
        amount: '',
        status: 'confirmed',
        created_at: '',
        admin_note: ''
    });

    const [errorMsg, setErrorMsg] = useState('');

    // Inisialisasi formulir saat modal dibuka
    useEffect(() => {
        if (!isOpen) return;

        setErrorMsg('');
        if (order) {
            // Format tanggal UTC / ISO ke datetime-local string (YYYY-MM-DDTHH:mm)
            let formattedDate = '';
            if (order.created_at) {
                const d = new Date(order.created_at);
                if (!isNaN(d.getTime())) {
                    // Gunakan timezone lokal untuk input datetime-local
                    const tzOffset = d.getTimezoneOffset() * 60000;
                    const localISOTime = (new Date(d.getTime() - tzOffset)).toISOString().slice(0, 16);
                    formattedDate = localISOTime;
                }
            }

            setFormData({
                user_email: order.user_email || order.user_name || '',
                book_slug: order.book_slug || 'all-books-vip',
                order_type: order.order_type || (order.book_slug === 'all-books-vip' ? 'vip' : 'buy'),
                duration_days: order.duration_days ?? '',
                original_amount: order.original_amount ?? order.amount ?? 0,
                discount_amount: order.discount_amount ?? 0,
                amount: order.amount ?? 0,
                status: order.status || 'confirmed',
                created_at: formattedDate,
                admin_note: order.admin_note || ''
            });
        } else {
            // Mode Create Baru
            const now = new Date();
            const tzOffset = now.getTimezoneOffset() * 60000;
            const localISOTime = (new Date(now.getTime() - tzOffset)).toISOString().slice(0, 16);

            setFormData({
                user_email: '',
                book_slug: 'all-books-vip',
                order_type: 'vip',
                duration_days: 30,
                original_amount: '',
                discount_amount: 0,
                amount: '',
                status: 'confirmed',
                created_at: localISOTime,
                admin_note: 'Transaksi manual / kas dicatat oleh Super Admin'
            });
        }
    }, [isOpen, order]);

    if (!isOpen) return null;

    const handleAutoCalculateAmount = () => {
        const orig = parseFloat(formData.original_amount) || 0;
        const disc = parseFloat(formData.discount_amount) || 0;
        const net = Math.max(0, orig - disc);
        setFormData(prev => ({ ...prev, amount: net }));
    };

    const handleTypeChange = (newType) => {
        setFormData(prev => {
            let nextDuration = prev.duration_days;
            let nextSlug = prev.book_slug;

            if (newType === 'vip') {
                nextSlug = 'all-books-vip';
                if (!nextDuration) nextDuration = 30;
            } else if (newType === 'buy') {
                nextDuration = '';
            } else if (newType === 'rent') {
                if (!nextDuration) nextDuration = 30;
                if (nextSlug === 'all-books-vip') nextSlug = 'matan-taqrib';
            }

            return {
                ...prev,
                order_type: newType,
                book_slug: nextSlug,
                duration_days: nextDuration
            };
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!formData.user_email.trim()) {
            setErrorMsg('Email atau identitas santri harus diisi.');
            return;
        }

        const netAmount = parseFloat(formData.amount);
        if (isNaN(netAmount) || netAmount < 0) {
            setErrorMsg('Nominal bersih harus berupa angka valid (minimal 0).');
            return;
        }

        const origAmount = parseFloat(formData.original_amount);
        if (isNaN(origAmount) || origAmount < 0) {
            setErrorMsg('Nominal asli/bruto harus berupa angka valid.');
            return;
        }

        // Format tanggal kembali ke ISO
        let isoCreatedAt = null;
        if (formData.created_at) {
            const parsedDate = new Date(formData.created_at);
            if (!isNaN(parsedDate.getTime())) {
                isoCreatedAt = parsedDate.toISOString();
            }
        }

        const payload = {
            user_email: formData.user_email.trim(),
            book_slug: formData.book_slug.trim(),
            order_type: formData.order_type,
            duration_days: formData.order_type === 'buy' ? null : (parseInt(formData.duration_days, 10) || null),
            original_amount: origAmount,
            discount_amount: parseFloat(formData.discount_amount) || 0,
            amount: netAmount,
            status: formData.status,
            created_at: isoCreatedAt,
            admin_note: formData.admin_note.trim()
        };

        onSave(payload);
    };

    const quickBooks = [
        { slug: 'all-books-vip', label: '👑 Paket VIP (Semua Kitab)' },
        { slug: 'matan-taqrib', label: 'Matan Taqrib' },
        { slug: 'safinatun-najah', label: 'Safinatun Najah' },
        { slug: 'fathul-qorib', label: 'Fathul Qorib' },
        { slug: 'jurumiyah', label: 'Matan Al-Ajurrumiyyah' },
        { slug: 'imrithi', label: 'Nazham Al-Imrithi' },
        { slug: 'alfiyah', label: 'Alfiyah Ibnu Malik' }
    ];

    return (
        <div 
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={(e) => {
                if (e.target === e.currentTarget && !loading) onClose();
            }}
        >
            <div 
                className="bg-card border border-border w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-border/80 bg-muted/20">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                            <DollarSign size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-foreground">
                                {isEditMode ? 'Edit Data Transaksi & Pembukuan' : 'Catat Transaksi Manual / Kas'}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {isEditMode ? (
                                    <>No. Order: <span className="font-mono font-bold text-foreground">{order?.order_number}</span></>
                                ) : (
                                    'Pencatatan langsung transaksi sewa/beli offline'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body Form */}
                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
                    {errorMsg && (
                        <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive font-medium flex items-center gap-2">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* Informasi Dasar: Santri & Status */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground flex items-center gap-1.5">
                                <User size={13} className="text-primary" />
                                <span>Email / Identitas Santri *</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.user_email}
                                onChange={(e) => setFormData({ ...formData, user_email: e.target.value })}
                                placeholder="santri@pesantren.com"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:outline-hidden text-foreground text-xs"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground flex items-center gap-1.5">
                                <CheckCircle2 size={13} className="text-emerald-500" />
                                <span>Status Transaksi</span>
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:outline-hidden text-foreground text-xs font-semibold cursor-pointer"
                            >
                                <option value="confirmed">✅ Terkonfirmasi (Masuk Omzet)</option>
                                <option value="pending">⏳ Menunggu Konfirmasi</option>
                                <option value="rejected">❌ Ditolak</option>
                                <option value="cancelled">🚫 Dibatalkan</option>
                            </select>
                        </div>
                    </div>

                    {/* Tipe Transaksi & Kitab */}
                    <div className="space-y-3 p-4 rounded-2xl bg-muted/40 border border-border/80">
                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground block">
                                Jenis Transaksi
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('vip')}
                                    className={`py-2 px-3 rounded-xl border text-center font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                        formData.order_type === 'vip'
                                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 shadow-xs'
                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                    }`}
                                >
                                    <Crown size={13} />
                                    <span>Langganan VIP</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('buy')}
                                    className={`py-2 px-3 rounded-xl border text-center font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                        formData.order_type === 'buy'
                                            ? 'bg-purple-500/15 border-purple-500/40 text-purple-700 dark:text-purple-300 shadow-xs'
                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                    }`}
                                >
                                    <BookOpen size={13} />
                                    <span>Beli Permanen</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('rent')}
                                    className={`py-2 px-3 rounded-xl border text-center font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                        formData.order_type === 'rent'
                                            ? 'bg-blue-500/15 border-blue-500/40 text-blue-700 dark:text-blue-300 shadow-xs'
                                            : 'bg-card border-border hover:bg-muted text-muted-foreground'
                                    }`}
                                >
                                    <Clock size={13} />
                                    <span>Sewa Waktu</span>
                                </button>
                            </div>
                        </div>

                        {/* Pilihan Kitab */}
                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground flex items-center justify-between">
                                <span>Pilihan Kitab / Slug</span>
                                <span className="text-[10px] text-muted-foreground font-normal">
                                    {formData.book_slug === 'all-books-vip' ? 'Akses semua kitab' : formatBookTitleLatin(formData.book_slug)}
                                </span>
                            </label>
                            <input
                                type="text"
                                value={formData.book_slug}
                                onChange={(e) => setFormData({ ...formData, book_slug: e.target.value })}
                                placeholder="Contoh: matan-taqrib atau all-books-vip"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:outline-hidden text-foreground text-xs font-mono"
                            />
                            {/* Quick chip options */}
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {quickBooks.map(b => (
                                    <button
                                        key={b.slug}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, book_slug: b.slug }))}
                                        className={`px-2 py-1 rounded-lg border text-[10px] font-semibold transition cursor-pointer ${
                                            formData.book_slug === b.slug
                                                ? 'bg-primary/10 border-primary text-primary'
                                                : 'bg-background border-border text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {b.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Durasi Sewa / VIP jika relevan */}
                        {formData.order_type !== 'buy' && (
                            <div className="space-y-1.5 pt-1">
                                <label className="font-bold text-foreground flex items-center justify-between">
                                    <span>Durasi Akses (Hari)</span>
                                    <span className="text-[10px] text-muted-foreground">
                                        Masa aktif berlaku untuk paket sewa/VIP
                                    </span>
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.duration_days}
                                        onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                                        placeholder="Jumlah hari..."
                                        className="w-32 px-3 py-2 rounded-xl bg-background border border-border text-foreground font-mono font-bold text-xs"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                        {[7, 30, 90, 180, 365].map(d => (
                                            <button
                                                key={d}
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, duration_days: d }))}
                                                className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                                                    Number(formData.duration_days) === d
                                                        ? 'bg-primary text-primary-foreground border-primary'
                                                        : 'bg-background border-border text-muted-foreground hover:bg-muted'
                                                }`}
                                            >
                                                {d} Hari
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Rincian Keuangan */}
                    <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-foreground text-xs flex items-center gap-1.5">
                                <DollarSign size={14} className="text-emerald-500" />
                                <span>Rincian Pembukuan Keuangan</span>
                            </span>
                            <button
                                type="button"
                                onClick={handleAutoCalculateAmount}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                title="Hitung Nominal Bersih = Asli - Diskon"
                            >
                                <Calculator size={12} />
                                <span>Hitung Bersih (Asli - Diskon)</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] text-muted-foreground block">
                                    Harga Asli (Rp)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={formData.original_amount}
                                    onChange={(e) => setFormData({ ...formData, original_amount: e.target.value })}
                                    placeholder="0"
                                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-mono font-bold text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[11px] text-muted-foreground block">
                                    Diskon / Voucher (Rp)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.discount_amount}
                                    onChange={(e) => setFormData({ ...formData, discount_amount: e.target.value })}
                                    placeholder="0"
                                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground font-mono font-bold text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-foreground block">
                                    Nominal Bersih / Omzet (Rp) *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    placeholder="0"
                                    className="w-full px-3 py-2 rounded-xl bg-primary/5 border border-primary/40 text-foreground font-mono font-black text-xs"
                                />
                            </div>
                        </div>

                        <p className="text-[10px] text-muted-foreground italic">
                            * Nominal bersih adalah angka yang dihitung ke total omzet laporan keuangan.
                        </p>
                    </div>

                    {/* Tanggal Transaksi & Catatan Super Admin */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground flex items-center gap-1.5">
                                <Calendar size={13} className="text-primary" />
                                <span>Tanggal & Jam Transaksi</span>
                            </label>
                            <input
                                type="datetime-local"
                                value={formData.created_at}
                                onChange={(e) => setFormData({ ...formData, created_at: e.target.value })}
                                className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-foreground text-xs font-mono"
                            />
                            <span className="text-[10px] text-muted-foreground block">
                                Memungkinkan koreksi tanggal pembukuan jika diperlukan.
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="font-bold text-foreground flex items-center gap-1.5">
                                <FileText size={13} className="text-primary" />
                                <span>Catatan Super Admin</span>
                            </label>
                            <textarea
                                rows="2"
                                value={formData.admin_note}
                                onChange={(e) => setFormData({ ...formData, admin_note: e.target.value })}
                                placeholder="Alasan koreksi data atau informasi transaksi kas..."
                                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-foreground text-xs"
                            />
                        </div>
                    </div>
                </form>

                {/* Footer Actions */}
                <div className="flex items-center justify-between p-4 border-t border-border/80 bg-muted/20">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 rounded-2xl border border-border bg-card hover:bg-muted text-muted-foreground font-bold text-xs transition cursor-pointer"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                        {loading && <Loader2 size={14} className="animate-spin" />}
                        <span>{isEditMode ? 'Simpan Perubahan' : 'Catat Transaksi'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EditOrderModal;
