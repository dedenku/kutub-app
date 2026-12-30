import React from 'react';
import { ShieldCheck, Palette, Bookmark, RotateCcw, HelpCircle } from 'lucide-react';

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
  const quizConfig = config?.quizConfig || {
    enableManualQuiz: true,
    enableErabQuiz: true,
    enableArcadeQuiz: true,
    enableHints: true,
    erabLevels: { basic: true, intermediate: true, advanced: true, jumlah: true },
    erabSubModes: {
      basic: { mixed: true, jenis: true, status: true, tanda: true },
      intermediate: { mixed: true, kedudukan: true, logat: true, segment: true },
      advanced: { mixed: true, relation: true, builder: true, multi_wajh: true, error_spotting: true },
      jumlah: { mixed: true, jumlah_mahall: true, jumlah_kedudukan: true, jumlah_struktur: true },
    },
    erabLanguagePolicy: {
      basic: 'choice',
      intermediate: 'choice',
      advanced: 'ar_only',
      jumlah: 'choice',
    },
  };

  const handleUpdateQuizConfig = (field, value) => {
    onChange({
      ...config,
      quizConfig: {
        ...quizConfig,
        [field]: value,
      },
    });
  };

  const handleUpdateQuizLevel = (levelKey, value) => {
    onChange({
      ...config,
      quizConfig: {
        ...quizConfig,
        erabLevels: {
          ...(quizConfig.erabLevels || {}),
          [levelKey]: value,
        },
      },
    });
  };

  const handleUpdateQuizLanguagePolicy = (levelKey, policy) => {
    onChange({
      ...config,
      quizConfig: {
        ...quizConfig,
        erabLanguagePolicy: {
          ...(quizConfig.erabLanguagePolicy || {}),
          [levelKey]: policy,
        },
      },
    });
  };

  const handleUpdateQuizSubMode = (levelKey, subModeKey, value) => {
    onChange({
      ...config,
      quizConfig: {
        ...quizConfig,
        erabSubModes: {
          ...(quizConfig.erabSubModes || {}),
          [levelKey]: {
            ...(quizConfig.erabSubModes?.[levelKey] || {}),
            [subModeKey]: value,
          },
        },
      },
    });
  };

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

        {/* Pengaturan Global Kuis & Latihan I'rab */}
        <div className="pt-3 border-t border-border/80 space-y-3">
          <div>
            <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
              <HelpCircle size={14} className="text-primary" />
              <span>Pengaturan Global Fitur Kuis</span>
            </h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Aktifkan atau nonaktifkan jenis kuis dan level latihan i'rab secara global untuk seluruh kitab.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
              <div>
                <span className="text-xs font-bold text-foreground block">Kuis Ujian Bab (Manual)</span>
                <span className="text-[10px] text-muted-foreground">Soal pemahaman bab buatan penyusun</span>
              </div>
              <input
                type="checkbox"
                checked={quizConfig.enableManualQuiz !== false}
                onChange={(e) => handleUpdateQuizConfig('enableManualQuiz', e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
              <div>
                <span className="text-xs font-bold text-foreground block">Latihan I'rab Otomatis</span>
                <span className="text-[10px] text-muted-foreground">Kuis otomatis dari data Wizard I'rab</span>
              </div>
              <input
                type="checkbox"
                checked={quizConfig.enableErabQuiz !== false}
                onChange={(e) => handleUpdateQuizConfig('enableErabQuiz', e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
              <div>
                <span className="text-xs font-bold text-foreground block">Game Arcade 3D (Gerbang I'rab)</span>
                <span className="text-[10px] text-muted-foreground">Aktifkan mode Arcade 3D di /arcade dan setup kuis kitab</span>
              </div>
              <input
                type="checkbox"
                checked={quizConfig.enableArcadeQuiz !== false}
                onChange={(e) => handleUpdateQuizConfig('enableArcadeQuiz', e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background cursor-pointer">
              <div>
                <span className="text-xs font-bold text-foreground block">Fitur Petunjuk Bertahap (Hint)</span>
                <span className="text-[10px] text-muted-foreground">Tampilkan tombol petunjuk kontekstual saat mengerjakan Latihan I'rab</span>
              </div>
              <input
                type="checkbox"
                checked={quizConfig.enableHints !== false}
                onChange={(e) => handleUpdateQuizConfig('enableHints', e.target.checked)}
                className="w-4 h-4 accent-primary rounded cursor-pointer"
              />
            </label>
          </div>

          {quizConfig.enableErabQuiz !== false && (
            <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/20 space-y-3">
              <span className="text-[11px] font-bold text-foreground block">Level & Sub-Kuis Latihan I'rab yang Diaktifkan:</span>
              <div className="space-y-2.5">
                {[
                  {
                    id: 'basic',
                    label: "Dasar (Mubtadi')",
                    subModes: [
                      { id: 'mixed', label: 'Campuran' },
                      { id: 'jenis', label: 'Jenis Kata' },
                      { id: 'status', label: 'Status / Bina' },
                      { id: 'tanda', label: 'Tanda & Alasan' },
                    ],
                  },
                  {
                    id: 'intermediate',
                    label: 'Menengah (Mutawassith)',
                    subModes: [
                      { id: 'mixed', label: 'Campuran' },
                      { id: 'kedudukan', label: 'Kedudukan (Tarkib)' },
                      { id: 'logat', label: 'Logat ↔ I\'rab' },
                      { id: 'segment', label: 'Bedah Segmen' },
                    ],
                  },
                  {
                    id: 'advanced',
                    label: 'Lanjut (Mutaqaddim)',
                    subModes: [
                      { id: 'mixed', label: 'Campuran' },
                      { id: 'relation', label: 'Relasi Sintaksis' },
                      { id: 'builder', label: 'Susun I\'rab (Builder)' },
                      { id: 'multi_wajh', label: 'Multi-Wajh' },
                      { id: 'error_spotting', label: 'Temukan Kesalahan' },
                    ],
                  },
                  {
                    id: 'jumlah',
                    label: "I'rab Jumlah (Mahall)",
                    subModes: [
                      { id: 'mixed', label: 'Campuran' },
                      { id: 'jumlah_mahall', label: 'Status Mahall' },
                      { id: 'jumlah_kedudukan', label: 'Kedudukan Jumlah' },
                      { id: 'jumlah_struktur', label: 'Struktur Jumlah' },
                    ],
                  },
                ].map((lvl) => {
                  const isLevelOn = quizConfig.erabLevels?.[lvl.id] !== false;
                  const langPolicy = quizConfig.erabLanguagePolicy?.[lvl.id] || (lvl.id === 'advanced' ? 'ar_only' : 'choice');
                  return (
                    <div key={lvl.id} className="p-3 rounded-2xl border border-border bg-background space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isLevelOn}
                            onChange={(e) => handleUpdateQuizLevel(lvl.id, e.target.checked)}
                            className="w-4 h-4 accent-primary rounded cursor-pointer"
                          />
                          <span className="text-xs font-bold text-foreground">{lvl.label}</span>
                        </label>
                        {isLevelOn && (
                          <select
                            value={langPolicy}
                            onChange={(e) => handleUpdateQuizLanguagePolicy(lvl.id, e.target.value)}
                            aria-label={`Bahasa soal dan jawaban untuk ${lvl.label}`}
                            className="px-2.5 py-1 rounded-lg border border-border bg-muted/30 text-[11px] font-semibold text-foreground cursor-pointer"
                          >
                            <option value="choice">Bahasa: Pilihan User (ID / AR)</option>
                            <option value="id_only">Bahasa: Indonesia Saja</option>
                            <option value="ar_only">Bahasa: Arab Penuh Saja</option>
                          </select>
                        )}
                      </div>

                      {isLevelOn && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/60">
                          {lvl.subModes.map((sub) => (
                            <label
                              key={sub.id}
                              className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors"
                            >
                              <span className="text-[11px] font-medium text-foreground truncate">{sub.label}</span>
                              <input
                                type="checkbox"
                                checked={quizConfig.erabSubModes?.[lvl.id]?.[sub.id] !== false}
                                onChange={(e) => handleUpdateQuizSubMode(lvl.id, sub.id, e.target.checked)}
                                className="w-3.5 h-3.5 accent-primary rounded cursor-pointer shrink-0"
                              />
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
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
