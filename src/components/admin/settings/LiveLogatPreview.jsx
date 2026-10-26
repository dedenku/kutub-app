import React, { useState, useEffect, useMemo, useContext } from 'react';
import { 
  BookOpen, 
  Layers, 
  ZoomIn, 
  ZoomOut, 
  Loader2, 
  Sparkles, 
  ChevronDown, 
  Eye, 
  RotateCcw,
  Check,
  Maximize2
} from 'lucide-react';
import { fetchBooksFromSupabase, fetchChaptersFromSupabase } from '../../../utils/supabaseBookService';
import LessonContent from '../../learning/LessonContent';
import { AppContext } from '../../../contexts/AppContext';
import AdminLivePreviewModal from './AdminLivePreviewModal';

// Sampel instan 4 kata (cepat & ringan tanpa perlu koneksi lambat)
const QUICK_SAMPLE_LESSON = {
  id: 'quick-sample',
  title: 'Contoh Kalimat Kitab (Standar)',
  titleArabic: 'نَمُوذَجُ النَّصِّ التَّطْبِيقِيِّ',
  isFree: true,
  textData: [
    [
      {
        gundul: 'الحمد',
        berharakat: 'الْحَمْدُ',
        simbol_logat: [{ symbol: 'م', position: 'top-right' }],
        pegon: '[utawi] sekabehane puji {م:top-right}',
        pegon_jv: '[utawi] sekabehane puji {م:top-right}',
        pegon_su: '[ari] sakur puji {م:top-right}',
        pegon_id: '[adapun] segala puji {م:top-right}',
        terjemahan: '[adapun] segala puji'
      },
      {
        gundul: 'لله',
        berharakat: 'لِلّٰهِ',
        simbol_logat: [{ symbol: 'ج', position: 'bottom-left' }],
        pegon: '[iku tetep] kagungane Gusti Allah {ج:bottom-left}',
        pegon_jv: '[iku tetep] kagungane Gusti Allah {ج:bottom-left}',
        pegon_su: '[eta tetep] kagungan Allah {ج:bottom-left}',
        pegon_id: '[adalah tetap] kepunyaan Allah {ج:bottom-left}',
        terjemahan: '[adalah tetap milik] Allah'
      },
      {
        gundul: 'رب',
        berharakat: 'رَبِّ',
        simbol_logat: [{ symbol: 'ن', position: 'sup' }],
        pegon: 'kang [ngopeni] {ن:sup}',
        pegon_jv: 'kang [ngopeni] {ن:sup}',
        pegon_su: 'anu [ngurus] {ن:sup}',
        pegon_id: 'tuhan yang [memelihara] {ن:sup}',
        terjemahan: 'tuhan yang [memelihara] {ن:sup}'
      },
      {
        gundul: 'العالمين',
        berharakat: 'الْعَالَمِينَ',
        simbol_logat: [{ symbol: 'م', position: 'bottom' }],
        pegon: 'sekabehane alam {م:bottom}',
        pegon_jv: 'sekabehane alam {م:bottom}',
        pegon_su: 'sadaya alam {م:bottom}',
        pegon_id: 'sekalian alam {م:bottom}',
        terjemahan: 'semesta alam'
      }
    ]
  ]
};

export const LiveLogatPreview = ({ config, onConfigChange }) => {
  // Ambil context global aplikasi
  const globalContext = useContext(AppContext);

  // State Modal Fullscreen dengan Sidebar Toolbar Kanan
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState(false);

  // State Pilihan Kitab & Bab
  const [books, setBooks] = useState([]);
  const [selectedBookSlug, setSelectedBookSlug] = useState(() => {
    return localStorage.getItem('kutub_admin_preview_book') || 'quick_sample';
  });
  const [chapters, setChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState(() => {
    return localStorage.getItem('kutub_admin_preview_chapter') || 'quick_sample';
  });

  const [loadingBooks, setLoadingBooks] = useState(false);
  const [loadingChapters, setLoadingChapters] = useState(false);

  // State Toolbar Pratinjau (sakelar baca santri)
  const [showHarakat, setShowHarakat] = useState(true);
  const [showLogat, setShowLogat] = useState(true);
  const [showPegon, setShowPegon] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [activeLang, setActiveLang] = useState('pegon_jv'); // 'pegon_jv', 'pegon_su', 'pegon_id', 'indonesia'
  const [zoom, setZoom] = useState(1);

  // 1. Muat daftar kitab dari Supabase
  useEffect(() => {
    let isMounted = true;
    const loadBooks = async () => {
      setLoadingBooks(true);
      try {
        const data = await fetchBooksFromSupabase();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setBooks(data);
        }
      } catch (err) {
        console.warn('Gagal memuat daftar kitab untuk preview:', err);
      } finally {
        if (isMounted) setLoadingBooks(false);
      }
    };
    loadBooks();
    return () => { isMounted = false; };
  }, []);

  // 2. Muat daftar bab saat kitab dipilih
  useEffect(() => {
    if (!selectedBookSlug || selectedBookSlug === 'quick_sample') {
      setChapters([]);
      return;
    }

    let isMounted = true;
    const loadChapters = async () => {
      setLoadingChapters(true);
      try {
        const data = await fetchChaptersFromSupabase(selectedBookSlug);
        if (isMounted) {
          // Filter hanya bab yang memiliki data teks (bukan artikel kosong)
          const validChapters = (data || []).filter(c => Array.isArray(c.textData) && c.textData.length > 0);
          setChapters(validChapters);

          // Jika bab terpilih sebelumnya tidak ada di kitab ini, pilih bab pertama
          if (validChapters.length > 0) {
            const exists = validChapters.some(c => c.id === selectedChapterId);
            if (!exists) {
              const firstId = validChapters[0].id;
              setSelectedChapterId(firstId);
              localStorage.setItem('kutub_admin_preview_chapter', firstId);
            }
          }
        }
      } catch (err) {
        console.warn(`Gagal memuat bab untuk kitab ${selectedBookSlug}:`, err);
      } finally {
        if (isMounted) setLoadingChapters(false);
      }
    };

    loadChapters();
    return () => { isMounted = false; };
  }, [selectedBookSlug]);

  // Simpan preferensi pilihan ke localStorage
  const handleSelectBook = (slug) => {
    setSelectedBookSlug(slug);
    localStorage.setItem('kutub_admin_preview_book', slug);
    if (slug === 'quick_sample') {
      setSelectedChapterId('quick_sample');
      localStorage.setItem('kutub_admin_preview_chapter', 'quick_sample');
    }
  };

  const handleSelectChapter = (id) => {
    setSelectedChapterId(id);
    localStorage.setItem('kutub_admin_preview_chapter', id);
  };

  // Tentukan bab aktif yang akan di-render
  const currentChapter = useMemo(() => {
    if (selectedBookSlug === 'quick_sample' || selectedChapterId === 'quick_sample') {
      return QUICK_SAMPLE_LESSON;
    }
    const found = chapters.find(c => c.id === selectedChapterId);
    return found || chapters[0] || QUICK_SAMPLE_LESSON;
  }, [selectedBookSlug, selectedChapterId, chapters]);

  const currentBookInfo = useMemo(() => {
    if (selectedBookSlug === 'quick_sample') {
      return { title: 'Teks Contoh Cepat', slug: 'quick-sample' };
    }
    const b = books.find(item => item.slug === selectedBookSlug);
    return b || { title: selectedBookSlug, slug: selectedBookSlug };
  }, [selectedBookSlug, books]);

  // Ekstrak setelan tipografi dari slider yang sedang diubah admin
  const textSettings = config?.defaultTextSettings || {};
  const syairSettings = config?.syair || {};

  // Context value terisolasi (scoped) khusus untuk preview agar LessonContent & Word langsung bereaksi
  const previewContextValue = useMemo(() => {
    const mergedSettings = {
      ...(globalContext?.settings || {}),
      ...(config?.defaultFeatures || {}),
      ...(config?.defaultTextSettings || {}),
      syair: syairSettings,
      // Sakelar Toolbar Preview
      isHarakatMode: showHarakat,
      showAllHarakat: showHarakat,
      isNgaLogatMode: showLogat,
      showAllNgaLogat: showLogat,
      isPegonMode: showPegon,
      showAllPegon: showPegon,
      isTranslationMode: showTranslation,
      showAllTranslations: showTranslation,
      translationLang: activeLang
    };

    return {
      ...(globalContext || {}),
      settings: mergedSettings
    };
  }, [globalContext, config, syairSettings, showHarakat, showLogat, showPegon, showTranslation, activeLang]);

  // Injeksi variabel CSS lokal ke kanvas preview
  const canvasCssVars = {
    '--arabic-font-size': `${textSettings.arabicSize || 1.35}rem`,
    '--arabic-line-height': textSettings.lineHeight || 2.5,
    '--word-spacing': `${textSettings.wordSpacing || 0.25}rem`,
    '--arabic-font-family': textSettings.arabicFontFamily || '"Noto Naskh Arabic", serif',
    '--ngalogat-font-size': `${(textSettings.arabicSize || 1.35) * (textSettings.simbolLogatSizeScale !== undefined ? textSettings.simbolLogatSizeScale : 0.6)}rem`,
    '--pegon-font-size': `${textSettings.pegonSize || 0.9}rem`,
    '--tooltip-font-size': `${textSettings.tooltipSize || 0.6}rem`,
    '--translation-line-height': textSettings.translationLineHeight || 1.3,
    '--translation-margin-top': textSettings.translationMarginTop || '0.75rem',
    '--translation-margin-bottom': textSettings.translationMarginBottom || '1rem',
    '--toast-padding-top': config?.layout?.pt_toast || '0.5rem',
    '--toast-margin-bottom': config?.layout?.mb_toast || '1.25rem',
  };

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-xs flex flex-col gap-4">
      {/* 1. Header Toolbar & Pemilih Kitab / Bab */}
      <div className="space-y-3 border-b border-border/80 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-primary/10 text-primary">
              <Eye size={18} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <span>Pratinjau Naskah Asli Kitab</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold">
                  100% Identik
                </span>
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Diambil langsung dari perpustakaan naskah santri.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tombol Fullscreen Preview */}
            <button
              type="button"
              onClick={() => setIsFullscreenModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 transition cursor-pointer"
              title="Buka Pratinjau Layar Penuh (Fullscreen) dengan Toolbar Lengkap"
            >
              <Maximize2 size={13} />
              <span className="hidden sm:inline">Layar Penuh</span>
            </button>

            {/* Zoom controls */}
            <div className="flex items-center gap-1 bg-muted/40 rounded-xl px-2 py-1">
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.75, +(z - 0.1).toFixed(2)))}
                className="p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                title="Perkecil Kanvas"
              >
                <ZoomOut size={13} />
              </button>
              <span className="text-[11px] font-mono font-bold w-10 text-center text-foreground">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(1.4, +(z + 0.1).toFixed(2)))}
                className="p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                title="Perbesar Kanvas"
              >
                <ZoomIn size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* Pemilih Kitab & Bab (Dropdowns) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {/* Pilih Kitab */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              <BookOpen size={11} className="text-primary" />
              <span>Sumber Kitab:</span>
            </label>
            <div className="relative">
              <select
                value={selectedBookSlug}
                onChange={(e) => handleSelectBook(e.target.value)}
                disabled={loadingBooks}
                className="w-full pl-3 pr-8 py-2 bg-background border border-border rounded-xl text-xs font-bold text-foreground focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer"
              >
                <option value="quick_sample">⚡ Contoh Teks Cepat (4 Kata Standar)</option>
                <optgroup label="Kitab Perpustakaan">
                  {books.map(b => (
                    <option key={b.slug} value={b.slug}>
                      📖 {b.title} {b.titleArabic ? `(${b.titleArabic})` : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                {loadingBooks ? <Loader2 size={13} className="animate-spin" /> : <ChevronDown size={14} />}
              </div>
            </div>
          </div>

          {/* Pilih Bab */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
              <Layers size={11} className="text-primary" />
              <span>Pilih Bab / Pasal:</span>
            </label>
            <div className="relative">
              {selectedBookSlug === 'quick_sample' ? (
                <div className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl text-xs font-medium text-muted-foreground truncate">
                  Kalimat Contoh Standar
                </div>
              ) : (
                <>
                  <select
                    value={selectedChapterId}
                    onChange={(e) => handleSelectChapter(e.target.value)}
                    disabled={loadingChapters || chapters.length === 0}
                    className="w-full pl-3 pr-8 py-2 bg-background border border-border rounded-xl text-xs font-semibold text-foreground focus:ring-2 focus:ring-primary/20 appearance-none cursor-pointer disabled:opacity-50"
                  >
                    {chapters.length === 0 ? (
                      <option value="">{loadingChapters ? 'Memuat bab...' : 'Tidak ada bab naskah'}</option>
                    ) : (
                      chapters.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.order ? `${c.order}. ` : ''}{c.title} {c.titleArabic ? `(${c.titleArabic})` : ''}
                        </option>
                      ))
                    )}
                  </select>
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                    {loadingChapters ? <Loader2 size={13} className="animate-spin" /> : <ChevronDown size={14} />}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Sakelar Layer & Bahasa (Toolbar Pembaca Santri) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-border/60 pb-3">
        {/* Toggle Layers */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHarakat(!showHarakat)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
              showHarakat
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showHarakat ? '✓ Harakat' : '✕ Gundul'}
          </button>

          <button
            type="button"
            onClick={() => setShowLogat(!showLogat)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
              showLogat
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showLogat ? '✓ Simbol Logat' : '✕ Simbol Logat'}
          </button>

          <button
            type="button"
            onClick={() => setShowPegon(!showPegon)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
              showPegon
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showPegon ? '✓ Makna Pegon' : '✕ Makna Pegon'}
          </button>

          <button
            type="button"
            onClick={() => setShowTranslation(!showTranslation)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
              showTranslation
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {showTranslation ? '✓ Latin' : '✕ Latin'}
          </button>
        </div>

        {/* Pilihan Bahasa Pegon */}
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-2xl">
          {[
            { id: 'pegon_jv', label: 'Jawa' },
            { id: 'pegon_su', label: 'Sunda' },
            { id: 'pegon_id', label: 'Indonesia' }
          ].map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveLang(item.id)}
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-xl transition cursor-pointer ${
                activeLang === item.id
                  ? 'bg-background text-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Area Kanvas Render Naskah Kitab Asli */}
      <div className="relative overflow-x-auto rounded-2xl border border-border bg-card p-6 min-h-[320px] max-h-[560px] overflow-y-auto scrollbar-thin">
        {loadingChapters ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-xs">Memuat naskah bab dari perpustakaan...</span>
          </div>
        ) : (
          <div 
            style={{
              ...canvasCssVars,
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
              transition: 'transform 0.15s ease-out'
            }}
            className="w-full flex flex-col justify-start"
          >
            {/* Bungkus dalam AppContext.Provider lokal bermuatan konfigurasi slider aktif */}
            <AppContext.Provider value={previewContextValue}>
              <article className="w-full relative py-2">
                <LessonContent
                  lessonData={currentChapter}
                  bookData={currentBookInfo}
                  setSliderState={() => {}}
                  showFullTranslation={false}
                />
              </article>
            </AppContext.Provider>
          </div>
        )}
      </div>

      {/* 4. Ringkasan Parameter Aktif */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-mono text-muted-foreground">
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Float Y Atas</span>
          <span className="font-bold text-foreground">{textSettings.simbolLogatOffsetYTop || '1.3em'}</span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Float Y Bawah</span>
          <span className="font-bold text-foreground">{textSettings.simbolLogatOffsetYBottom || '0.55em'}</span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Micro Pegon Y</span>
          <span className="font-bold text-foreground">
            {textSettings.pegonSymbolOffsetYTop || '1.3em'} / {textSettings.pegonSymbolOffsetYBottom || '0.55em'}
          </span>
        </div>
        <div className="bg-muted/40 p-2 rounded-xl">
          <span className="block text-[10px] uppercase font-bold text-muted-foreground/80">Rotasi Pegon</span>
          <span className="font-bold text-foreground">{textSettings.pegonAngle !== undefined ? textSettings.pegonAngle : -35}°</span>
        </div>
      </div>

      {/* Modal Pratinjau Layar Penuh Lengkap dengan Toolbar Sidebar Kanan */}
      <AdminLivePreviewModal
        isOpen={isFullscreenModalOpen}
        onClose={() => setIsFullscreenModalOpen(false)}
        lessonData={currentChapter}
        bookData={currentBookInfo}
        config={config}
        onConfigChange={onConfigChange}
      />
    </div>
  );
};

export default LiveLogatPreview;
