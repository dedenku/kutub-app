import React, { useState, useEffect, useContext } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLibrary } from '../../hooks/useLibrary';
import { AppContext } from '../../contexts/AppContext';
import { formatArabicNumerals } from '../../lib/utils';
import { getBookPricing, formatRupiah } from '../../utils/pricing';
import { appConfig } from '../../config/app-config';
import {
    X, BookOpen, Crown, Clock, CheckCircle2, AlertTriangle, 
    ChevronRight, Sparkles, RefreshCw, MessageSquare, 
    BookMarked, Layers, Hourglass, ShieldCheck, Receipt
} from 'lucide-react';
import { CheckoutModal } from '../checkout/CheckoutModal';

// Helper perhitungan waktu presisi (hari, jam, menit, detik)
function calculateTimeLeft(expiresAt) {
    if (!expiresAt) return null;
    const target = new Date(expiresAt).getTime();
    const now = Date.now();
    const diff = target - now;

    if (diff <= 0) {
        return { isExpired: true, days: 0, hours: 0, minutes: 0, seconds: 0, isUnder24Hours: true };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
        isExpired: false,
        totalSeconds,
        days,
        hours,
        minutes,
        seconds,
        isUnder24Hours: days === 0
    };
}

// Komponen Real-time Digital Countdown yang Responsif
const RentalDigitalCountdown = ({ expiresAt }) => {
    const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(expiresAt));

    useEffect(() => {
        if (!expiresAt) return;
        const updateTimer = () => setTimeLeft(calculateTimeLeft(expiresAt));
        updateTimer();
        const intervalId = setInterval(updateTimer, 1000);
        return () => clearInterval(intervalId);
    }, [expiresAt]);

    if (!timeLeft) return null;
    
    if (timeLeft.isExpired) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400 text-[11px] font-bold border border-red-500/30">
                <AlertTriangle className="w-3 h-3 shrink-0" /> Masa Sewa Berakhir
            </span>
        );
    }

    const { days, hours, minutes, seconds, isUnder24Hours } = timeLeft;

    return (
        <div className={`inline-flex items-center gap-1 py-1 px-2 sm:px-2.5 rounded-lg border font-mono text-center shadow-2xs ${
            isUnder24Hours
                ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 ring-1 ring-red-500/20'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
        }`}>
            <Clock className={`w-3 h-3 mr-0.5 shrink-0 ${isUnder24Hours ? 'text-red-500 animate-pulse' : 'text-amber-600 dark:text-amber-400 animate-pulse'}`} />

            {/* Blok Hari (jika > 0) */}
            {days > 0 && (
                <>
                    <div className="flex items-baseline gap-0.5">
                        <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                            {days}
                        </span>
                        <span className="text-[9px] text-muted-foreground uppercase font-sans">h</span>
                    </div>
                    <span className="text-xs font-bold text-muted-foreground mx-0.5">:</span>
                </>
            )}

            {/* Blok Jam */}
            <div className="flex items-baseline gap-0.5">
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {String(hours).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-muted-foreground uppercase font-sans">j</span>
            </div>
            <span className="text-xs font-bold text-muted-foreground mx-0.5">:</span>

            {/* Blok Menit */}
            <div className="flex items-baseline gap-0.5">
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {String(minutes).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-muted-foreground uppercase font-sans">m</span>
            </div>
            <span className="text-xs font-bold text-muted-foreground mx-0.5">:</span>

            {/* Blok Detik */}
            <div className="flex items-baseline gap-0.5">
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {String(seconds).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-muted-foreground uppercase font-sans">d</span>
            </div>
        </div>
    );
};

const UserBooksModal = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const { user, profile, isPro, userPurchases, hasBookAccess } = useAuth();
    const { books } = useLibrary();
    const { settings } = useContext(AppContext) || {};

    const [activeTab, setActiveTab] = useState('all'); // 'all' | 'vip' | 'lifetime' | 'rental' | 'expired'
    const [selectedExtendBook, setSelectedExtendBook] = useState(null);
    const [selectedPlanId, setSelectedPlanId] = useState(null);
    const [checkoutData, setCheckoutData] = useState({ isOpen: false, book: null, plan: null });

    // Keyboard support: ESC to close
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                if (selectedExtendBook) {
                    setSelectedExtendBook(null);
                } else {
                    onClose();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, selectedExtendBook]);

    if (!isOpen) return null;

    const numeralPref = settings?.arabicNumeralPreference || 'arabic';
    const now = new Date();

    const isProActive = Boolean(isPro && (!profile?.pro_expires_at || new Date(profile.pro_expires_at) > now));
    const isProPermanent = Boolean(isPro && !profile?.pro_expires_at);
    const vipExpiresAt = profile?.pro_expires_at ? new Date(profile.pro_expires_at) : null;

    // Map each book with its access status
    const allBookStatuses = books.map(book => {
        const purchase = (userPurchases || []).find(p => p.book_slug === book.slug);
        const isFree = Boolean(book.isFree);
        const hasIndividualLifetime = Boolean(purchase && !purchase.expires_at);
        const hasIndividualRental = Boolean(purchase && purchase.expires_at && new Date(purchase.expires_at) > now);
        const isIndividualExpired = Boolean(purchase && purchase.expires_at && new Date(purchase.expires_at) <= now);

        let accessType = 'locked'; // 'free' | 'lifetime' | 'rental' | 'vip' | 'expired' | 'locked'
        let expiresAt = null;

        if (hasIndividualLifetime) {
            accessType = 'lifetime';
        } else if (hasIndividualRental) {
            accessType = 'rental';
            expiresAt = new Date(purchase.expires_at);
        } else if (isProActive) {
            accessType = 'vip';
            expiresAt = vipExpiresAt;
        } else if (isFree) {
            accessType = 'free';
        } else if (isIndividualExpired) {
            accessType = 'expired';
            expiresAt = new Date(purchase.expires_at);
        }

        const hasAccess = hasBookAccess(book.slug, isFree);

        return {
            book,
            purchase,
            accessType,
            hasAccess,
            expiresAt,
            purchasedAt: purchase?.purchased_at ? new Date(purchase.purchased_at) : null,
            rentalPlan: purchase?.rental_plan
        };
    });

    // Categorized lists
    const activeBooks = allBookStatuses.filter(b => b.hasAccess);
    const vipBooks = allBookStatuses.filter(b => b.accessType === 'vip');
    const lifetimeBooks = allBookStatuses.filter(b => b.accessType === 'lifetime');
    const rentalBooks = allBookStatuses.filter(b => b.accessType === 'rental');
    const expiredBooks = allBookStatuses.filter(b => b.accessType === 'expired');

    // Filter displayed list based on active tab
    let displayList = [];
    if (activeTab === 'all') {
        displayList = allBookStatuses.filter(b => b.hasAccess || b.accessType === 'expired');
    } else if (activeTab === 'vip') {
        displayList = vipBooks;
    } else if (activeTab === 'rental') {
        displayList = rentalBooks;
    } else if (activeTab === 'lifetime') {
        displayList = lifetimeBooks;
    } else if (activeTab === 'expired') {
        displayList = expiredBooks;
    }

    const handleOpenBook = (slug) => {
        onClose();
        navigate('/book/' + slug);
    };

    const handleOpenDaftarIsi = (slug) => {
        onClose();
        navigate('/book/' + slug + '/daftar-isi');
    };

    const handleOrderExtendWhatsApp = (book, plan) => {
        const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri';
        const userEmail = user?.email || 'Belum Login';

        const lines = [
            `Assalamu'alaikum Admin ${appConfig.monetization?.adminName || appConfig.appName}, saya ingin memperpanjang/menyewa akses kitab:`,
            '',
            `📚 Kitab: ${book.title}${book.titleArabic ? ' (' + book.titleArabic + ')' : ''}`,
            `⏱️ Paket: ${plan.label}`,
            `💰 Biaya: ${plan.priceFormatted || formatRupiah(plan.price)}`,
            `👤 Nama Akun: ${userName}`,
            `📧 Email Google: ${userEmail}`,
            '',
            'Mohon informasi nomor rekening/QRIS untuk pembayaran dan perpanjangan akses. Terima kasih!'
        ];

        const message = lines.join('\n');
        const waUrl = `https://wa.me/${appConfig.monetization?.adminWhatsApp || '6283116969991'}?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
    };

    const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Santri';
    const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;

    const modalMarkup = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 bg-background/80 backdrop-blur-md animate-in fade-in overflow-y-auto">
            <div 
                className="relative w-full max-w-3xl bg-card border border-border shadow-2xl rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col max-h-[94vh] sm:max-h-[90vh] my-auto animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Modal Compact */}
                <div className="px-3.5 sm:px-5 py-3 border-b border-border/80 bg-gradient-to-r from-primary/5 via-card to-primary/5 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-xs shrink-0">
                            <BookMarked className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                        </div>
                        <div>
                            <h2 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-1.5">
                                <span>Kitab Saya & Status Akses</span>
                                {isProActive && (
                                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold border border-amber-500/30">
                                        <Crown className="w-3 h-3 text-amber-500" />
                                        <span>{isProPermanent ? 'VIP Permanen' : 'Langganan VIP'}</span>
                                    </span>
                                )}
                            </h2>
                            <p className="text-[11px] text-muted-foreground line-clamp-1">
                                Pantau masa aktif, sisa sewa, dan status kepemilikan kitab
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-7 h-7 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors shrink-0"
                        title="Tutup"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* VIP Banner Notification if User has VIP */}
                {isProActive && (
                    <div className="px-3.5 sm:px-5 py-2.5 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                            <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="font-semibold text-foreground">
                                Paket VIP Aktif: <strong className="text-amber-600 dark:text-amber-400">Bebas Akses Seluruh Perpustakaan Kitab</strong>
                            </span>
                        </div>
                        {vipExpiresAt && (
                            <div className="flex items-center gap-2">
                                <RentalDigitalCountdown expiresAt={vipExpiresAt} />
                            </div>
                        )}
                    </div>
                )}

                {/* Profile & Metric Bar Streamlined */}
                <div className="px-3.5 sm:px-5 py-2.5 bg-muted/30 border-b border-border/60 shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {/* User info */}
                        <div className="flex items-center gap-2 min-w-0">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    referrerPolicy="no-referrer"
                                    crossOrigin="anonymous"
                                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border border-primary/20 shrink-0"
                                />
                            ) : (
                                <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] sm:text-xs shrink-0">
                                    {displayName.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-foreground truncate max-w-[140px] sm:max-w-[180px]">
                                    {displayName}
                                </p>
                                <p className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px] sm:max-w-[180px]">
                                    {user?.email}
                                </p>
                            </div>
                        </div>

                        {/* Badges metrics */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <div className="px-2 py-0.5 rounded-lg bg-card border border-border/80 text-[11px] flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                <span className="text-muted-foreground">Terbuka:</span>
                                <strong className="text-foreground font-bold">{activeBooks.length}</strong>
                            </div>
                            <div className="px-2 py-0.5 rounded-lg bg-card border border-border/80 text-[11px] flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                                <span className="text-muted-foreground">Milik Permanen:</span>
                                <strong className="text-foreground font-bold">{lifetimeBooks.length}</strong>
                            </div>
                            <div className="px-2 py-0.5 rounded-lg bg-card border border-border/80 text-[11px] flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                <span className="text-muted-foreground">Sewa Kitab:</span>
                                <strong className="text-foreground font-bold">{rentalBooks.length}</strong>
                            </div>
                            {expiredBooks.length > 0 && (
                                <div className="px-2 py-0.5 rounded-lg bg-card border border-border/80 text-[11px] flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                    <span className="text-muted-foreground">Habis:</span>
                                    <strong className="text-foreground font-bold">{expiredBooks.length}</strong>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tabs Filter Bar */}
                <div className="px-3.5 sm:px-5 pt-2 pb-1 border-b border-border/60 flex items-center gap-1 overflow-x-auto scrollbar-none shrink-0 bg-card">
                    <button
                        onClick={() => {
                            setActiveTab('all');
                            setSelectedExtendBook(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                            activeTab === 'all'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                        }`}
                    >
                        Semua ({activeBooks.length + expiredBooks.length})
                    </button>

                    {isProActive && (
                        <button
                            onClick={() => {
                                setActiveTab('vip');
                                setSelectedExtendBook(null);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                                activeTab === 'vip'
                                    ? 'bg-amber-500 text-white shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                            }`}
                        >
                            <Crown className="w-3 h-3" />
                            <span>Akses VIP ({vipBooks.length})</span>
                        </button>
                    )}

                    <button
                        onClick={() => {
                            setActiveTab('lifetime');
                            setSelectedExtendBook(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                            activeTab === 'lifetime'
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                        }`}
                    >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Milik Permanen ({lifetimeBooks.length})</span>
                    </button>

                    <button
                        onClick={() => {
                            setActiveTab('rental');
                            setSelectedExtendBook(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                            activeTab === 'rental'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                        }`}
                    >
                        <Clock className="w-3 h-3" />
                        <span>Sewa Kitab ({rentalBooks.length})</span>
                    </button>

                    {expiredBooks.length > 0 && (
                        <button
                            onClick={() => {
                                setActiveTab('expired');
                                setSelectedExtendBook(null);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                                activeTab === 'expired'
                                    ? 'bg-red-600 text-white shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                            }`}
                        >
                            <Hourglass className="w-3 h-3" />
                            <span>Kedaluwarsa ({expiredBooks.length})</span>
                        </button>
                    )}
                </div>

                {/* Modal Body Content (Scrollable) */}
                <div className="p-3 sm:p-4 overflow-y-auto space-y-3 flex-1">
                    {/* If extending a book, show inline extend plan selector */}
                    {selectedExtendBook ? (
                        <div className="bg-muted/40 border border-primary/30 rounded-xl p-3 sm:p-4 space-y-3 animate-in fade-in">
                            <div className="flex items-center justify-between border-b border-border/80 pb-2">
                                <div className="flex items-center gap-1.5">
                                    <RefreshCw className="w-3.5 h-3.5 text-primary" />
                                    <h3 className="text-xs sm:text-sm font-bold text-foreground">
                                        Perpanjang: <span className="text-primary">{selectedExtendBook.title}</span>
                                    </h3>
                                </div>
                                <button
                                    onClick={() => setSelectedExtendBook(null)}
                                    className="text-xs text-muted-foreground hover:text-foreground underline font-medium"
                                >
                                    Batal
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {getBookPricing(selectedExtendBook).plans.map((plan) => {
                                    const isSelected = selectedPlanId === plan.id;
                                    return (
                                        <button
                                            key={plan.id}
                                            onClick={() => setSelectedPlanId(plan.id)}
                                            className={`p-2.5 rounded-lg border text-left transition-all relative ${
                                                isSelected
                                                    ? 'border-primary bg-primary/10 ring-2 ring-primary/30 text-foreground'
                                                    : 'border-border bg-card hover:border-primary/40 text-foreground/80'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-0.5">
                                                <span className="text-xs font-bold text-foreground">{plan.label}</span>
                                                <span className="text-xs font-black text-primary">{plan.priceFormatted}</span>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground line-clamp-1">{plan.description}</p>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Confirm Action Button */}
                            {selectedPlanId && (() => {
                                const currentPricing = getBookPricing(selectedExtendBook);
                                const currentPlan = currentPricing.plans.find(p => p.id === selectedPlanId);
                                return (
                                    <button
                                        onClick={() => {
                                            if (currentPlan) {
                                                setCheckoutData({
                                                    isOpen: true,
                                                    book: selectedExtendBook,
                                                    plan: currentPlan
                                                });
                                            }
                                        }}
                                        className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
                                    >
                                        <Receipt className="w-4 h-4" />
                                        <span>Lanjut Pembayaran ({currentPlan?.priceFormatted || 'Pesan'})</span>
                                    </button>
                                );
                            })()}
                        </div>
                    ) : null}

                    {/* Empty State */}
                    {displayList.length === 0 ? (
                        <div className="text-center py-10 space-y-3">
                            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                                <BookOpen className="w-6 h-6" />
                            </div>
                            <h3 className="text-sm font-bold text-foreground">
                                {activeTab === 'lifetime' 
                                    ? 'Belum ada kitab yang dibeli permanen' 
                                    : activeTab === 'rental' 
                                    ? 'Belum ada sewa spesifik per-kitab yang aktif' 
                                    : activeTab === 'expired'
                                    ? 'Tidak ada masa sewa yang kedaluwarsa'
                                    : 'Belum ada kitab di kategori ini'}
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                                Jelajahi katalog untuk menemukan berbagai kitab kuning pilihan.
                            </p>
                            <Link
                                to="/katalog"
                                onClick={onClose}
                                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-xs"
                            >
                                <span>Buka Katalog Kitab</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {displayList.map(({ book, accessType, expiresAt }) => {
                                const isExpired = accessType === 'expired';
                                const isRental = accessType === 'rental';
                                const isLifetime = accessType === 'lifetime';
                                const isVip = accessType === 'vip';
                                const isFree = accessType === 'free';

                                return (
                                    <div
                                        key={book.slug}
                                        className={`p-3 sm:p-3.5 rounded-xl border transition-all ${
                                            isExpired
                                                ? 'bg-red-500/5 border-red-500/20 dark:bg-red-950/10'
                                                : isRental
                                                ? 'bg-card border-amber-500/30 shadow-2xs hover:border-amber-500/60'
                                                : isVip
                                                ? 'bg-card border-amber-500/30 shadow-2xs hover:border-amber-500/50'
                                                : isLifetime
                                                ? 'bg-card border-primary/25 shadow-2xs hover:border-primary/50'
                                                : 'bg-card border-border hover:border-border/80'
                                        }`}
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                            {/* Left: Book Meta & Timer */}
                                            <div className="space-y-1.5 flex-1 min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="px-1.5 py-0.2 rounded bg-primary/10 text-primary text-[10px] font-bold border border-primary/20">
                                                        {book.fan || 'Kitab'}
                                                    </span>
                                                    
                                                    {/* Access Type Badges */}
                                                    {isVip && (
                                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/30">
                                                            <Crown className="w-2.5 h-2.5 text-amber-500" /> Akses Langganan VIP
                                                        </span>
                                                    )}
                                                    {isLifetime && (
                                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                                                            <CheckCircle2 className="w-2.5 h-2.5" /> Milik Permanen
                                                        </span>
                                                    )}
                                                    {isRental && (
                                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold border border-amber-500/30">
                                                            <Clock className="w-2.5 h-2.5" /> Sewa Berjangka
                                                        </span>
                                                    )}
                                                    {isFree && !isVip && (
                                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[10px] font-bold border border-blue-500/30">
                                                            <Sparkles className="w-2.5 h-2.5" /> Gratis Bawaan
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Titles */}
                                                <div className="flex items-baseline gap-2 flex-wrap">
                                                    <h4 className="text-xs sm:text-sm font-bold text-foreground">
                                                        {book.title}
                                                    </h4>
                                                    {book.titleArabic && (
                                                        <span className="font-arabic text-sm sm:text-base text-primary/80 opacity-90" dir="rtl">
                                                            {formatArabicNumerals(book.titleArabic, numeralPref)}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Digital Live Countdown for Rentals or Time-limited VIP */}
                                                {(isRental || isVip) && expiresAt && (
                                                    <div className="pt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                                                        <RentalDigitalCountdown expiresAt={expiresAt} />
                                                        <span className="text-[10px] text-muted-foreground">
                                                            Hingga: {expiresAt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB
                                                        </span>
                                                    </div>
                                                )}

                                                {/* Expired info */}
                                                {isExpired && expiresAt && (
                                                    <p className="text-[10px] text-red-600 dark:text-red-400 flex items-center gap-1">
                                                        <span>Kedaluwarsa pada:</span>
                                                        <strong>
                                                            {expiresAt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        </strong>
                                                    </p>
                                                )}
                                            </div>

                                            {/* Right: Actions */}
                                            <div className="flex items-center gap-1.5 shrink-0 self-stretch sm:self-center justify-end">
                                                <button
                                                    onClick={() => handleOpenDaftarIsi(book.slug)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-xs font-semibold transition-colors flex items-center gap-1"
                                                    title="Lihat Daftar Isi"
                                                >
                                                    <Layers className="w-3 h-3 text-muted-foreground" />
                                                    <span>Daftar Isi</span>
                                                </button>

                                                {(isLifetime || isVip || isFree || isRental) && (
                                                    <button
                                                        onClick={() => handleOpenBook(book.slug)}
                                                        className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-xs flex items-center gap-1 active:scale-95"
                                                    >
                                                        <BookOpen className="w-3 h-3" />
                                                        <span>Buka Kitab</span>
                                                    </button>
                                                )}

                                                {(isRental || isExpired) && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedExtendBook(book);
                                                            setSelectedPlanId(getBookPricing(book).plans[0]?.id || null);
                                                        }}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1 active:scale-95 ${
                                                            isExpired
                                                                ? 'bg-red-600 hover:bg-red-700 text-white'
                                                                : 'bg-amber-600 hover:bg-amber-700 text-white'
                                                        }`}
                                                    >
                                                        <RefreshCw className="w-3 h-3" />
                                                        <span>{isExpired ? 'Sewa Lagi' : 'Perpanjang'}</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="px-3.5 sm:px-5 py-2.5 border-t border-border/80 bg-muted/20 flex items-center justify-between shrink-0">
                    <Link
                        to="/katalog"
                        onClick={onClose}
                        className="text-xs text-primary hover:underline font-bold flex items-center gap-0.5"
                    >
                        <span>Katalog Kitab</span>
                        <ChevronRight className="w-3 h-3" />
                    </Link>
                    <button
                        onClick={onClose}
                        className="px-3.5 py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-xs font-bold transition-colors"
                    >
                        Tutup
                    </button>
                </div>
            </div>

            {/* Modal Checkout Pembayaran Resmi */}
            <CheckoutModal
                isOpen={checkoutData.isOpen}
                onClose={() => setCheckoutData({ isOpen: false, book: null, plan: null })}
                book={checkoutData.book}
                plan={checkoutData.plan}
                user={user}
            />
        </div>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(modalMarkup, document.body);
};

export default UserBooksModal;
