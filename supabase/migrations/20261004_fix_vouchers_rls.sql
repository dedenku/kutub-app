-- ==============================================================================
-- MIGRASI PERBAIKAN RLS & STRUKTUR TABEL VOUCHERS (KUPON DISKON ADMIN)
-- Tanggal: 2026-10-04
-- Masalah: new row violates row-level security policy for table "vouchers"
-- Penyebab: Policy "Admin can manage vouchers" terhapus akibat CASCADE pada migrasi
--           is_admin sebelumnya, serta kebutuhan RPC penunjang yang aman.
-- Fitur: Multi-Kitab Selector menggunakan tipe data native array PostgreSQL (book_slugs TEXT[])
-- ==============================================================================

-- 1. PASTIKAN STRUKTUR KOLOM TABEL PUBLIC.VOUCHERS LENGKAP & BERSIH
CREATE TABLE IF NOT EXISTS public.vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    book_slugs TEXT[] DEFAULT NULL,
    discount_percent INT DEFAULT 0,
    discount_amount NUMERIC DEFAULT 0,
    max_uses INT DEFAULT 100,
    used_count INT DEFAULT 0,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sinkronisasi kolom-kolom tabel vouchers
DO $$
BEGIN
    -- Hapus kolom book_slug lama jika ada (vouchers kosong, migrasi langsung ke array TEXT[])
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'book_slug') THEN
        ALTER TABLE public.vouchers DROP COLUMN book_slug CASCADE;
    END IF;

    -- Tambah kolom book_slugs array jika belum ada
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'book_slugs') THEN
        ALTER TABLE public.vouchers ADD COLUMN book_slugs TEXT[] DEFAULT NULL;
    END IF;

    -- Kolom discount_percent
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'discount_percent') THEN
        ALTER TABLE public.vouchers ADD COLUMN discount_percent INT DEFAULT 0;
    END IF;

    -- Kolom discount_amount
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'discount_amount') THEN
        ALTER TABLE public.vouchers ADD COLUMN discount_amount NUMERIC DEFAULT 0;
    END IF;

    -- Kolom max_uses
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'max_uses') THEN
        ALTER TABLE public.vouchers ADD COLUMN max_uses INT DEFAULT 100;
    END IF;

    -- Kolom used_count
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'used_count') THEN
        ALTER TABLE public.vouchers ADD COLUMN used_count INT DEFAULT 0;
    END IF;

    -- Kolom expires_at
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'expires_at') THEN
        ALTER TABLE public.vouchers ADD COLUMN expires_at TIMESTAMPTZ;
    END IF;

    -- Kolom created_by
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'created_by') THEN
        ALTER TABLE public.vouchers ADD COLUMN created_by UUID REFERENCES auth.users(id);
    END IF;

    -- Kolom updated_at
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'updated_at') THEN
        ALTER TABLE public.vouchers ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
    END IF;

    -- Jika tabel memiliki kolom legacy discount_type atau discount_value dengan NOT NULL, lepaskan NOT NULL-nya
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'discount_type' AND is_nullable = 'NO') THEN
        ALTER TABLE public.vouchers ALTER COLUMN discount_type DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'discount_value' AND is_nullable = 'NO') THEN
        ALTER TABLE public.vouchers ALTER COLUMN discount_value DROP NOT NULL;
    END IF;
END $$;

-- Pastikan indeks pencarian kode unik (case insensitive) & indeks GIN array
CREATE UNIQUE INDEX IF NOT EXISTS idx_vouchers_code_upper ON public.vouchers (upper(trim(code)));
CREATE INDEX IF NOT EXISTS idx_vouchers_book_slugs ON public.vouchers USING GIN (book_slugs);

-- 2. AKTIFKAN RLS PADA TABEL PUBLIC.VOUCHERS
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;

-- 3. HAPUS SEMUA KEBIJAKAN LAMA UNTUK MENGHINDARI KONFLIK
DROP POLICY IF EXISTS "Public can check active vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Anyone can check active vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Anyone can read active vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Admin can manage vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Admins can manage vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Only admins can manage vouchers" ON public.vouchers;

-- 4. KEBIJAKAN SELECT: PUBLIK / SANTRI BISA MEMERIKSA VOUCHER AKTIF
CREATE POLICY "Anyone can check active vouchers"
ON public.vouchers FOR SELECT
TO anon, authenticated
USING (
    (is_active = true AND (expires_at IS NULL OR expires_at > now()))
    OR (SELECT public.is_admin())
);

-- 5. KEBIJAKAN ALL: ADMINISTRATOR DAPAT MEMBUAT, MENGUBAH, DAN MENGHAPUS VOUCHER
CREATE POLICY "Only admins can manage vouchers"
ON public.vouchers FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
)
WITH CHECK (
    (SELECT public.is_admin())
);

-- 6. REFRESH GRANTS
GRANT SELECT ON public.vouchers TO anon, authenticated;
GRANT ALL ON public.vouchers TO authenticated;

-- 7. RPC PEMBUATAN VOUCHER (SECURITY DEFINER = BYPASS RLS DENGAN VALIDASI IS_ADMIN)
-- Hapus versi lama create_voucher_admin_rpc jika parameternya berbeda
DROP FUNCTION IF EXISTS public.create_voucher_admin_rpc(TEXT, TEXT, INT, NUMERIC, INT, TIMESTAMPTZ);
DROP FUNCTION IF EXISTS public.create_voucher_admin_rpc(TEXT, TEXT[], INT, NUMERIC, INT, TIMESTAMPTZ);

CREATE OR REPLACE FUNCTION public.create_voucher_admin_rpc(
    p_code TEXT,
    p_book_slugs TEXT[] DEFAULT NULL,
    p_discount_percent INT DEFAULT 20,
    p_discount_amount NUMERIC DEFAULT 0,
    p_max_uses INT DEFAULT 100,
    p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;
    v_new_voucher public.vouchers%ROWTYPE;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda belum login.';
    END IF;

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    IF p_code IS NULL OR trim(p_code) = '' THEN
        RAISE EXCEPTION 'Kode voucher tidak boleh kosong.';
    END IF;

    INSERT INTO public.vouchers (
        code,
        book_slugs,
        discount_percent,
        discount_amount,
        max_uses,
        expires_at,
        is_active,
        created_by,
        created_at,
        updated_at
    ) VALUES (
        upper(trim(p_code)),
        p_book_slugs,
        coalesce(p_discount_percent, 0),
        coalesce(p_discount_amount, 0),
        coalesce(p_max_uses, 100),
        p_expires_at,
        true,
        v_admin_id,
        now(),
        now()
    )
    RETURNING * INTO v_new_voucher;

    RETURN to_jsonb(v_new_voucher);
END;
$$;

-- 8. RPC TOGGLE STATUS & DELETE VOUCHER
CREATE OR REPLACE FUNCTION public.toggle_voucher_admin_rpc(
    p_id UUID,
    p_is_active BOOLEAN
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_voucher public.vouchers%ROWTYPE;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    UPDATE public.vouchers
    SET is_active = p_is_active,
        updated_at = now()
    WHERE id = p_id
    RETURNING * INTO v_voucher;

    RETURN to_jsonb(v_voucher);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_voucher_admin_rpc(
    p_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    DELETE FROM public.vouchers WHERE id = p_id;
    RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_voucher_admin_rpc TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_voucher_admin_rpc TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_voucher_admin_rpc TO authenticated;

-- 9. PERBARUI RPC VALIDASI VOUCHER & CREATE ORDER AGAR MENDUKUNG ARRAY MULTI-KITAB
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

    -- Validasi cakupan multi-kitab:
    -- Jika book_slugs memiliki item, periksa apakah kitab target ada di dalam array
    IF v_voucher.book_slugs IS NOT NULL AND array_length(v_voucher.book_slugs, 1) > 0 AND p_book_slug IS NOT NULL THEN
        IF NOT (p_book_slug = ANY(v_voucher.book_slugs)) THEN
            RETURN jsonb_build_object('is_valid', false, 'message', 'Voucher ini tidak berlaku untuk kitab yang dipilih.');
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'is_valid', true,
        'voucher_id', v_voucher.id,
        'code', v_voucher.code,
        'discount_percent', coalesce(v_voucher.discount_percent, 0),
        'discount_amount', coalesce(v_voucher.discount_amount, 0),
        'book_slugs', v_voucher.book_slugs,
        'message', 'Voucher berhasil diterapkan! Diskon ' || coalesce(v_voucher.discount_percent, 0) || '%'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_voucher_rpc TO anon, authenticated;

-- Perbarui create_order_rpc agar row locking voucher juga mendukung array multi-kitab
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

    -- Ambil data harga kitab
    SELECT * INTO v_book FROM public.books WHERE slug = p_book_slug;
    IF v_book.slug IS NULL THEN
        RAISE EXCEPTION 'Kitab "%" tidak ditemukan.', p_book_slug;
    END IF;

    -- Hitung harga dasar
    IF p_order_type = 'purchase' THEN
        v_base_price := coalesce(v_book.price, 0);
    ELSIF p_order_type = 'rental' THEN
        IF p_duration_days = 30 THEN
            v_base_price := coalesce((v_book.pricing_data->'rental'->>'30d')::numeric, round(coalesce(v_book.price, 0) * 0.3));
        ELSIF p_duration_days = 90 THEN
            v_base_price := coalesce((v_book.pricing_data->'rental'->>'90d')::numeric, round(coalesce(v_book.price, 0) * 0.6));
        ELSIF p_duration_days = 365 THEN
            v_base_price := coalesce((v_book.pricing_data->'rental'->>'365d')::numeric, round(coalesce(v_book.price, 0) * 0.85));
        ELSE
            v_base_price := round(coalesce(v_book.price, 0) * 0.3);
        END IF;
    ELSE
        RAISE EXCEPTION 'Tipe pesanan tidak valid: %', p_order_type;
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
               (v_voucher.book_slugs IS NULL OR array_length(v_voucher.book_slugs, 1) IS NULL OR p_book_slug = ANY(v_voucher.book_slugs)) THEN
                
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
        'voucher_applied', v_voucher_id IS NOT NULL
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order_rpc TO authenticated;
