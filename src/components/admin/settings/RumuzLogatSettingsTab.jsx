import React from 'react';
import { Sliders, Sparkles, Copy, RotateCcw, HelpCircle } from 'lucide-react';

// Helper parse float dari string misal "1.3em" -> 1.3
const parseEm = (val, fallback = 0) => {
  if (typeof val === 'number') return val;
  if (!val) return fallback;
  const num = parseFloat(String(val).replace('em', ''));
  return isNaN(num) ? fallback : num;
};

export const RumuzLogatSettingsTab = ({ config, onChange, onResetTab, rawDefaultConfig }) => {
  const textSettings = config?.defaultTextSettings || {};

  const handleUpdate = (field, value) => {
    onChange({
      ...config,
      defaultTextSettings: {
        ...textSettings,
        [field]: value
      }
    });
  };

  const handleCopyFloatingToMicro = () => {
    onChange({
      ...config,
      defaultTextSettings: {
        ...textSettings,
        pegonSymbolOffsetYTop: textSettings.simbolLogatOffsetYTop || '1.3em',
        pegonSymbolOffsetYBottom: textSettings.simbolLogatOffsetYBottom || '0.55em',
        pegonSymbolOffsetXTopRight: textSettings.simbolLogatOffsetXTopRight || '-0.5em',
        pegonSymbolOffsetXTopLeft: textSettings.simbolLogatOffsetXTopLeft || '-0.5em',
        pegonSymbolOffsetXBottomRight: textSettings.simbolLogatOffsetXBottomRight || '0em',
        pegonSymbolOffsetXBottomLeft: textSettings.simbolLogatOffsetXBottomLeft || '0em',
        pegonSymbolScale: textSettings.simbolLogatSizeScale !== undefined ? textSettings.simbolLogatSizeScale : 0.65
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Action Bar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Sliders size={18} className="text-primary" />
            <span>Pengaturan Rumuz & Simbol Logat</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Atur presisi koordinat vertikal (fawqaha/tahtaha), horizontal, dan skala ukuran simbol.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyFloatingToMicro}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition cursor-pointer"
            title="Salin nilai offset simbol mengapung ke simbol logat mikro Pegon"
          >
            <Copy size={13} />
            <span>Salin Posisi ke Mikro Pegon</span>
          </button>
          {onResetTab && (
            <button
              type="button"
              onClick={onResetTab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-medium transition cursor-pointer"
              title="Kembalikan hanya bagian ini ke bawaan pabrik"
            >
              <RotateCcw size={13} />
              <span>Reset Bagian Ini</span>
            </button>
          )}
        </div>
      </div>

      {/* Bagian 1: Simbol Logat Mengapung (Naskah Kitab) */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">🏷️</span>
            <span>1. Simbol Logat Mengapung (Naskah Arab Kitab)</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Simbol rumuz nahwu (seperti م, ف, ن, ج) yang mengapung di atas atau di bawah kata Arab teks kitab.
          </p>
        </div>

        {/* Vertikal Fawqaha & Tahtaha */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Vertikal ATAS (Fawqaha)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.simbolLogatOffsetYTop || '1.3em'}
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetYTop, 1.3)}
              onChange={(e) => handleUpdate('simbolLogatOffsetYTop', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Mendekati Kata (0.5em)</span>
              <span>Menjauh ke Atas (2.5em)</span>
            </div>
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Vertikal BAWAH (Tahtaha)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.simbolLogatOffsetYBottom || '0.55em'}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.8"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetYBottom, 0.55)}
              onChange={(e) => handleUpdate('simbolLogatOffsetYBottom', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>Mendekati Kata (0.1em)</span>
              <span>Menjauh ke Bawah (1.8em)</span>
            </div>
          </div>
        </div>

        {/* Horizontal Offsets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Atas-Kanan (Top-Right)</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.simbolLogatOffsetXTopRight || '-0.5em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetXTopRight, -0.5)}
              onChange={(e) => handleUpdate('simbolLogatOffsetXTopRight', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Atas-Kiri (Top-Left)</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.simbolLogatOffsetXTopLeft || '-0.5em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetXTopLeft, -0.5)}
              onChange={(e) => handleUpdate('simbolLogatOffsetXTopLeft', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Bawah-Kanan (Btm-Right)</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.simbolLogatOffsetXBottomRight || '0em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetXBottomRight, 0)}
              onChange={(e) => handleUpdate('simbolLogatOffsetXBottomRight', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Bawah-Kiri (Btm-Left)</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.simbolLogatOffsetXBottomLeft || '0em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.simbolLogatOffsetXBottomLeft, 0)}
              onChange={(e) => handleUpdate('simbolLogatOffsetXBottomLeft', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Skala Ukuran Simbol Mengapung */}
        <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
          <div className="flex justify-between items-center text-xs">
            <div>
              <label className="font-bold text-foreground">Skala Ukuran Simbol Mengapung</label>
              <span className="text-[11px] text-muted-foreground block">
                Proporsional terhadap ukuran teks Arab utama
              </span>
            </div>
            <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
              {Math.round((textSettings.simbolLogatSizeScale !== undefined ? textSettings.simbolLogatSizeScale : 0.6) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.3"
            max="1.0"
            step="0.05"
            value={textSettings.simbolLogatSizeScale !== undefined ? textSettings.simbolLogatSizeScale : 0.6}
            onChange={(e) => handleUpdate('simbolLogatSizeScale', parseFloat(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>
      </div>

      {/* Bagian 2: Simbol Logat Mikro (Makna Pegon {...}) */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">✨</span>
            <span>2. Simbol Logat Mikro (Pegon & Terjemahan {'{...}'})</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Simbol rumuz mikro berukuran mini yang melekat pada kata. Mendukung format dan posisi <strong>superscript</strong> (<code className="bg-muted px-1 rounded text-[11px]">{'{م:sup}'}</code>, <code className="bg-muted px-1 rounded text-[11px]">&lt;sup&gt;م&lt;/sup&gt;</code>, <code className="bg-muted px-1 rounded text-[11px]">^م^</code>), <strong>subscript</strong> (<code className="bg-muted px-1 rounded text-[11px]">{'{م:sub}'}</code>, <code className="bg-muted px-1 rounded text-[11px]">&lt;sub&gt;م&lt;/sub&gt;</code>, <code className="bg-muted px-1 rounded text-[11px]">~م~</code>), serta posisi mengapung (<code className="bg-muted px-1 rounded text-[11px]">tr</code>, <code className="bg-muted px-1 rounded text-[11px]">tl</code>, <code className="bg-muted px-1 rounded text-[11px]">br</code>, <code className="bg-muted px-1 rounded text-[11px]">bl</code>).
          </p>
        </div>

        {/* Vertikal Fawqaha & Tahtaha Pegon */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Vertikal ATAS (Fawqaha)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonSymbolOffsetYTop || '1.3em'}
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetYTop, 1.3)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetYTop', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Vertikal BAWAH (Tahtaha)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonSymbolOffsetYBottom || '0.55em'}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.8"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetYBottom, 0.55)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetYBottom', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Horizontal Offsets Pegon */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Atas-Kanan</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.pegonSymbolOffsetXTopRight || '-0.5em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetXTopRight, -0.5)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetXTopRight', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Atas-Kiri</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.pegonSymbolOffsetXTopLeft || '-0.5em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetXTopLeft, -0.5)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetXTopLeft', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Bawah-Kanan</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.pegonSymbolOffsetXBottomRight || '0em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetXBottomRight, 0)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetXBottomRight', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-foreground">Bawah-Kiri</label>
              <span className="font-mono text-xs text-primary font-bold">
                {textSettings.pegonSymbolOffsetXBottomLeft || '0em'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.5"
              step="0.05"
              value={parseEm(textSettings.pegonSymbolOffsetXBottomLeft, 0)}
              onChange={(e) => handleUpdate('pegonSymbolOffsetXBottomLeft', `${e.target.value}em`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Gaya & Skala Simbol Mikro */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Skala Simbol Mikro</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {Math.round((textSettings.pegonSymbolScale !== undefined ? textSettings.pegonSymbolScale : 0.65) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.3"
              max="1.0"
              step="0.05"
              value={textSettings.pegonSymbolScale !== undefined ? textSettings.pegonSymbolScale : 0.65}
              onChange={(e) => handleUpdate('pegonSymbolScale', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between bg-muted/30 p-3.5 rounded-2xl border border-border/60 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Warna Aksen Tema</span>
              <span className="text-[11px] text-muted-foreground">Gunakan warna utama aplikasi</span>
            </div>
            <input
              type="checkbox"
              checked={textSettings.pegonSymbolUseColor !== false}
              onChange={(e) => handleUpdate('pegonSymbolUseColor', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between bg-muted/30 p-3.5 rounded-2xl border border-border/60 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Simbol Tebal (Bold)</span>
              <span className="text-[11px] text-muted-foreground">Cetak simbol mikro lebih tebal</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(textSettings.pegonSymbolBold)}
              onChange={(e) => handleUpdate('pegonSymbolBold', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Bagian 3: Preferensi Angka Arab-India Tradisi Pesantren (٠-٩) */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-4">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">🔢</span>
            <span>3. Preferensi Angka Tradisi Pesantren (٠-٩)</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Secara otomatis mengonversi angka Latin (0-9) menjadi angka Arab-India sesuai kebiasaan penulisan kitab.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background hover:border-primary/40 transition cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Angka Teks Arab Kitab</span>
              <span className="text-[11px] text-muted-foreground">Gunakan ٠-٩ pada naskah Arab</span>
            </div>
            <input
              type="checkbox"
              checked={textSettings.arabicTextUseArabicNumerals !== false}
              onChange={(e) => handleUpdate('arabicTextUseArabicNumerals', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background hover:border-primary/40 transition cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Angka Makna Pegon</span>
              <span className="text-[11px] text-muted-foreground">Gunakan ٠-٩ pada teks Pegon</span>
            </div>
            <input
              type="checkbox"
              checked={textSettings.pegonUseArabicNumerals !== false}
              onChange={(e) => handleUpdate('pegonUseArabicNumerals', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background hover:border-primary/40 transition cursor-pointer">
            <div>
              <span className="text-xs font-bold text-foreground block">Angka Simbol Logat</span>
              <span className="text-[11px] text-muted-foreground">Gunakan ٠-٩ pada simbol logat</span>
            </div>
            <input
              type="checkbox"
              checked={textSettings.simbolLogatUseArabicNumerals !== false}
              onChange={(e) => handleUpdate('simbolLogatUseArabicNumerals', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default RumuzLogatSettingsTab;
