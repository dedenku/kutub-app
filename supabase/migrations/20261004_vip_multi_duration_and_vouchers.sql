-- ==============================================================================
-- MIGRASI: PAKET VIP MULTI-DURASI (30, 90, 180, 365 HARI) & SISTEM VOUCHER TERKONTROL
-- Tanggal: 2026-10-04
-- Fitur:
-- 1. Dukungan multi-durasi VIP di tabel app_settings (key: 'vip_plans').
-- 2. Kolom kontrol pada tabel vouchers:
--    - scope_type: 'universal' (semua), 'books' (kitab tertentu), 'vip' (khusus VIP)
--    - allowed_vip_durations: INT[] (misal [90, 180, 365])
--    - max_discount_amount: NUMERIC (plafon batas maksimal diskon untuk kupon persentase)
--    - min_purchase_amount: NUMERIC (minimal total belanja sebelum diskon)
-- 3. Pembaruan RPC create_voucher_admin_rpc, validate_voucher_rpc, & create_order_rpc.
-- ==============================================================================

-- 1. SINKRONISASI KOLOM PADA TABEL PUBLIC.VOUCHERS
DO $$
BEGIN
    -- Kolom scope_type ('universal', 'books', 'vip')
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'scope_type') THEN
        ALTER TABLE public.vouchers ADD COLUMN scope_type TEXT NOT NULL DEFAULT 'universal';
    END IF;

    -- Kolom allowed_vip_durations (array durasi hari VIP yang diizinkan)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'allowed_vip_durations') THEN
        ALTER TABLE public.vouchers ADD COLUMN allowed_vip_durations INT[] DEFAULT NULL;
    END IF;

    -- Kolom max_discount_amount (plafon batas atas diskon dalam rupiah)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'max_discount_amount') THEN
        ALTER TABLE public.vouchers ADD COLUMN max_discount_amount NUMERIC DEFAULT NULL;
    END IF;

    -- Kolom min_purchase_amount (minimal transaksi untuk mengaktifkan kupon)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vouchers' AND column_name = 'min_purchase_amount') THEN
        ALTER TABLE public.vouchers ADD COLUMN min_purchase_amount NUMERIC DEFAULT 0;
    END IF;
END $$;

-- Indeks penunjang query scope
CREATE INDEX IF NOT EXISTS idx_vouchers_scope_type ON public.vouchers (scope_type);

-- 2. INISIALISASI SETELAN DEFAULT PAKET VIP MULTI-DURASI DI APP_SETTINGS
INSERT INTO public.app_settings (key, value, description)
VALUES (
    'vip_plans',
    '{
        "plans": {
            "30": {
                "id": "vip_30",
                "durationDays": 30,
                "price": 49000,
                "originalPrice": 99000,
                "label": "VIP 1 Bulan (30 Hari)",
                "badge": "Uji Coba",
                "enabled": true,
                "description": "Buka seluruh bab Pro di SEMUA kitab selama 30 hari."
            },
            "90": {
                "id": "vip_90",
                "durationDays": 90,
                "price": 119000,
                "originalPrice": 220000,
                "label": "VIP 3 Bulan (90 Hari)",
                "badge": "1 Triwulan",
                "enabled": true,
                "description": "Akses seluruh kitab untuk masa belajar 1 triwulan (hemat 20%)."
            },
            "180": {
                "id": "vip_180",
                "durationDays": 180,
                "price": 199000,
                "originalPrice": 390000,
                "label": "VIP 6 Bulan (180 Hari)",
                "badge": "1 Semester",
                "enabled": true,
                "description": "Akses seluruh kitab 1 semester ajaran penuh (hemat 32%)."
            },
            "365": {
                "id": "vip_365",
                "durationDays": 365,
                "price": 349000,
                "originalPrice": 690000,
                "label": "VIP 1 Tahun (365 Hari)",
                "badge": "Super Hemat",
                "enabled": true,
                "description": "Akses seluruh kitab 1 tahun ajaran penuh (paling hemat & terfavorit)."
            }
        }
    }'::jsonb,
    'Pengaturan Opsi Paket VIP Multi-Durasi (30, 90, 180, 365 Hari)'
)
ON CONFLICT (key) DO UPDATE
SET updated_at = now();

-- 3. RPC PEMBUATAN VOUCHER DENGAN KONTROL PENUH
DROP FUNCTION IF EXISTS public.create_voucher_admin_rpc(TEXT, TEXT[], INT, NUMERIC, INT, TIMESTAMPTZ);
DROP FUNCTION IF EXISTS public.create_voucher_admin_rpc(TEXT, TEXT, TEXT[], INT[], INT, NUMERIC, NUMERIC, NUMERIC, INT, TIMESTAMPTZ);

CREATE OR REPLACE FUNCTION public.create_voucher_admin_rpc(
    p_code TEXT,
    p_scope_type TEXT DEFAULT 'universal',
    p_book_slugs TEXT[] DEFAULT NULL,
    p_allowed_vip_durations INT[] DEFAULT NULL,
    p_discount_percent INT DEFAULT 20,
    p_discount_amount NUMERIC DEFAULT 0,
    p_max_discount_amount NUMERIC DEFAULT NULL,
    p_min_purchase_amount NUMERIC DEFAULT 0,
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

    IF p_scope_type NOT IN ('universal', 'books', 'vip') THEN
        p_scope_type := 'universal';
    END IF;

    INSERT INTO public.vouchers (
        code,
        scope_type,
        book_slugs,
        allowed_vip_durations,
        discount_percent,
        discount_amount,
        max_discount_amount,
        min_purchase_amount,
        max_uses,
        expires_at,
        is_active,
        created_by,
        created_at,
        updated_at
    ) VALUES (
        upper(trim(p_code)),
        p_scope_type,
        CASE WHEN p_scope_type = 'books' THEN p_book_slugs ELSE NULL END,
        CASE WHEN p_scope_type = 'vip' THEN p_allowed_vip_durations ELSE NULL END,
        coalesce(p_discount_percent, 0),
        coalesce(p_discount_amount, 0),
        p_max_discount_amount,
        coalesce(p_min_purchase_amount, 0),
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

GRANT EXECUTE ON FUNCTION public.create_voucher_admin_rpc TO authenticated;

-- 4. RPC VALIDASI VOUCHER DENGAN PERLINDUNGAN MARGIN VIP
DROP FUNCTION IF EXISTS public.validate_voucher_rpc(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.validate_voucher_rpc(TEXT, TEXT, TEXT, INT, NUMERIC);

CREATE OR REPLACE FUNCTION public.validate_voucher_rpc(
    p_code TEXT,
    p_book_slug TEXT DEFAULT NULL,
    p_order_type TEXT DEFAULT NULL,
    p_duration_days INT DEFAULT NULL,
    p_original_price NUMERIC DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_voucher RECORD;
    v_calc_discount NUMERIC := 0;
    v_is_vip BOOLEAN;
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

    -- Validasi syarat minimum transaksi
    IF coalesce(v_voucher.min_purchase_amount, 0) > 0 AND coalesce(p_original_price, 0) > 0 THEN
        IF p_original_price < v_voucher.min_purchase_amount THEN
            RETURN jsonb_build_object(
                'is_valid', false, 
                'message', 'Voucher ini hanya berlaku untuk minimum transaksi Rp ' || to_char(v_voucher.min_purchase_amount, 'FM999,999,999')
            );
        END IF;
    END IF;

    -- Tentukan apakah pesanan ini merupakan pesanan VIP
    v_is_vip := (p_order_type = 'vip' OR coalesce(p_book_slug, '') = 'all-books-vip');

    -- Validasi Cakupan Scope: Khusus VIP
    IF v_voucher.scope_type = 'vip' THEN
        IF NOT v_is_vip THEN
            RETURN jsonb_build_object('is_valid', false, 'message', 'Kupon ini hanya berlaku untuk paket langganan VIP Perpustakaan.');
        END IF;

        -- Jika dibatasi ke durasi hari tertentu
        IF v_voucher.allowed_vip_durations IS NOT NULL AND array_length(v_voucher.allowed_vip_durations, 1) > 0 THEN
            IF p_duration_days IS NOT NULL AND NOT (p_duration_days = ANY(v_voucher.allowed_vip_durations)) THEN
                RETURN jsonb_build_object('is_valid', false, 'message', 'Kupon ini tidak berlaku untuk durasi paket VIP yang dipilih.');
            END IF;
        END IF;
    END IF;

    -- Validasi Cakupan Scope: Kitab Tertentu (bukan VIP)
    IF v_voucher.scope_type = 'books' THEN
        IF v_is_vip THEN
            RETURN jsonb_build_object('is_valid', false, 'message', 'Kupon ini khusus pembelian kitab tertentu dan tidak berlaku untuk paket VIP.');
        END IF;

        IF v_voucher.book_slugs IS NOT NULL AND array_length(v_voucher.book_slugs, 1) > 0 AND p_book_slug IS NOT NULL THEN
            IF NOT (p_book_slug = ANY(v_voucher.book_slugs)) THEN
                RETURN jsonb_build_object('is_valid', false, 'message', 'Kupon ini tidak berlaku untuk kitab yang dipilih.');
            END IF;
        END IF;
    END IF;

    -- Hitung Besaran Diskon
    IF coalesce(v_voucher.discount_percent, 0) > 0 THEN
        IF coalesce(p_original_price, 0) > 0 THEN
            v_calc_discount := round((p_original_price * v_voucher.discount_percent) / 100);
            -- Batasi dengan plafon diskon maksimum jika disetel
            IF v_voucher.max_discount_amount IS NOT NULL AND v_voucher.max_discount_amount > 0 THEN
                IF v_calc_discount > v_voucher.max_discount_amount THEN
                    v_calc_discount := v_voucher.max_discount_amount;
                END IF;
            END IF;
        END IF;
    ELSIF coalesce(v_voucher.discount_amount, 0) > 0 THEN
        v_calc_discount := v_voucher.discount_amount;
        IF p_original_price > 0 AND v_calc_discount > p_original_price THEN
            v_calc_discount := p_original_price;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'is_valid', true,
        'voucher_id', v_voucher.id,
        'code', v_voucher.code,
        'discount_percent', coalesce(v_voucher.discount_percent, 0),
        'discount_amount', v_calc_discount,
        'max_discount_amount', v_voucher.max_discount_amount,
        'scope_type', v_voucher.scope_type,
        'allowed_vip_durations', v_voucher.allowed_vip_durations,
        'book_slugs', v_voucher.book_slugs,
        'message', CASE 
            WHEN v_voucher.max_discount_amount > 0 AND v_calc_discount = v_voucher.max_discount_amount THEN
                'Kupon diterapkan! Potongan maksimal Rp ' || to_char(v_calc_discount, 'FM999,999,999')
            WHEN v_voucher.discount_percent > 0 THEN
                'Kupon berhasil diterapkan! Diskon ' || v_voucher.discount_percent || '%'
            ELSE
                'Kupon berhasil diterapkan! Potongan Rp ' || to_char(v_calc_discount, 'FM999,999,999')
        END
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_voucher_rpc TO anon, authenticated;

-- 5. PERBARUI CREATE_ORDER_RPC DENGAN DUKUNGAN DURASI MULTI-VIP & PLAFON VOUCHER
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
    v_is_vip BOOLEAN;
    v_vip_settings JSONB;
    v_vip_plan JSONB;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda harus login untuk melakukan pemesanan.';
    END IF;

    v_is_vip := (p_order_type = 'vip' OR p_book_slug = 'all-books-vip');

    -- HITUNG HARGA DASAR
    IF v_is_vip THEN
        -- Ambil harga VIP dari tabel app_settings (key: 'vip_plans' atau fallback 'general')
        SELECT value INTO v_vip_settings FROM public.app_settings WHERE key = 'vip_plans';
        IF v_vip_settings IS NOT NULL AND v_vip_settings->'plans' IS NOT NULL THEN
            v_vip_plan := v_vip_settings->'plans'->(coalesce(p_duration_days, 30)::text);
            IF v_vip_plan IS NOT NULL AND (v_vip_plan->>'price') IS NOT NULL THEN
                v_base_price := (v_vip_plan->>'price')::numeric;
            END IF;
        END IF;

        -- Fallback default jika harga belum disetel di database
        IF v_base_price <= 0 THEN
            IF p_duration_days = 90 THEN
                v_base_price := 119000;
            ELSIF p_duration_days = 180 THEN
                v_base_price := 199000;
            ELSIF p_duration_days = 365 THEN
                v_base_price := 349000;
            ELSE
                v_base_price := 49000;
            END IF;
        END IF;
    ELSE
        -- Ambil data harga kitab
        SELECT * INTO v_book FROM public.books WHERE slug = p_book_slug;
        IF v_book.slug IS NULL THEN
            RAISE EXCEPTION 'Kitab "%" tidak ditemukan.', p_book_slug;
        END IF;

        IF p_order_type = 'purchase' OR p_order_type = 'buy' THEN
            v_base_price := coalesce(v_book.price, 0);
        ELSIF p_order_type = 'rental' OR p_order_type = 'rent' THEN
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
    END IF;

    -- VALIDASI & HITUNG DISKON VOUCHER SECARA ATOMIK (ROW LOCKING)
    IF p_voucher_code IS NOT NULL AND trim(p_voucher_code) <> '' THEN
        SELECT * INTO v_voucher
        FROM public.vouchers
        WHERE upper(code) = upper(trim(p_voucher_code))
          AND is_active = true
        FOR UPDATE;

        IF v_voucher.id IS NOT NULL THEN
            IF (v_voucher.expires_at IS NULL OR v_voucher.expires_at > now()) AND
               (v_voucher.max_uses IS NULL OR v_voucher.used_count < v_voucher.max_uses) AND
               (coalesce(v_voucher.min_purchase_amount, 0) = 0 OR v_base_price >= v_voucher.min_purchase_amount) THEN

                -- Cek kesesuaian scope
                IF (v_voucher.scope_type = 'universal') OR
                   (v_voucher.scope_type = 'vip' AND v_is_vip AND (v_voucher.allowed_vip_durations IS NULL OR p_duration_days = ANY(v_voucher.allowed_vip_durations))) OR
                   (v_voucher.scope_type = 'books' AND NOT v_is_vip AND (v_voucher.book_slugs IS NULL OR p_book_slug = ANY(v_voucher.book_slugs))) THEN

                    v_voucher_id := v_voucher.id;

                    IF coalesce(v_voucher.discount_percent, 0) > 0 THEN
                        v_discount := round((v_base_price * v_voucher.discount_percent) / 100);
                        IF v_voucher.max_discount_amount IS NOT NULL AND v_voucher.max_discount_amount > 0 THEN
                            IF v_discount > v_voucher.max_discount_amount THEN
                                v_discount := v_voucher.max_discount_amount;
                            END IF;
                        END IF;
                    ELSIF coalesce(v_voucher.discount_amount, 0) > 0 THEN
                        v_discount := least(v_base_price, v_voucher.discount_amount);
                    END IF;

                    -- Pemakaian atomik
                    UPDATE public.vouchers
                    SET used_count = used_count + 1,
                        updated_at = now()
                    WHERE id = v_voucher.id;
                END IF;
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
        CASE WHEN v_is_vip THEN 'all-books-vip' ELSE p_book_slug END,
        CASE WHEN v_is_vip THEN 'vip' ELSE p_order_type END,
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
        'book_slug', CASE WHEN v_is_vip THEN 'all-books-vip' ELSE p_book_slug END,
        'order_type', CASE WHEN v_is_vip THEN 'vip' ELSE p_order_type END,
        'duration_days', p_duration_days,
        'original_amount', v_base_price,
        'discount_amount', v_discount,
        'amount', v_final_price,
        'voucher_applied', v_voucher_id IS NOT NULL
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order_rpc TO authenticated;
