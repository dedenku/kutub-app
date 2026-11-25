import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Loader2, AlertCircle, BookCheck, Info } from 'lucide-react';
import { lookupWord, extractArabicWords, isFunctionWord } from '../../services/localDictionaryService';
import { getMemorizedLexicon } from '../../services/lexiconMemoryService';

const DICTIONARY_META = [
  {
    code: 'wasith',
    name: 'المعجم الوسيط',
    titleId: "Al-Mu'jam Al-Wasith",
    description: "Kamus otoritatif susunan Majma' al-Lughah al-'Arabiyyah (Kairo). Kaya akan kosakata klasik hingga modern dengan definisi padat dan sistematis."
  },
  {
    code: 'muhith',
    name: 'القاموس المحيط',
    titleId: 'Al-Qamus Al-Muhith',
    description: 'Karya monumental Imam Al-Fairuzabadi (w. 817 H). Terkenal sangat komprehensif dengan tasrif lengkap, akar kata, bentuk jamak, dan contoh kalimat.'
  },
  {
    code: 'shihah',
    name: 'مختار الصحاح',
    titleId: 'Mukhtar al-Sihah',
    description: 'Kamus klasik karya Imam Muhammad bin Abi Bakr al-Razi (w. 666 H) yang meringkas kitab Ash-Shihah. Sangat populer di pesantren untuk memahami kosakata kitab kuning.'
  }
];

/**
 * Parse explicitLexicon menjadi array lema bersih.
 * Mendukung format Array (["سلم", "أمر"]) maupun string dipisah koma ("سلم، أمر").
 */
function parseExplicitLexicon(lexicon) {
  if (!lexicon) return [];
  if (Array.isArray(lexicon)) {
    return lexicon.map(item => String(item || '').trim()).filter(Boolean);
  }
  if (typeof lexicon === 'string') {
    return lexicon.split(/[,،]+/).map(item => item.trim()).filter(Boolean);
  }
  return [];
}

/**
 * Format teks penjelasan kamus agar sub-makna (-:, -, dsb.) terpisah rapi
 */
const formatDictionaryMeanings = (rawMeanings = '') => {
  if (!rawMeanings) return null;

  let cleanText = rawMeanings.replace(/<br\s*\/?>/gi, '\n');
  const parts = cleanText.split(/(?=(?:^|\s)-[:\s])/g).map(p => p.trim()).filter(Boolean);

  if (parts.length <= 1) {
    return <p className="leading-loose text-foreground/90 font-arabic text-base sm:text-lg" dir="rtl">{cleanText}</p>;
  }

  return (
    <div className="space-y-2.5 font-arabic text-base sm:text-lg" dir="rtl">
      {parts.map((part, idx) => {
        const isBullet = part.startsWith('-') || part.startsWith('•');
        const text = isBullet ? part.replace(/^[-•]\s*:?\s*/, '') : part;
        return (
          <div key={idx} className="flex items-start gap-2 text-foreground/90 leading-loose">
            <span className="text-primary font-bold text-sm select-none shrink-0 mt-1">
              {idx === 0 ? '•' : '–'}
            </span>
            <p className="flex-1">{text}</p>
          </div>
        );
      })}
    </div>
  );
};

const DictionaryContent = ({ arabicWord, explicitLexicon }) => {
  const memorized = useMemo(() => (explicitLexicon ? null : getMemorizedLexicon(arabicWord)), [explicitLexicon, arabicWord]);
  const effectiveExplicit = explicitLexicon || memorized;
  const explicitLemmas = useMemo(() => parseExplicitLexicon(effectiveExplicit), [effectiveExplicit]);
  const hasExplicit = explicitLemmas.length > 0;

  // Hanya ekstrak subwords otomatis jika TIDAK ada versi tashih editor (explicitLexicon)
  const subwords = useMemo(() => (hasExplicit ? [] : extractArabicWords(arabicWord)), [hasExplicit, arabicWord]);

  const defaultSelectedWord = useMemo(() => {
    if (hasExplicit) return explicitLemmas[0];
    if (!subwords.length) return arabicWord || '';
    const mainWord = subwords.find(w => !isFunctionWord(w));
    return mainWord || subwords[0] || arabicWord || '';
  }, [hasExplicit, explicitLemmas, subwords, arabicWord]);

  const [activeWord, setActiveWord] = useState(defaultSelectedWord);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [activeTabCode, setActiveTabCode] = useState('wasith');
  const [showDictInfo, setShowDictInfo] = useState(false);

  useEffect(() => {
    setActiveWord(defaultSelectedWord);
  }, [defaultSelectedWord]);

  useEffect(() => {
    let isMounted = true;
    const wordToLookup = activeWord || defaultSelectedWord;

    if (!wordToLookup) {
      setLoading(false);
      setResult(null);
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      lookupWord(wordToLookup)
        .then(res => {
          if (isMounted) {
            setResult(res);
            const entries = res?.entries || [];
            const firstAvailable = DICTIONARY_META.find(meta => entries.some(e => e.d === meta.code));
            setActiveTabCode(firstAvailable ? firstAvailable.code : 'wasith');
            setLoading(false);
          }
        })
        .catch(err => {
          console.error('[Kamus] Error lookup:', err);
          if (isMounted) {
            setResult(null);
            setLoading(false);
          }
        });
    }, 180);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [activeWord, defaultSelectedWord]);

  const entries = result?.entries || [];

  // Kelompokkan hasil berdasarkan 3 kode kamus tetap
  const groupedByDict = useMemo(() => {
    const groups = { wasith: [], muhith: [], shihah: [] };
    for (const entry of entries) {
      if (groups[entry.d]) {
        groups[entry.d].push(entry);
      }
    }
    return groups;
  }, [entries]);

  const activeDictMeta = DICTIONARY_META.find(m => m.code === activeTabCode) || DICTIONARY_META[0];
  const activeDictEntries = groupedByDict[activeTabCode] || [];

  // Daftar pill pilihan:
  // - Jika mode tashih editor: tampilkan hanya jika explicitLemmas > 1
  // - Jika mode otomatis: tampilkan hanya jika subwords > 1
  const choiceList = hasExplicit ? explicitLemmas : subwords;
  const showChoiceSelector = choiceList.length > 1;

  return (
    <div className="space-y-4 font-sans animate-in fade-in duration-200">
      {/* Selector Lema / Multi-Kata */}
      {showChoiceSelector && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-muted/40 border border-border/50">
          <span className="text-xs text-muted-foreground font-medium pl-1 whitespace-nowrap">
            Pilih lafaz:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none" dir="rtl">
            {choiceList.map((w, idx) => {
              const isSelected = activeWord === w;
              const isFunc = !hasExplicit && isFunctionWord(w);
              return (
                <button
                  key={`${w}-${idx}`}
                  onClick={() => setActiveWord(w)}
                  className={`px-3 py-1 rounded-xl font-arabic text-base sm:text-lg font-bold transition-all shrink-0 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs ring-2 ring-primary/20'
                      : isFunc
                        ? 'bg-muted/40 text-muted-foreground/70 hover:bg-muted hover:text-foreground border border-border/30'
                        : 'bg-card text-foreground hover:bg-muted border border-border/50'
                  }`}
                  dir="rtl"
                  title={isFunc ? 'Kata fungsi (harf / dhomir / isyarah)' : undefined}
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground animate-in fade-in">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <span className="text-sm font-medium font-sans">
            Mencari makna "<span className="font-arabic font-bold text-primary">{activeWord || defaultSelectedWord}</span>" di kamus...
          </span>
        </div>
      ) : !result || (!entries.length && !result.suggestions?.length) ? (
        <div className="py-8 px-4 rounded-2xl bg-muted/40 border border-border/60 text-center space-y-2 font-sans">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-2">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h4 className="font-semibold text-foreground text-sm">Tidak ditemukan entri kamus</h4>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Lema untuk kata "<span className="font-arabic font-bold text-primary">{activeWord || defaultSelectedWord}</span>" tidak ditemukan secara langsung di ketiga kamus.
          </p>
        </div>
      ) : (
        <>
          {/* Header Info Lema */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/5 p-3.5 rounded-2xl border border-primary/20">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-primary/15 text-primary">
                <BookCheck className="w-4 h-4" />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">Lema Pencarian:</span>
                <span className="font-arabic text-lg font-bold text-primary" dir="rtl">
                  {result.matchedWord || activeWord}
                </span>
                {!hasExplicit && result.isStemmed && (
                  <span
                    className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium"
                    title={result.trail?.length ? `Aturan: ${result.trail.join(' → ')}` : undefined}
                  >
                    Deteksi Otomatis{result.trail?.length ? ` (${result.trail.join(' + ')})` : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="text-xs text-muted-foreground bg-background/80 px-2.5 py-1 rounded-xl border border-border/50">
              Total {entries.length} entri
            </div>
          </div>

          {/* Kemungkinan Lema Alternatif (hanya pada mode otomatis) */}
          {!hasExplicit && result.alternatives?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-1">
              <span className="text-[11px] text-muted-foreground font-medium mr-1">
                Kemungkinan lain:
              </span>
              {result.alternatives.map((alt, idx) => (
                <button
                  key={`${alt.form}-${idx}`}
                  type="button"
                  onClick={() => setActiveWord(alt.form)}
                  className="text-xs px-2.5 py-1 rounded-xl bg-muted/60 hover:bg-primary/10 hover:text-primary border border-border/50 transition-colors font-arabic font-bold flex items-center gap-1.5 cursor-pointer"
                  dir="rtl"
                  title={alt.trail?.length ? `Aturan: ${alt.trail.join(' + ')}` : undefined}
                >
                  <span>{alt.entries?.[0]?.w || alt.form}</span>
                  <span className="text-[10px] font-sans font-normal text-muted-foreground">({alt.entries?.length})</span>
                </button>
              ))}
            </div>
          )}

          {/* 3 TAB KITAB KAMUS TETAP + Ikon Info */}
          <div className="space-y-2">
            <div className="flex items-stretch gap-1.5">
              <div className="flex-1 grid grid-cols-3 gap-1.5 bg-muted/50 p-1 rounded-2xl border border-border/50">
                {DICTIONARY_META.map((meta) => {
                  const count = groupedByDict[meta.code]?.length || 0;
                  const isActive = activeTabCode === meta.code;
                  return (
                    <button
                      key={meta.code}
                      onClick={() => setActiveTabCode(meta.code)}
                      className={`py-2 px-2 rounded-xl text-center transition-all flex flex-col items-center justify-center gap-0.5 ${
                        isActive
                          ? 'bg-card text-primary shadow-xs ring-1 ring-border font-bold'
                          : count > 0
                            ? 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                            : 'text-muted-foreground/45 hover:text-muted-foreground/70'
                      }`}
                    >
                      <span className="font-arabic text-sm sm:text-base leading-tight">{meta.name}</span>
                      <span className={`text-[10px] px-1.5 rounded-full ${
                        isActive
                          ? 'bg-primary/15 text-primary font-semibold'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {count} hasil
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Ikon Info Kecil untuk Deskripsi Kitab */}
              <button
                type="button"
                onClick={() => setShowDictInfo(prev => !prev)}
                className={`px-3 rounded-2xl border flex items-center justify-center transition-colors shrink-0 ${
                  showDictInfo
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-muted/40 text-muted-foreground hover:text-primary hover:bg-primary/10 border-border/50'
                }`}
                title={`Info tentang ${activeDictMeta.titleId}`}
              >
                <Info className="w-4 h-4" />
              </button>
            </div>

            {/* Popover / Panel Deskripsi Kitab saat ikon Info diklik */}
            {showDictInfo && (
              <div className="px-3.5 py-2.5 rounded-xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground leading-relaxed flex items-start gap-2 animate-in fade-in duration-150">
                <BookOpen className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground">{activeDictMeta.titleId}:</span>{' '}
                  {activeDictMeta.description}
                </div>
              </div>
            )}
          </div>

          {/* Daftar Entri di Kamus Aktif (disusun vertikal jika lebih dari 1 hasil) */}
          {activeDictEntries.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl bg-muted/20 border border-dashed border-border/60 text-center text-xs text-muted-foreground">
              Tidak ada entri yang cocok untuk lema ini di <span className="font-semibold text-foreground">{activeDictMeta.titleId}</span>. Silakan cek tab kitab kamus lainnya.
            </div>
          ) : (
            <div className="space-y-3">
              {activeDictEntries.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-2xl bg-card border border-border/60 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                    <div className="flex items-center gap-2">
                      {activeDictEntries.length > 1 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                          #{idx + 1}
                        </span>
                      )}
                      {item.r && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          Akar: <span className="font-arabic font-bold text-foreground" dir="rtl">[{item.r}]</span>
                        </span>
                      )}
                    </div>
                    <span className="font-arabic text-base font-bold text-primary" dir="rtl">
                      {item.w}
                    </span>
                  </div>

                  <div className="pt-0.5">
                    {formatDictionaryMeanings(item.m)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Catatan Disclaimer jika hasil belum ditashih editor (tidak memakai explicitLexicon) */}
          {!hasExplicit && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-400/90 leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>
                Hasil pencarian ini dideteksi otomatis oleh sistem karena belum ditashih secara khusus oleh editor. Pada frasa atau bentuk kata tertentu, lema dasar yang ditampilkan mungkin belum sepenuhnya akurat.
              </span>
            </div>
          )}

          {/* Alternatif / Saran (jika exact match kosong dan ada saran lema terdekat) */}
          {result.suggestions?.length > 0 && (
            <div className="pt-2">
              <span className="text-xs text-muted-foreground font-medium block mb-2">
                Lema kata terkait:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {result.suggestions.map((sug, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveWord(sug.word)}
                    className="text-xs px-2.5 py-1 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors font-arabic text-base"
                    dir="rtl"
                  >
                    {sug.displayWord || sug.word}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DictionaryContent;
