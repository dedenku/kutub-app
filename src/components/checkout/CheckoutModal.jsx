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
    QrCode
} from 'lucide-react';
import { formatRupiah } from '../../utils/pricing';
import { appConfig } from '../../config/app-config';
import { createInAppOrder, generateWhatsAppOrderUrl } from '../../utils/orderService';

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

    if (!isOpen || !plan) return null;

    const isVip = plan.isAllBooks || plan.id === 'all_books_month' || plan.id === 'all_books_lifetime';
    const bookTitle = isVip ? 'Akses Semua Kitab (VIP Perpustakaan)' : (book?.title || 'Kitab Pilihan');
    const originalPrice = plan.price || 0;
    const finalPrice = Math.max(0, originalPrice - voucherDiscount);

    const bankAccounts = [
        { id: 'bca', name: 'Bank BCA', number: '1234567890', holder: 'PP AL-HIJAZIYYAH', icon: '🏦' },
        { id: 'bri', name: 'Bank BRI', number: '098765432109876', holder: 'PP AL-HIJAZIYYAH', icon: '🏦' },
        { id: 'bsi', name: 'Bank Syariah BSI', number: '7123456789', holder: 'PP AL-HIJAZIYYAH', icon: '🕌' },
        { id: 'qris', name: 'QRIS All Payment', number: 'SCAN QRIS', holder: 'KUTUB SOROGAN DIGITAL', icon: '📱' }
    ];

    const currentBank = bankAccounts.find(b => b.id === paymentMethod) || bankAccounts[0];

    const handleCopy = (text, type) => {
        navigator.clipboard.writeText(text);
        setCopiedAccount(type);
        setTimeout(() => setCopiedAccount(null), 2000);
    };

    const handleApplyVoucher = () => {
        if (!voucherCode.trim()) return;
        setIsApplyingVoucher(true);
        setVoucherMessage(null);

        setTimeout(() => {
            const code = voucherCode.trim().toUpperCase();
            if (code === 'SANTRIBARU' || code === 'BERKAHRAMADHAN') {
                const discount = Math.round(originalPrice * 0.2);
                setVoucherDiscount(discount);
                setVoucherMessage({ type: 'success', text: 'Kupon diterapkan! Diskon 20% (-' + formatRupiah(discount) + ')' });
            } else if (code === 'DISKON5RB') {
                const discount = Math.min(5000, originalPrice);
                setVoucherDiscount(discount);
                setVoucherMessage({ type: 'success', text: 'Kupon diterapkan! Potongan Rp 5.000' });
            } else {
                setVoucherDiscount(0);
                setVoucherMessage({ type: 'error', text: 'Kode kupon tidak valid atau telah berakhir.' });
            }
            setIsApplyingVoucher(false);
        }, 300);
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
                userEmail: user?.email || '-'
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

                            <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Rekening Tujuan:</span>
                                    <span className="font-bold text-foreground">{currentBank.name}</span>
                                </div>
                                <div className="flex items-center justify-between p-2 rounded-lg bg-muted/60 font-mono text-sm font-bold text-foreground">
                                    <span>{currentBank.number}</span>
                                    <button 
                                        onClick={() => handleCopy(currentBank.number, 'bank')}
                                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                    >
                                        {copiedAccount === 'bank' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                        Salin No. Rek
                                    </button>
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                    Atas Nama: <strong className="text-foreground">{currentBank.holder}</strong>
                                </div>
                            </div>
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
                                <div className="grid grid-cols-2 gap-2">
                                    {bankAccounts.map(b => {
                                        const isSelected = paymentMethod === b.id;
                                        return (
                                            <button
                                                key={b.id}
                                                type="button"
                                                onClick={() => setPaymentMethod(b.id)}
                                                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                                    isSelected 
                                                        ? 'bg-primary/10 border-primary shadow-sm text-foreground ring-1 ring-primary' 
                                                        : 'bg-card border-border text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                                }`}
                                            >
                                                <span className="text-lg">{b.icon}</span>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-xs truncate">{b.name}</div>
                                                    <div className="text-[10px] opacity-75 font-mono truncate">{b.number}</div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="p-3 rounded-xl bg-muted/60 border border-border space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">Nomor Rekening / QRIS:</span>
                                    <button 
                                        onClick={() => handleCopy(currentBank.number, 'box')}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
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
                                        userEmail: user?.email || '-'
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
        </div>
    );
};