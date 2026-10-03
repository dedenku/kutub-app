-- ==============================================================================
-- Migration: Push Subscriptions Table for PWA Web Push Notifications
-- Tanggal: 2026-10-03 (Perbaikan: Menggunakan public.is_admin())
-- ==============================================================================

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

-- Indexing untuk kecepatan query berdasarkan user_id dan endpoint
CREATE INDEX IF NOT EXISTS idx_push_sub_user ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_sub_endpoint ON public.push_subscriptions(endpoint);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- 1. Kebijakan INSERT: Santri dapat mendaftarkan langganan push mereka sendiri
DROP POLICY IF EXISTS "Users can insert their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can insert their own push subscription"
    ON public.push_subscriptions
    FOR INSERT
    TO authenticated, anon
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- 2. Kebijakan SELECT: Santri dapat melihat status langganan mereka sendiri
DROP POLICY IF EXISTS "Users can view their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can view their own push subscription"
    ON public.push_subscriptions
    FOR SELECT
    TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

-- 3. Kebijakan UPDATE: Santri dapat memperbarui langganan mereka
DROP POLICY IF EXISTS "Users can update their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can update their own push subscription"
    ON public.push_subscriptions
    FOR UPDATE
    TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

-- 4. Kebijakan DELETE: Santri dapat menghapus langganan (misal saat logout atau matikan notif)
DROP POLICY IF EXISTS "Users can delete their own push subscription" ON public.push_subscriptions;
CREATE POLICY "Users can delete their own push subscription"
    ON public.push_subscriptions
    FOR DELETE
    TO authenticated, anon
    USING (auth.uid() = user_id OR user_id IS NULL);

-- 5. Kebijakan Admin & Service Role: Admin aktif atau Service Role memiliki akses penuh
DROP POLICY IF EXISTS "Admins full access to push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Admins full access to push_subscriptions"
    ON public.push_subscriptions
    FOR ALL
    TO authenticated, service_role
    USING (
        public.is_admin() 
        OR (auth.jwt() ->> 'role') = 'service_role'
        OR auth.role() = 'service_role'
    );
