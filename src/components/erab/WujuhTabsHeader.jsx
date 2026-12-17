import React, { useState } from 'react';
import { Layers, Plus, Trash2, Check, Sparkles, BookOpen, Star, HelpCircle } from 'lucide-react';
import { PRESET_WUJUH_POPULER } from '../../lib/erab/rules/wujuhPresets';
import { isGenericWajhLabel, getWajhDisplayLabel } from '../../lib/erab/engine';

/**
 * Komponen Pengelola Tab Wajah I'rab (Jawaz al-Wajhain / Khilaf) - Tahap 4
 */
const WujuhTabsHeader = ({
    wujuh = [],
    activeWajhIndex = 0,
    onSelectWajh,
    onAddWajh,
    onRemoveWajh,
    onUpdateActiveWajhNote,
    onSetPrimaryWajh,
    onApplyPresetWujuh
}) => {
    const [showPresets, setShowPresets] = useState(false);
    const activeWajh = wujuh[activeWajhIndex] || wujuh[0] || {};

    if (!wujuh || wujuh.length === 0) return null;

    return (
        <div className="p-3 bg-muted/30 border border-border rounded-2xl space-y-3 animate-in fade-in">
            {/* Header Kontrol Baris Tab */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-primary" />
                        <span>Alternatif I'rab (Wujūh / Khilāf):</span>
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-bold">
                        {wujuh.length} Wajah
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    {/* Tombol Buka Preset Populer */}
                    <button
                        type="button"
                        onClick={() => setShowPresets(prev => !prev)}
                        className="px-2.5 py-1 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground transition flex items-center gap-1 cursor-pointer"
                        title="Lihat pola khilaf/wujuh populer"
                    >
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>Pola Populer</span>
                    </button>

                    {/* Tombol Tambah Wajah Baru */}
                    <button
                        type="button"
                        onClick={onAddWajh}
                        className="px-2.5 py-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="Tambah satu alternatif i'rab lagi untuk kata ini"
                    >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Wajah</span>
                    </button>
                </div>
            </div>

            {/* Menu Pop-down Preset Populer */}
            {showPresets && (
                <div className="p-3 bg-card border border-primary/20 rounded-xl space-y-2 animate-in fade-in">
                    <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-foreground">
                            Pilih Pola Kasus Wujuh / Khilaf Populer:
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowPresets(false)}
                            className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                            Tutup
                        </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PRESET_WUJUH_POPULER.map((pre) => (
                            <button
                                key={pre.id}
                                type="button"
                                onClick={() => {
                                    onApplyPresetWujuh(pre);
                                    setShowPresets(false);
                                }}
                                className="p-2 text-left rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition cursor-pointer space-y-0.5"
                            >
                                <span className="text-xs font-bold text-foreground block">
                                    {pre.judul}
                                </span>
                                <span className="text-[10px] text-muted-foreground block line-clamp-1">
                                    {pre.deskripsi}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Deretan Tab Wajah */}
            <div className="flex flex-wrap gap-1.5 items-center">
                {wujuh.map((w, idx) => {
                    const isSelected = idx === activeWajhIndex;
                    const isPrimary = idx === 0;
                    const displayLabel = isGenericWajhLabel(w.label)
                        ? (idx === 0 ? 'Wajah Utama' : `Wajah #${idx + 1}`)
                        : getWajhDisplayLabel(w.label, idx);

                    return (
                        <div
                            key={w.id || idx}
                            className={`flex items-center rounded-xl border overflow-hidden transition-all ${
                                isSelected
                                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs ring-1 ring-primary/20'
                                    : 'bg-card border-border text-foreground hover:bg-muted'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => onSelectWajh(idx)}
                                className="px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                                {isPrimary && (
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                                )}
                                <span>{displayLabel}</span>
                                {w.catatan && (
                                    <span className="text-[10px] opacity-70 truncate max-w-[90px]">
                                        ({w.catatan})
                                    </span>
                                )}
                            </button>

                            {/* Tombol Hapus Wajah (hanya jika ada lebih dari 1 wajah) */}
                            {wujuh.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => onRemoveWajh(idx)}
                                    className="px-1.5 py-1.5 hover:bg-destructive/20 hover:text-destructive transition cursor-pointer text-muted-foreground shrink-0"
                                    title="Hapus alternatif wajah ini"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Panel Keterangan & Catatan Khilaf untuk Wajah yang Sedang Aktif */}
            <div className="pt-2 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-1">
                    <label className="text-[11px] font-bold text-muted-foreground shrink-0">
                        Catatan Khilaf / Mazhab:
                    </label>
                    <input
                        type="text"
                        value={activeWajh.catatan || ''}
                        onChange={(e) => onUpdateActiveWajhNote(e.target.value)}
                        placeholder="Contoh: عَلَى لُغَةِ تَمِيمٍ atau Mazhab Kufah..."
                        className="px-2.5 py-1 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 flex-1 max-w-sm"
                    />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {activeWajhIndex !== 0 ? (
                        <button
                            type="button"
                            onClick={() => onSetPrimaryWajh(activeWajhIndex)}
                            className="text-xs font-bold text-primary hover:underline cursor-pointer flex items-center gap-1"
                            title="Jadikan wajah ini sebagai pilihan utama teks Arab"
                        >
                            <Star className="w-3 h-3 text-amber-500" />
                            <span>Jadikan Wajah Utama</span>
                        </button>
                    ) : (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Wajah Utama (Tersimpan)</span>
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WujuhTabsHeader;
