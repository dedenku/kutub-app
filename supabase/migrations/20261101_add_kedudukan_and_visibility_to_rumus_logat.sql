-- ==============================================================================
-- MIGRASI SUPABASE: Tambah Kolom Kedudukan Wizard & Visibilitas Tabel Rumus Logat
-- Tanggal: 2026-11-01
-- Deskripsi: Sinkronisasi kedudukan_id dengan Wizard I'rab dan kontrol show_in_table
-- ==============================================================================

-- 1. Tambah kolom ke tabel rumus_logat
alter table if exists public.rumus_logat
    add column if not exists kedudukan_id text,
    add column if not exists show_in_table boolean not null default true;

create index if not exists idx_rumus_logat_kedudukan on public.rumus_logat(kedudukan_id);
create index if not exists idx_rumus_logat_show_table on public.rumus_logat(show_in_table);

-- 2. Tambah kolom ke tabel rumus_logat_metadata
alter table if exists public.rumus_logat_metadata
    add column if not exists show_download_pdf boolean not null default true,
    add column if not exists show_simbol_logat boolean not null default true;

