import React from 'react';
import { Feather, RotateCcw } from 'lucide-react';

const ORNAMENT_PRESETS = ['❖', '✦', '۞', '◈', '§', '✤', '◆', '֍', '❈'];

export const SyairSettingsTab = ({ config, onChange, onResetTab }) => {
  const syair = config?.syair || {};

  const handleUpdate = (field, value) => {
    onChange({
      ...config,
      syair: {
        ...syair,
        [field]: value
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Feather size={18} className="text-primary" />
            <span>Pengaturan Nazham & Bait Syair</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Konfigurasi ornamen pemisah paruh bait ('Ajuz & Shadr) dan garis penanda bait di HP.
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
        {/* Pilihan Ornamen Pemisah */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-foreground block">
            Karakter / Simbol Ornamen Pemisah Tengah
          </label>
          <div className="flex flex-wrap gap-2">
            {ORNAMENT_PRESETS.map((sym) => {
              const isSelected = (syair.ornament || '❖') === sym;
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => handleUpdate('ornament', sym)}
                  className={`w-11 h-11 rounded-2xl border text-xl flex items-center justify-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 border-primary text-primary ring-2 ring-primary/20 font-bold'
                      : 'bg-background border-border text-foreground hover:bg-muted'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>

          <div className="pt-1">
            <span className="text-[11px] text-muted-foreground block mb-1">
              Atau ketik simbol kustom Anda sendiri:
            </span>
            <input
              type="text"
              value={syair.ornament || ''}
              onChange={(e) => handleUpdate('ornament', e.target.value)}
              placeholder="Contoh: ❖"
              className="w-32 px-3 py-2 bg-background border border-border rounded-xl text-center text-lg font-bold text-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Skala Ukuran Ornamen */}
        <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-foreground">Skala Ukuran Ornamen Pemisah</label>
            <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
              {Math.round((syair.ornamentScale !== undefined ? syair.ornamentScale : 0.65) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.3"
            max="1.5"
            step="0.05"
            value={syair.ornamentScale !== undefined ? syair.ornamentScale : 0.65}
            onChange={(e) => handleUpdate('ornamentScale', parseFloat(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Tampilkan Ornamen di Tengah</span>
              <span className="text-[11px] text-muted-foreground">Pada layar lebar Desktop / Tablet</span>
            </div>
            <input
              type="checkbox"
              checked={syair.showOrnament !== false}
              onChange={(e) => handleUpdate('showOrnament', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Garis Tepi Paruh Kedua di HP</span>
              <span className="text-[11px] text-muted-foreground">Penanda visual bait kedua ('Ajuz) di layar HP</span>
            </div>
            <input
              type="checkbox"
              checked={syair.showMobileLeftBorder !== false}
              onChange={(e) => handleUpdate('showMobileLeftBorder', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default SyairSettingsTab;
