-- ==============================================================================
-- MIGRATION: FASE 3 & FASE 4 - PESANAN, KONFIRMASI PEMBAYARAN, VOUCHER & LAPORAN
-- ==============================================================================

-- 1. TABEL ORDERS (PESANAN BELI & SEWA SANTRI)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    order_type TEXT NOT NULL CHECK (order_type IN ('buy', 'rent')),
    duration_days INT,
    amount NUMERIC NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'manual_transfer',
    payment_proof_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'refunded')),
    confirmed_by UUID REFERENCES auth.users(id),
    confirmed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    refund_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own orders" ON public.orders;
CREATE POLICY "Users can read own orders"
ON public.orders FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
CREATE POLICY "Users can create orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admin can manage orders" ON public.orders;
CREATE POLICY "Admin can manage orders"
ON public.orders FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 2. TABEL VOUCHERS (KODE PROMO / DISKON)
CREATE TABLE IF NOT EXISTS public.vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    book_slug TEXT, -- NULL berarti berlaku untuk semua kitab
    discount_percent INT DEFAULT 0,
    discount_amount NUMERIC DEFAULT 0,
    max_uses INT DEFAULT 100,
    used_count INT DEFAULT 0,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vouchers_code ON public.vouchers(code);
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can check active vouchers" ON public.vouchers;
CREATE POLICY "Anyone can check active vouchers"
ON public.vouchers FOR SELECT
TO authenticated
USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin can manage vouchers" ON public.vouchers;
CREATE POLICY "Admin can manage vouchers"
ON public.vouchers FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 3. VIEW ORDERS WITH USER DETAILS (DROP DAHULU AGAR BEBAS ERROR 42P16)
DROP VIEW IF EXISTS public.orders_with_details CASCADE;

CREATE VIEW public.orders_with_details AS
SELECT 
    o.*,
    u.email::TEXT AS user_email,
    (u.raw_user_meta_data->>'full_name')::TEXT AS user_name,
    c.email::TEXT AS confirmed_by_email
FROM public.orders o
LEFT JOIN auth.users u ON o.user_id = u.id
LEFT JOIN auth.users c ON o.confirmed_by = c.id;

-- 4. RPC: KONFIRMASI PESANAN & OTOMATIS BERI HAK AKSES
CREATE OR REPLACE FUNCTION public.confirm_order_and_grant_access(
    p_order_id UUID,
    p_note TEXT DEFAULT 'Konfirmasi pembayaran transfer'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order RECORD;
    v_entitlement_id UUID;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pesanan tidak ditemukan.';
    END IF;

    IF v_order.status = 'confirmed' THEN
        RAISE EXCEPTION 'Pesanan ini sudah pernah dikonfirmasi sebelumnya.';
    END IF;

    -- Update status pesanan
    UPDATE public.orders
    SET status = 'confirmed',
        confirmed_by = auth.uid(),
        confirmed_at = now(),
        updated_at = now()
    WHERE id = p_order_id;

    -- Berikan hak akses via fungsi grant_entitlement
    v_entitlement_id := public.grant_entitlement(
        v_order.user_id,
        v_order.book_slug,
        v_order.order_type,
        v_order.duration_days,
        'Otomatis dari konfirmasi pesanan ' || v_order.order_number || ': ' || p_note
    );

    -- Log audit
    PERFORM public.log_audit_event(
        'CONFIRM_ORDER',
        'order',
        p_order_id::TEXT,
        jsonb_build_object(
            'order_number', v_order.order_number,
            'user_id', v_order.user_id,
            'book_slug', v_order.book_slug,
            'amount', v_order.amount,
            'entitlement_id', v_entitlement_id
        )
    );

    RETURN true;
END;
$$;

-- 5. RPC: TOLAK PESANAN
CREATE OR REPLACE FUNCTION public.reject_order(
    p_order_id UUID,
    p_reason TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    UPDATE public.orders
    SET status = 'rejected',
        rejection_reason = p_reason,
        confirmed_by = auth.uid(),
        updated_at = now()
    WHERE id = p_order_id;

    PERFORM public.log_audit_event(
        'REJECT_ORDER',
        'order',
        p_order_id::TEXT,
        jsonb_build_object('reason', p_reason)
    );

    RETURN true;
END;
$$;
