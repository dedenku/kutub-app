-- ==============================================================================
-- MIGRATION: BANK SOAL ARCADE MANDIRI (GERBANG I'RAB 3D)
-- Menggunakan tabel public.app_settings yang sudah ada (key = 'arcade_questions')
-- ==============================================================================

-- 1. Pastikan tabel app_settings tersedia (idempoten)
CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 2. Pastikan policy baca publik/login & kelola admin tersedia
DROP POLICY IF EXISTS "Public can read app settings" ON public.app_settings;
CREATE POLICY "Public can read app settings"
ON public.app_settings FOR SELECT
TO authenticated, anon
USING (true);

DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;
CREATE POLICY "Admins can manage app settings"
ON public.app_settings FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 3. Inisialisasi key 'arcade_questions' (opsional; Studio /studio/arcade akan meng-upsert key ini)
INSERT INTO public.app_settings (key, value, description)
VALUES (
    'arcade_questions',
    '{"sentences": []}'::jsonb,
    'Bank Soal Halaman Arcade 3D Mandiri (Gerbang I''rab)'
)
ON CONFLICT (key) DO NOTHING;
