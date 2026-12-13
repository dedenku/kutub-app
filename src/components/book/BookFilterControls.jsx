import React, { useState } from 'react';
import { SlidersHorizontal, ChevronDown, Check, X, LayoutGrid, LayoutList } from 'lucide-react';

/**
 * Tombol dropdown ringkas yang membuka dialog pilihan kategori/fan kitab.
 */
export const FanFilterButton = ({
  fans = [],
  selectedFan = 'Semua Fan',
  onSelectFan,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const isFiltered = selectedFan && selectedFan !== 'Semua Fan';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
          isFiltered
            ? 'bg-primary/10 text-primary border-primary/40 hover:bg-primary/15'
            : 'bg-card text-foreground border-border hover:bg-muted'
        } ${className}`}
        title="Pilih filter kategori / fan kitab"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[160px] sm:max-w-[200px]">{selectedFan}</span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="bg-card text-card-foreground border border-border rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Pilih Kategori / Fan</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 max-h-[60vh] overflow-y-auto space-y-1">
              {fans.map((fan) => {
                const isSelected = selectedFan === fan;
                return (
                  <button
                    key={fan}
                    type="button"
                    onClick={() => {
                      onSelectFan(fan);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                      isSelected
                        ? 'bg-primary/10 text-primary border border-primary/30'
                        : 'text-foreground hover:bg-muted border border-transparent'
                    }`}
                  >
                    <span className="truncate">{fan}</span>
                    {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Tombol ikon pemilih mode tampilan kitab: 'cover' (Full Cover besar) vs 'detail' (Kartu Detail).
 */
export const BookViewModeToggle = ({ viewMode = 'detail', onChangeViewMode }) => {
  return (
    <div
      className="inline-flex items-center p-1 rounded-xl bg-muted border border-border shrink-0"
      role="group"
      aria-label="Mode tampilan kitab"
    >
      <button
        type="button"
        onClick={() => onChangeViewMode('cover')}
        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
          viewMode === 'cover'
            ? 'bg-card text-primary shadow-2xs'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        title="Tampilan Full Cover (Judul & Pengarang Latin)"
        aria-label="Tampilan Full Cover"
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onChangeViewMode('detail')}
        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
          viewMode === 'detail'
            ? 'bg-card text-primary shadow-2xs'
            : 'text-muted-foreground hover:text-foreground'
        }`}
        title="Tampilan Detail Lengkap"
        aria-label="Tampilan Detail"
      >
        <LayoutList className="w-4 h-4" />
      </button>
    </div>
  );
};
