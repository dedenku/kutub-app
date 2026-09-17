import React, { useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AppContext } from '../../contexts/AppContext';
import { Sun, Moon, Palette, Check, X, Sparkles } from 'lucide-react';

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
  const { theme, setTheme, themeColor, setThemeColor } = useContext(AppContext);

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

  const modalMarkup = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-card text-card-foreground rounded-2xl sm:rounded-3xl shadow-2xl border border-border overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/80 bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">Pengaturan Tampilan</h3>
              <p className="text-xs text-muted-foreground">Sesuaikan tema & warna aplikasi</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="space-y-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Mode Tampilan
            </label>
            <div className="grid grid-cols-2 gap-3 p-1.5 bg-muted/60 rounded-2xl border border-border/60">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-medium text-sm transition-all duration-200 ${theme === 'light' ? 'bg-background text-foreground shadow-md font-semibold border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/40'}`}
              >
                <Sun className={`w-4 h-4 ${theme === 'light' ? 'text-amber-500' : ''}`} />
                <span>Terang</span>
                {theme === 'light' && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-medium text-sm transition-all duration-200 ${theme === 'dark' ? 'bg-background text-foreground shadow-md font-semibold border border-border' : 'text-muted-foreground hover:text-foreground hover:bg-background/40'}`}
              >
                <Moon className={`w-4 h-4 ${theme === 'dark' ? 'text-indigo-400' : ''}`} />
                <span>Gelap</span>
                {theme === 'dark' && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
              </button>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" /> Warna Aksen Aplikasi
              </label>
              <span className="text-xs font-medium text-primary capitalize">
                {COLOR_OPTIONS.find(c => c.id === themeColor)?.name || 'Hijau Zamrud'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {COLOR_OPTIONS.map((color) => {
                const isSelected = (themeColor || 'green') === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setThemeColor(color.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 group text-center relative ${isSelected ? 'bg-primary/5 border-primary shadow-sm ring-2 ring-primary/20' : 'border-border/60 hover:border-primary/50 hover:bg-muted/40'}`}
                  >
                    <div className="relative mb-2">
                      <div className={`w-7 h-7 rounded-full ${color.bgClass} shadow-md group-hover:scale-110 transition-transform duration-200 flex items-center justify-center`}>
                        {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-foreground leading-tight">
                      {color.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      {color.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-border/80 bg-muted/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 shadow-md transition-all"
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