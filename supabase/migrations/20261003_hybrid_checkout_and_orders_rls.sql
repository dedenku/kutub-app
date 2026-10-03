--
-- MIGRASI: HYBRID CHECKOUT & ORDERS RLS POLICIES
--
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_email TEXT,
    user_name TEXT,
    book_slug TEXT NOT NULL,
    order_type TEXT NOT NULL CHECK (order_type IN ('buy', 'rent', 'vip')),
    duration_days INT,
    amount NUMERIC NOT NULL DEFAULT 0,
    original_amount NUMERIC NOT NULL DEFAULT 0,
    discount_amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled')),
    payment_method TEXT DEFAULT 'transfer_bank',
    voucher_code TEXT,
    admin_note TEXT,
    proof_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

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

DROP POLICY IF EXISTS "Admins have full access to orders" ON public.orders;
CREATE POLICY "Admins have full access to orders"
ON public.orders FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
)
WITH CHECK (
    (SELECT public.is_admin())
);