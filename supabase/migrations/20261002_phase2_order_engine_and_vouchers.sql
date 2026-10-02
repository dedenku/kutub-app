-- ==============================================================================
-- MIGRASI FASE 2: ENGINE PEMBUATAN ORDER OTOMATIS & VOUCHER ATOMIK
-- ==============================================================================

-- 1. TAMBAH KOLOM DISKON & VOUCHER PADA TABEL ORDERS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'voucher_id') THEN
    ALTER TABLE public.orders ADD COLUMN voucher_id UUID REFERENCES public.vouchers(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'original_amount') THEN
    ALTER TABLE public.orders ADD COLUMN original_amount NUMERIC NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'discount_amount') THEN
    ALTER TABLE public.orders ADD COLUMN discount_amount NUMERIC NOT NULL DEFAULT 0;
  END IF;
END $$;

-- 2. TABEL RIWAYAT KLAIM VOUCHER (VOUCHER REDEMPTIONS)
CREATE TABLE IF NOT EXISTS public.voucher_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id UUID NOT NULL REFERENCES public.vouchers(id),
    order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    discount_applied NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_voucher_redemptions_user ON public.voucher_redemptions(user_id);
CREATE INDEX IF NOT EXISTS idx_voucher_redemptions_voucher ON public.voucher_redemptions(voucher_id);

ALTER TABLE public.voucher_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users and admins can read redemptions" ON public.voucher_redemptions;
CREATE POLICY "Users and admins can read redemptions"
ON public.voucher_redemptions FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid()) OR (SELECT public.is_admin())
);

-- 3. VALIDASI KUPON VOUCHER (UNTUK FRONTEND PREVIEW)
CREATE OR REPLACE FUNCTION public.validate_voucher_rpc(
    p_code TEXT,
    p_book_slug TEXT DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_voucher RECORD;
BEGIN
    IF p_code IS NULL OR trim(p_code) = '' THEN
        RETURN jsonb_build_object('is_valid', false, 'message', 'Kode voucher tidak boleh kosong.');
    END IF;

    SELECT * INTO v_voucher
    FROM public.vouchers
    WHERE upper(code) = upper(trim(p_code))
      AND is_active = true;

    IF v_voucher.id IS NULL THEN
        RETURN jsonb_build_object('is_valid', false, 'message', 'Kode voucher tidak valid atau tidak aktif.');
    END IF;

    IF v_voucher.expires_at IS NOT NULL AND v_voucher.expires_at < now() THEN
        RETURN jsonb_build_object('is_valid', false, 'message', 'Kode voucher telah kedaluwarsa.');
    END IF;

    IF v_voucher.max_uses IS NOT NULL AND v_voucher.used_count >= v_voucher.max_uses THEN
        RETURN jsonb_build_object('is_valid', false, 'message', 'Kuota pemakaian voucher telah habis.');
    END IF;

    IF v_voucher.book_slug IS NOT NULL AND p_book_slug IS NOT NULL AND v_voucher.book_slug <> p_book_slug THEN
        RETURN jsonb_build_object('is_valid', false, 'message', 'Voucher ini hanya berlaku untuk kitab ' || v_voucher.book_slug);
    END IF;

    RETURN jsonb_build_object(
        'is_valid', true,
        'voucher_id', v_voucher.id,
        'code', v_voucher.code,
        'discount_percent', coalesce(v_voucher.discount_percent, 0),
        'discount_amount', coalesce(v_voucher.discount_amount, 0),
        'book_slug', v_voucher.book_slug,
        'message', 'Voucher berhasil diterapkan! Diskon ' || coalesce(v_voucher.discount_percent, 0) || '%'
    );
END;
$$;

-- 4. RPC PEMBUATAN ORDER AMAN DI SERVER (SERVER-SIDE PRICE CALCULATION)
CREATE OR REPLACE FUNCTION public.create_order_rpc(
    p_book_slug TEXT,
    p_order_type TEXT,
    p_duration_days INT DEFAULT NULL,
    p_voucher_code TEXT DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_order_id UUID;
    v_order_number TEXT;
    v_base_price NUMERIC := 0;
    v_final_price NUMERIC := 0;
    v_discount NUMERIC := 0;
    v_voucher RECORD;
    v_voucher_id UUID := NULL;
    v_book RECORD;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda harus login untuk melakukan pemesanan.';
    END IF;

    IF p_order_type NOT IN ('buy', 'rent') THEN
        RAISE EXCEPTION 'Tipe pesanan tidak valid: Pilih buy atau rent.';
    END IF;

    IF p_order_type = 'rent' AND (p_duration_days IS NULL OR p_duration_days <= 0) THEN
        RAISE EXCEPTION 'Durasi sewa harus lebih dari 0 hari.';
    END IF;

    -- Ambil data kitab & hitung harga resmi dari database
    SELECT price, rental_price_30d, rental_price_90d, rental_price_365d INTO v_book
    FROM public.books
    WHERE slug = p_book_slug;

    IF p_order_type = 'buy' THEN
        v_base_price := coalesce(v_book.price, 50000);
        IF v_base_price <= 0 THEN v_base_price := 50000; END IF;
    ELSE
        -- Harga sewa proporsional atau paket
        IF p_duration_days <= 7 THEN
            v_base_price := 10000;
        ELSIF p_duration_days <= 30 THEN
            v_base_price := coalesce(v_book.rental_price_30d, 25000);
        ELSIF p_duration_days <= 90 THEN
            v_base_price := coalesce(v_book.rental_price_90d, 50000);
        ELSE
            v_base_price := coalesce(v_book.rental_price_365d, 100000);
        END IF;
    END IF;

    -- Validasi & Hitung Diskon Voucher secara Atomik (Row Locking)
    IF p_voucher_code IS NOT NULL AND trim(p_voucher_code) <> '' THEN
        SELECT * INTO v_voucher
        FROM public.vouchers
        WHERE upper(code) = upper(trim(p_voucher_code))
          AND is_active = true
        FOR UPDATE;

        IF v_voucher.id IS NOT NULL THEN
            IF (v_voucher.expires_at IS NULL OR v_voucher.expires_at > now()) AND
               (v_voucher.max_uses IS NULL OR v_voucher.used_count < v_voucher.max_uses) AND
               (v_voucher.book_slug IS NULL OR v_voucher.book_slug = p_book_slug) THEN
                
                v_voucher_id := v_voucher.id;

                IF coalesce(v_voucher.discount_percent, 0) > 0 THEN
                    v_discount := round((v_base_price * v_voucher.discount_percent) / 100);
                ELSIF coalesce(v_voucher.discount_amount, 0) > 0 THEN
                    v_discount := v_voucher.discount_amount;
                END IF;

                -- Pemakaian atomik
                UPDATE public.vouchers
                SET used_count = used_count + 1,
                    updated_at = now()
                WHERE id = v_voucher.id;
            END IF;
        END IF;
    END IF;

    -- Hitung total akhir
    v_final_price := greatest(0, v_base_price - v_discount);

    -- Generate Nomor Pesanan Unik: ORD-YYYYMMDD-XXXX
    v_order_number := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 5));

    -- Simpan Pesanan ke tabel orders
    INSERT INTO public.orders (
        order_number,
        user_id,
        book_slug,
        order_type,
        duration_days,
        original_amount,
        discount_amount,
        amount,
        voucher_id,
        payment_method,
        status
    ) VALUES (
        v_order_number,
        v_user_id,
        p_book_slug,
        p_order_type,
        p_duration_days,
        v_base_price,
        v_discount,
        v_final_price,
        v_voucher_id,
        'manual_transfer',
        'pending'
    )
    RETURNING id INTO v_order_id;

    -- Simpan riwayat klaim voucher jika ada
    IF v_voucher_id IS NOT NULL THEN
        INSERT INTO public.voucher_redemptions (
            voucher_id,
            order_id,
            user_id,
            discount_applied
        ) VALUES (
            v_voucher_id,
            v_order_id,
            v_user_id,
            v_discount
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'book_slug', p_book_slug,
        'order_type', p_order_type,
        'duration_days', p_duration_days,
        'original_amount', v_base_price,
        'discount_amount', v_discount,
        'amount', v_final_price,
        'status', 'pending'
    );
END;
$$;
