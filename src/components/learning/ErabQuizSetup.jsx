import React, { useState, useMemo, useEffect } from 'react';
import { Sparkles, BookOpenCheck, Play, X, Minus, Plus, AlertCircle } from 'lucide-react';

const BASIC_SUB_MODES = [
  { id: 'mixed', label: 'Campuran', desc: 'Acak jenis, status & tanda' },
  { id: 'jenis', label: 'Jenis Kata', desc: 'Isim, Fi\'il, atau Huruf' },
  { id: 'status', label: 'Status / Bina', desc: 'Rafa\', Nashab, Jar, Jazm' },
  { id: 'tanda', label: 'Tanda & Alasan', desc: 'Alamat i\'rab & \'illat' },
];

const INTERMEDIATE_SUB_MODES = [
  { id: 'mixed', label: 'Campuran', desc: 'Acak tarkib, logat & segmen' },
  { id: 'kedudukan', label: 'Kedudukan (Tarkib)', desc: 'Fa\'il, Maf\'ul, Mubtada\', dll.' },
  { id: 'logat', label: 'Logat ↔ I\'rab', desc: 'Simbol logat pesantren 2 arah' },
  { id: 'segment', label: 'Bedah Segmen', desc: 'Pecah kata majemuk / jar-majrur' },
];

const ADVANCED_SUB_MODES = [
  { id: 'mixed', label: 'Campuran', desc: 'Acak relasi, builder, kesalahan & wujuh' },
  { id: 'relation', label: 'Relasi Sintaksis', desc: 'Mustatir, ta\'alluq, tabi\' & mudhaf' },
  { id: 'builder', label: 'Susun I\'rab (Builder)', desc: 'Susun analisis 2–4 langkah bertahap' },
  { id: 'multi_wajh', label: 'Multi-Wajh', desc: 'Pilih semua kemungkinan i\'rab' },
  { id: 'error_spotting', label: 'Temukan Kesalahan', desc: 'Identifikasi pernyataan i\'rab yang keliru' },
];

const JUMLAH_SUB_MODES = [
  { id: 'mixed', label: 'Campuran', desc: 'Acak mahall, kedudukan & struktur' },
  { id: 'jumlah_mahall', label: 'Status Mahall', desc: 'Laha mahall vs la mahalla laha' },
  { id: 'jumlah_kedudukan', label: 'Kedudukan Jumlah', desc: 'Khabar, hal, na\'at, shilah, dll.' },
  { id: 'jumlah_struktur', label: 'Struktur Jumlah', desc: 'Fi\'liyyah, Ismiyyah, Syibh Jumlah' },
];

const ErabQuizSetup = ({
  lessonData = null,
  estimateAvailableQuestions = null,
  hasManualQuiz,
  manualCount,
  erabWordCount,
  capabilities = { kedudukanCount: 0, logatCount: 0, segmentedCount: 0 },
  advancedCapabilities = { relationCount: 0, builderCount: 0, multiWujuhCount: 0 },
  jumlahCount = 0,
  globalQuizConfig = { enableManualQuiz: true, enableErabQuiz: true, erabLevels: { basic: true, intermediate: true, advanced: true, jumlah: true } },
  setupError = '',
  weakCount = 0,
  onStartWeakQuiz = null,
  onStartManualQuiz,
  onStartErabQuiz,
  onClose,
}) => {
  const allowManual = hasManualQuiz && globalQuizConfig?.enableManualQuiz !== false;
  const erabLevels = globalQuizConfig?.erabLevels || { basic: true, intermediate: true, advanced: true };
  const erabSubModes = useMemo(() => globalQuizConfig?.erabSubModes || {}, [globalQuizConfig]);
  const hasEnabledSubFor = (lvl) => {
    const cfg = erabSubModes[lvl];
    return !cfg || Object.values(cfg).some((v) => v !== false);
  };
  const allowBasic = erabLevels.basic !== false && hasEnabledSubFor('basic');
  const allowIntermediate = erabLevels.intermediate !== false && hasEnabledSubFor('intermediate');
  const allowAdvanced = erabLevels.advanced !== false && hasEnabledSubFor('advanced');
  const allowJumlah = erabLevels.jumlah !== false && hasEnabledSubFor('jumlah');

  const initialLevel = allowBasic ? 'basic' : allowIntermediate ? 'intermediate' : allowAdvanced ? 'advanced' : 'jumlah';

  const getFirstEnabledSubMode = (lvl) => {
    const list = lvl === 'jumlah'
      ? JUMLAH_SUB_MODES
      : lvl === 'advanced'
        ? ADVANCED_SUB_MODES
        : lvl === 'intermediate'
          ? INTERMEDIATE_SUB_MODES
          : BASIC_SUB_MODES;
    const cfg = erabSubModes[lvl] || {};
    const found = list.find((m) => cfg[m.id] !== false);
    return found ? found.id : 'mixed';
  };

  const [selectedTab, setSelectedTab] = useState('erab');
  const [level, setLevel] = useState(initialLevel);
  const [subMode, setSubMode] = useState(() => getFirstEnabledSubMode(initialLevel));
  const [useGundul, setUseGundul] = useState(true);
  const [preferredLanguage, setPreferredLanguage] = useState('id');

  const currentLangPolicy = globalQuizConfig?.erabLanguagePolicy?.[level]
    || (level === 'advanced' ? 'ar_only' : 'choice');
  const effectiveLanguage = currentLangPolicy === 'ar_only'
    ? 'ar'
    : currentLangPolicy === 'id_only'
      ? 'id'
      : preferredLanguage;

  const availableCount = useMemo(() => {
    if (typeof estimateAvailableQuestions === 'function' && lessonData) {
      return estimateAvailableQuestions(lessonData, {
        level,
        subMode,
        useGundul,
        allowedSubModes: erabSubModes?.[level] || null,
      });
    }
    return erabWordCount;
  }, [estimateAvailableQuestions, lessonData, level, subMode, useGundul, erabSubModes, erabWordCount]);

  const minQuestions = Math.min(5, Math.max(1, availableCount || erabWordCount));
  const maxQuestions = Math.max(minQuestions, availableCount || erabWordCount);

  const [limit, setLimit] = useState(() => Math.min(10, maxQuestions));
  const [limitInput, setLimitInput] = useState(() => String(Math.min(10, maxQuestions)));
  const [isRandomOrder, setIsRandomOrder] = useState(false);

  useEffect(() => {
    const levelAllowed =
      (level === 'basic' && allowBasic) ||
      (level === 'intermediate' && allowIntermediate) ||
      (level === 'advanced' && allowAdvanced);
    if (!levelAllowed) {
      const fallback = allowBasic ? 'basic' : allowIntermediate ? 'intermediate' : 'advanced';
      setLevel(fallback);
      setSubMode(getFirstEnabledSubMode(fallback));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowBasic, allowIntermediate, allowAdvanced]);

  useEffect(() => {
    if (limit !== Infinity) {
      const clamped = Math.min(maxQuestions, Math.max(minQuestions, Number(limit) || minQuestions));
      setLimit(clamped);
      setLimitInput(String(clamped));
    }
  }, [minQuestions, maxQuestions, limit]);

  const activeSubModes = level === 'jumlah'
    ? JUMLAH_SUB_MODES
    : level === 'advanced'
      ? ADVANCED_SUB_MODES
      : level === 'intermediate'
        ? INTERMEDIATE_SUB_MODES
        : BASIC_SUB_MODES;
  const hasIntermediateData = allowIntermediate && (capabilities.kedudukanCount >= 2 || capabilities.logatCount >= 2 || capabilities.segmentedCount >= 2);
  const hasAdvancedData = allowAdvanced && (advancedCapabilities.builderCount >= 1 || advancedCapabilities.relationCount >= 1 || advancedCapabilities.multiWujuhCount >= 1);
  const hasJumlahData = allowJumlah && jumlahCount >= 1;

  const isSubModeGloballyDisabled = (modeId, lvl = level) => erabSubModes?.[lvl]?.[modeId] === false;

  const isSubModeDisabled = (modeId) => {
    if (isSubModeGloballyDisabled(modeId)) return true;
    if (level === 'intermediate') {
      if (modeId === 'kedudukan') return capabilities.kedudukanCount < 2;
      if (modeId === 'logat') return capabilities.logatCount < 2;
      if (modeId === 'segment') return capabilities.segmentedCount < 2;
    }
    if (level === 'advanced') {
      if (modeId === 'relation') return advancedCapabilities.relationCount < 1;
      if (modeId === 'builder') return advancedCapabilities.builderCount < 1;
      if (modeId === 'multi_wajh') return advancedCapabilities.multiWujuhCount < 1;
    }
    return false;
  };

  const isAll = limit === Infinity;
  const numericLimit = isAll ? maxQuestions : Math.min(maxQuestions, Math.max(minQuestions, Number(limit) || minQuestions));

  const handleDecrement = () => {
    const base = isAll ? maxQuestions : numericLimit;
    const next = Math.max(minQuestions, base - 1);
    setLimit(next);
    setLimitInput(String(next));
  };

  const handleIncrement = () => {
    const base = isAll ? maxQuestions : numericLimit;
    const next = Math.min(maxQuestions, base + 1);
    setLimit(next);
    setLimitInput(String(next));
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    setLimitInput(raw);
    if (raw === '') return;
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      setLimit(Math.min(maxQuestions, Math.max(1, parsed)));
    }
  };

  const handleInputBlur = () => {
    if (!isAll) {
      const parsed = parseInt(limitInput, 10);
      const clamped = Math.min(maxQuestions, Math.max(minQuestions, Number.isNaN(parsed) ? minQuestions : parsed));
      setLimit(clamped);
      setLimitInput(String(clamped));
    }
  };

  return (
    <div className="p-5 md:p-7 bg-card text-card-foreground rounded-2xl shadow-xl max-w-2xl mx-auto border border-border space-y-5 animate-in fade-in">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-lg md:text-xl font-extrabold text-foreground">Pilih Mode Kuis Bab</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Latih pemahaman naskah maupun kaidah nahwu langsung dari kitab ini.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kuis"
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Pilihan Jenis Kuis jika bab memiliki Kuis Manual */}
      {allowManual && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedTab('manual')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${selectedTab === 'manual'
                ? 'bg-primary/10 border-primary ring-1 ring-primary'
                : 'bg-background border-border hover:bg-muted/40'
              }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <BookOpenCheck className="w-4 h-4 text-primary" />
              <span>Kuis Ujian Bab</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {manualCount} soal evaluasi pemahaman bab dari penyusun kitab.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedTab('erab')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${selectedTab === 'erab'
                ? 'bg-primary/10 border-primary ring-1 ring-primary'
                : 'bg-background border-border hover:bg-muted/40'
              }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Latihan I'rab Otomatis</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Soal otomatis dari {erabWordCount} kata berdata i'rab pada bab ini.
            </p>
          </button>
        </div>
      )}

      {selectedTab === 'manual' && allowManual ? (
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Bahasa Soal & Jawaban</label>
            {currentLangPolicy === 'choice' ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreferredLanguage('id')}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${preferredLanguage === 'id'
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Bahasa Indonesia
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredLanguage('ar')}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${preferredLanguage === 'ar'
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  <span className="font-arabic text-sm">العربية الكاملة</span> (Arab Penuh)
                </button>
              </div>
            ) : (
              <div className="px-3 py-2 rounded-xl border border-border/80 bg-muted/30 text-xs font-semibold text-muted-foreground flex items-center justify-between">
                <span>
                  {currentLangPolicy === 'ar_only'
                    ? 'Arab Penuh (العربية الكاملة)'
                    : 'Bahasa Indonesia'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-background border border-border">
                  Ditentukan admin
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Urutan Soal</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setIsRandomOrder(true)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${isRandomOrder
                    ? 'bg-primary/10 border-primary text-primary font-bold'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                  }`}
              >
                Acak (Random)
              </button>
              <button
                type="button"
                onClick={() => setIsRandomOrder(false)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${!isRandomOrder
                    ? 'bg-primary/10 border-primary text-primary font-bold'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                  }`}
              >
                Berurutan
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartManualQuiz(isRandomOrder)}
            className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Mulai Kuis Ujian Bab ({manualCount} Soal)</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {!allowManual && (
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-2.5 text-xs text-foreground">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>
                <strong>Latihan I'rab Otomatis:</strong> Soal otomatis dari {erabWordCount} kata berdata i'rab pada bab ini.
              </span>
            </div>
          )}

          {/* Pemilih Level Latihan */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Level Latihan</label>
            <div className={`grid grid-cols-1 ${jumlahCount >= 1 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'} gap-2`}>
              <button
                type="button"
                disabled={!allowBasic}
                onClick={() => {
                  setLevel('basic');
                  setSubMode(getFirstEnabledSubMode('basic'));
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${!allowBasic
                    ? 'opacity-50 cursor-not-allowed bg-muted/30 border-border'
                    : level === 'basic'
                      ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary cursor-pointer'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                  }`}
              >
                <div className="text-xs font-bold text-foreground">Dasar (Mubtadi')</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {allowBasic ? 'Jenis, status & tanda' : 'Dinonaktifkan admin'}
                </div>
              </button>
              <button
                type="button"
                disabled={!hasIntermediateData}
                onClick={() => {
                  setLevel('intermediate');
                  setSubMode(getFirstEnabledSubMode('intermediate'));
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${!hasIntermediateData
                    ? 'opacity-50 cursor-not-allowed bg-muted/30 border-border'
                    : level === 'intermediate'
                      ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary cursor-pointer'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                  }`}
              >
                <div className="text-xs font-bold text-foreground">Menengah (Mutawassith)</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {hasIntermediateData ? 'Tarkib, logat & segmen' : 'Data belum cukup'}
                </div>
              </button>
              <button
                type="button"
                disabled={!hasAdvancedData}
                onClick={() => {
                  setLevel('advanced');
                  setSubMode(getFirstEnabledSubMode('advanced'));
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${!hasAdvancedData
                    ? 'opacity-50 cursor-not-allowed bg-muted/30 border-border'
                    : level === 'advanced'
                      ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary cursor-pointer'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                  }`}
              >
                <div className="text-xs font-bold text-foreground">Lanjut (Mutaqaddim)</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {hasAdvancedData ? 'Relasi, builder & wujuh' : 'Data belum cukup'}
                </div>
              </button>
              {jumlahCount >= 1 && (
                <button
                  type="button"
                  disabled={!hasJumlahData}
                  onClick={() => {
                    setLevel('jumlah');
                    setSubMode(getFirstEnabledSubMode('jumlah'));
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${!hasJumlahData
                      ? 'opacity-50 cursor-not-allowed bg-muted/30 border-border'
                      : level === 'jumlah'
                        ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary cursor-pointer'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                    }`}
                >
                  <div className="text-xs font-bold text-foreground">I'rab Jumlah</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {hasJumlahData ? `${jumlahCount} klausul bermahall` : 'Dinonaktifkan admin'}
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Fokus Latihan */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground block">Fokus Latihan</label>
            <div className="grid grid-cols-2 gap-2">
              {activeSubModes.map((m) => {
                const globallyDisabled = isSubModeGloballyDisabled(m.id);
                const disabled = isSubModeDisabled(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSubMode(m.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${disabled
                        ? 'opacity-45 cursor-not-allowed bg-muted/30 border-border'
                        : subMode === m.id
                          ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary cursor-pointer'
                          : 'bg-background border-border text-muted-foreground hover:bg-muted/40 cursor-pointer'
                      }`}
                  >
                    <div className="text-xs font-bold text-foreground">{m.label}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {globallyDisabled ? 'Dinonaktifkan admin' : disabled ? 'Data bab belum mencukupi' : m.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tampilan Teks & Jumlah Soal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Tampilan Teks Arab</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setUseGundul(false)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${!useGundul
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Berharakat
                </button>
                <button
                  type="button"
                  onClick={() => setUseGundul(true)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${useGundul
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Gundul
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">
                Jumlah Soal <span className="text-[10px] font-normal text-muted-foreground">(min {minQuestions}, maks {maxQuestions})</span>
              </label>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center flex-1 rounded-xl border border-border bg-background overflow-hidden">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    disabled={!isAll && numericLimit <= minQuestions}
                    aria-label="Kurangi jumlah soal"
                    className="p-2 text-foreground hover:bg-muted disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min={minQuestions}
                    max={maxQuestions}
                    value={isAll ? maxQuestions : limitInput}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    disabled={isAll}
                    aria-label="Jumlah soal"
                    className="w-full text-center text-xs font-bold bg-transparent text-foreground focus:outline-none disabled:opacity-50 py-1.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    onClick={handleIncrement}
                    disabled={!isAll && numericLimit >= maxQuestions}
                    aria-label="Tambah jumlah soal"
                    className="p-2 text-foreground hover:bg-muted disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setLimit(isAll ? Math.min(10, maxQuestions) : Infinity)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer shrink-0 ${isAll
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Semua
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Bahasa Soal & Jawaban</label>
              {currentLangPolicy === 'choice' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('id')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${preferredLanguage === 'id'
                        ? 'bg-primary/10 border-primary text-primary font-bold'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                      }`}
                  >
                    Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ar')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${preferredLanguage === 'ar'
                        ? 'bg-primary/10 border-primary text-primary font-bold'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                      }`}
                  >
                    <span className="font-arabic text-sm">العربية</span> (Arab)
                  </button>
                </div>
              ) : (
                <div className="px-3 py-2 rounded-xl border border-border/80 bg-muted/30 text-xs font-semibold text-muted-foreground flex items-center justify-between gap-2">
                  <span className="truncate">
                    {currentLangPolicy === 'ar_only' ? 'Arab Penuh (العربية)' : 'Indonesia'}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-background border border-border shrink-0">
                    Admin
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground block">Urutan Soal</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsRandomOrder(true)}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${isRandomOrder
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Acak
                </button>
                <button
                  type="button"
                  onClick={() => setIsRandomOrder(false)}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${!isRandomOrder
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                >
                  Berurutan
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={availableCount === 0}
            onClick={() => onStartErabQuiz({
              level,
              subMode,
              useGundul,
              language: effectiveLanguage,
              limit: isAll ? Infinity : numericLimit,
              isRandomOrder,
              allowedSubModes: erabSubModes?.[level] || null,
            })}
            className="sticky bottom-2 z-10 sm:static w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-lg sm:shadow-none cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>
              Mulai Latihan I'rab {level === 'jumlah' ? 'Jumlah' : level === 'advanced' ? 'Lanjut' : level === 'intermediate' ? 'Menengah' : 'Dasar'} ({availableCount} tersedia)
            </span>
          </button>

          {weakCount > 0 && onStartWeakQuiz && (
            <button
              type="button"
              onClick={() => onStartWeakQuiz({ level, useGundul, language: effectiveLanguage, limit: Math.min(10, maxQuestions) })}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Latihan Titik Lemah ({weakCount} kata perlu diperkuat)</span>
            </button>
          )}

          {setupError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{setupError}</span>
            </div>
          )}
        </div>
      )}

      {/* {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs border border-border transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Materi</span>
        </button>
      )} */}
    </div>
  );
};

export default ErabQuizSetup;
