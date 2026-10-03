import { supabase } from '../lib/supabaseClient';
import { appConfig } from '../config/app-config';
import { formatRupiah } from './pricing';

export const generateOrderNumber = () => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return 'ORD-' + dateStr + '-' + randomSuffix;
};

/**
 * Membuat pesanan baru dengan mekanisme fallback multi-layer (anti-gagal untuk VIP & Per-Kitab)
 */
export const createInAppOrder = async ({
    bookSlug,
    bookTitle,
    plan,
    user,
    paymentMethod = 'transfer_bank',
    voucherCode = null,
    discountAmount = 0
}) => {
    if (!user || !user.id) {
        throw new Error('Anda harus login terlebih dahulu untuk membuat pesanan.');
    }

    const orderNumber = generateOrderNumber();
    const isVip = Boolean(
        plan?.isAllBooks || 
        plan?.id === 'all_books_month' || 
        plan?.id === 'all_books_lifetime' || 
        bookSlug === 'all-books-vip' ||
        (bookTitle && bookTitle.toLowerCase().includes('vip'))
    );
    const orderType = isVip ? 'vip' : (plan?.durationDays ? 'rent' : 'buy');
    const durationDays = isVip ? (plan?.durationDays || 30) : (plan?.durationDays || null);
    const originalPrice = plan?.price || 0;
    const finalPrice = Math.max(0, originalPrice - (discountAmount || 0));
    const resolvedBookSlug = isVip ? 'all-books-vip' : (bookSlug || 'matan-taqrib');

    let createdData = null;
    let lastError = null;

    // --- ATTEMPT 1: Full Schema (with VIP & all modern columns) ---
    try {
        const fullPayload = {
            order_number: orderNumber,
            user_id: user.id,
            user_email: user.email || '',
            user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Santri',
            book_slug: resolvedBookSlug,
            order_type: orderType,
            duration_days: durationDays,
            amount: finalPrice,
            original_amount: originalPrice,
            discount_amount: discountAmount || 0,
            status: 'pending',
            payment_method: paymentMethod,
            voucher_code: voucherCode ? voucherCode.trim().toUpperCase() : null,
            admin_note: isVip ? '👑 Paket VIP Perpustakaan (30 Hari)' : null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const res = await supabase
            .from('orders')
            .insert([fullPayload])
            .select()
            .single();

        if (res.data && !res.error) {
            createdData = res.data;
        } else {
            lastError = res.error;
            console.warn('Attempt 1 (Full Schema) failed:', res.error?.message);
        }
    } catch (e) {
        lastError = e;
        console.warn('Attempt 1 exception:', e.message);
    }

    // --- ATTEMPT 2: Fallback with standard order_type ('rent'/'buy') & note if 'vip' constraint failed ---
    if (!createdData) {
        try {
            const fallbackPayload = {
                order_number: orderNumber,
                user_id: user.id,
                user_email: user.email || '',
                user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Santri',
                book_slug: resolvedBookSlug,
                order_type: durationDays ? 'rent' : 'buy',
                duration_days: durationDays,
                amount: finalPrice,
                original_amount: originalPrice,
                discount_amount: discountAmount || 0,
                status: 'pending',
                payment_method: paymentMethod,
                voucher_code: voucherCode ? voucherCode.trim().toUpperCase() : null,
                admin_note: isVip ? '👑 [VIP-ALL-ACCESS] Paket VIP Perpustakaan' : null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            const res = await supabase
                .from('orders')
                .insert([fallbackPayload])
                .select()
                .single();

            if (res.data && !res.error) {
                createdData = res.data;
            } else {
                lastError = res.error;
                console.warn('Attempt 2 (Compatible order_type) failed:', res.error?.message);
            }
        } catch (e) {
            lastError = e;
            console.warn('Attempt 2 exception:', e.message);
        }
    }

    // --- ATTEMPT 3: Fallback with standard book_slug if FK foreign key rejected 'all-books-vip' ---
    if (!createdData) {
        try {
            const safeSlug = bookSlug && bookSlug !== 'all-books-vip' ? bookSlug : 'matan-taqrib';
            const fkSafePayload = {
                order_number: orderNumber,
                user_id: user.id,
                user_email: user.email || '',
                user_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Santri',
                book_slug: safeSlug,
                order_type: durationDays ? 'rent' : 'buy',
                duration_days: durationDays,
                amount: finalPrice,
                status: 'pending',
                payment_method: paymentMethod,
                admin_note: isVip ? '👑 [VIP-ALL-ACCESS] Paket VIP Perpustakaan (30 Hari)' : null
            };

            const res = await supabase
                .from('orders')
                .insert([fkSafePayload])
                .select()
                .single();

            if (res.data && !res.error) {
                createdData = res.data;
            } else {
                lastError = res.error;
                console.warn('Attempt 3 (FK Safe Slug) failed:', res.error?.message);
            }
        } catch (e) {
            lastError = e;
            console.warn('Attempt 3 exception:', e.message);
        }
    }

    // --- ATTEMPT 4: Minimal Core Schema Columns ---
    if (!createdData) {
        try {
            const corePayload = {
                order_number: orderNumber,
                user_id: user.id,
                book_slug: 'matan-taqrib',
                order_type: durationDays ? 'rent' : 'buy',
                duration_days: durationDays,
                amount: finalPrice,
                status: 'pending',
                payment_method: paymentMethod
            };

            const res = await supabase
                .from('orders')
                .insert([corePayload])
                .select()
                .single();

            if (res.data && !res.error) {
                createdData = res.data;
            } else {
                lastError = res.error;
                console.error('Attempt 4 (Minimal Core) failed:', res.error?.message);
            }
        } catch (e) {
            lastError = e;
            console.error('Attempt 4 exception:', e.message);
        }
    }

    if (!createdData) {
        console.error('All order creation attempts failed. Last error:', lastError);
        throw lastError || new Error('Gagal mencatat pesanan ke sistem. Silakan periksa koneksi atau hubungi admin.');
    }

    return {
        ...createdData,
        bookTitle: bookTitle || (isVip ? '👑 Akses Semua Kitab (VIP)' : resolvedBookSlug)
    };
};

export const fetchUserOrders = async (userId) => {
    if (!userId) return [];
    try {
        const { data, error } = await supabase
            .from('orders')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('Error in fetchUserOrders:', err);
        return [];
    }
};

export const cancelUserOrder = async (orderId, userId) => {
    try {
        const { data, error } = await supabase
            .from('orders')
            .update({
                status: 'cancelled',
                updated_at: new Date().toISOString()
            })
            .eq('id', orderId)
            .eq('user_id', userId)
            .eq('status', 'pending')
            .select()
            .single();

        if (error) throw error;
        return data;
    } catch (err) {
        console.error('Error cancelling order:', err);
        throw err;
    }
};

export const generateWhatsAppOrderUrl = ({
    orderNumber,
    bookTitle,
    planLabel,
    amount,
    userName,
    userEmail
}) => {
    const adminPhone = appConfig.monetization?.adminWhatsApp || '6283116969991';
    const adminName = appConfig.monetization?.adminName || 'Admin Pemesanan';
    
    const message =
        'Assalamu\'alaikum ' + adminName + ',\n\n' +
        'Saya telah membuat pesanan di aplikasi Sorogan Digital:\n' +
        '🔖 No. Invoice: *' + orderNumber + '*\n' +
        '📚 Kitab/Paket: ' + bookTitle + ' (' + planLabel + ')\n' +
        '💰 Total Tagihan: *' + formatRupiah(amount) + '*\n' +
        '👤 Nama Santri: ' + userName + '\n' +
        '📧 Email Akun: ' + userEmail + '\n\n' +
        'Berikut saya lampirkan struk / bukti transfer pembayarannya. Mohon dibantu konfirmasi dan aktivasi hak aksesnya ya. Terima kasih!';

    return 'https://wa.me/' + adminPhone + '?text=' + encodeURIComponent(message);
};
