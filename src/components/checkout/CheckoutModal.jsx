import React, { useState } from 'react';
import {
    X,
    BookOpen,
    Crown,
    CheckCircle2,
    Clock,
    Sparkles,
    CreditCard,
    MessageCircle,
    Copy,
    Check,
    AlertCircle,
    ShieldCheck,
    Loader2,
    Tag,
    ChevronRight,
    QrCode,
    Download,
    ZoomIn,
    Eye
} from 'lucide-react';
import { formatRupiah } from '../../utils/pricing';
import { appConfig } from '../../config/app-config';
import { createInAppOrder, generateWhatsAppOrderUrl, validateVoucher } from '../../utils/orderService';
import { fetchAppSettings } from '../../utils/appSettingsService';
import QrisZoomModal from './QrisZoomModal';

export const CheckoutModal = ({
    isOpen,
    onClose,
    book,
    plan,
    user,
    onOrderSuccess
}) => {
    const [paymentMethod, setPaymentMethod] = useState('bca');
    const [voucherCode, setVoucherCode] = useState('');
    const [voucherDiscount, setVoucherDiscount] = useState(0);
    const [voucherMessage, setVoucherMessage] = useState(null);
    const [isApplyingVoucher, setIsApplyingVoucher] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);
    const [copiedAccount, setCopiedAccount] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);
    const [dynamicSettings, setDynamicSettings] = useState(null);
    const [isZoomQris, setIsZoomQris] = useState(false);

    // Fungsi unduh gambar QRIS ke perangkat santri
    const handleDownloadQris = async (imgUrl, filename = 'QRIS-Pembayaran-Sorogan.png') => {
        try {
            const response = await fetch(imgUrl);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            const link = document.createElement('a');
            link.href = imgUrl;
            link.download = filename;
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    // Ambil daftar rekening dinamis dari setelan sistem admin (Hooks selalu di paling atas)
    const bankAccounts = React.useMemo(() => {
        if (dynamicSettings?.bankAccounts && Array.isArray(dynamicSettings.bankAccounts) && dynamicSettings.bankAccounts.length > 0) {
            return dynamicSettings.bankAccounts;
        }
        if (dynamicSettings?.bankName) {
            return [
                { 
                    id: 'primary', 
                    name: dynamicSettings.bankName, 
                    number: dynamicSettings.accountNumber || '123-456-7890', 
                    holder: dynamicSettings.accountHolder || 'PP AL-HIJAZIYYAH / SOROGAN', 
                    icon: '🏦' 
                }
            ];
        }
        return [
            { id: 'bca', name: 'Bank Central Asia (BCA)', number: '123-456-7890', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
            { id: 'bri', name: 'Bank BRI', number: '0987-6543-2109', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🏦' },
            { id: 'bsi', name: 'Bank Syariah Indonesia (BSI)', number: '7123-456-789', holder: 'Pondok Pesantren / Pengelola Sorogan', icon: '🕌' },
            { id: 'qris', name: 'QRIS All Payment', number: 'SCAN QRIS', holder: 'KUTUB SOROGAN DIGITAL', icon: '📱', qrisImage: '/QRIS/QRIS-Gopay.png' }
        ];
    }, [dynamicSettings]);

    // Sinkronkan metode pembayaran terpilih dengan rekening yang tersedia
    React.useEffect(() => {
        if (bankAccounts.length > 0 && !bankAccounts.some(b => b.id === paymentMethod)) {
            setPaymentMethod(bankAccounts[0].id);
        }
    }, [bankAccounts, paymentMethod]);

    React.useEffect(() => {
        if (isOpen) {
            fetchAppSettings().then(data => {
                if (data) setDynamicSettings(data);
            }).catch(() => {});
        }
    }, [isOpen]);

    // Reset state saat modal ditutup atau ganti paket
    React.useEffect(() => {
        if (!isOpen) {
            setCreatedOrder(null);
            setErrorMsg(null);
            setVoucherCode('');
            setVoucherDiscount(0);
            setVoucherMessage(null);
            setIsZoomQris(false);
        }
    }, [isOpen]);

    // EARLY RETURN HANYA BOLEH SETELAH SEMUA HOOKS DI ATAS DIEKSEKUSI
    if (!isOpen || !plan) return null;

    const isVip = Boolean(
        plan.isAllBooks || 
        plan.id?.startsWith('vip_') || 
        plan.id === 'all_books_month' || 
        plan.id === 'all_books_lifetime' ||
        (plan.label && plan.label.toLowerCase().includes('vip'))
    );
    const durationLabel = plan.durationDays ? ` (${plan.durationDays} Hari)` : '';
    const bookTitle = isVip ? `Akses Semua Kitab - VIP Perpustakaan${durationLabel}` : (book?.title || 'Kitab Pilihan');
    const originalPrice = plan.price || 0;
    const finalPrice = Math.max(0, originalPrice - voucherDiscount);

    const currentBank = bankAccounts.find(b => b.id === paymentMethod) || bankAccounts[0] || {
        id: 'default',
        name: 'Transfer Bank',
        number: '-',
        holder: '-',
        icon: '🏦'
    };

    const isQris = Boolean(
        currentBank.qrisImage || 
        currentBank.id === 'qris' || 
        (currentBank.name && currentBank.name.toLowerCase().includes('qris'))
    );
    const qrisImageUrl = currentBank.qrisImage || '/QRIS/QRIS-Gopay.png';

    const handleCopy = (text, type) => {
        navigator.clipboard.writeText(text);
        setCopiedAccount(type);
        setTimeout(() => setCopiedAccount(null), 2000);
    };

    const handleApplyVoucher = async () => {
        if (!voucherCode.trim()) return;
        setIsApplyingVoucher(true);
        setVoucherMessage(null);

        try {
            const res = await validateVoucher({
                code: voucherCode,
                bookSlug: isVip ? 'all-books-vip' : book?.slug,
                orderType: isVip ? 'vip' : (plan.durationDays ? 'rent' : 'buy'),
                durationDays: plan.durationDays || (isVip ? 30 : null),
                originalPrice
            });

            if (res.isValid) {
                setVoucherDiscount(res.discountAmount || 0);
                setVoucherMessage({ type: 'success', text: res.message });
            } else {
                setVoucherDiscount(0);
                setVoucherMessage({ type: 'error', text: res.message });
            }
        } catch (err) {
            setVoucherDiscount(0);
            setVoucherMessage({ type: 'error', text: 'Terjadi kesalahan saat memvalidasi kupon.' });
        } finally {
            setIsApplyingVoucher(false);
        }
    };

    const handleCreateOrderAndOpenWhatsApp = async () => {
        if (!user) {
            setErrorMsg('Silakan login terlebih dahulu untuk membuat pesanan.');
            return;
        }

        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            const orderResult = await createInAppOrder({
                bookSlug: book?.slug || 'matan-taqrib',
                bookTitle: bookTitle,
                plan: plan,
                user: user,
                paymentMethod: paymentMethod,
                voucherCode: voucherCode,
                discountAmount: voucherDiscount
            });

            setCreatedOrder(orderResult);

            const waUrl = generateWhatsAppOrderUrl({
                orderNumber: orderResult.order_number,
                bookTitle: bookTitle,
                planLabel: plan.label,
                amount: finalPrice,
                userName: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri',
                userEmail: user?.email || '-',
                adminPhoneOverride: dynamicSettings?.adminWaNumber,
                paymentMethodName: `${currentBank.name} (${currentBank.number})`
            });

            if (onOrderSuccess) onOrderSuccess(orderResult);
            window.open(waUrl, '_blank');
        } catch (err) {
            console.error('Failed to create order:', err);
            setErrorMsg(err.message || 'Terjadi kesalahan saat memproses pesanan. Silakan coba lagi.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
                {/* HEADER */}
                <div className="px-5 py-4 border-b border-border/80 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-primary/20 text-primary">
                            {isVip ? <Crown className="w-5 h-5 text-amber-500" /> : <BookOpen className="w-5 h-5" />}
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">
                                {createdOrder ? 'Pesanan Berhasil Dibuat!' : 'Checkout & Aktivasi Akses'}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {createdOrder ? 'Langkah terakhir: Kirim bukti pembayaran via WhatsApp' : 'Proses instan tanpa repot upload berkas'}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* BODY */}
                <div className="p-5 overflow-y-auto space-y-4 text-sm">
                    {createdOrder ? (
                        <div className="space-y-4 animate-scale-in">
                            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-center space-y-2">
                                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle2 className="w-7 h-7" />
                                </div>
                                <h4 className="font-bold text-base">Invoice Resmi Terbit!</h4>
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-background border border-emerald-500/40 text-foreground font-mono font-bold text-sm">
                                    <span>{createdOrder.order_number}</span>
                                    <button 
                                        onClick={() => handleCopy(createdOrder.order_number, 'order')}
                                        className="text-xs text-muted-foreground hover:text-primary transition-colors"
                                    >
                                        {copiedAccount === 'order' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Pesanan Anda telah tercatat dengan status <span className="font-semibold text-amber-600 dark:text-amber-400">Menunggu Verifikasi</span>.
                                </p>
                            </div>

                            <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-3">
                                <h5 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
                                    <MessageCircle className="w-4 h-4 text-emerald-500" />
                                    Langkah Konfirmasi WhatsApp
                                </h5>
                                <ol className="list-decimal list-inside space-y-1.5 text-xs text-muted-foreground leading-relaxed">
                                    <li>Transfer total tagihan <strong>{formatRupiah(finalPrice)}</strong> ke rekening di bawah.</li>
                                    <li>Klik tombol hijau <strong>"Kirim Bukti via WhatsApp"</strong> di bawah.</li>
                                    <li>Kirim foto/screenshot struk transfer langsung ke chat WhatsApp Admin.</li>
                                    <li>Admin akan memverifikasi dan membuka akses kitab Anda seketika!</li>
                                </ol>
                            </div>

                            {isQris ? (
                                <div className="p-3.5 rounded-2xl bg-card border border-primary/30 shadow-xs space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-foreground flex items-center gap-1.5">
                                            <QrCode className="w-4 h-4 text-primary" />
                                            <span>Scan / Unduh QRIS Pembayaran:</span>
                                        </span>
                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                            Semua Bank & E-Wallet
                                        </span>
                                    </div>
                                    <div className="bg-white p-2.5 rounded-xl border border-border flex flex-col items-center justify-center">
                                        <img 
                                            src={qrisImageUrl} 
                                            alt="QRIS Pembayaran"
                                            className="w-40 sm:w-48 h-auto object-contain rounded-lg cursor-pointer transition-transform duration-150 hover:scale-[1.02]"
                                            onClick={() => setIsZoomQris(true)}
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadQris(qrisImageUrl, `QRIS-Sorogan-${createdOrder.order_number}.png`)}
                                            className="flex-1 py-2 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                        >
                                            <Download size={14} />
                                            <span>Download Gambar QRIS</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsZoomQris(true)}
                                            className="py-2 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer border border-border"
                                        >
                                            <ZoomIn size={14} />
                                            <span>Perbesar</span>
                                        </button>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground text-center">
                                        Atas Nama: <strong className="text-foreground">{currentBank.holder}</strong>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>Rekening Tujuan:</span>
                                        <span className="font-bold text-foreground">{currentBank.name}</span>
                                    </div>
                                    <div className="flex items-center justify-between p-2 rounded-lg bg-muted/60 font-mono text-sm font-bold text-foreground">
                                        <span>{currentBank.number}</span>
                                        <button 
                                            onClick={() => handleCopy(currentBank.number, 'bank')}
                                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
                                        >
                                            {copiedAccount === 'bank' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                            Salin No. Rek
                                        </button>
                                    </div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Atas Nama: <strong className="text-foreground">{currentBank.holder}</strong>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2.5">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                            {plan.badge || 'Paket Belajar'}
                                        </span>
                                        <h4 className="font-bold text-foreground text-sm mt-1">{bookTitle}</h4>
                                        <p className="text-xs text-muted-foreground">{plan.label}</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-base font-extrabold text-foreground">{formatRupiah(finalPrice)}</div>
                                        {voucherDiscount > 0 && (
                                            <div className="text-[11px] line-through text-muted-foreground">{formatRupiah(originalPrice)}</div>
                                        )}
                                    </div>
                                </div>
                                {plan.description && (
                                    <p className="text-xs text-muted-foreground/90 pt-1 border-t border-border/60">
                                        {plan.description}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center justify-between">
                                    <span>Pilih Rekening Tujuan</span>
                                    <span className="text-[10px] text-muted-foreground normal-case">Tersedia Bank & QRIS</span>
                                </label>
                                <div className={`grid ${bankAccounts.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
                                    {bankAccounts.map(b => {
                                        const isSelected = paymentMethod === b.id;
                                        return (
                                            <button
                                                key={b.id}
                                                type="button"
                                                onClick={() => setPaymentMethod(b.id)}
                                                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                                    isSelected 
                                                        ? 'bg-primary/10 border-primary shadow-xs text-foreground ring-1 ring-primary' 
                                                        : 'bg-card border-border text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                                }`}
                                            >
                                                <span className="text-lg">{b.icon || '🏦'}</span>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs truncate">{b.name}</div>
                                                    <div className="text-[10px] opacity-75 font-mono truncate">{b.number}</div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {isQris ? (
                                <div className="p-3.5 rounded-2xl bg-card border border-primary/30 shadow-xs space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-foreground flex items-center gap-1.5">
                                            <QrCode className="w-4 h-4 text-primary" />
                                            <span>Scan QRIS Resmi</span>
                                        </span>
                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                            BCA, Mandiri, BRI, BSI & E-Wallet
                                        </span>
                                    </div>

                                    {/* Preview Gambar QRIS */}
                                    <div className="bg-white p-2.5 rounded-xl border border-border flex flex-col items-center justify-center relative group">
                                        <img 
                                            src={qrisImageUrl} 
                                            alt="QRIS Pembayaran"
                                            className="w-44 sm:w-52 h-auto max-h-60 object-contain rounded-lg cursor-pointer transition-transform duration-200 group-hover:scale-[1.02]"
                                            onClick={() => setIsZoomQris(true)}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setIsZoomQris(true)}
                                            className="absolute bottom-4 bg-black/75 hover:bg-black text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg backdrop-blur-xs flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                                        >
                                            <ZoomIn size={12} />
                                            <span>Klik perbesar QRIS</span>
                                        </button>
                                    </div>

                                    {/* Tombol Download QRIS & Lihat Penuh */}
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadQris(qrisImageUrl, 'QRIS-Pembayaran-Sorogan.png')}
                                            className="flex-1 py-2 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                        >
                                            <Download size={14} />
                                            <span>Download Gambar QRIS</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsZoomQris(true)}
                                            className="py-2 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer border border-border"
                                        >
                                            <Eye size={14} />
                                            <span>Perbesar</span>
                                        </button>
                                    </div>

                                    <div className="text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-xl border border-border/50 space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span>Atas Nama:</span>
                                            <strong className="text-foreground">{currentBank.holder}</strong>
                                        </div>
                                        <p className="text-[10px] text-muted-foreground/90 leading-relaxed pt-1 border-t border-border/40">
                                            📲 <strong>Tips Santri di HP:</strong> Download gambar di atas, lalu buka m-Banking (BCA, Mandiri, BRI, BSI) atau e-Wallet (GoPay, Dana, OVO, ShopeePay), pilih menu <strong>Scan QRIS</strong> lalu unggah gambar dari Galeri HP Anda.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-3 rounded-xl bg-muted/60 border border-border space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">Nomor Rekening:</span>
                                        <button 
                                            onClick={() => handleCopy(currentBank.number, 'box')}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                                        >
                                            {copiedAccount === 'box' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                            {copiedAccount === 'box' ? 'Tersalin!' : 'Salin Nomor'}
                                        </button>
                                    </div>
                                    <div className="font-mono font-extrabold text-sm text-foreground tracking-wide">
                                        {currentBank.number}
                                    </div>
                                    <div className="text-[11px] text-muted-foreground">
                                        A.N: <strong className="text-foreground">{currentBank.holder}</strong>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                                    <Tag className="w-3.5 h-3.5 text-primary" />
                                    <span>Punya Kode Kupon / Voucher?</span>
                                </label>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        placeholder="Contoh: SANTRIBARU" 
                                        value={voucherCode}
                                        onChange={(e) => setVoucherCode(e.target.value)}
                                        className="flex-1 px-3 py-2 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary uppercase font-mono font-bold"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleApplyVoucher}
                                        disabled={isApplyingVoucher || !voucherCode.trim()}
                                        className="px-3.5 py-2 text-xs font-bold rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors disabled:opacity-50 flex items-center gap-1"
                                    >
                                        {isApplyingVoucher ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Gunakan'}
                                    </button>
                                </div>
                                {voucherMessage && (
                                    <div className={`text-[11px] font-medium ${voucherMessage.type === "success" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                                        {voucherMessage.text}
                                    </div>
                                )}
                            </div>

                            {errorMsg && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] leading-relaxed">
                                <ShieldCheck className="w-4 h-4 shrink-0 text-blue-500 mt-0.5" />
                                <span>
                                    <strong>Hemat & Praktis:</strong> Anda tidak perlu mengunggah berkas foto ke web. Struk transfer cukup dikirimkan langsung ke chat WhatsApp Admin.
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* FOOTER */}
                <div className="p-4 border-t border-border bg-card/80 flex items-center gap-3">
                    {createdOrder ? (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-muted transition-colors"
                            >
                                Selesai
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const waUrl = generateWhatsAppOrderUrl({
                                        orderNumber: createdOrder.order_number,
                                        bookTitle: bookTitle,
                                        planLabel: plan.label,
                                        amount: finalPrice,
                                        userName: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri',
                                        userEmail: user?.email || '-',
                                        adminPhoneOverride: dynamicSettings?.adminWaNumber,
                                        paymentMethodName: `${currentBank.name} (${currentBank.number})`
                                    });
                                    window.open(waUrl, '_blank');
                                }}
                                className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                            >
                                <MessageCircle className="w-4 h-4" />
                                Kirim Bukti via WhatsApp
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="px-4 py-2.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleCreateOrderAndOpenWhatsApp}
                                disabled={isSubmitting}
                                className="flex-1 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Membuat Invoice...</span>
                                    </>
                                ) : (
                                    <>
                                        <MessageCircle className="w-4 h-4" />
                                        <span>Buat Pesanan & Bayar via WA ({formatRupiah(finalPrice)})</span>
                                    </>
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Modal Zoom Gambar QRIS Layar Penuh Modular */}
            <QrisZoomModal
                isOpen={isZoomQris}
                onClose={() => setIsZoomQris(false)}
                qrisImageUrl={qrisImageUrl}
                bankName={currentBank?.name}
                accountHolder={currentBank?.holder}
                onDownload={handleDownloadQris}
            />
        </div>
    );
};