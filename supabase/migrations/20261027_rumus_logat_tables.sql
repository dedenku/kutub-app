-- ==============================================================================
-- MIGRASI SUPABASE: Tabel Terpadu Rumus Logat (Rumuz al-Ma'ani) & Palet Simbol
-- Tanggal: 2026-10-27
-- Deskripsi: Menggabungkan rumus-logat.json dan palet-simbol-logat.json ke database
-- ==============================================================================

-- 1. Buat Tabel Utama: rumus_logat
create table if not exists public.rumus_logat (
    id text primary key,                                   -- e.g. 'rumuz-1', 'rumuz-2'
    "no" integer not null default 1,                       -- Nomor urut numerik latin
    no_arabic text default '١',                            -- Nomor urut aksara Arab
    symbol text not null,                                  -- Aksara simbol (e.g. 'م', 'خ', 'ف')
    position text not null default 'fawqaha',              -- 'fawqaha' (atas), 'tahtaha' (bawah), 'hidzaaha' (samping)
    position_label text default 'Atas (فوقها)',            -- Label teks posisi
    makan_arab text default 'فَوْقَهَا',                    -- Istilah arab posisi
    al_musyar_ilaih text not null,                         -- Kedudukan nahwu arab (e.g. 'مُبْتَدَأٌ')
    al_musyar_ilaih_latin text,                            -- Nama kedudukan latin (e.g. 'Mubtada'')
    al_irab text,                                          -- Status i'rab (e.g. 'مَرْفُوعٌ')
    kategori text not null default 'Marfu''at',            -- Kategori nahwu (e.g. 'Marfu''at', 'Manshubat')
    kategori_id text default 'marfuat',                    -- Slug kategori untuk styling (e.g. 'marfuat')

    -- Makna Gandul Pegon & Latin Multibahasa
    makna_pegon_indo text,                                 -- e.g. 'أَدَفُوْن / إِيْتُو'
    makna_indo_latin text,                                 -- e.g. 'Adapun / itu'
    makna_pegon_sunda text,                                -- e.g. 'أَرِي / نَيَايْتَا'
    makna_sunda_latin text,                                -- e.g. 'Ari / nyaeta'
    makna_pegon_jawa text,                                 -- e.g. 'أُوتَاوِي / إِيْكُو'
    makna_jawa_latin text,                                 -- e.g. 'Utawi / iku'

    -- Contoh Kalimat & Pratinjau Interaktif
    contoh text,                                           -- Teks contoh arab e.g. 'زَيْدٌ[م] قَائِمٌ[خ]'
    contoh_words jsonb default '[]'::jsonb,                -- Token array terurai untuk RumuzWordViewer
    keterangan text,                                       -- Penjelasan kaidah nahwu Jurumiyyah/Alfiyyah

    -- Integrasi Palet Cepat Studio (ZenWordDock & WordInspector)
    is_in_palette boolean not null default true,           -- Ditampilkan sebagai tombol cepat di editor
    palette_color text,                                    -- Aksen warna tombol palet
    palette_label text,                                    -- Label tombol ringkas di palet e.g. 'م (مُبْتَدَأ)'
    order_index integer not null default 0,                -- Urutan tampilan (drag & drop reorder)

    created_at timestamp with time zone default timezone('utc'::text, now()),
    updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Indeks untuk pencarian cepat
create index if not exists idx_rumus_logat_order on public.rumus_logat(order_index asc);
create index if not exists idx_rumus_logat_symbol on public.rumus_logat(symbol);
create index if not exists idx_rumus_logat_kategori on public.rumus_logat(kategori);
create index if not exists idx_rumus_logat_palette on public.rumus_logat(is_in_palette);

-- 2. Buat Tabel Metadata Kitab Rujukan & Panduan Marji'
create table if not exists public.rumus_logat_metadata (
    id text primary key default 'default',
    title text not null default 'رموز المعانى في معرفة الضوابط السونداوية',
    title_latin text default 'Rumuz al-Ma''ani fi Ma''rifat adh-Dhawabith as-Sundawiyyah',
    author text default 'Deden Ka''bal Umam',
    author_detail text default 'Santri Pondok Pesantren Al-Hijaziyyah',
    location text default 'Kampung Urug Babakan, Desa Cikedokan, Kec. Bayongbong, Kab. Garut – Jawa Barat',
    email text default 'ppalhijaziyyah@gmail.com',
    description text default 'Pedoman lengkap penulisan dan pembacaan rumus logat makna gandul (simbol nahwu) tradisi pesantren Jawa Barat (Sunda & Indonesia).',
    marji_guide jsonb default '{}'::jsonb,                 -- Konfigurasi tanda rujukan dhamir marji' & ruju'
    updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Row Level Security (RLS)
alter table public.rumus_logat enable row level security;
alter table public.rumus_logat_metadata enable row level security;

-- Policy Select: Publik / Anonim dapat membaca rumus & palet
drop policy if exists "Allow public read rumus_logat" on public.rumus_logat;
create policy "Allow public read rumus_logat"
    on public.rumus_logat
    for select
    using (true);

drop policy if exists "Allow public read rumus_logat_metadata" on public.rumus_logat_metadata;
create policy "Allow public read rumus_logat_metadata"
    on public.rumus_logat_metadata
    for select
    using (true);

-- Policy Write: Hanya user terautentikasi (admin / editor) atau service role yang bisa memodifikasi
drop policy if exists "Allow authenticated modify rumus_logat" on public.rumus_logat;
create policy "Allow authenticated modify rumus_logat"
    on public.rumus_logat
    for all
    using (auth.role() = 'authenticated')
    with check (auth.role() = 'authenticated');

drop policy if exists "Allow authenticated modify rumus_logat_metadata" on public.rumus_logat_metadata;
create policy "Allow authenticated modify rumus_logat_metadata"
    on public.rumus_logat_metadata
    for all
    using (auth.role() = 'authenticated')
    with check (auth.role() = 'authenticated');

-- 4. Trigger auto-update timestamp
create or replace function public.handle_rumus_logat_updated_at()
returns trigger as $$
begin
    new.updated_at = timezone('utc'::text, now());
    return new;
end;
$$ language plpgsql;

drop trigger if exists trigger_rumus_logat_updated_at on public.rumus_logat;
create trigger trigger_rumus_logat_updated_at
    before update on public.rumus_logat
    for each row
    execute function public.handle_rumus_logat_updated_at();

drop trigger if exists trigger_rumus_logat_metadata_updated_at on public.rumus_logat_metadata;
create trigger trigger_rumus_logat_metadata_updated_at
    before update on public.rumus_logat_metadata
    for each row
    execute function public.handle_rumus_logat_updated_at();
