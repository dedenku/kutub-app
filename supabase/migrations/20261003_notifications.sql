-- ==============================================================================
-- MIGRATION: IN-APP NOTIFICATIONS & BROADCAST SYSTEM
-- Tanggal: 3 Oktober 2026
-- ==============================================================================
-- Tabel untuk notifikasi in-app santri (info transaksi, sisa waktu, broadcast admin)
-- dengan mekanisme batas kedaluwarsa otomatis (retention/expires_at)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL menandakan Broadcast ke seluruh Santri
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('transaction', 'expiry', 'broadcast', 'promo', 'info', 'warning')),
    link TEXT, -- Tautan langsung (misal: /katalog, /kitab/safinatun-najah)
    expires_at TIMESTAMPTZ, -- Batas waktu tayang notifikasi (otomatis tidak muncul setelah lewat)
    metadata JSONB DEFAULT '{}'::jsonb, -- Payload tambahan (order_id, book_slug, remaining_days, dll)
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabel pelacak status baca per-santri (terutama untuk notifikasi broadcast dan personal)
CREATE TABLE IF NOT EXISTS public.notification_reads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT notification_reads_user_notif_unique UNIQUE (notification_id, user_id)
);

-- Indeks performa query
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON public.notifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_notification_reads_user ON public.notification_reads(user_id);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

-- 1. Policy Read: Santri dapat membaca notifikasi milik mereka sendiri ATAU pesan broadcast (user_id IS NULL)
-- yang belum kedaluwarsa (expires_at IS NULL ATAU expires_at > now())
DROP POLICY IF EXISTS "Users can read own or broadcast notifications" ON public.notifications;
CREATE POLICY "Users can read own or broadcast notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (
    (user_id = auth.uid() OR user_id IS NULL)
    AND (expires_at IS NULL OR expires_at > now())
);

-- 2. Policy Admin: Admin & Super Admin dapat mengelola semua notifikasi
DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
CREATE POLICY "Admins can manage all notifications"
ON public.notifications FOR ALL
TO authenticated
USING (public.is_admin());

-- 3. Policy Read Receipts: Santri dapat mencatat dan melihat riwayat status baca mereka
DROP POLICY IF EXISTS "Users can manage own notification reads" ON public.notification_reads;
CREATE POLICY "Users can manage own notification reads"
ON public.notification_reads FOR ALL
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- 4. Fungsi Cleanup Terjadwal (Opsional - Menghapus data usang > 90 hari)
CREATE OR REPLACE FUNCTION public.cleanup_expired_notifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Hapus notifikasi broadcast yang sudah kedaluwarsa > 7 hari yang lalu
    DELETE FROM public.notifications
    WHERE expires_at IS NOT NULL AND expires_at < (now() - INTERVAL '7 days');

    -- Hapus notifikasi personal yang berusia lebih dari 90 hari
    DELETE FROM public.notifications
    WHERE created_at < (now() - INTERVAL '90 days');
END;
$$;
