-- ==============================================================================
-- MIGRATION: PERBAIKAN BUG AKUMULASI WAKTU SEWA YANG TELAH DICABUT (REVOKED)
-- Tanggal: 06 Oktober 2026
-- 
-- Deskripsi:
-- Memperbaiki fungsi confirm_order_and_grant_access agar TIDAK mengakumulasikan
-- sisa masa sewa lama jika hak akses sebelumnya telah DICABUT (is_revoked = true)
-- atau jika status VIP santri sebelumnya telah non-aktif / dicabut (is_pro = false).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.confirm_order_and_grant_access(
    p_order_id UUID,
    p_note TEXT DEFAULT 'Konfirmasi pembayaran transfer'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_order RECORD;
    v_ends_at TIMESTAMPTZ := NULL;
    v_existing_ent RECORD;
    v_access_type TEXT;
    v_user_profile RECORD;
    v_new_ends_at TIMESTAMPTZ := NULL;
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

    -- Hitung durasi dasar dari saat ini (now()) jika order sewa berbatas waktu
    IF v_order.duration_days IS NOT NULL AND v_order.duration_days > 0 THEN
        v_ends_at := now() + (v_order.duration_days || ' days')::INTERVAL;
    END IF;

    -- =========================================================================
    -- 1. JIKA PESANAN VIP (ALL-BOOKS-VIP):
    -- =========================================================================
    IF v_order.order_type = 'vip' OR v_order.book_slug = 'all-books-vip' THEN
        SELECT is_pro, pro_expires_at INTO v_user_profile
        FROM public.profiles
        WHERE id = v_order.user_id;

        UPDATE public.profiles
        SET is_pro = true,
            pro_expires_at = CASE
                -- Pembelian VIP permanen
                WHEN v_ends_at IS NULL THEN NULL
                -- HANYA akumulasi jika saat ini SEDANG VIP AKTIF dan belum kadaluwarsa
                WHEN v_user_profile.is_pro IS TRUE 
                     AND v_user_profile.pro_expires_at IS NOT NULL 
                     AND v_user_profile.pro_expires_at > now()
                THEN v_user_profile.pro_expires_at + (v_order.duration_days || ' days')::INTERVAL
                -- Jika dicabut (is_pro false) atau sudah kadaluwarsa: hitung MURNI dari sekarang
                ELSE now() + (v_order.duration_days || ' days')::INTERVAL
            END,
            updated_at = now()
        WHERE id = v_order.user_id;
    END IF;

    -- =========================================================================
    -- 2. BERIKAN HAK AKSES PER-KITAB DI TABEL ENTITLEMENTS:
    -- =========================================================================
    v_access_type := CASE WHEN v_order.order_type = 'rent' THEN 'rent' ELSE 'buy' END;

    -- Cari row entitlement yang sudah ada
    SELECT id, access_type, ends_at, is_revoked INTO v_existing_ent 
    FROM public.entitlements 
    WHERE user_id = v_order.user_id AND book_slug = v_order.book_slug
    LIMIT 1;

    IF v_existing_ent.id IS NOT NULL THEN
        -- Hitung masa berakhir yang benar dan aman dari bug
        IF v_access_type = 'buy' THEN
            v_new_ends_at := NULL;
        ELSE
            -- HANYA akumulasikan jika hak akses sebelumnya:
            -- 1. TIDAK DICABUT (is_revoked IS NOT TRUE)
            -- 2. ends_at masih aktif di masa depan (> now())
            -- 3. tipe akses sebelumnya adalah sewa
            IF v_existing_ent.is_revoked IS NOT TRUE 
               AND v_existing_ent.ends_at IS NOT NULL 
               AND v_existing_ent.ends_at > now() 
               AND v_ends_at IS NOT NULL THEN
                v_new_ends_at := v_existing_ent.ends_at + (v_order.duration_days || ' days')::INTERVAL;
            ELSE
                -- JIKA PERNAH DICABUT (is_revoked = true) ATAU SUDAH KADALUWARSA:
                -- Waktu sewa baru MURNI dihitung dari now() + duration_days!
                v_new_ends_at := v_ends_at;
            END IF;
        END IF;

        UPDATE public.entitlements
        SET access_type = v_access_type,
            starts_at = now(),
            ends_at = v_new_ends_at,
            is_revoked = false,
            revocation_reason = NULL,
            revoked_at = NULL,
            revoked_by = NULL,
            notes = 'Aktivasi otomatis dari Order #' || v_order.order_number,
            order_id = p_order_id,
            granted_by = auth.uid(),
            updated_at = now()
        WHERE id = v_existing_ent.id;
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

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Pesanan berhasil dikonfirmasi dan hak akses kitab telah aktif tanpa residu sewa lama.',
        'order_number', v_order.order_number,
        'user_id', v_order.user_id,
        'book_slug', v_order.book_slug,
        'access_type', v_access_type,
        'duration_days', v_order.duration_days,
        'ends_at', COALESCE(v_new_ends_at, v_ends_at)
    );
END;
$$;
