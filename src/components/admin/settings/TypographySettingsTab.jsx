import React from 'react';
import { Type, Sparkles, RotateCcw } from 'lucide-react';

const FONT_OPTIONS = [
  { id: '"Noto Naskh Arabic", serif', name: 'Noto Naskh Arabic (Standar Modern)', sample: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ' },
  { id: '"Amiri", serif', name: 'Amiri (Klasik Elegan Mesir)', sample: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ' },
  { id: '"Lateef", serif', name: 'Lateef (Lugas & Bulat)', sample: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ' },
  { id: '"Scheherazade New", serif', name: 'Scheherazade New (Tebal & Padat)', sample: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ' }
];

// Helper parse float dari string misal "0.75rem" -> 0.75
const parseRem = (val, fallback = 0) => {
  if (typeof val === 'number') return val;
  if (!val) return fallback;
  const num = parseFloat(String(val).replace('rem', ''));
  return isNaN(num) ? fallback : num;
};

export const TypographySettingsTab = ({ config, onChange, onResetTab }) => {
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

  return (
    <div className="space-y-6">
      {/* Action Bar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Type size={18} className="text-primary" />
            <span>Pengaturan Tipografi & Teks Naskah</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sesuaikan ukuran huruf Arab, jarak baris, sudut kemiringan Pegon, serta format terjemahan.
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

      {/* Bagian 1: Tipografi Arab Kitab */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">📖</span>
            <span>1. Naskah Huruf Arab Kitab Utama</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pilihan font Arab dan ukuran visual standar di halaman belajar.
          </p>
        </div>

        {/* Font Family Picker */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Gaya Font Huruf Arab (Font Family)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {FONT_OPTIONS.map((f) => {
              const isSelected = (textSettings.arabicFontFamily || '"Noto Naskh Arabic", serif') === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleUpdate('arabicFontFamily', f.id)}
                  className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-primary/10 border-primary ring-1 ring-primary'
                      : 'bg-background border-border hover:bg-muted/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] font-bold text-left text-muted-foreground">{f.name}</span>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                        Aktif
                      </span>
                    )}
                  </div>
                  <div 
                    className="text-lg text-foreground font-arabic pt-1"
                    style={{ fontFamily: f.id }}
                    dir="rtl"
                  >
                    {f.sample}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliders Teks Arab */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Ukuran Huruf Arab</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.arabicSize || 1.35} rem
              </span>
            </div>
            <input
              type="range"
              min="1.0"
              max="2.5"
              step="0.05"
              value={textSettings.arabicSize || 1.35}
              onChange={(e) => handleUpdate('arabicSize', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Antar-Baris (Line Height)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.lineHeight || 2.5}
              </span>
            </div>
            <input
              type="range"
              min="1.8"
              max="3.5"
              step="0.05"
              value={textSettings.lineHeight || 2.5}
              onChange={(e) => handleUpdate('lineHeight', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Jarak Antar-Paragraf</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.paragraphSpacing || 2.25} rem
              </span>
            </div>
            <input
              type="range"
              min="1.0"
              max="4.0"
              step="0.1"
              value={textSettings.paragraphSpacing || 2.25}
              onChange={(e) => handleUpdate('paragraphSpacing', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Spasi Antar-Kata</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.wordSpacing || 0.25} rem
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.05"
              value={textSettings.wordSpacing || 0.25}
              onChange={(e) => handleUpdate('wordSpacing', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Bagian 2: Makna Gandul Pegon */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-5">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">✍️</span>
            <span>2. Makna Gandul Pegon Miring</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sudut kemiringan, batas pembungkusan baris, dan penanganan tanda kurung siku <code className="bg-muted px-1.5 py-0.5 rounded text-[11px]">[...]</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Sudut Kemiringan (Angle)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonAngle !== undefined ? textSettings.pegonAngle : -35}°
              </span>
            </div>
            <input
              type="range"
              min="-60"
              max="0"
              step="1"
              value={textSettings.pegonAngle !== undefined ? textSettings.pegonAngle : -35}
              onChange={(e) => handleUpdate('pegonAngle', parseInt(e.target.value, 10))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Ukuran Font Pegon</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonSize || 0.9} rem
              </span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.4"
              step="0.05"
              value={textSettings.pegonSize || 0.9}
              onChange={(e) => handleUpdate('pegonSize', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Batas Bungkus Baris (Wrap Width)</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonMaxWrapWidth || 70} px
              </span>
            </div>
            <input
              type="range"
              min="40"
              max="140"
              step="5"
              value={textSettings.pegonMaxWrapWidth || 70}
              onChange={(e) => handleUpdate('pegonMaxWrapWidth', parseInt(e.target.value, 10))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Jarak Vertikal Pegon terhadap Teks Arab di Atas & Baris di Bawah */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <div>
                <label className="font-bold text-foreground">Jarak dari Teks Arab di Atasnya</label>
                <span className="text-[11px] text-muted-foreground block">
                  Nilai minus mendekatkan Pegon ke kata Arab
                </span>
              </div>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonTranslateY || '-0.25rem'}
              </span>
            </div>
            <input
              type="range"
              min="-1.5"
              max="1.0"
              step="0.05"
              value={parseRem(textSettings.pegonTranslateY, -0.25)}
              onChange={(e) => handleUpdate('pegonTranslateY', `${e.target.value}rem`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <div>
                <label className="font-bold text-foreground">Jarak Ruang ke Baris di Bawahnya</label>
                <span className="text-[11px] text-muted-foreground block">
                  Renggangan ruang dari Pegon ke baris berikutnya
                </span>
              </div>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.pegonMarginBottom || '0.15rem'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2.0"
              step="0.05"
              value={parseRem(textSettings.pegonMarginBottom, 0.15)}
              onChange={(e) => handleUpdate('pegonMarginBottom', `${e.target.value}rem`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Toggles Pegon Bracket */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <label className="flex items-center justify-between p-3 rounded-2xl border border-border bg-background cursor-pointer">
            <span className="text-xs font-semibold text-foreground">Tebalkan Teks [...]</span>
            <input
              type="checkbox"
              checked={textSettings.pegonBracketBold !== false}
              onChange={(e) => handleUpdate('pegonBracketBold', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl border border-border bg-background cursor-pointer">
            <span className="text-xs font-semibold text-foreground">Sembunyikan Simbol [ ]</span>
            <input
              type="checkbox"
              checked={textSettings.pegonHideBrackets !== false}
              onChange={(e) => handleUpdate('pegonHideBrackets', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl border border-border bg-background cursor-pointer">
            <span className="text-xs font-semibold text-foreground">Warna Aksen pada [...]</span>
            <input
              type="checkbox"
              checked={textSettings.pegonBracketUseSymbolColor !== false}
              onChange={(e) => handleUpdate('pegonBracketUseSymbolColor', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl border border-border bg-background cursor-pointer">
            <span className="text-xs font-semibold text-foreground">Fallback ke Latin jika Kosong</span>
            <input
              type="checkbox"
              checked={textSettings.pegonFallbackToLatin !== false}
              onChange={(e) => handleUpdate('pegonFallbackToLatin', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Bagian 3: Terjemahan Latin Per-Kata */}
      <div className="bg-card border border-border p-5 rounded-3xl space-y-4">
        <div className="border-b border-border/80 pb-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <span className="p-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">💬</span>
            <span>3. Terjemahan Latin & Penjelasan</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Format tampilan terjemahan latin per kata (inline atau toast mengambang) dan ukuran font buku terjemah.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <label className="text-xs font-bold text-foreground block">Mode Tampilan Terjemah</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleUpdate('translationDisplayMode', 'inline')}
                className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition ${
                  (textSettings.translationDisplayMode || 'inline') === 'inline'
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'bg-background border-border text-muted-foreground'
                }`}
              >
                Inline (Teks)
              </button>
              <button
                type="button"
                onClick={() => handleUpdate('translationDisplayMode', 'toast')}
                className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition ${
                  textSettings.translationDisplayMode === 'toast'
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'bg-background border-border text-muted-foreground'
                }`}
              >
                Toast (Badge)
              </button>
            </div>
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Ukuran Font Terjemahan</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.tooltipSize || 0.6} rem
              </span>
            </div>
            <input
              type="range"
              min="0.4"
              max="1.0"
              step="0.05"
              value={textSettings.tooltipSize || 0.6}
              onChange={(e) => handleUpdate('tooltipSize', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <label className="font-bold text-foreground">Ukuran Mode Buku Terjemah</label>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.fullTranslationSize || 1.0} rem
              </span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={textSettings.fullTranslationSize || 1.0}
              onChange={(e) => handleUpdate('fullTranslationSize', parseFloat(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Jarak Vertikal Terjemahan Latin terhadap Teks Arab di Atas & Baris di Bawah */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <div>
                <label className="font-bold text-foreground">Jarak dari Teks Arab di Atasnya</label>
                <span className="text-[11px] text-muted-foreground block">
                  Jarak vertikal teks terjemahan ke kata Arab di atas
                </span>
              </div>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.translationMarginTop || '0.75rem'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2.0"
              step="0.05"
              value={parseRem(textSettings.translationMarginTop, 0.75)}
              onChange={(e) => handleUpdate('translationMarginTop', `${e.target.value}rem`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
            <div className="flex justify-between items-center text-xs">
              <div>
                <label className="font-bold text-foreground">Jarak Ruang ke Baris di Bawahnya</label>
                <span className="text-[11px] text-muted-foreground block">
                  Jarak renggang dari terjemahan ke baris Arab selanjutnya
                </span>
              </div>
              <span className="font-mono font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                {textSettings.translationMarginBottom || '1rem'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2.5"
              step="0.05"
              value={parseRem(textSettings.translationMarginBottom, 1.0)}
              onChange={(e) => handleUpdate('translationMarginBottom', `${e.target.value}rem`)}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Opsi Garis Hairline Pembatas Antar Baris */}
        <div className="pt-2">
          <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background hover:border-primary/40 transition cursor-pointer">
            <div className="space-y-0.5 pr-2">
              <span className="text-xs font-bold text-foreground block">
                Garis Hairline Pembatas Antar-Baris
              </span>
              <span className="text-[11px] text-muted-foreground block">
                Tampilkan garis hairline pembatas antar baris naskah kitab ala buku bergaris santri.
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(textSettings.showRowDivider)}
              onChange={(e) => handleUpdate('showRowDivider', e.target.checked)}
              className="w-4 h-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default TypographySettingsTab;
