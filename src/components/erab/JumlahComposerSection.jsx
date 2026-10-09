import React, { useState } from 'react';
import { 
    JENIS_STRUKTUR_JUMLAH, 
    KATEGORI_MAHALL_JUMLAH, 
    JUMLAH_LAHA_MAHALL, 
    JUMLAH_LA_MAHALLA_LAHA 
} from '../../lib/erab/rules/jumlahRules';
import { resolveJumlahIrab } from '../../lib/erab/engine';
import { Network, Plus, Trash2, Check, Sparkles, Copy, ChevronRight, Layers } from 'lucide-react';

/**
 * Komponen Penyusun Mahall untuk Jumlah (Tahap 3)
 */
const JumlahComposerSection = ({
    tokens = [],
    jumlahList = [],
    onUpdateJumlahList,
    activeProfile = null
}) => {
    const [isAdding, setIsAdding] = useState(false);
    const [draftJumlah, setDraftJumlah] = useState({
        tipeStruktur: 'filiyyah',
        kategoriMahall: 'laha_mahall',
        kedudukanId: 'khabar_mubtada',
        customText: '',
        targetText: '',
        startTokenIdx: 0,
        endTokenIdx: Math.max(0, tokens.length - 1)
    });

    // Sinkronisasi teks dari rentang token jika ada tokens
    const handleSetTokenRange = (start, end) => {
        const s = Math.min(start, end);
        const e = Math.max(start, end);
        const selectedText = tokens.slice(s, e + 1).map(t => t.text).join(' ');
        setDraftJumlah(prev => ({
            ...prev,
            startTokenIdx: s,
            endTokenIdx: e,
            customText: selectedText || prev.customText
        }));
    };

    // Evaluasi hasil draf secara instan
    const draftEvaluation = resolveJumlahIrab(draftJumlah, activeProfile);

    const handleSaveDraft = () => {
        const newEntry = {
            id: `jml_${Date.now()}`,
            ...draftJumlah,
            hasilAr: draftEvaluation.arabText,
            hasilId: draftEvaluation.indoText
        };
        onUpdateJumlahList([...jumlahList, newEntry]);
        setIsAdding(false);
        // Reset draf untuk klausul berikutnya
        setDraftJumlah({
            tipeStruktur: 'filiyyah',
            kategoriMahall: 'laha_mahall',
            kedudukanId: 'khabar_mubtada',
            customText: '',
            targetText: '',
            startTokenIdx: 0,
            endTokenIdx: Math.max(0, tokens.length - 1)
        });
    };

    const handleRemoveJumlah = (id) => {
        onUpdateJumlahList(jumlahList.filter(j => j.id !== id));
    };

    return (
        <div className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-border gap-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                        <Network className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <span>I'rab Tingkatan Klausul / Jumlah</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold">
                                Tahap 3 (Mahall)
                            </span>
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            Tentukan kedudukan kalimat utuh (Khabar jumlah, Hal, Maqul al-Qaul, atau La Mahalla Laha)
                        </p>
                    </div>
                </div>

                {!isAdding && (
                    <button
                        type="button"
                        onClick={() => {
                            if (tokens.length > 0) {
                                handleSetTokenRange(0, tokens.length - 1);
                            }
                            setIsAdding(true);
                        }}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah I'rab Jumlah</span>
                    </button>
                )}
            </div>

            {/* DAFTAR JUMLAH YANG SUDAH DISUSUN */}
            {jumlahList.length > 0 && (
                <div className="space-y-2.5">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                        Klausul / Jumlah Terdaftar ({jumlahList.length}):
                    </span>
                    <div className="grid grid-cols-1 gap-2.5">
                        {jumlahList.map((item, idx) => {
                            const res = resolveJumlahIrab(item, activeProfile);
                            return (
                                <div 
                                    key={item.id || idx}
                                    className="p-3.5 bg-muted/20 border border-border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:border-indigo-500/30 transition"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                                #{idx + 1}
                                            </span>
                                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold">
                                                {item.kategoriMahall === 'laha_mahall' ? 'Laha Mahall' : 'La Mahalla Laha'}
                                            </span>
                                            {item.customText && (
                                                <span className="font-arabic text-sm font-bold text-foreground" dir="rtl">
                                                    «{item.customText}»
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-arabic text-base font-bold text-foreground leading-relaxed" dir="rtl">
                                            {res.arabText}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {res.indoText}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleRemoveJumlah(item.id)}
                                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition cursor-pointer self-end sm:self-center shrink-0"
                                        title="Hapus I'rab Klausul ini"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* FORM EDITOR TAMBAH JUMLAH BARU */}
            {isAdding && (
                <div className="p-4 bg-muted/20 border-2 border-indigo-500/30 rounded-2xl space-y-4 animate-in fade-in">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Penyusun Klausul Baru:</span>
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsAdding(false)}
                            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                            Batal
                        </button>
                    </div>

                    {/* Jika ada token kalimat: Selector rentang kata */}
                    {tokens.length > 0 && (
                        <div className="p-3 bg-card border border-border rounded-xl space-y-2">
                            <label className="text-[11px] font-bold text-muted-foreground block">
                                Rentang Token Kalimat yang Termasuk Klausul Ini:
                            </label>
                            <div className="flex flex-wrap gap-1.5 items-center" dir="rtl">
                                {tokens.map((tok, tIdx) => {
                                    const inRange = tIdx >= draftJumlah.startTokenIdx && tIdx <= draftJumlah.endTokenIdx;
                                    return (
                                        <button
                                            key={tIdx}
                                            type="button"
                                            onClick={() => {
                                                // Jika klik di luar rentang, perlebar atau mulai baru
                                                if (tIdx < draftJumlah.startTokenIdx) {
                                                    handleSetTokenRange(tIdx, draftJumlah.endTokenIdx);
                                                } else if (tIdx > draftJumlah.endTokenIdx) {
                                                    handleSetTokenRange(draftJumlah.startTokenIdx, tIdx);
                                                } else {
                                                    handleSetTokenRange(tIdx, tIdx);
                                                }
                                            }}
                                            className={`px-2.5 py-1 rounded-xl text-xs font-arabic font-bold border transition cursor-pointer ${
                                                inRange
                                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                                    : 'bg-muted border-border text-foreground hover:bg-muted/80'
                                            }`}
                                        >
                                            {tok.text}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Input Teks Kalimat / Klausul */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground block">
                            Teks Klausul / Jumlah (Arab):
                        </label>
                        <input
                            type="text"
                            dir="rtl"
                            value={draftJumlah.customText || ''}
                            onChange={(e) => setDraftJumlah(prev => ({ ...prev, customText: e.target.value }))}
                            placeholder="Contoh: يَكْتُبُ الدَّرْسَ atau إِنِّي عَبْدُ اللَّهِ..."
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground text-right focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Struktur Kalimat (Fi'liyyah vs Ismiyyah) */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-muted-foreground block">
                                1. Pola Struktur Kalimat:
                            </label>
                            <select
                                value={draftJumlah.tipeStruktur}
                                onChange={(e) => setDraftJumlah(prev => ({ ...prev, tipeStruktur: e.target.value }))}
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            >
                                {JENIS_STRUKTUR_JUMLAH.map(js => (
                                    <option key={js.id} value={js.id}>
                                        {js.labelId} ({js.labelAr})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Kategori Mahall (Punya vs Tidak Punya) */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-muted-foreground block">
                                2. Status Keberadaan Mahall:
                            </label>
                            <select
                                value={draftJumlah.kategoriMahall}
                                onChange={(e) => {
                                    const nextKat = e.target.value;
                                    setDraftJumlah(prev => ({
                                        ...prev,
                                        kategoriMahall: nextKat,
                                        kedudukanId: nextKat === 'laha_mahall' ? 'khabar_mubtada' : 'ibtidaiyyah'
                                    }));
                                }}
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            >
                                {KATEGORI_MAHALL_JUMLAH.map(km => (
                                    <option key={km.id} value={km.id}>
                                        {km.labelId}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Kedudukan Spesifik */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground block">
                            3. Kedudukan Nahwu Klausul / Jumlah:
                        </label>
                        <select
                            value={draftJumlah.kedudukanId}
                            onChange={(e) => setDraftJumlah(prev => ({ ...prev, kedudukanId: e.target.value }))}
                            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        >
                            {draftJumlah.kategoriMahall === 'laha_mahall' ? (
                                JUMLAH_LAHA_MAHALL.map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.labelId} ({k.namaAr})
                                    </option>
                                ))
                            ) : (
                                JUMLAH_LA_MAHALLA_LAHA.map(k => (
                                    <option key={k.id} value={k.id}>
                                        {k.labelId} ({k.namaAr})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    {/* Input Target untuk Na'at atau Hubungan */}
                    {draftJumlah.kedudukanId.startsWith('naat') && (
                        <div className="space-y-1 animate-in fade-in">
                            <label className="text-[11px] font-bold text-muted-foreground block">
                                Kata Man'ut (Yang Disifati oleh Klausul Ini):
                            </label>
                            <input
                                type="text"
                                dir="rtl"
                                value={draftJumlah.targetText || ''}
                                onChange={(e) => setDraftJumlah(prev => ({ ...prev, targetText: e.target.value }))}
                                placeholder="Contoh: رَجُلًا..."
                                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs font-arabic font-bold text-foreground text-right focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                        </div>
                    )}

                    {/* Pratinjau Instan Shighat Arab */}
                    <div className="p-3 bg-card border border-emerald-500/30 rounded-xl space-y-1.5" dir="rtl">
                        <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 block text-right font-sans">
                            Pratinjau Shighat I'rab Klausul:
                        </span>
                        <p className="font-arabic text-lg font-bold text-foreground text-right leading-relaxed">
                            {draftEvaluation.arabText}
                        </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                        <button
                            type="button"
                            onClick={() => setIsAdding(false)}
                            className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveDraft}
                            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                            <Check className="w-3.5 h-3.5" />
                            <span>Simpan Klausul Ini</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default JumlahComposerSection;
