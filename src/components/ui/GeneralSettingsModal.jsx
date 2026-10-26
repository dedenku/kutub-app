import React, { useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AppContext } from '../../contexts/AppContext';
import { Sun, Moon, Palette, Check, X, Sparkles, SlidersHorizontal, Hash, Minus } from 'lucide-react';

const COLOR_OPTIONS = [
  { id: 'green', name: 'Hijau Zamrud', label: 'Default', bgClass: 'bg-emerald-500' },
  { id: 'blue', name: 'Biru Samudra', label: 'Ocean', bgClass: 'bg-blue-500' },
  { id: 'violet', name: 'Ungu Bangsawan', label: 'Royal', bgClass: 'bg-purple-500' },
  { id: 'rose', name: 'Merah Mawar', label: 'Rose', bgClass: 'bg-rose-500' },
  { id: 'orange', name: 'Jingga Hangat', label: 'Amber', bgClass: 'bg-amber-500' },
  { id: 'red', name: 'Merah Marun', label: 'Ruby', bgClass: 'bg-red-600' },
  { id: 'yellow', name: 'Kuning Emas', label: 'Gold', bgClass: 'bg-yellow-500' },
  { id: 'neutral', name: 'Abu Minimalis', label: 'Slate', bgClass: 'bg-slate-500' },
];

export const GeneralSettingsModal = ({ isOpen, onClose }) => {
  const { 
    theme, 
    setTheme, 
    themeColor, 
    setThemeColor,
    arabicNumeralPreference,
    setArabicNumeralPreference,
    settings,
    updateSettings
  } = useContext(AppContext);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentNumeral = arabicNumeralPreference || 'arabic';

  const modalMarkup = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-card text-card-foreground rounded-2xl sm:rounded-3xl shadow-2xl border border-border overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border/80 bg-muted/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-inner shrink-0">
              <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-foreground leading-tight">Pengaturan Umum</h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Tema, warna, dan format angka aplikasi</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* 1. Format Angka (Arab-Timur vs Latin) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-primary" /> Format Angka Kitab & Pegon
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 p-1 sm:p-1.5 bg-muted/60 rounded-xl sm:rounded-2xl border border-border/60">
              <button
                type="button"
                onClick={() => setArabicNumeralPreference('arabic')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-lg sm:rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 relative ${
                  currentNumeral === 'arabic'
                    ? 'bg-background text-foreground shadow-sm font-semibold border border-border'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="font-arabic font-bold text-base text-primary">٠١٢٣</span>
                  {currentNumeral === 'arabic' && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
                <span className="text-[11px] sm:text-xs font-bold">Arab-Timur</span>
                <span className="text-[9px] text-muted-foreground">٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩</span>
              </button>

              <button
                type="button"
                onClick={() => setArabicNumeralPreference('latin')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-lg sm:rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 relative ${
                  currentNumeral === 'latin'
                    ? 'bg-background text-foreground shadow-sm font-semibold border border-border'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="font-bold text-sm text-primary">0123</span>
                  {currentNumeral === 'latin' && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
                <span className="text-[11px] sm:text-xs font-bold">Latin / Barat</span>
                <span className="text-[9px] text-muted-foreground">0 1 2 3 4 5 6 7 8 9</span>
              </button>
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed px-1">
              Diterapkan pada teks Arab, nomor fasal/ayat, terjemah pegon, dan daftar isi berbahasa Arab.
            </p>
          </div>

          {/* 2. Dark / Light Mode */}
          <div className="space-y-2">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Mode Tampilan
            </label>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 p-1 sm:p-1.5 bg-muted/60 rounded-xl sm:rounded-2xl border border-border/60">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg sm:rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 ${
                  theme === 'light'
                    ? 'bg-background text-foreground shadow-sm font-semibold border border-border'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
                }`}
              >
                <Sun className={`w-4 h-4 ${theme === 'light' ? 'text-amber-500' : ''}`} />
                <span>Terang</span>
                {theme === 'light' && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg sm:rounded-xl font-medium text-xs sm:text-sm transition-all duration-200 ${
                  theme === 'dark'
                    ? 'bg-background text-foreground shadow-sm font-semibold border border-border'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/40'
                }`}
              >
                <Moon className={`w-4 h-4 ${theme === 'dark' ? 'text-indigo-400' : ''}`} />
                <span>Gelap</span>
                {theme === 'dark' && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
              </button>
            </div>
          </div>

          {/* 3. Accent Colors */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" /> Warna Aksen
              </label>
              <span className="text-xs font-semibold text-primary capitalize">
                {COLOR_OPTIONS.find(c => c.id === themeColor)?.name || 'Hijau Zamrud'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
              {COLOR_OPTIONS.map((color) => {
                const isSelected = (themeColor || 'green') === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setThemeColor(color.id)}
                    className={`flex flex-col items-center justify-center p-2 sm:p-2.5 rounded-xl border transition-all duration-200 group text-center relative ${
                      isSelected
                        ? 'bg-primary/5 border-primary shadow-sm ring-2 ring-primary/20'
                        : 'border-border/60 hover:border-primary/50 hover:bg-muted/40'
                    }`}
                  >
                    <div className="relative mb-1 sm:mb-1.5">
                      <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full ${color.bgClass} shadow-md group-hover:scale-110 transition-transform duration-200 flex items-center justify-center`}>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </div>
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold text-foreground leading-tight truncate w-full">
                      {color.name.split(' ')[0]}
                    </span>
                    <span className="text-[9px] text-muted-foreground mt-0.5 hidden sm:inline-block">
                      {color.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Garis Pembatas Antar-Baris (Hairline Divider) */}
          <div className="space-y-2">
            <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Minus className="w-3.5 h-3.5 text-primary" /> Garis Pembatas Antar-Baris
            </label>
            <label className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border border-border/70 bg-card hover:border-primary/40 transition-colors cursor-pointer group">
              <div className="space-y-0.5 pr-2">
                <span className="text-xs sm:text-sm font-semibold text-foreground block group-hover:text-primary transition-colors">
                  Garis Hairline Antar-Baris
                </span>
                <span className="text-[11px] sm:text-xs text-muted-foreground block leading-relaxed">
                  Tampilkan garis hairline pembatas halus antar baris naskah kitab ala buku bergaris santri.
                </span>
              </div>
              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  id="general-toggle-row-divider"
                  checked={Boolean(settings?.showRowDivider)}
                  onChange={(e) => updateSettings({ showRowDivider: e.target.checked })}
                  className="w-4 h-4 sm:w-5 sm:h-5 accent-primary rounded cursor-pointer"
                />
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 border-t border-border/80 bg-muted/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs sm:text-sm hover:opacity-90 shadow-md transition-all text-center"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalMarkup, document.body);
};

export default GeneralSettingsModal;
