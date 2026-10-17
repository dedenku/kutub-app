import React from 'react';
import { ShieldCheck, Palette, Bookmark, RotateCcw } from 'lucide-react';

const COLOR_PRESETS = [
  { id: 'green', name: 'Hijau Emerald', bg: 'bg-emerald-600' },
  { id: 'blue', name: 'Biru Samudra', bg: 'bg-blue-600' },
  { id: 'neutral', name: 'Netral Minimalis', bg: 'bg-stone-600' },
  { id: 'orange', name: 'Oranye Senja', bg: 'bg-amber-600' },
  { id: 'red', name: 'Merah Delima', bg: 'bg-red-600' },
  { id: 'rose', name: 'Rose', bg: 'bg-rose-600' },
  { id: 'violet', name: 'Violet / Ungu', bg: 'bg-violet-600' },
  { id: 'yellow', name: 'Kuning Madu', bg: 'bg-yellow-500' }
];

export const IdentitySettingsTab = ({ config, onChange, onResetTab }) => {
  const defaultFeatures = config?.defaultFeatures || {};
  const tutorial = config?.tutorial || {};

  const handleUpdateRoot = (field, value) => {
    onChange({
      ...config,
      [field]: value
    });
  };

  const handleUpdateFeatures = (field, value) => {
    onChange({
      ...config,
      defaultFeatures: {
        ...defaultFeatures,
        [field]: value
      }
    });
  };

  const handleUpdateTutorial = (field, value) => {
    onChange({
      ...config,
      tutorial: {
        ...tutorial,
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <ShieldCheck size={18} className="text-primary" />
            <span>Pengaturan Identitas & Fitur Sistem</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Nama aplikasi, judul tab peramban, tema warna bawaan, dan konfigurasi tutorial interaktif.
          </p>
        </div>

        {onResetTab && (
          <button
            type="button"
            onClick={onResetTab}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition cursor-pointer"
            title="Kembalikan tab ini ke bawaan pabrik"
          >
            <RotateCcw size={13} />
            <span>Reset Bagian Ini</span>
          </button>
        )}
      </div>

      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">🏷️</span>
            <span>Identitas Aplikasi</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Nama Aplikasi (App Name)</label>
            <input
              type="text"
              value={config.appName || ''}
              onChange={(e) => handleUpdateRoot('appName', e.target.value)}
              placeholder="Contoh: Sorogan"
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Nama Lengkap Aplikasi</label>
            <input
              type="text"
              value={config.appLongName || ''}
              onChange={(e) => handleUpdateRoot('appLongName', e.target.value)}
              placeholder="Contoh: Sorogan App"
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-bold text-foreground">Tagline Aplikasi</label>
            <input
              type="text"
              value={config.tagline || ''}
              onChange={(e) => handleUpdateRoot('tagline', e.target.value)}
              placeholder="Contoh: Perpustakaan Kitab Kuning & Sorogan Interaktif"
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-semibold focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Pilihan Warna Tema Bawaan */}
        <div className="space-y-2 pt-3 border-t border-border/80">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Palette size={14} className="text-primary" />
            <span>Preset Warna Aksen Default Aplikasi</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {COLOR_PRESETS.map((p) => {
              const isSelected = (defaultFeatures.themeColor || 'green') === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleUpdateFeatures('themeColor', p.id)}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-primary/10 border-primary ring-1 ring-primary'
                      : 'bg-background border-border hover:bg-muted/40'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full ${p.bg} shrink-0`} />
                  <span className="text-xs font-semibold text-foreground truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fitur Kamus Rumus Logat Masuk ke Naskah */}
        <div className="pt-3 border-t border-border/80 space-y-3">
          <label className="flex items-center justify-between p-4 rounded-2xl border border-border bg-background cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Sertakan Bab Kamus Rumus Logat di Kitab
              </span>
              <span className="text-[11px] text-muted-foreground">
                Kamus Rumus Logat otomatis disematkan di bab terakhir dan daftar isi kitab
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config.includeRumuzLogatInBook)}
              onChange={(e) => handleUpdateRoot('includeRumuzLogatInBook', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Konfigurasi Tutorial Mulai */}
        <div className="pt-3 border-t border-border/80 space-y-3">
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <Bookmark size={14} className="text-primary" />
            <span>Rujukan Awal Panduan / Tutorial</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Slug Kitab Tutorial</label>
              <input
                type="text"
                value={tutorial.bookSlug || 'matan-taqrib'}
                onChange={(e) => handleUpdateTutorial('bookSlug', e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">File Bab Contoh</label>
              <input
                type="text"
                value={tutorial.chapterFile || '1-mukadimah.json'}
                onChange={(e) => handleUpdateTutorial('chapterFile', e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-mono font-semibold"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IdentitySettingsTab;
