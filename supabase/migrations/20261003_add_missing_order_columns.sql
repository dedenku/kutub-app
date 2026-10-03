-- ============================================================================== 
-- MIGRASI LENGKAP: PERBAIKAN TABEL ORDERS & ENTITLEMENTS (PER-KITAB & PAKET VIP)
-- ============================================================================== 

-- 1. DROP CONSTRAINT FOREIGN KEY book_slug pada tabel orders & entitlements
-- Supaya paket VIP ('all-books-vip') & bundle kitab dinamis tidak memicu error FK constraint
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_book_slug_fkey;
ALTER TABLE public.entitlements DROP CONSTRAINT IF EXISTS entitlements_book_slug_fkey;
ALTER TABLE public.vouchers DROP CONSTRAINT IF EXISTS vouchers_book_slug_fkey;

-- 2. Pastikan kolom-kolom baru tersedia di tabel orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS user_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS original_amount NUMERIC DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS voucher_code TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS admin_note TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS proof_url TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_proof_url TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'transfer_bank';

-- Pastikan kolom tabel entitlements lengkap
ALTER TABLE public.entitlements ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.entitlements ADD COLUMN IF NOT EXISTS granted_by UUID REFERENCES auth.users(id);
ALTER TABLE public.entitlements ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id);
ALTER TABLE public.entitlements ADD COLUMN IF NOT EXISTS is_revoked BOOLEAN DEFAULT false;

-- 3. Perbarui constraint order_type & status agar sinkron dan valid
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_order_type_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_order_type_check CHECK (order_type IN ('buy', 'rent', 'vip'));

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (status IN ('pending', 'confirmed', 'rejected', 'refunded', 'cancelled'));

ALTER TABLE public.entitlements DROP CONSTRAINT IF EXISTS entitlements_access_type_check;
ALTER TABLE public.entitlements ADD CONSTRAINT entitlements_access_type_check CHECK (access_type IN ('buy', 'rent', 'vip', 'lifetime', 'gift'));

-- 4. KEBIJAKAN ROW LEVEL SECURITY (RLS) - SANGAT PENTING
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

-- Policy Orders:
DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
CREATE POLICY "Users can create their own orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (
    user_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Users can read their own orders" ON public.orders;
CREATE POLICY "Users can read their own orders"
ON public.orders FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Users can cancel pending orders" ON public.orders;
CREATE POLICY "Users can cancel pending orders"
ON public.orders FOR UPDATE
TO authenticated
USING (
    user_id = (SELECT auth.uid()) AND status = 'pending'
)
WITH CHECK (
    user_id = (SELECT auth.uid()) AND status = 'cancelled'
);

DROP POLICY IF EXISTS "Admins can manage orders" ON public.orders;
CREATE POLICY "Admins can manage orders"
ON public.orders FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
);

-- Policy Entitlements:
DROP POLICY IF EXISTS "Users can read own entitlements" ON public.entitlements;
DROP POLICY IF EXISTS "Users and admins can read entitlements" ON public.entitlements;
CREATE POLICY "Users and admins can read entitlements"
ON public.entitlements FOR SELECT
TO authenticated
USING (
    user_id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admins can manage entitlements" ON public.entitlements;
CREATE POLICY "Admins can manage entitlements"
ON public.entitlements FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
);

-- 5. DROP FUNCTION LAMA SEBELUM DIGANTI (MENCEGAH ERROR 42P13)
DROP FUNCTION IF EXISTS public.confirm_order_and_grant_access(uuid, text);
DROP FUNCTION IF EXISTS public.confirm_order_and_grant_access(uuid);

-- 6. FUNGSI RPC KONFIRMASI PESANAN & AKTIVASI AKSES OTOMATIS (MENDUKUNG VIP & PER-KITAB)
CREATE OR REPLACE FUNCTION public.confirm_order_and_grant_access(
    p_order_id UUID,
    p_note TEXT DEFAULT 'Konfirmasi pembayaran transfer'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order RECORD;
    v_ends_at TIMESTAMPTZ := NULL;
    v_existing_ent_id UUID;
    v_current_ends_at TIMESTAMPTZ := NULL;
    v_access_type TEXT;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pesanan tidak ditemukan.';
    END IF;

    IF v_order.status = 'confirmed' THEN
        RETURN jsonb_build_object('success', true, 'message', 'Pesanan sudah dikonfirmasi sebelumnya.');
    END IF;

    -- Update status pesanan ke confirmed
    UPDATE public.orders
    SET status = 'confirmed',
        admin_note = p_note,
        confirmed_by = auth.uid(),
        confirmed_at = now(),
        updated_at = now()
    WHERE id = p_order_id;

    -- Hitung masa berlaku jika sewa berbatas waktu
    IF v_order.duration_days IS NOT NULL AND v_order.duration_days > 0 THEN
        v_ends_at := now() + (v_order.duration_days || ' days')::INTERVAL;
    END IF;

    -- 1. Jika tipe pesanan VIP / all-books-vip, aktifkan is_pro di profiles (dengan akumulasi sisa waktu)
    IF v_order.order_type = 'vip' OR v_order.book_slug = 'all-books-vip' THEN
        UPDATE public.profiles
        SET is_pro = true,
            pro_expires_at = CASE
                WHEN v_ends_at IS NULL THEN NULL
                WHEN pro_expires_at IS NOT NULL AND pro_expires_at > now()
                THEN pro_expires_at + (v_order.duration_days || ' days')::INTERVAL
                ELSE now() + (v_order.duration_days || ' days')::INTERVAL
            END,
            updated_at = now()
        WHERE id = v_order.user_id;
    END IF;

    -- 2. Berikan hak akses per-kitab di tabel entitlements
    v_access_type := CASE WHEN v_order.order_type = 'rent' THEN 'rent' ELSE 'buy' END;

    SELECT id, ends_at INTO v_existing_ent_id, v_current_ends_at 
    FROM public.entitlements 
    WHERE user_id = v_order.user_id AND book_slug = v_order.book_slug
    LIMIT 1;

    IF v_existing_ent_id IS NOT NULL THEN
        UPDATE public.entitlements
        SET access_type = v_access_type,
            starts_at = now(),
            ends_at = CASE
                WHEN v_access_type = 'buy' THEN NULL
                WHEN v_current_ends_at IS NOT NULL AND v_current_ends_at > now() AND v_ends_at IS NOT NULL
                THEN v_current_ends_at + (v_order.duration_days || ' days')::INTERVAL
                ELSE v_ends_at
            END,
            is_revoked = false,
            revocation_reason = NULL,
            notes = 'Aktivasi otomatis dari Order #' || v_order.order_number,
            order_id = p_order_id,
            granted_by = auth.uid(),
            updated_at = now()
        WHERE id = v_existing_ent_id;
    ELSE
        INSERT INTO public.entitlements (
            user_id,
            book_slug,
            access_type,
            starts_at,
            ends_at,
            is_revoked,
            granted_by,
            notes,
            order_id,
            created_at,
            updated_at
        )
        VALUES (
            v_order.user_id,
            v_order.book_slug,
            v_access_type,
            now(),
            v_ends_at,
            false,
            auth.uid(),
            'Aktivasi otomatis dari Order #' || v_order.order_number,
            p_order_id,
            now(),
            now()
        );
    END IF;

    -- 3. Sinkronkan ke tabel legacy user_book_access jika ada
    BEGIN
        INSERT INTO public.user_book_access (
            user_id,
            book_slug,
            payment_status,
            rental_plan,
            expires_at,
            purchased_at
        )
        VALUES (
            v_order.user_id,
            v_order.book_slug,
            'success',
            v_order.order_type,
            v_ends_at,
            now()
        )
        ON CONFLICT (user_id, book_slug) DO UPDATE
        SET payment_status = 'success',
            rental_plan = EXCLUDED.rental_plan,
            expires_at = EXCLUDED.expires_at,
            purchased_at = now();
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    RETURN jsonb_build_object('success', true, 'order_id', p_order_id);
END;
$$;

-- 7. Muat ulang PostgREST Schema Cache
NOTIFY pgrst, 'reload schema';
