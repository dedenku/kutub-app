-- ==============================================================================
-- MIGRATION: FASE 4 - TABEL PENGATURAN APLIKASI (APP SETTINGS) & TIM ADMIN
-- ==============================================================================

-- 1. TABEL APP SETTINGS (Key-Value JSONB)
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

-- Nilai Bawaan Awal
INSERT INTO public.app_settings (key, value, description)
VALUES 
    ('general', '{"appName": "Sorogan Taqrib OS", "supportEmail": "admin@sorogan.pphijaz.net", "adminWaNumber": "6283116969991", "bankName": "Bank Central Asia (BCA)", "accountNumber": "123-456-7890", "accountHolder": "Pondok Pesantren / Pengelola Sorogan"}'::jsonb, 'Setelan Rekening Transfer & Kontak CS')
ON CONFLICT (key) DO NOTHING;
