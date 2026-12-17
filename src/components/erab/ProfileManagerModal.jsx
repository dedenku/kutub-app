import React, { useState, useRef, useEffect } from 'react';
import { 
    X, 
    Plus, 
    Trash2, 
    RotateCcw, 
    Check, 
    Settings2, 
    FileText, 
    HelpCircle,
    Sparkles
} from 'lucide-react';
import { 
    getErabProfiles, 
    getActiveProfile,
    setActiveProfileId, 
    addErabProfile, 
    updateErabProfile, 
    deleteErabProfile, 
    resetProfilesToDefault 
} from '../../lib/erab/profileManager';

const ProfileManagerModal = ({ isOpen, onClose, activeProfile, onProfileChange, onProfilesChanged }) => {
    const [profiles, setProfiles] = useState(getErabProfiles);
    const [selectedProfileId, setSelectedProfileId] = useState(activeProfile?.id || 'lengkap');
    const [isCreatingNew, setIsCreatingNew] = useState(false);
    const [newProfileName, setNewProfileName] = useState('');
    const [newProfileDesc, setNewProfileDesc] = useState('');
    const [templateDrafts, setTemplateDrafts] = useState({});
    const [showHelp, setShowHelp] = useState(false);
    const debounceTimerRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            const list = getErabProfiles();
            setProfiles(list);
            if (activeProfile?.id) {
                setSelectedProfileId(activeProfile.id);
            }
        }
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        };
    }, [isOpen, activeProfile?.id]);

    const currentSelected = profiles.find(p => p.id === selectedProfileId) || profiles[0];

    useEffect(() => {
        if (currentSelected?.templates) {
            setTemplateDrafts(currentSelected.templates);
        } else {
            setTemplateDrafts({});
        }
    }, [currentSelected?.id, currentSelected?.templates]);

    if (!isOpen) return null;

    const handleSelectActive = (pId) => {
        setActiveProfileId(pId);
        const selected = profiles.find(p => p.id === pId);
        if (selected && onProfileChange) {
            onProfileChange(selected);
        }
    };

    const handleCreateNew = (e) => {
        e.preventDefault();
        if (!newProfileName.trim()) return;

        // Kloning template dari profil yang sedang dipilih sebagai dasar
        const baseTemplates = currentSelected?.templates || {};
        const created = addErabProfile({
            name: newProfileName.trim(),
            description: newProfileDesc.trim() || 'Profil gaya i\'rab kustom',
            templates: { ...baseTemplates }
        });

        const refreshed = getErabProfiles();
        setProfiles(refreshed);
        setSelectedProfileId(created.id);
        setIsCreatingNew(false);
        setNewProfileName('');
        setNewProfileDesc('');
        handleSelectActive(created.id);
        onProfilesChanged?.();
    };

    const handleDuplicateProfile = (sourceProfile) => {
        if (!sourceProfile) return;
        const baseTemplates = sourceProfile?.templates || {};
        const created = addErabProfile({
            name: `${sourceProfile.name} (Salinan)`,
            description: `Kustomisasi berbasis ${sourceProfile.name}`,
            basedOn: sourceProfile.id,
            templates: { ...baseTemplates }
        });

        const refreshed = getErabProfiles();
        setProfiles(refreshed);
        setSelectedProfileId(created.id);
        handleSelectActive(created.id);
        onProfilesChanged?.();
    };

    const commitTemplateChange = (targetProfile, templateKey, newText) => {
        if (!targetProfile || targetProfile.isSystem) return;
        const currentSaved = targetProfile.templates?.[templateKey] ?? '';
        if (currentSaved === newText) return;

        const updatedTemplates = {
            ...targetProfile.templates,
            [templateKey]: newText
        };
        updateErabProfile(targetProfile.id, { templates: updatedTemplates });
        const refreshed = getErabProfiles();
        setProfiles(refreshed);
        if (targetProfile.id === activeProfile?.id && onProfileChange) {
            onProfileChange(refreshed.find(p => p.id === targetProfile.id));
        }
    };

    const handleTemplateDraftChange = (templateKey, newText) => {
        if (!currentSelected || currentSelected.isSystem) return;
        setTemplateDrafts(prev => ({ ...prev, [templateKey]: newText }));
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        const targetProfile = currentSelected;
        debounceTimerRef.current = setTimeout(() => {
            commitTemplateChange(targetProfile, templateKey, newText);
        }, 600);
    };

    const handleTemplateBlur = (templateKey) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
        const draftVal = templateDrafts[templateKey];
        if (draftVal !== undefined) {
            commitTemplateChange(currentSelected, templateKey, draftVal);
        }
    };

    const handleDelete = (pId) => {
        if (window.confirm('Yakin ingin menghapus profil gaya ini?')) {
            const wasActive = activeProfile?.id === pId;
            deleteErabProfile(pId);
            const refreshed = getErabProfiles();
            setProfiles(refreshed);
            if (wasActive) {
                const nextActive = getActiveProfile() || refreshed[0];
                if (nextActive) {
                    setSelectedProfileId(nextActive.id);
                    onProfileChange?.(nextActive);
                }
            } else {
                const fallbackId = activeProfile?.id && refreshed.some(p => p.id === activeProfile.id)
                    ? activeProfile.id
                    : refreshed[0]?.id;
                if (fallbackId) setSelectedProfileId(fallbackId);
            }
            onProfilesChanged?.();
        }
    };

    const handleResetAll = () => {
        if (window.confirm('Pulihkan semua profil gaya i\'rab ke pengaturan standar bawaan? Perubahan kustom akan dihapus.')) {
            const restored = resetProfilesToDefault({ removeCustom: true });
            setProfiles(restored);
            setSelectedProfileId(restored[0].id);
            if (onProfileChange) onProfileChange(restored[0]);
            onProfilesChanged?.();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-card text-card-foreground border border-border rounded-3xl max-w-4xl w-full h-[90vh] max-h-[800px] shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-4 sm:p-5 border-b border-border bg-muted/20 shrink-0 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                            <Settings2 className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-foreground">Kelola Profil Gaya I'rab</h3>
                            <p className="text-xs text-muted-foreground">Sesuaikan format redaksi shighat i'rab baku (Pesantren, Madrasah, atau Kustom)</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowHelp(prev => !prev)}
                            className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                            title="Panduan Variabel Template"
                        >
                            <HelpCircle className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Panduan Variabel Template */}
                {showHelp && (
                    <div className="p-4 bg-primary/5 border-b border-primary/20 text-xs space-y-1.5 animate-in slide-in-from-top-2">
                        <div className="font-bold text-primary flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Variabel Kolom Isian Template:</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-muted-foreground font-mono">
                            <div><code>{'{kedudukan_ar}'}</code>: Fa'il / Mubtada</div>
                            <div><code>{'{status_ar}'}</code>: Marfu' / Manshub</div>
                            <div><code>{'{mashdar_ar}'}</code>: Raf'ihi / Nashbihi</div>
                            <div><code>{'{tanda_ar}'}</code>: Ad-Dhammah / Al-Alif</div>
                            <div><code>{'{tanda_bi_ar}'}</code>: Bi-adh-Dhammah</div>
                            <div><code>{'{pengganti_ar}'}</code>: Pengganti tanda</div>
                            <div><code>{'{alasan_ar}'}</code>: Li'annahu mutsanna</div>
                            <div><code>{'{bina_ar}'}</code>: Harakat bina (fath/sukun)</div>
                            <div><code>{'{sub_jenis_ar}'}</code>: Subjenis isim/huruf</div>
                        </div>
                    </div>
                )}

                {/* Content Layout: Kiri Daftar Profil, Kanan Detail & Editor Template */}
                <div className="flex-1 flex flex-col md:flex-row overflow-hidden divide-y md:divide-y-0 md:divide-x divide-border">
                    {/* Panel Kiri: Daftar Profil */}
                    <div className="w-full md:w-80 shrink-0 p-4 bg-muted/10 overflow-y-auto space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                Koleksi Profil ({profiles.length})
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsCreatingNew(true)}
                                className="px-2.5 py-1 bg-primary text-primary-foreground rounded-xl text-xs font-bold flex items-center gap-1 hover:bg-primary/90 transition cursor-pointer"
                            >
                                <Plus className="w-3 h-3" />
                                <span>Tambah Baru</span>
                            </button>
                        </div>

                        {/* List Profil */}
                        <div className="space-y-2">
                            {profiles.map((p) => {
                                const isSelected = p.id === currentSelected?.id;
                                const isActive = p.id === activeProfile?.id;

                                return (
                                    <div
                                        key={p.id}
                                        onClick={() => setSelectedProfileId(p.id)}
                                        className={`p-3 rounded-2xl border transition-all cursor-pointer relative ${
                                            isSelected 
                                                ? 'bg-card border-primary ring-2 ring-primary/20 shadow-xs' 
                                                : 'bg-card/60 border-border hover:bg-card hover:border-border/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-bold text-foreground">
                                                {p.name}
                                            </span>
                                            {isActive ? (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                                                    <Check className="w-2.5 h-2.5" />
                                                    <span>Aktif</span>
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSelectActive(p.id);
                                                    }}
                                                    className="text-[10px] px-2 py-0.5 rounded-full bg-muted hover:bg-primary hover:text-primary-foreground text-muted-foreground font-semibold transition cursor-pointer"
                                                >
                                                    Pilih
                                                </button>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                                            {p.description}
                                        </p>
                                        <div className="mt-2 flex items-center justify-between text-[10px]">
                                            <span className="text-muted-foreground font-medium">
                                                {p.isSystem ? '🔒 Bawaan Sistem' : '✏️ Profil Kustom'}
                                            </span>
                                            {!p.isSystem && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDelete(p.id);
                                                    }}
                                                    className="text-destructive hover:underline flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                    <span>Hapus</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Reset All */}
                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={handleResetAll}
                                className="w-full py-2 px-3 border border-border hover:bg-muted text-muted-foreground text-xs font-medium rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Kembalikan Default Sistem</span>
                            </button>
                        </div>
                    </div>

                    {/* Panel Kanan: Form Tambah Baru atau Editor Template Profil Terpilih */}
                    <div className="flex-1 p-5 overflow-y-auto space-y-4">
                        {isCreatingNew ? (
                            <form onSubmit={handleCreateNew} className="space-y-4 animate-in fade-in">
                                <div className="flex items-center justify-between pb-3 border-b border-border">
                                    <h4 className="text-sm font-bold text-foreground">Buat Profil Gaya I'rab Baru</h4>
                                    <button
                                        type="button"
                                        onClick={() => setIsCreatingNew(false)}
                                        className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                                    >
                                        Batal
                                    </button>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-foreground block">
                                        Nama Profil:
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={newProfileName}
                                        onChange={(e) => setNewProfileName(e.target.value)}
                                        placeholder="Contoh: Gaya Kitab Al-Ajurrumiyyah Klasik"
                                        className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-foreground block">
                                        Deskripsi / Catatan Rujukan:
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={newProfileDesc}
                                        onChange={(e) => setNewProfileDesc(e.target.value)}
                                        placeholder="Keterangan kurikulum pesantren atau acuan kitab..."
                                        className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>

                                <div className="p-3 bg-muted/40 rounded-2xl border border-border text-xs text-muted-foreground space-y-1">
                                    <p className="font-semibold text-foreground">ℹ️ Informasi Kloning Template:</p>
                                    <p>Profil baru ini akan menduplikasi pola template dari profil <strong>{currentSelected?.name}</strong> sehingga Anda bisa langsung mengedit rumus redaksinya.</p>
                                </div>

                                <div className="pt-2 flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsCreatingNew(false)}
                                        className="px-4 py-2 border border-border rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted transition cursor-pointer"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition shadow-xs cursor-pointer"
                                    >
                                        Simpan & Buat Profil
                                    </button>
                                </div>
                            </form>
                        ) : currentSelected ? (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-border">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h4 className="text-sm font-bold text-foreground">{currentSelected.name}</h4>
                                            {currentSelected.id === activeProfile?.id && (
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold">
                                                    Aktif Digunakan
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-0.5">{currentSelected.description}</p>
                                    </div>

                                    {currentSelected.id !== activeProfile?.id && (
                                        <button
                                            type="button"
                                            onClick={() => handleSelectActive(currentSelected.id)}
                                            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Jadikan Profil Aktif</span>
                                        </button>
                                    )}
                                </div>

                                {currentSelected.isSystem && (
                                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                                        <div className="space-y-0.5">
                                            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                                                <span>🔒</span>
                                                <span>Profil Bawaan Sistem (Read-Only)</span>
                                            </span>
                                            <p className="text-[11px] text-muted-foreground">
                                                Formula profil bawaan dilindungi dari pengeditan langsung. Duplikat profil ini untuk menyesuaikan rumus redaksi.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDuplicateProfile(currentSelected)}
                                            className="px-3 py-1.5 bg-primary text-primary-foreground rounded-xl text-xs font-bold hover:bg-primary/90 transition shadow-2xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Sparkles className="w-3.5 h-3.5" />
                                            <span>Duplikat untuk Diedit</span>
                                        </button>
                                    </div>
                                )}

                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                            <FileText className="w-3.5 h-3.5 text-primary" />
                                            <span>Redaksi Templat Shighat Arab:</span>
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            {currentSelected.isSystem ? 'Hanya baca (Read-only)' : 'Edit langsung teks di bawah untuk menyesuaikan redaksi'}
                                        </span>
                                    </div>

                                    {/* Editor Form Tiap Template Kasus */}
                                    {Object.entries(currentSelected.templates || {}).map(([key, val]) => {
                                        return (
                                            <div key={key} className="p-3 bg-muted/20 border border-border rounded-2xl space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-bold text-foreground capitalize">
                                                        {key.replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="text-[10px] font-mono text-muted-foreground">
                                                        key: {key}
                                                    </span>
                                                </div>
                                                <input
                                                    type="text"
                                                    dir="rtl"
                                                    value={templateDrafts[key] ?? val}
                                                    readOnly={currentSelected.isSystem}
                                                    onChange={(e) => handleTemplateDraftChange(key, e.target.value)}
                                                    onBlur={() => handleTemplateBlur(key)}
                                                    className={`w-full px-3 py-2 bg-background border border-border rounded-xl text-sm font-arabic font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 text-right leading-loose ${
                                                        currentSelected.isSystem ? 'bg-muted/40 cursor-not-allowed text-muted-foreground' : ''
                                                    }`}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileManagerModal;
