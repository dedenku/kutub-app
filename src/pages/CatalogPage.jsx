import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../hooks/useLibrary';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import { formatRupiah, getVIPPlan, getVIPPlans } from '../utils/pricing';
import { fetchAppSettings } from '../utils/adminService';

import { 
    CatalogHero, 
    CatalogVipCard, 
    CatalogFilterBar, 
    BookCatalogCard, 
    CatalogFaq 
} from '../components/catalog';

import { CheckoutModal } from '../components/checkout/CheckoutModal';
import { UserOrdersModal } from '../components/orders/UserOrdersModal';

const CatalogPage = () => {
    const navigate = useNavigate();
    const { books = [] } = useLibrary();
    const { user, isPro, isAdmin, hasBookAccess, getRentalStatus } = useAuth();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFan, setSelectedFan] = useState('Semua Fan');
    const [selectedPlans, setSelectedPlans] = useState({});
    const [checkoutData, setCheckoutData] = useState({ isOpen: false, book: null, plan: null });
    const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);

    // Kategori fan unik
    const fans = ['Semua Fan', ...Array.from(new Set(books.map(b => b.fan || 'Fikih')))];

    // Filter buku berdasarkan visibilitas, pencarian, dan fan
    const filteredBooks = books.filter(book => {
        const isHidden = book.visibility === 'hidden' || book.isVisible === false;
        if (isHidden && !isAdmin) return false;

        const isSubscribersOnly = book.visibility === 'subscribers_only';
        if (isSubscribersOnly && !isAdmin) {
            const hasAccess = isPro || (hasBookAccess && hasBookAccess(book.slug, book.isFree));
            if (!hasAccess) return false;
        }

        const matchesSearch = 
            book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (book.titleArabic && book.titleArabic.includes(searchQuery)) ||
            (book.author && book.author.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (book.description && book.description.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesFan = selectedFan === 'Semua Fan' || book.fan === selectedFan;
        return matchesSearch && matchesFan;
    });

    const { showAlert } = useDialog();

    const handleSelectPlan = (bookSlug, planId) => {
        setSelectedPlans(prev => ({
            ...prev,
            [bookSlug]: planId
        }));
    };

    const handleOrderWhatsApp = (book, plan) => {
        if (!user) {
            showAlert({
                title: 'Perlu Masuk Akun',
                message: 'Silakan masuk dengan akun Google Anda terlebih dahulu untuk memesan kitab atau berlangganan VIP.',
                variant: 'info'
            });
            return;
        }
        setCheckoutData({
            isOpen: true,
            book: book,
            plan: plan
        });
    };

    const [vipPlansData, setVipPlansData] = useState(() => getVIPPlans());

    useEffect(() => {
        fetchAppSettings().then(data => {
            if (data) {
                setVipPlansData(getVIPPlans(data));
            }
        }).catch(() => {});
    }, []);

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 animate-in fade-in duration-200">
            
            {/* Header Hero */}
            <CatalogHero 
                user={user} 
                onOpenOrders={() => setIsOrdersModalOpen(true)} 
            />

            {/* Banner Paket VIP All-Access Multi-Durasi */}
            <CatalogVipCard
                vipPlans={vipPlansData.enabledPlans}
                vipPlan={getVIPPlan(30)}
                isPro={isPro}
                onOrderVip={(plan) => handleOrderWhatsApp(null, plan)}
            />

            {/* Filter Fan & Pencarian */}
            <CatalogFilterBar
                fans={fans}
                selectedFan={selectedFan}
                onSelectFan={setSelectedFan}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
            />

            {/* Grid Kartu Kitab & Pilihan Durasi Akses */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBooks.map(book => {
                    const hasAccess = hasBookAccess ? hasBookAccess(book.slug, book.isFree) : false;
                    const rentalStatus = getRentalStatus ? getRentalStatus(book.slug) : null;

                    return (
                        <BookCatalogCard
                            key={book.slug}
                            book={book}
                            isPro={isPro}
                            hasAccess={hasAccess}
                            rentalStatus={rentalStatus}
                            selectedPlanId={selectedPlans[book.slug]}
                            onSelectPlan={handleSelectPlan}
                            onOrder={handleOrderWhatsApp}
                            onNavigateBook={(slug) => navigate(`/book/${slug}`)}
                            onNavigateDaftarIsi={(slug) => navigate(`/book/${slug}/daftar-isi`)}
                        />
                    );
                })}
            </div>

            {/* FAQ Accordion Section */}
            <CatalogFaq />

            {/* Modal Checkout & Riwayat Pesanan */}
            <CheckoutModal
                isOpen={checkoutData.isOpen}
                onClose={() => setCheckoutData({ isOpen: false, book: null, plan: null })}
                book={checkoutData.book}
                plan={checkoutData.plan}
                user={user}
            />

            <UserOrdersModal
                isOpen={isOrdersModalOpen}
                onClose={() => setIsOrdersModalOpen(false)}
                user={user}
            />
        </div>
    );
};

export default CatalogPage;
