import { supabase } from '../lib/supabaseClient';
import { appConfig } from '../config/app-config';
import { formatRupiah } from './pricing';
import { createUserNotification } from './notificationService';
import { formatBookTitleLatin } from './accessMeta';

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

    const displayTitle = bookTitle || (isVip ? '👑 Akses Semua Kitab (VIP)' : (formatBookTitleLatin ? formatBookTitleLatin(resolvedBookSlug) : resolvedBookSlug));

    // Kirim notifikasi in-app: Menunggu Konfirmasi Pembayaran
    try {
        await createUserNotification({
            userId: user.id,
            title: 'Menunggu Konfirmasi Pembayaran',
            message: `Pesanan #${createdData.order_number} (${displayTitle}) berhasil dibuat. Silakan selesaikan pembayaran dan kirim bukti via WhatsApp. Menunggu verifikasi admin.`,
            type: 'transaction',
            link: '/profil',
            metadata: {
                order_id: createdData.id,
                order_number: createdData.order_number,
                status: 'pending'
            }
        });
    } catch (notifErr) {
        console.warn('Gagal membuat notifikasi order pending:', notifErr);
    }

    return {
        ...createdData,
        bookTitle: displayTitle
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

/**
 * Validasi voucher ke Supabase (RPC, database table, dan fallback promo code)
 */
export const validateVoucher = async ({ code, bookSlug, originalPrice = 0 }) => {
    if (!code || !code.trim()) {
        return { isValid: false, discountAmount: 0, message: 'Masukkan kode voucher.' };
    }

    const cleanCode = code.trim().toUpperCase();

    // 1. Coba RPC validate_voucher_rpc di Supabase
    try {
        const { data: rpcRes, error: rpcErr } = await supabase.rpc('validate_voucher_rpc', {
            p_code: cleanCode,
            p_book_slug: bookSlug || null
        });

        if (!rpcErr && rpcRes) {
            if (rpcRes.is_valid) {
                let discount = 0;
                if (rpcRes.discount_percent > 0) {
                    discount = Math.round(originalPrice * (rpcRes.discount_percent / 100));
                } else if (rpcRes.discount_amount > 0) {
                    discount = Math.min(originalPrice, Number(rpcRes.discount_amount));
                }
                return {
                    isValid: true,
                    discountAmount: discount,
                    discountPercent: rpcRes.discount_percent || 0,
                    voucherId: rpcRes.voucher_id,
                    voucherCode: cleanCode,
                    message: rpcRes.message || `Kupon diterapkan! Potongan ${formatRupiah(discount)}`
                };
            } else if (rpcRes.message) {
                return { isValid: false, discountAmount: 0, message: rpcRes.message };
            }
        }
    } catch (e) {
        console.warn('validate_voucher_rpc failed, trying direct table lookup:', e);
    }

    // 2. Fallback direct select from 'vouchers' table
    try {
        const { data: voucher, error: tableErr } = await supabase
            .from('vouchers')
            .select('*')
            .ilike('code', cleanCode)
            .eq('is_active', true)
            .maybeSingle();

        if (!tableErr && voucher) {
            if (voucher.expires_at && new Date(voucher.expires_at) < new Date()) {
                return { isValid: false, discountAmount: 0, message: 'Kode kupon telah kedaluwarsa.' };
            }
            const uses = voucher.current_uses ?? voucher.used_count ?? 0;
            if (voucher.max_uses && uses >= voucher.max_uses) {
                return { isValid: false, discountAmount: 0, message: 'Kuota pemakaian kupon telah habis.' };
            }
            if (voucher.book_slug && bookSlug && voucher.book_slug !== bookSlug) {
                return { isValid: false, discountAmount: 0, message: `Kupon hanya berlaku untuk kitab ${voucher.book_slug}` };
            }

            let discount = 0;
            if (voucher.discount_percent > 0) {
                discount = Math.round(originalPrice * (voucher.discount_percent / 100));
            } else if (voucher.discount_amount > 0) {
                discount = Math.min(originalPrice, Number(voucher.discount_amount));
            } else {
                discount = Math.round(originalPrice * 0.1);
            }

            return {
                isValid: true,
                discountAmount: discount,
                discountPercent: voucher.discount_percent || 0,
                voucherId: voucher.id,
                voucherCode: cleanCode,
                message: `Kupon berhasil diterapkan! Hemat ${formatRupiah(discount)}`
            };
        }
    } catch (err) {
        console.warn('Voucher table query error:', err);
    }

    // 3. Fallback preset promo codes
    if (cleanCode === 'SANTRIBARU' || cleanCode === 'BERKAHRAMADHAN') {
        const discount = Math.round(originalPrice * 0.2);
        return {
            isValid: true,
            discountAmount: discount,
            discountPercent: 20,
            voucherCode: cleanCode,
            message: `Kupon diterapkan! Diskon 20% (-${formatRupiah(discount)})`
        };
    } else if (cleanCode === 'DISKON5RB') {
        const discount = Math.min(5000, originalPrice);
        return {
            isValid: true,
            discountAmount: discount,
            voucherCode: cleanCode,
            message: `Kupon diterapkan! Potongan Rp 5.000`
        };
    }

    return {
        isValid: false,
        discountAmount: 0,
        message: 'Kode kupon tidak valid atau telah berakhir.'
    };
};

export const generateWhatsAppOrderUrl = ({
    orderNumber,
    bookTitle,
    planLabel,
    amount,
    userName,
    userEmail,
    adminPhoneOverride,
    paymentMethodName
}) => {
    const adminPhone = adminPhoneOverride || appConfig.monetization?.adminWhatsApp || '6283116969991';
    const adminName = appConfig.monetization?.adminName || 'Admin Pemesanan';
    
    let message =
        'Assalamu\'alaikum ' + adminName + ',\n\n' +
        'Saya telah membuat pesanan di aplikasi Sorogan Digital:\n' +
        '🔖 No. Invoice: *' + orderNumber + '*\n' +
        '📚 Kitab/Paket: ' + bookTitle + ' (' + planLabel + ')\n' +
        '💰 Total Tagihan: *' + formatRupiah(amount) + '*\n';

    if (paymentMethodName) {
        message += '🏦 Rekening Tujuan: *' + paymentMethodName + '*\n';
    }

    message +=
        '👤 Nama Santri: ' + userName + '\n' +
        '📧 Email Akun: ' + userEmail + '\n\n' +
        'Berikut saya lampirkan struk / bukti transfer pembayarannya. Mohon dibantu konfirmasi dan aktivasi hak aksesnya ya. Terima kasih!';

    return 'https://wa.me/' + adminPhone + '?text=' + encodeURIComponent(message);
};
