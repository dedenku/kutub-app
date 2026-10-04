-- ==============================================================================
-- MIGRATION: FASE 0 & FASE 1 - PORTAL ADMIN & SISTEM HAK AKSES (ENTITLEMENTS)
-- ==============================================================================

-- 1. TABEL ADMIN USERS (RBAC)
CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin')),
    display_name TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT admin_users_user_id_key UNIQUE (user_id),
    CONSTRAINT admin_users_email_key UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON public.admin_users(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON public.admin_users(role);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- 2. HELPER FUNCTIONS UNTUK PENGECEKAN ROLE
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.admin_users
        WHERE user_id = auth.uid()
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.admin_users
        WHERE user_id = auth.uid()
          AND role = 'super_admin'
          AND is_active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.get_current_admin_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT role FROM public.admin_users
    WHERE user_id = auth.uid()
      AND is_active = true
    LIMIT 1;
$$;

-- 3. RLS POLICIES UNTUK ADMIN_USERS
DROP POLICY IF EXISTS "Admin users can read admin list" ON public.admin_users;
CREATE POLICY "Admin users can read admin list"
ON public.admin_users FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Super admin can manage admin users" ON public.admin_users;
CREATE POLICY "Super admin can manage admin users"
ON public.admin_users FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- 4. TABEL AUDIT LOG (RIWAYAT AKSI SENSITIF)
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES auth.users(id),
    actor_email TEXT,
    actor_role TEXT,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON public.audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_target_type ON public.audit_log(target_type);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin can read audit log" ON public.audit_log;
CREATE POLICY "Admin can read audit log"
ON public.audit_log FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "System can insert audit log" ON public.audit_log;
CREATE POLICY "System can insert audit log"
ON public.audit_log FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

-- Helper function untuk mencatat log audit
CREATE OR REPLACE FUNCTION public.log_audit_event(
    p_action TEXT,
    p_target_type TEXT,
    p_target_id TEXT,
    p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_actor_email TEXT;
    v_actor_role TEXT;
    v_log_id UUID;
BEGIN
    SELECT email INTO v_actor_email FROM auth.users WHERE id = auth.uid();
    SELECT role INTO v_actor_role FROM public.admin_users WHERE user_id = auth.uid();

    INSERT INTO public.audit_log (
        actor_id,
        actor_email,
        actor_role,
        action,
        target_type,
        target_id,
        details
    ) VALUES (
        auth.uid(),
        v_actor_email,
        v_actor_role,
        p_action,
        p_target_type,
        p_target_id,
        p_details
    ) RETURNING id INTO v_log_id;

    RETURN v_log_id;
END;
$$;

-- 5. TABEL ENTITLEMENTS (HAK AKSES SANTRI)
CREATE TABLE IF NOT EXISTS public.entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    access_type TEXT NOT NULL CHECK (access_type IN ('buy', 'rent', 'gift', 'lifetime')),
    starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ends_at TIMESTAMPTZ, -- NULL berarti selamanya (pembelian/lifetime)
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    revocation_reason TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_entitlements_user_book ON public.entitlements(user_id, book_slug);
CREATE INDEX IF NOT EXISTS idx_entitlements_ends_at ON public.entitlements(ends_at);

ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own entitlements" ON public.entitlements;
CREATE POLICY "Users can read own entitlements"
ON public.entitlements FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admin can manage entitlements" ON public.entitlements;
CREATE POLICY "Admin can manage entitlements"
ON public.entitlements FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 6. VIEW ENTITLEMENTS WITH STATUS (DROP DAHULU AGAR BEBAS ERROR 42P16)
DROP VIEW IF EXISTS public.entitlements_with_status CASCADE;

CREATE VIEW public.entitlements_with_status AS
SELECT 
    e.*,
    u.email::TEXT AS user_email,
    (u.raw_user_meta_data->>'full_name')::TEXT AS user_name,
    CASE 
        WHEN e.is_revoked THEN 'revoked'
        WHEN e.ends_at IS NULL THEN 'active'
        WHEN e.ends_at < now() THEN 'expired'
        WHEN e.ends_at <= now() + INTERVAL '7 days' THEN 'expiring_soon'
        ELSE 'active'
    END AS status,
    CASE 
        WHEN e.ends_at IS NULL THEN NULL
        ELSE EXTRACT(DAY FROM (e.ends_at - now()))::INT
    END AS remaining_days
FROM public.entitlements e
LEFT JOIN auth.users u ON e.user_id = u.id;

-- 7. RPC FUNCTIONS: BERI, PERPANJANG, CABUT AKSES
CREATE OR REPLACE FUNCTION public.grant_entitlement(
    p_user_id UUID,
    p_book_slug TEXT,
    p_access_type TEXT,
    p_duration_days INT DEFAULT NULL,
    p_reason TEXT DEFAULT 'Pemberian akses oleh admin'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_ends_at TIMESTAMPTZ := NULL;
    v_entitlement_id UUID;
    v_user_email TEXT;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    IF p_access_type = 'rent' AND p_duration_days IS NOT NULL THEN
        v_ends_at := now() + (p_duration_days || ' days')::INTERVAL;
    END IF;

    SELECT email INTO v_user_email FROM auth.users WHERE id = p_user_id;
    IF v_user_email IS NULL THEN
        SELECT email INTO v_user_email FROM public.profiles WHERE id = p_user_id;
    END IF;

    UPDATE public.entitlements
    SET is_revoked = true, revocation_reason = 'Digantikan oleh hak akses baru'
    WHERE user_id = p_user_id AND book_slug = p_book_slug AND is_revoked = false;

    INSERT INTO public.entitlements (
        user_id,
        book_slug,
        access_type,
        starts_at,
        ends_at,
        created_by
    ) VALUES (
        p_user_id,
        p_book_slug,
        p_access_type,
        now(),
        v_ends_at,
        auth.uid()
    ) RETURNING id INTO v_entitlement_id;

    PERFORM public.log_audit_event(
        'GRANT_ACCESS',
        'entitlement',
        v_entitlement_id::TEXT,
        jsonb_build_object(
            'user_email', v_user_email,
            'user_id', p_user_id,
            'book_slug', p_book_slug,
            'access_type', p_access_type,
            'duration_days', p_duration_days,
            'reason', p_reason
        )
    );

    RETURN v_entitlement_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.extend_entitlement(
    p_entitlement_id UUID,
    p_add_days INT,
    p_reason TEXT DEFAULT 'Perpanjangan sewa oleh admin'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_ends_at TIMESTAMPTZ;
    v_new_ends_at TIMESTAMPTZ;
    v_user_id UUID;
    v_book_slug TEXT;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    SELECT ends_at, user_id, book_slug 
    INTO v_current_ends_at, v_user_id, v_book_slug
    FROM public.entitlements
    WHERE id = p_entitlement_id;

    IF v_current_ends_at IS NULL THEN
        RAISE EXCEPTION 'Akses ini berlaku permanen, tidak perlu perpanjangan.';
    END IF;

    v_new_ends_at := GREATEST(v_current_ends_at, now()) + (p_add_days || ' days')::INTERVAL;

    UPDATE public.entitlements
    SET ends_at = v_new_ends_at,
        is_revoked = false,
        updated_at = now()
    WHERE id = p_entitlement_id;

    PERFORM public.log_audit_event(
        'EXTEND_ACCESS',
        'entitlement',
        p_entitlement_id::TEXT,
        jsonb_build_object(
            'user_id', v_user_id,
            'book_slug', v_book_slug,
            'added_days', p_add_days,
            'new_ends_at', v_new_ends_at,
            'reason', p_reason
        )
    );

    RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_entitlement(
    p_entitlement_id UUID,
    p_reason TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_book_slug TEXT;
    v_access_type TEXT;
    v_is_super BOOLEAN;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Akses ditolak. Anda bukan admin.';
    END IF;

    SELECT user_id, book_slug, access_type
    INTO v_user_id, v_book_slug, v_access_type
    FROM public.entitlements
    WHERE id = p_entitlement_id;

    v_is_super := public.is_super_admin();

    IF (v_access_type = 'buy' OR v_access_type = 'lifetime') AND NOT v_is_super THEN
        RAISE EXCEPTION 'Hanya Super Admin yang berhak mencabut akses pembelian permanen.';
    END IF;

    UPDATE public.entitlements
    SET is_revoked = true,
        revocation_reason = p_reason,
        updated_at = now()
    WHERE id = p_entitlement_id;

    PERFORM public.log_audit_event(
        'REVOKE_ACCESS',
        'entitlement',
        p_entitlement_id::TEXT,
        jsonb_build_object(
            'user_id', v_user_id,
            'book_slug', v_book_slug,
            'access_type', v_access_type,
            'reason', p_reason
        )
    );

    RETURN true;
END;
$$;
