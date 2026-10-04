-- ==============================================================================
-- MIGRASI: MANAJEMEN TRANSAKSI & LAPORAN KEUANGAN SUPER ADMIN
-- Tanggal: 2026-10-04
-- Fitur:
-- 1. RPC update_order_admin_rpc: Edit nominal, status, tanggal, dan data order.
-- 2. RPC delete_order_admin_rpc: Hapus transaksi dengan penanganan cascade aman.
-- 3. RPC create_manual_order_admin_rpc: Pencatatan transaksi manual/offline.
-- 4. Pencatatan otomatis ke tabel audit_logs.
-- ==============================================================================

-- 1. PASTIKAN FOREIGN KEY CASCADE AMAN UNTUK PENGHAPUSAN ORDER
DO $$
BEGIN
    -- Lepaskan constraint kaku pada voucher_redemptions jika ada, jadikan ON DELETE CASCADE
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'voucher_redemptions_order_id_fkey'
    ) THEN
        ALTER TABLE public.voucher_redemptions DROP CONSTRAINT voucher_redemptions_order_id_fkey;
        ALTER TABLE public.voucher_redemptions
            ADD CONSTRAINT voucher_redemptions_order_id_fkey
            FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 2. RPC EDIT ORDER / TRANSAKSI UNTUK SUPER ADMIN
CREATE OR REPLACE FUNCTION public.update_order_admin_rpc(
    p_order_id UUID,
    p_updates JSONB
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;
    v_old_order public.orders%ROWTYPE;
    v_new_order public.orders%ROWTYPE;
    v_amount NUMERIC;
    v_original_amount NUMERIC;
    v_discount_amount NUMERIC;
    v_status TEXT;
    v_order_type TEXT;
    v_duration_days INT;
    v_book_slug TEXT;
    v_admin_note TEXT;
    v_created_at TIMESTAMPTZ;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda belum login.';
    END IF;

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    SELECT * INTO v_old_order FROM public.orders WHERE id = p_order_id;
    IF v_old_order.id IS NULL THEN
        RAISE EXCEPTION 'Pesanan dengan ID % tidak ditemukan.', p_order_id;
    END IF;

    -- Ekstrak nilai dari payload JSONB atau gunakan nilai lama jika tidak ada
    v_amount := coalesce((p_updates->>'amount')::numeric, v_old_order.amount);
    v_original_amount := coalesce((p_updates->>'original_amount')::numeric, v_old_order.original_amount);
    v_discount_amount := coalesce((p_updates->>'discount_amount')::numeric, v_old_order.discount_amount);
    v_status := coalesce(p_updates->>'status', v_old_order.status);
    v_order_type := coalesce(p_updates->>'order_type', v_old_order.order_type);
    v_duration_days := coalesce((p_updates->>'duration_days')::int, v_old_order.duration_days);
    v_book_slug := coalesce(p_updates->>'book_slug', v_old_order.book_slug);
    v_admin_note := coalesce(p_updates->>'admin_note', v_old_order.admin_note);
    
    IF (p_updates->>'created_at') IS NOT NULL AND trim(p_updates->>'created_at') <> '' THEN
        v_created_at := (p_updates->>'created_at')::timestamptz;
    ELSE
        v_created_at := v_old_order.created_at;
    END IF;

    -- Lakukan pembaruan
    UPDATE public.orders
    SET amount = v_amount,
        original_amount = v_original_amount,
        discount_amount = v_discount_amount,
        status = v_status,
        order_type = v_order_type,
        duration_days = v_duration_days,
        book_slug = v_book_slug,
        admin_note = v_admin_note,
        created_at = v_created_at,
        updated_at = now()
    WHERE id = p_order_id
    RETURNING * INTO v_new_order;

    -- Catat ke Audit Log
    BEGIN
        PERFORM public.log_audit_event(
            'update_order',
            'order',
            p_order_id::text,
            jsonb_build_object(
                'order_number', v_old_order.order_number,
                'user_email', coalesce(v_new_order.user_email, v_old_order.user_email),
                'user_name', coalesce(v_new_order.user_name, v_old_order.user_name),
                'user_id', v_old_order.user_id,
                'old_amount', v_old_order.amount,
                'new_amount', v_new_order.amount,
                'old_status', v_old_order.status,
                'new_status', v_new_order.status,
                'reason', 'Perubahan pembukuan oleh admin'
            )
        );
    EXCEPTION WHEN OTHERS THEN
        -- Fallback jika fungsi log_audit_event belum ada
        INSERT INTO public.audit_log (
            actor_id,
            action,
            target_type,
            target_id,
            details,
            created_at
        ) VALUES (
            v_admin_id,
            'update_order',
            'order',
            p_order_id::text,
            jsonb_build_object(
                'order_number', v_old_order.order_number,
                'user_email', coalesce(v_new_order.user_email, v_old_order.user_email),
                'user_name', coalesce(v_new_order.user_name, v_old_order.user_name),
                'user_id', v_old_order.user_id,
                'old_amount', v_old_order.amount,
                'new_amount', v_new_order.amount,
                'old_status', v_old_order.status,
                'new_status', v_new_order.status,
                'reason', 'Perubahan pembukuan oleh admin'
            ),
            now()
        );
    END;

    RETURN to_jsonb(v_new_order);
END;
$$;

-- 3. RPC HAPUS ORDER / TRANSAKSI UNTUK SUPER ADMIN
CREATE OR REPLACE FUNCTION public.delete_order_admin_rpc(
    p_order_id UUID
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;
    v_order public.orders%ROWTYPE;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda belum login.';
    END IF;

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF v_order.id IS NULL THEN
        RAISE EXCEPTION 'Pesanan dengan ID % tidak ditemukan.', p_order_id;
    END IF;

    -- Hapus entri klaim voucher terkait terlebih dahulu jika ada
    DELETE FROM public.voucher_redemptions WHERE order_id = p_order_id;

    -- Lepaskan relasi order_id pada tabel entitlements agar hak akses tidak error
    UPDATE public.entitlements
    SET order_id = NULL
    WHERE order_id = p_order_id;

    -- Hapus transaksi dari tabel orders
    DELETE FROM public.orders WHERE id = p_order_id;

    -- Catat ke Audit Log
    BEGIN
        PERFORM public.log_audit_event(
            'delete_order',
            'order',
            p_order_id::text,
            jsonb_build_object(
                'order_number', v_order.order_number,
                'amount', v_order.amount,
                'user_email', v_order.user_email,
                'status', v_order.status
            )
        );
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO public.audit_log (
            actor_id,
            action,
            target_type,
            target_id,
            details,
            created_at
        ) VALUES (
            v_admin_id,
            'delete_order',
            'order',
            p_order_id::text,
            jsonb_build_object(
                'order_number', v_order.order_number,
                'amount', v_order.amount,
                'user_email', v_order.user_email,
                'status', v_order.status
            ),
            now()
        );
    END;

    RETURN true;
END;
$$;

-- 4. RPC PENCATATAN PESANAN MANUAL (OFFLINE / CASH)
CREATE OR REPLACE FUNCTION public.create_manual_order_admin_rpc(
    p_user_email TEXT,
    p_book_slug TEXT,
    p_order_type TEXT,
    p_amount NUMERIC,
    p_duration_days INT DEFAULT NULL,
    p_admin_note TEXT DEFAULT NULL,
    p_created_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id UUID;
    v_user_id UUID;
    v_user_name TEXT;
    v_new_order public.orders%ROWTYPE;
    v_order_number TEXT;
    v_date TIMESTAMPTZ;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL THEN
        RAISE EXCEPTION 'Akses ditolak: Anda belum login.';
    END IF;

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak: Anda bukan administrator aktif.';
    END IF;

    -- Cari user berdasarkan email jika ada
    SELECT id, full_name INTO v_user_id, v_user_name
    FROM public.profiles
    WHERE lower(email) = lower(trim(p_user_email))
    LIMIT 1;

    -- Jika tidak ditemukan di profiles, gunakan admin_id sebagai penanggung jawab
    IF v_user_id IS NULL THEN
        v_user_id := v_admin_id;
        v_user_name := 'Transaksi Manual / Offline';
    END IF;

    v_date := coalesce(p_created_at, now());
    v_order_number := 'MAN-' || to_char(v_date, 'YYYYMMDD') || '-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 5));

    INSERT INTO public.orders (
        order_number,
        user_id,
        user_email,
        user_name,
        book_slug,
        order_type,
        duration_days,
        original_amount,
        discount_amount,
        amount,
        status,
        payment_method,
        admin_note,
        created_at,
        updated_at
    ) VALUES (
        v_order_number,
        v_user_id,
        p_user_email,
        v_user_name,
        coalesce(p_book_slug, 'all-books-vip'),
        coalesce(p_order_type, 'buy'),
        p_duration_days,
        p_amount,
        0,
        p_amount,
        'confirmed',
        'manual_cash',
        coalesce(p_admin_note, 'Pencatatan transaksi manual oleh Super Admin'),
        v_date,
        v_date
    )
    RETURNING * INTO v_new_order;

    -- Catat ke Audit Log
    BEGIN
        PERFORM public.log_audit_event(
            'create_manual_order',
            'order',
            v_new_order.id::text,
            jsonb_build_object(
                'order_number', v_order_number,
                'amount', p_amount,
                'user_email', p_user_email
            )
        );
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO public.audit_log (
            actor_id,
            action,
            target_type,
            target_id,
            details,
            created_at
        ) VALUES (
            v_admin_id,
            'create_manual_order',
            'order',
            v_new_order.id::text,
            jsonb_build_object(
                'order_number', v_order_number,
                'amount', p_amount,
                'user_email', p_user_email
            ),
            now()
        );
    END;

    RETURN to_jsonb(v_new_order);
END;
$$;

-- 5. REFRESH GRANTS
GRANT EXECUTE ON FUNCTION public.update_order_admin_rpc TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_order_admin_rpc TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_manual_order_admin_rpc TO authenticated;
