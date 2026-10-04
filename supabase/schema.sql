-- ==============================================================================
-- SKEMA MASTER DATABASE SUPABASE: KUTUB APP (SOROGAN TAQRIB DIGITAL)
-- VERSI TERBARU & TERKONSOLIDASI (MENGGANTIKAN SKEMA LEGACY V1)
-- ==============================================================================
-- Berisi seluruh tabel aktif:
-- 1. books (Katalog Kitab)
-- 2. book_chapters (Naskah Bab, Rumus Nahwu, Terjemah, Kuis)
-- 3. profiles (Profil Santri, WhatsApp, Status VIP, Sesi Perangkat)
-- 4. admin_users (Role-Based Access Control Admin & Super Admin)
-- 5. orders (Transaksi Pesanan Kitab/VIP, Bukti Bayar, Status Verifikasi)
-- 6. entitlements (Hak Akses Kitab Santri - Single Source of Truth)
-- 7. vouchers (Kupon Diskon Promo)
-- 8. audit_logs (Catatan Aktivitas Admin)
-- 9. app_settings (Setelan Dinamis: Rekening Transfer, QRIS, CS WA)
-- ==============================================================================

-- Ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. TABEL ADMIN USERS & HELPER RBAC
-- ==============================================================================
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

-- Helper RBAC: is_admin & is_super_admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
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
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.admin_users
        WHERE user_id = auth.uid()
          AND role = 'super_admin'
          AND is_active = true
    );
$$;

-- Policy Admin Users
DROP POLICY IF EXISTS "Admins can view admin_users list" ON public.admin_users;
CREATE POLICY "Admins can view admin_users list"
ON public.admin_users FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Super admins can manage admin_users" ON public.admin_users;
CREATE POLICY "Super admins can manage admin_users"
ON public.admin_users FOR ALL
TO authenticated
USING (public.is_super_admin());

-- ==============================================================================
-- 2. TABEL KATALOG KITAB (books)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    title_arabic TEXT NOT NULL,
    author TEXT NOT NULL,
    author_arabic TEXT,
    fan TEXT NOT NULL,
    fan_category TEXT DEFAULT 'fiqh',
    level TEXT DEFAULT 'Ibtida\'i',
    description TEXT,
    cover_theme TEXT DEFAULT 'green',
    accent_color TEXT DEFAULT '#10b981',
    is_free BOOLEAN DEFAULT false,
    is_rental_only BOOLEAN DEFAULT false,
    price INT DEFAULT 0,
    pricing_data JSONB DEFAULT '{}'::jsonb,
    display_order INT DEFAULT 1,
    visibility TEXT DEFAULT 'public' CHECK (visibility IN ('public', 'subscribers_only', 'hidden')),
    is_coming_soon BOOLEAN DEFAULT false,
    release_info TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_books_slug ON public.books(slug);
CREATE INDEX IF NOT EXISTS idx_books_visibility ON public.books(visibility);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible books" ON public.books;
CREATE POLICY "Public can view visible books"
ON public.books FOR SELECT
USING (
    visibility = 'public' 
    OR (auth.uid() IS NOT NULL AND visibility = 'subscribers_only')
    OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage books" ON public.books;
CREATE POLICY "Admins can manage books"
ON public.books FOR ALL
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 3. TABEL NASKAH BAB & KONTEN (book_chapters)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.book_chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    chapter_index INT NOT NULL,
    chapter_slug TEXT NOT NULL,
    title TEXT NOT NULL,
    title_arabic TEXT,
    is_free BOOLEAN DEFAULT false,
    is_sub_chapter BOOLEAN DEFAULT false,
    group_id TEXT,
    text_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    quiz_data JSONB DEFAULT '[]'::jsonb,
    full_translation TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT bc_unique_index UNIQUE (book_slug, chapter_index),
    CONSTRAINT bc_unique_slug UNIQUE (book_slug, chapter_slug)
);

CREATE INDEX IF NOT EXISTS idx_book_chapters_slug ON public.book_chapters(book_slug, chapter_slug);
CREATE INDEX IF NOT EXISTS idx_book_chapters_index ON public.book_chapters(book_slug, chapter_index);

ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 4. TABEL PROFIL PENGGUNA (profiles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    phone_number TEXT DEFAULT NULL,
    avatar_url TEXT,
    role TEXT DEFAULT 'santri' CHECK (role IN ('santri', 'admin', 'super_admin')),
    is_admin BOOLEAN DEFAULT false,
    vip_ends_at TIMESTAMPTZ DEFAULT NULL,
    current_session_id TEXT DEFAULT NULL,
    last_device_info TEXT DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id OR public.is_admin());

-- Trigger otomatis saat user baru login via Google OAuth (auth.users)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
        COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
        updated_at = now();
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==============================================================================
-- 5. TABEL TRANSAKSI PESANAN (orders)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_email TEXT,
    user_name TEXT,
    book_slug TEXT NOT NULL,
    order_type TEXT NOT NULL CHECK (order_type IN ('buy', 'rent', 'vip')),
    duration_days INT DEFAULT 0,
    original_amount NUMERIC NOT NULL DEFAULT 0,
    discount_amount NUMERIC NOT NULL DEFAULT 0,
    amount NUMERIC NOT NULL DEFAULT 0,
    voucher_code TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'refunded', 'cancelled')),
    payment_method TEXT DEFAULT 'transfer_bank',
    proof_url TEXT,
    payment_proof_url TEXT,
    admin_note TEXT,
    verified_by UUID REFERENCES public.profiles(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
CREATE POLICY "Users can create their own orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can read their own orders" ON public.orders;
CREATE POLICY "Users can read their own orders"
ON public.orders FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can cancel pending orders" ON public.orders;
CREATE POLICY "Users can cancel pending orders"
ON public.orders FOR UPDATE
TO authenticated
USING (user_id = auth.uid() AND status = 'pending')
WITH CHECK (user_id = auth.uid() AND status = 'cancelled');

DROP POLICY IF EXISTS "Admins can manage all orders" ON public.orders;
CREATE POLICY "Admins can manage all orders"
ON public.orders FOR ALL
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 6. TABEL HAK AKSES PENGGUNA (entitlements) - SINGLE SOURCE OF TRUTH
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    book_slug TEXT NOT NULL,
    access_type TEXT NOT NULL CHECK (access_type IN ('buy', 'rent', 'vip', 'lifetime', 'gift')),
    starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ends_at TIMESTAMPTZ,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    granted_by UUID REFERENCES auth.users(id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT entitlements_user_book_unique UNIQUE (user_id, book_slug)
);

CREATE INDEX IF NOT EXISTS idx_entitlements_lookup ON public.entitlements(user_id, book_slug, is_revoked, ends_at);

ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own entitlements" ON public.entitlements;
CREATE POLICY "Users can view their own entitlements"
ON public.entitlements FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage all entitlements" ON public.entitlements;
CREATE POLICY "Admins can manage all entitlements"
ON public.entitlements FOR ALL
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 7. TABEL KUPON DISKON (vouchers)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    scope_type TEXT NOT NULL DEFAULT 'universal',
    book_slugs TEXT[] DEFAULT NULL,
    allowed_vip_durations INT[] DEFAULT NULL,
    discount_percent INT DEFAULT 0,
    discount_amount NUMERIC DEFAULT 0,
    max_discount_amount NUMERIC DEFAULT NULL,
    min_purchase_amount NUMERIC DEFAULT 0,
    max_uses INT DEFAULT 100,
    used_count INT DEFAULT 0,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vouchers_code_upper ON public.vouchers (upper(trim(code)));
CREATE INDEX IF NOT EXISTS idx_vouchers_book_slugs ON public.vouchers USING GIN (book_slugs);
CREATE INDEX IF NOT EXISTS idx_vouchers_scope_type ON public.vouchers (scope_type);

ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can check active vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Anyone can check active vouchers" ON public.vouchers;
CREATE POLICY "Anyone can check active vouchers"
ON public.vouchers FOR SELECT
TO anon, authenticated
USING (
    (is_active = true AND (expires_at IS NULL OR expires_at > now()))
    OR (SELECT public.is_admin())
);

DROP POLICY IF EXISTS "Admin can manage vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Admins can manage vouchers" ON public.vouchers;
DROP POLICY IF EXISTS "Only admins can manage vouchers" ON public.vouchers;
CREATE POLICY "Only admins can manage vouchers"
ON public.vouchers FOR ALL
TO authenticated
USING (
    (SELECT public.is_admin())
)
WITH CHECK (
    (SELECT public.is_admin())
);

GRANT SELECT ON public.vouchers TO anon, authenticated;
GRANT ALL ON public.vouchers TO authenticated;

-- ==============================================================================
-- 8. TABEL AUDIT LOG ADMIN (audit_logs)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES auth.users(id),
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit logs"
ON public.audit_logs FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.audit_logs;
CREATE POLICY "Admins can insert audit logs"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

-- ==============================================================================
-- 9. TABEL PENGATURAN APLIKASI (app_settings)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read app settings" ON public.app_settings;
CREATE POLICY "Public can read app settings"
ON public.app_settings FOR SELECT
TO authenticated, anon
USING (true);

DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;
CREATE POLICY "Admins can manage app settings"
ON public.app_settings FOR ALL
TO authenticated
USING (public.is_admin());

-- Data Default Pengaturan Sistem (Rekening Bank & QRIS)
INSERT INTO public.app_settings (key, value, description)
VALUES (
    'general',
    '{
        "appName": "Sorogan Taqrib OS",
        "supportEmail": "admin@sorogan.pphijaz.net",
        "adminWaNumber": "6283116969991",
        "bankAccounts": [
            { "id": "bca", "name": "Bank Central Asia (BCA)", "number": "123-456-7890", "holder": "PP AL-HIJAZIYYAH / SOROGAN", "icon": "🏦" },
            { "id": "bri", "name": "Bank BRI", "number": "0987-6543-2109", "holder": "PP AL-HIJAZIYYAH / SOROGAN", "icon": "🏦" },
            { "id": "bsi", "name": "Bank Syariah Indonesia (BSI)", "number": "7123-456-789", "holder": "PP AL-HIJAZIYYAH / SOROGAN", "icon": "🕌" },
            { "id": "qris", "name": "QRIS Gopay / All Payment", "number": "SCAN QRIS", "holder": "KUTUB SOROGAN DIGITAL", "icon": "📱", "qrisImage": "/QRIS/QRIS-Gopay.png" }
        ]
    }'::jsonb,
    'Pengaturan Rekening Transfer, QRIS, & Kontak Admin'
)
ON CONFLICT (key) DO NOTHING;

-- ==============================================================================
-- 10. FUNGSI SENTRAL PEMERIKSA AKSES KITAB (has_book_access)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.has_book_access(
    p_user_id UUID,
    p_book_slug TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    -- 1. Akses Penuh Administrator Aktif
    SELECT 1 FROM public.admin_users WHERE user_id = p_user_id AND is_active = true
    UNION ALL
    -- 2. Kitab Gratis
    SELECT 1 FROM public.books WHERE slug = p_book_slug AND is_free = true
    UNION ALL
    -- 3. Akun VIP Global
    SELECT 1 FROM public.profiles 
    WHERE id = p_user_id 
      AND (vip_ends_at IS NULL OR vip_ends_at > now())
      AND (role = 'super_admin' OR is_admin = true OR role = 'admin' OR vip_ends_at IS NOT NULL)
    UNION ALL
    -- 4. Hak Akses (Entitlement) Aktif
    SELECT 1 FROM public.entitlements 
    WHERE user_id = p_user_id 
      AND book_slug = p_book_slug 
      AND NOT is_revoked 
      AND (ends_at IS NULL OR ends_at > now())
  );
$$;

-- Policy untuk Bab Kitab (book_chapters) menggunakan has_book_access
DROP POLICY IF EXISTS "Chapters are viewable by free access or active entitlement" ON public.book_chapters;
CREATE POLICY "Chapters are viewable by free access or active entitlement"
ON public.book_chapters FOR SELECT
USING (
    is_free = true
    OR (
        auth.uid() IS NOT NULL AND public.has_book_access(auth.uid(), book_slug)
    )
);

DROP POLICY IF EXISTS "Admins can manage chapters" ON public.book_chapters;
CREATE POLICY "Admins can manage chapters"
ON public.book_chapters FOR ALL
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 10. TABEL IN-APP NOTIFICATIONS & BROADCAST SANTRI
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL menandakan Broadcast ke seluruh Santri
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('transaction', 'expiry', 'broadcast', 'promo', 'info', 'warning')),
    link TEXT, -- Tautan navigasi internal (misal /katalog)
    expires_at TIMESTAMPTZ, -- Batas kedaluwarsa notifikasi
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_reads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT notification_reads_user_notif_unique UNIQUE (notification_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON public.notifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_notification_reads_user ON public.notification_reads(user_id);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own or broadcast notifications" ON public.notifications;
CREATE POLICY "Users can read own or broadcast notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (
    (user_id = auth.uid() OR user_id IS NULL)
    AND (expires_at IS NULL OR expires_at > now())
);

DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
CREATE POLICY "Admins can manage all notifications"
ON public.notifications FOR ALL
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Users can manage own notification reads" ON public.notification_reads;
CREATE POLICY "Users can manage own notification reads"
ON public.notification_reads FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Tabel langganan Web Push PWA
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_sub_user ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_sub_endpoint ON public.push_subscriptions(endpoint);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can insert their own push subscription"
    ON public.push_subscriptions FOR INSERT TO authenticated, anon
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can view their own push subscription"
    ON public.push_subscriptions FOR SELECT TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can update their own push subscription"
    ON public.push_subscriptions FOR UPDATE TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can delete their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can delete their own push subscription"
    ON public.push_subscriptions FOR DELETE TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Admins full access to push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Admins full access to push_subscriptions"
    ON public.push_subscriptions FOR ALL TO authenticated, service_role
    USING (
        public.is_admin() 
        OR (auth.jwt() ->> 'role') = 'service_role'
        OR auth.role() = 'service_role'
    );


