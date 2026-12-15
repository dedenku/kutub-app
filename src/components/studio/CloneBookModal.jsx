import React, { useState, useEffect } from 'react';
import { 
  X, Copy, Loader2, CheckCircle2, AlertTriangle, Layers, BookOpen, ShieldCheck 
} from 'lucide-react';
import { cloneBookInSupabase } from '../../utils/supabaseBookService';
import { supabase } from '../../lib/supabaseClient';

const CloneBookModal = ({ isOpen, onClose, sourceBook, onSuccess }) => {
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [copyChapters, setCopyChapters] = useState(true);
  const [stripDisabledFeatures, setStripDisabledFeatures] = useState(true);
  const [isDraft, setIsDraft] = useState(true);
  const [features, setFeatures] = useState({
    irab: true,
    latin_translation: true,
    pegon_id: true,
    pegon_su: true,
    pegon_jv: true,
    tasykil: true,
    quiz: true
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [chapterCount, setChapterCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (isOpen && sourceBook) {
      const initialCount = sourceBook.chapters?.length || sourceBook.totalChapters || sourceBook.chaptersCount || 0;
      setChapterCount(initialCount);

      if (supabase && sourceBook.slug) {
        (async () => {
          try {
            const { count, error } = await supabase
              .from('book_chapters')
              .select('*', { count: 'exact', head: true })
              .eq('book_slug', sourceBook.slug);
            if (!cancelled && !error && typeof count === 'number') {
              setChapterCount(count);
            }
          } catch {
            // Abaikan jika gagal mengambil jumlah bab
          }
        })();
      }

      const defaultTitle = `${sourceBook.title || 'Kitab'} (Salinan)`;
      const defaultSlug = `${sourceBook.slug || 'kitab'}-salinan`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      setNewTitle(defaultTitle);
      setNewSlug(defaultSlug);
      setCopyChapters(true);
      setStripDisabledFeatures(true);
      setIsDraft(true);
      setErrorMsg('');

      // Copy features from source book or default to all true
      const srcFeatures = sourceBook.features || sourceBook.pricing?.features || {};
      setFeatures({
        irab: srcFeatures.irab !== false,
        latin_translation: srcFeatures.latin_translation !== false,
        pegon_id: srcFeatures.pegon_id !== false,
        pegon_su: srcFeatures.pegon_su !== false,
        pegon_jv: srcFeatures.pegon_jv !== false,
        tasykil: srcFeatures.tasykil !== false,
        quiz: srcFeatures.quiz !== false
      });
    }
    return () => { cancelled = true; };
  }, [isOpen, sourceBook]);

  if (!isOpen || !sourceBook) return null;

  const handleTitleChange = (val) => {
    setNewTitle(val);
    const autoSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    setNewSlug(autoSlug);
  };

  const handleFeatureToggle = (featureKey) => {
    setFeatures(prev => ({
      ...prev,
      [featureKey]: !prev[featureKey]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setErrorMsg('Judul kitab baru tidak boleh kosong.');
      return;
    }
    if (!newSlug.trim()) {
      setErrorMsg('Slug kitab baru tidak boleh kosong.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const result = await cloneBookInSupabase(sourceBook.slug, {
        newTitle: newTitle.trim(),
        newSlug: newSlug.trim(),
        copyChapters,
        customFeatures: features,
        isDraft,
        stripDisabledFeatures
      });

      if (onSuccess) {
        onSuccess(result.book, result.duplicatedChaptersCount);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat menduplikasi kitab.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 select-none animate-in fade-in duration-200">
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-card text-card-foreground border border-border rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shadow-xs">
              <Copy size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Duplikasi Kitab (Buat Salinan)</h2>
              <p className="text-xs text-muted-foreground">
                Salin kitab sumber untuk membuat edisi baru dengan variasi fitur atau bahasa yang berbeda
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isLoading}
            className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 sleek-scrollbar">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-900 text-red-800 dark:text-red-200 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Info Kitab Sumber */}
          <div className="p-3.5 rounded-2xl bg-muted/30 border border-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                <BookOpen size={16} />
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-bold tracking-wider">Kitab Sumber</span>
                <span className="text-xs font-bold text-foreground">{sourceBook.title}</span>
                <span className="text-[10px] text-muted-foreground block font-mono">slug: {sourceBook.slug}</span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-primary/10 text-primary">
              {chapterCount} Bab
            </span>
          </div>

          {/* Form Input: Judul & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Judul Edisi / Kitab Baru <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Contoh: Safinatun Najah (Pegon Jawa)"
                className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Slug Unik Baru (URL) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                placeholder="safinatun-najah-pegon-jawa"
                className="w-full px-3 py-2 text-xs rounded-xl bg-background border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-hidden font-mono font-medium"
              />
            </div>
          </div>

          {/* Opsi Duplikasi Bab */}
          <div className="p-3.5 rounded-2xl bg-muted/20 border border-border/80">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={copyChapters}
                onChange={(e) => setCopyChapters(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
              />
              <div className="flex-1">
                <span className="text-xs font-bold text-foreground block">
                  Salin Seluruh Bab Naskah ({chapterCount} Bab)
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  Jika dicentang, seluruh isi bab, teks Arab, makna pegon, dan latihan akan diduplikasi secara otomatis ke dalam kitab baru.
                </span>
              </div>
            </label>
          </div>

          {/* Kelengkapan Fitur untuk Salinan Ini */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                Sesuaikan Fitur yang Aktif di Salinan Ini:
              </label>
              <span className="text-[10px] text-muted-foreground">Tiap Pegon Berdiri Sendiri</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* I'rab */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.irab}
                  onChange={() => handleFeatureToggle('irab')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <span className="font-medium text-foreground">I'rab & Kamus Nahwu</span>
              </label>

              {/* Latin */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.latin_translation}
                  onChange={() => handleFeatureToggle('latin_translation')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <span className="font-medium text-foreground">Terjemah Latin Indonesia</span>
              </label>

              {/* Pegon ID */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.pegon_id}
                  onChange={() => handleFeatureToggle('pegon_id')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">Pegon Indonesia</span>
                  <span className="text-[9px] px-1 rounded-sm bg-blue-500/10 text-blue-600 font-semibold">ID</span>
                </div>
              </label>

              {/* Pegon Sunda */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.pegon_su}
                  onChange={() => handleFeatureToggle('pegon_su')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">Pegon Sunda</span>
                  <span className="text-[9px] px-1 rounded-sm bg-emerald-500/10 text-emerald-600 font-semibold">SU</span>
                </div>
              </label>

              {/* Pegon Jawa */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.pegon_jv}
                  onChange={() => handleFeatureToggle('pegon_jv')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">Pegon Jawa</span>
                  <span className="text-[9px] px-1 rounded-sm bg-amber-500/10 text-amber-600 font-semibold">JV</span>
                </div>
              </label>

              {/* Tasykil */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.tasykil}
                  onChange={() => handleFeatureToggle('tasykil')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <span className="font-medium text-foreground">Mode Latihan Tasykil</span>
              </label>

              {/* Quiz */}
              <label className="flex items-center gap-2 p-2 rounded-xl border border-border/70 bg-background hover:bg-muted/30 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={features.quiz}
                  onChange={() => handleFeatureToggle('quiz')}
                  className="w-3.5 h-3.5 rounded-sm border-border text-primary"
                />
                <span className="font-medium text-foreground">Mode Kuis Bab</span>
              </label>
            </div>

            {/* Opsi Pembersihan Data Permanen */}
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stripDisabledFeatures}
                  onChange={(e) => setStripDisabledFeatures(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded-sm border-border text-primary focus:ring-primary"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-foreground">
                      Pangkas & Bersihkan Data yang Dinonaktifkan
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-extrabold uppercase">
                      100% Kebal Inspect Elemen
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                    Menghapus secara permanen teks dari field yang tidak dicentang di atas pada kitab salinan. Menghasilkan ukuran bab yang jauh lebih ringan dan data dijamin tidak bocor ke tab Network/Inspect browser.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Status Visibilitas Salinan */}
          <div className="pt-2">
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Status Awal Salinan Kitab
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsDraft(true)}
                className={`p-2.5 rounded-xl border text-left text-xs transition ${isDraft
                  ? 'bg-primary/10 border-primary text-primary font-bold'
                  : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <span className="block font-bold">🔒 Draf Pribadi</span>
                <span className="text-[10px] opacity-80 block mt-0.5">Disembunyikan dari pembaca umum sampai siap</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDraft(false)}
                className={`p-2.5 rounded-xl border text-left text-xs transition ${!isDraft
                  ? 'bg-primary/10 border-primary text-primary font-bold'
                  : 'bg-background border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <span className="block font-bold">🌐 Publik</span>
                <span className="text-[10px] opacity-80 block mt-0.5">Langsung tampil di beranda pembaca</span>
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-border flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-muted/60 hover:bg-muted text-foreground text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menduplikasi Kitab...</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Duplikasikan Kitab</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CloneBookModal;

