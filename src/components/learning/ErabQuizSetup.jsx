import React, { useState } from 'react';
import { Sparkles, BookOpenCheck, Play, X, Minus, Plus } from 'lucide-react';

const SUB_MODES = [
  { id: 'mixed', label: 'Campuran', desc: 'Acak jenis, status & tanda' },
  { id: 'jenis', label: 'Jenis Kata', desc: 'Isim, Fi\'il, atau Huruf' },
  { id: 'status', label: 'Status / Bina', desc: 'Rafa\', Nashab, Jar, Jazm' },
  { id: 'tanda', label: 'Tanda & Alasan', desc: 'Alamat i\'rab & \'illat' },
];

const ErabQuizSetup = ({
  hasManualQuiz,
  manualCount,
  erabWordCount,
  onStartManualQuiz,
  onStartErabQuiz,
  onClose,
}) => {
  const minQuestions = Math.min(5, Math.max(1, erabWordCount));
  const maxQuestions = Math.max(minQuestions, erabWordCount);

  const [selectedTab, setSelectedTab] = useState('erab');
  const [subMode, setSubMode] = useState('mixed');
  const [useGundul, setUseGundul] = useState(true);
  const [limit, setLimit] = useState(() => Math.min(10, maxQuestions));
  const [isRandomOrder, setIsRandomOrder] = useState(false);

  const isAll = limit === Infinity;
  const numericLimit = isAll ? maxQuestions : Math.min(maxQuestions, Math.max(minQuestions, Number(limit) || minQuestions));

  const handleDecrement = () => {
    const base = isAll ? maxQuestions : numericLimit;
    setLimit(Math.max(minQuestions, base - 1));
  };

  const handleIncrement = () => {
    const base = isAll ? maxQuestions : numericLimit;
    setLimit(Math.min(maxQuestions, base + 1));
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setLimit(minQuestions);
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      setLimit(Math.min(maxQuestions, Math.max(1, parsed)));
    }
  };

  const handleInputBlur = () => {
    if (!isAll) {
      setLimit(Math.min(maxQuestions, Math.max(minQuestions, Number(limit) || minQuestions)));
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
      {hasManualQuiz && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedTab('manual')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              selectedTab === 'manual'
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
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              selectedTab === 'erab'
                ? 'bg-primary/10 border-primary ring-1 ring-primary'
                : 'bg-background border-border hover:bg-muted/40'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Latihan I'rab Dasar</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Soal otomatis dari {erabWordCount} kata berdata i'rab pada bab ini.
            </p>
          </button>
        </div>
      )}

      {selectedTab === 'manual' && hasManualQuiz ? (
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Urutan Soal</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setIsRandomOrder(true)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  isRandomOrder
                    ? 'bg-primary/10 border-primary text-primary font-bold'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                Acak (Random)
              </button>
              <button
                type="button"
                onClick={() => setIsRandomOrder(false)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  !isRandomOrder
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
          {!hasManualQuiz && (
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-2.5 text-xs text-foreground">
              <Sparkles className="w-4 h-4 text-primary shrink-0" />
              <span>
                <strong>Latihan I'rab Dasar:</strong> Soal otomatis dari {erabWordCount} kata berdata i'rab pada bab ini.
              </span>
            </div>
          )}

          {/* Fokus Latihan */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground block">Fokus Latihan</label>
            <div className="grid grid-cols-2 gap-2">
              {SUB_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSubMode(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    subMode === m.id
                      ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  <div className="text-xs font-bold text-foreground">{m.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{m.desc}</div>
                </button>
              ))}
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
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    !useGundul
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  Berharakat
                </button>
                <button
                  type="button"
                  onClick={() => setUseGundul(true)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    useGundul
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
                    value={isAll ? maxQuestions : limit}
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
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer shrink-0 ${
                    isAll
                      ? 'bg-primary/10 border-primary text-primary font-bold'
                      : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  Semua
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Urutan Soal</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setIsRandomOrder(true)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  isRandomOrder
                    ? 'bg-primary/10 border-primary text-primary font-bold'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                Acak (Random)
              </button>
              <button
                type="button"
                onClick={() => setIsRandomOrder(false)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  !isRandomOrder
                    ? 'bg-primary/10 border-primary text-primary font-bold'
                    : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                Berurutan (Sesuai Naskah)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartErabQuiz({ subMode, useGundul, limit: isAll ? Infinity : numericLimit, isRandomOrder })}
            className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Mulai Latihan I'rab Dasar</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default ErabQuizSetup;
