import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import rumusLogatData from '../../data/rumus-logat-unified.json';
import RumuzWordViewer from './RumuzWordViewer';
import { exportRumuzTableToPDF } from '../../utils/rumuzPdfExporter';
import { fetchRumusLogatList, fetchRumusLogatMetadata } from '../../services/rumusLogatService';
import { useAdminRole } from '../../hooks/useAdminRole';
import {
  Palette,
  Search,
  X,
  Sparkles,
  Download,
  BookOpen,
  ChevronDown
} from 'lucide-react';

// Helper konversi angka latin ke angka arab timur (١، ٢، ٣...)
const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicDigits = (num) => {
  if (num === undefined || num === null || num === '') return '';
  return String(num).replace(/[0-9]/g, d => arabicDigits[d]);
};

// Helper pemisah tautan untuk teks keterangan nahwu
const parseLinksInText = (text) => {
  if (!text) return null;
  const cleanedText = text.replace(/href=["'\s]*([^"'>\s]+)["'\s]*/gi, 'href="$1"');
  const tokenRegex = /(<a\s+[^>]*href=["']?([^"'>\s]+)["']?[^>]*>(.*?)<\/a>|\[([^\]]+)\]\((https?:\/\/[^)]+)\)|https?:\/\/[^\s<]+)/gi;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(cleanedText)) !== null) {
    if (match.index > lastIndex) {
      parts.push(cleanedText.substring(lastIndex, match.index));
    }

    const fullMatch = match[0];
    if (fullMatch.toLowerCase().startsWith('<a')) {
      const href = match[2];
      const label = match[3] || href;
      const isSafeHref = /^https?:\/\//i.test(href || '');
      if (!isSafeHref) {
        parts.push(label);
      } else {
        parts.push(
          <a
            key={`html-${match.index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline font-semibold hover:text-primary/80 transition-colors inline-flex items-center gap-1 mx-1"
            onClick={(e) => e.stopPropagation()}
          >
            <span>{label}</span>
          </a>
        );
      }
    } else if (fullMatch.startsWith('[')) {
      const label = match[4];
      const href = match[5];
      parts.push(
        <a
          key={`md-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline font-semibold hover:text-primary/80 transition-colors inline-flex items-center gap-1 mx-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span>{label}</span>
        </a>
      );
    } else {
      const href = fullMatch;
      parts.push(
        <a
          key={`url-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline font-semibold hover:text-primary/80 transition-colors inline-flex items-center gap-1 mx-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span>{href}</span>
        </a>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < cleanedText.length) {
    parts.push(cleanedText.substring(lastIndex));
  }

  return parts;
};

// Penjelasan Nahwu langsung (Arab ; Latin)
const KamusNahwuDirect = ({ text }) => {
  if (!text || !text.trim()) return null;
  const str = text.trim();

  if (str.includes(';')) {
    const separatorIndex = str.indexOf(';');
    const arabicPart = str.substring(0, separatorIndex).trim();
    const latinPart = str.substring(separatorIndex + 1).trim();

    return (
      <div className="space-y-1.5 py-1">
        {arabicPart && (
          <div className="font-arabic text-lg md:text-xl text-right text-foreground font-bold leading-relaxed" dir="rtl">
            {parseLinksInText(arabicPart)}
          </div>
        )}
        {latinPart && (
          <div className="font-sans text-xs md:text-sm text-left text-muted-foreground leading-relaxed" dir="ltr">
            {parseLinksInText(latinPart)}
          </div>
        )}
      </div>
    );
  }

  const hasArabic = /[\u0600-\u06FF]/.test(str);

  return (
    <div
      className={hasArabic ? "font-arabic text-lg md:text-xl text-right text-foreground font-bold leading-relaxed py-1" : "font-sans text-xs md:text-sm text-left text-muted-foreground leading-relaxed py-1"}
      dir={hasArabic ? "rtl" : "ltr"}
    >
      {parseLinksInText(str)}
    </div>
  );
};

// Backwards compatibility alias
export const ArabicSentenceWithLogat = (props) => <RumuzWordViewer {...props} />;

// Helper ekstraksi nilai fleksibel (mendukung snake_case Supabase maupun camelCase JSON)
const getField = (item, ...keys) => {
  if (!item) return '';
  for (let k of keys) {
    if (item[k] !== undefined && item[k] !== null && item[k] !== '') {
      return item[k];
    }
  }
  return '';
};

const RumuzLogatTable = () => {
  const [rumuzList, setRumuzList] = useState(() => rumusLogatData?.rumuzList || []);
  const [metadata, setMetadata] = useState(() => rumusLogatData?.metadata || {});
  const [marjiGuide, setMarjiGuide] = useState(() => rumusLogatData?.marjiGuide || {});

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [expandedRowIds, setExpandedRowIds] = useState(() => new Set());
  const [selectedMarjiSymbol, setSelectedMarjiSymbol] = useState('φ');

  const { isSuperAdmin, isAdminStudio } = useAdminRole();

  // Sinkronisasi data dinamis dari Supabase / Local Cache
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const cloudList = await fetchRumusLogatList();
        if (isMounted && Array.isArray(cloudList) && cloudList.length > 0) {
          setRumuzList(cloudList);
        }

        const cloudMeta = await fetchRumusLogatMetadata();
        if (isMounted && cloudMeta) {
          setMetadata(prev => ({
            ...prev,
            title: cloudMeta.title || prev.title,
            titleLatin: cloudMeta.title_latin || prev.titleLatin,
            author: cloudMeta.author || prev.author,
            authorDetail: cloudMeta.author_detail || prev.authorDetail,
            location: cloudMeta.location || prev.location,
            email: cloudMeta.email || prev.email,
            description: cloudMeta.description || prev.description,
            showDownloadPdf: cloudMeta.show_download_pdf !== undefined
              ? cloudMeta.show_download_pdf
              : (cloudMeta.marji_guide?.showDownloadPdf ?? prev.showDownloadPdf ?? true),
            showSimbolLogat: cloudMeta.show_simbol_logat !== undefined
              ? cloudMeta.show_simbol_logat
              : (cloudMeta.marji_guide?.showSimbolLogat ?? cloudMeta.showSimbolLogat ?? prev.showSimbolLogat ?? true)
          }));

          if (cloudMeta.marji_guide && Object.keys(cloudMeta.marji_guide).length > 0) {
            setMarjiGuide(cloudMeta.marji_guide);
          }
        }
      } catch (err) {
        console.warn('Gagal memuat data rumus logat dinamis:', err);
      }
    };

    loadData();
    return () => { isMounted = false; };
  }, []);

  // Contoh rujukan Marji' & Ruju' dinamis
  const dynamicMarjiWords = useMemo(() => {
    const words = marjiGuide?.contohWords || marjiGuide?.contoh_words || rumusLogatData?.marjiGuide?.contohWords;
    if (!Array.isArray(words)) return [];
    return words.map(word => {
      if (!Array.isArray(word.simbol_logat)) return word;
      return {
        ...word,
        simbol_logat: word.simbol_logat.map(sl => {
          const isBracketed = sl.symbol?.startsWith('[') && sl.symbol?.endsWith(']');
          return {
            ...sl,
            symbol: isBracketed ? `[${selectedMarjiSymbol}]` : selectedMarjiSymbol
          };
        })
      };
    });
  }, [marjiGuide, selectedMarjiSymbol]);

  // Daftar Kategori Unik
  const categories = useMemo(() => {
    const list = ['Semua'];
    rumuzList.forEach(item => {
      const cat = item.kategori;
      if (cat && !list.includes(cat)) {
        list.push(cat);
      }
    });
    return list;
  }, [rumuzList]);

  // Filter List berdasarkan kategori dan pencarian (hanya yang tampil di tabel)
  const filteredList = useMemo(() => {
    return rumuzList.filter(item => {
      // Sembunyikan entri tertentu yang dinonaktifkan dari tabel publik
      const isVisibleInTable = item.show_in_table !== false && item.showInTable !== false;
      if (!isVisibleInTable) return false;

      const matchCategory = selectedCategory === 'Semua' || item.kategori === selectedCategory;
      if (!matchCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const symbolMatch = (item.symbol || '').toLowerCase().includes(q);
      const musyarMatch = getField(item, 'al_musyar_ilaih', 'alMusyarIlaih', 'kedudukan').toLowerCase().includes(q)
        || getField(item, 'al_musyar_ilaih_latin', 'alMusyarIlaihLatin', 'kedudukanLatin', 'name').toLowerCase().includes(q);
      const maknaSundaMatch = getField(item, 'makna_pegon_sunda', 'maknaPegonSunda', 'maknaSundaPegon', 'maknaSundaLatin').toLowerCase().includes(q);
      const maknaIndoMatch = getField(item, 'makna_pegon_indo', 'maknaPegonIndo', 'maknaIndo', 'maknaIndoLatin').toLowerCase().includes(q);
      const contohMatch = (item.contoh || '').includes(q);

      return symbolMatch || musyarMatch || maknaSundaMatch || maknaIndoMatch || contohMatch;
    });
  }, [rumuzList, selectedCategory, searchQuery]);

  // Toggle ekspansi deskripsi per baris
  const toggleRowDescription = (id) => {
    setExpandedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const itemsWithDesc = useMemo(() => {
    return filteredList.filter(item => Boolean(item.keterangan && item.keterangan.trim().length > 0));
  }, [filteredList]);

  const areAllExpanded = itemsWithDesc.length > 0 && itemsWithDesc.every(item => expandedRowIds.has(item.id));

  const toggleAllDescriptions = () => {
    if (areAllExpanded) {
      setExpandedRowIds(new Set());
    } else {
      setExpandedRowIds(new Set(itemsWithDesc.map(item => item.id)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Kitab Rujukan Sesuai Versi Cetak (Murni Bahasa Arab) */}
      <div className="p-6 md:p-8 rounded-3xl bg-primary/10 border border-primary/20 text-center shadow-xs space-y-4">
        {/* Tombol Khusus Admin / Editor Studio */}
        {(isSuperAdmin || isAdminStudio) && (
          <div className="flex justify-end">
            <Link
              to="/studio/rumus"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card hover:bg-muted text-primary border border-primary/20 text-xs font-bold transition shadow-2xs"
              title="Kelola Master Rumus Logat Nahwu & Palet Cepat"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Kelola di Studio Rumus</span>
            </Link>
          </div>
        )}

        {/* Konten Judul Arab & Penyusun Murni Tanpa Teks Latin */}
        <div className="space-y-2.5" dir="rtl">
          <h2 className="text-2xl md:text-3xl font-bold font-arabic text-primary tracking-wide leading-snug">
            {metadata.title || 'رُمُوزُ الْمَعَانِي فِي مَعْرِفَةِ الضَّوَابِطِ السُّونْدَاوِيَّةِ'}
          </h2>
          <div className="font-arabic text-sm md:text-base text-foreground/85 space-y-1 pt-1">
            <div className="font-bold">
              رتّبها: <span className="text-primary font-bold">ديدين كاعبال الأومام</span>
            </div>
            <div className="text-xs md:text-sm text-muted-foreground font-arabic">
              (طالب في معهد الحجازيّة الإسلامي)
            </div>
            <div className="text-xs text-muted-foreground font-arabic">
              كاروت – جاوى بارات
            </div>
          </div>
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari simbol (م), kedudukan (مُبْتَدَأ), makna (أَرِي/أَدَافُونْ), contoh..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-border bg-card text-foreground text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-2xs placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all select-none border cursor-pointer ${
                selectedCategory === category
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count Indicator & Toggle All Button */}
      <div className="flex justify-between items-center text-xs text-muted-foreground px-1">
        <span>
          Menampilkan <strong>{filteredList.length}</strong> dari <strong>{rumuzList.length}</strong> rumus logat
        </span>
        <button
          type="button"
          onClick={toggleAllDescriptions}
          className={`px-2.5 py-1 rounded-xl flex items-center gap-1 text-xs font-bold transition select-none cursor-pointer border ${
            areAllExpanded
              ? 'bg-primary text-primary-foreground border-primary shadow-xs'
              : 'bg-card text-primary border-border hover:bg-muted'
          }`}
          title={areAllExpanded ? "Tutup semua deskripsi" : "Buka semua deskripsi"}
        >
          <span>{areAllExpanded ? "Tutup Deskripsi" : "Buka Deskripsi"}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${areAllExpanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. 7-COLUMN PURE ARABIC TABLE VIEW (DESKTOP & TABLET >= md)               */}
      {/* ========================================================================= */}
      <div className="hidden md:block bg-card text-card-foreground rounded-3xl shadow-xs border border-border overflow-hidden">
        <table className="w-full text-right border-collapse select-text table-auto" dir="rtl">
          <thead>
            <tr className="bg-muted/50 text-foreground border-b border-border text-xs md:text-sm font-arabic font-bold">
              <th className="py-3.5 px-3 text-center w-14 font-bold">الـــرّقـم</th>
              <th className="py-3.5 px-3 text-center w-16 font-bold">الــــرّمـز</th>
              <th className="py-3.5 px-3 text-center w-28 font-bold">المكـان</th>
              <th className="py-3.5 px-4 font-bold">المشار إلــــــــيــــه</th>
              <th className="py-3.5 px-3 text-center w-28 font-bold">الإعراب</th>
              <th className="py-3.5 px-4 font-bold">المعانى</th>
              <th className="py-3.5 px-4 text-right font-bold min-w-[200px]">الامثلة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60 font-arabic text-base">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-16 text-center text-muted-foreground font-sans">
                  <p className="text-3xl mb-2">🔍</p>
                  <p className="font-bold text-sm">Rumus logat tidak ditemukan</p>
                  <p className="text-xs mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
                </td>
              </tr>
            ) : (
              filteredList.map((item, idx) => {
                const hasDesc = Boolean(item.keterangan && item.keterangan.trim().length > 0);
                const isExpanded = expandedRowIds.has(item.id);
                const maknaIndo = getField(item, 'makna_pegon_indo', 'maknaPegonIndo', 'maknaIndo');
                const maknaSunda = getField(item, 'makna_pegon_sunda', 'maknaPegonSunda', 'maknaSundaPegon');
                const alMusyar = getField(item, 'al_musyar_ilaih', 'alMusyarIlaih', 'kedudukan');
                const alMusyarLatin = getField(item, 'al_musyar_ilaih_latin', 'alMusyarIlaihLatin', 'kedudukanLatin', 'name');
                const alIrab = getField(item, 'al_irab', 'alIrab');
                const noArabic = toArabicDigits(getField(item, 'no_arabic', 'noArabic') || String(item.no || idx + 1));
                const contohWords = item.contoh_words || item.contohWords;

                return (
                  <React.Fragment key={item.id || idx}>
                    <tr className="hover:bg-muted/30 transition-colors">
                      {/* 1. الرقم */}
                      <td className="py-3 px-3 text-center font-arabic text-base font-bold text-primary align-middle">
                        {noArabic}
                      </td>

                      {/* 2. الرمز (شعار الرمز) */}
                      <td className="py-3 px-3 text-center align-middle">
                        <span className="inline-flex items-center justify-center min-w-[2.4rem] h-9 px-2 rounded-full border border-primary/40 bg-primary/10 text-primary font-arabic text-lg font-bold select-text shadow-2xs" style={{ transform: 'translateY(0.04em)' }}>
                          {item.symbol}
                        </span>
                      </td>

                      {/* 3. المكان */}
                      <td className="py-3 px-3 text-center font-arabic text-xs font-bold text-foreground align-middle">
                        <span className={`inline-block px-3 py-1 rounded-full border text-xs font-bold ${
                          item.position === 'tahtaha' || item.position === 'bottom'
                            ? 'bg-muted text-muted-foreground border-border'
                            : item.position === 'hidzaaha'
                              ? 'bg-accent text-accent-foreground border-border'
                              : 'bg-primary/10 text-primary border-primary/20'
                        }`}>
                          {item.makan_arab || item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا')}
                        </span>
                      </td>

                      {/* 4. المشار إليه (بدون ترجمة لاتينية) */}
                      <td className="py-3 px-4 align-middle">
                        {hasDesc ? (
                          <button
                            type="button"
                            onClick={() => toggleRowDescription(item.id)}
                            className="flex items-center gap-1.5 text-right group cursor-pointer text-foreground hover:text-primary font-arabic text-base font-bold transition select-none"
                            title="Klik untuk membuka penjelasan ringkas kaidah nahwu"
                          >
                            <span>{alMusyar}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                              ▾
                            </span>
                          </button>
                        ) : (
                          <div className="font-arabic text-base font-bold text-foreground">
                            {alMusyar}
                          </div>
                        )}
                      </td>

                      {/* 5. الإعراب */}
                      <td className="py-3 px-3 text-center font-arabic text-xs font-bold text-foreground align-middle">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-muted text-foreground border border-border/60">
                          {alIrab || '-'}
                        </span>
                      </td>

                      {/* 6. المعانى (Dwibahasa: Indonesia atas, Sunda bawah) */}
                      <td className="py-3 px-4 align-middle font-arabic text-sm">
                        <div className="flex flex-col gap-0.5 text-right">
                          <div className="font-bold text-foreground leading-tight">
                            {maknaIndo || '-'}
                          </div>
                          <div className="border-t border-border/60 w-full my-0.5" />
                          <div className="font-bold text-primary leading-tight">
                            {maknaSunda || '-'}
                          </div>
                        </div>
                      </td>

                      {/* 7. الامثلة (Contoh Kalimat beserta Simbol Melayang) */}
                      <td className="py-3 px-4 text-right align-middle">
                        <RumuzWordViewer
                          words={contohWords}
                          fallbackText={item.contoh}
                          defaultSymbol={item.symbol}
                          defaultPosition={item.position === 'tahtaha' || item.position === 'bottom' ? 'bottom-right' : item.position === 'hidzaaha' ? 'samping' : 'top-right'}
                          showSimbolLogat={metadata.showSimbolLogat !== false && metadata.show_simbol_logat !== false}
                        />
                      </td>
                    </tr>

                    {/* Penjelasan Langsung Format Kamus Nahwu */}
                    {isExpanded && hasDesc && (
                      <tr className="bg-muted/40 border-b border-border">
                        <td colSpan="7" className="py-3.5 px-6 md:px-10">
                          <div className="max-w-4xl px-2">
                            <KamusNahwuDirect text={item.keterangan} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ========================================================================= */}
      {/* 2. CARD VIEW FOR MOBILE (< md)                                            */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3" dir="rtl">
        {filteredList.length === 0 ? (
          <div className="py-12 bg-card text-card-foreground rounded-3xl border border-border text-center text-muted-foreground p-6 font-sans">
            <p className="text-3xl mb-2">🔍</p>
            <p className="font-bold text-sm">Rumus logat tidak ditemukan</p>
            <p className="text-xs mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
          </div>
        ) : (
          filteredList.map((item, idx) => {
            const hasDesc = Boolean(item.keterangan && item.keterangan.trim().length > 0);
            const isExpanded = expandedRowIds.has(item.id);
            const maknaIndo = getField(item, 'makna_pegon_indo', 'maknaPegonIndo', 'maknaIndo');
            const maknaSunda = getField(item, 'makna_pegon_sunda', 'maknaPegonSunda', 'maknaSundaPegon');
            const alMusyar = getField(item, 'al_musyar_ilaih', 'alMusyarIlaih', 'kedudukan');
            const alMusyarLatin = getField(item, 'al_musyar_ilaih_latin', 'alMusyarIlaihLatin', 'kedudukanLatin', 'name');
            const alIrab = getField(item, 'al_irab', 'alIrab');
            const noArabic = toArabicDigits(getField(item, 'no_arabic', 'noArabic') || String(item.no || idx + 1));
            const contohWords = item.contoh_words || item.contohWords;

            return (
              <div
                key={item.id || idx}
                className="bg-card text-card-foreground rounded-3xl p-4 shadow-xs border border-border space-y-3.5"
              >
                {/* Header: No, Musyar Ilaih & Symbol */}
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-arabic text-sm font-bold">
                      {noArabic}
                    </span>
                    <div>
                      {hasDesc ? (
                        <button
                          onClick={() => toggleRowDescription(item.id)}
                          className="font-arabic text-lg font-bold text-foreground flex items-center gap-1.5 text-right cursor-pointer hover:text-primary transition-colors"
                        >
                          <span>{alMusyar}</span>
                          <span className={`text-xs text-primary transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▾</span>
                        </button>
                      ) : (
                        <div className="font-arabic text-lg font-bold text-foreground">
                          {alMusyar}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Symbol Badge */}
                  <span className="min-w-[2.4rem] h-9 px-2 rounded-full border border-primary/40 bg-primary/10 text-primary flex items-center justify-center shadow-2xs shrink-0 select-text">
                    <span className="font-arabic text-xl font-bold" style={{ transform: 'translateY(0.04em)' }}>
                      {item.symbol}
                    </span>
                  </span>
                </div>

                {/* Penjelasan Langsung Format Kamus Nahwu */}
                {isExpanded && hasDesc && (
                  <div className="pt-2.5 border-t border-border">
                    <KamusNahwuDirect text={item.keterangan} />
                  </div>
                )}

                {/* Info Bar: Posisi, I'rab, Makna Dwibahasa */}
                <div className="grid grid-cols-3 gap-2 py-2 border-y border-border/60 text-center font-arabic text-xs">
                  <div className="bg-muted/40 p-2 rounded-xl flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block mb-0.5">المكـان</span>
                    <span className="font-bold text-primary">
                      {item.makan_arab || item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا')}
                    </span>
                  </div>
                  <div className="bg-muted/40 p-2 rounded-xl flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block mb-0.5">الإعراب</span>
                    <span className="font-bold text-foreground">
                      {alIrab || '-'}
                    </span>
                  </div>
                  <div className="bg-muted/40 p-2 rounded-xl text-right flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block text-center mb-0.5">المعانى</span>
                    <div className="font-bold text-foreground text-[11px]">
                      {maknaIndo || '-'}
                    </div>
                    <div className="border-t border-border/60 my-0.5" />
                    <div className="font-bold text-primary text-[11px]">
                      {maknaSunda || '-'}
                    </div>
                  </div>
                </div>

                {/* Contoh Kalimat */}
                <div>
                  <span className="block text-[10px] font-sans font-bold text-muted-foreground uppercase mb-1">الامثلة :</span>
                  <div className="py-1 flex justify-start text-right w-full" dir="rtl">
                    <RumuzWordViewer
                      words={contohWords}
                      fallbackText={item.contoh}
                      defaultSymbol={item.symbol}
                      defaultPosition={item.position === 'tahtaha' || item.position === 'bottom' ? 'bottom-right' : item.position === 'hidzaaha' ? 'samping' : 'top-right'}
                      showSimbolLogat={metadata.showSimbolLogat !== false && metadata.show_simbol_logat !== false}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. SECTION PANDUAN 'ALAMAT AR-RUJU' (MARJI' & RUJU')                      */}
      {/* ========================================================================= */}
      <div className="p-6 md:p-8 rounded-3xl bg-card border border-border space-y-4 shadow-xs">
        {/* Judul Bahasa Arab Murni di Tengah */}
        <div className="text-center" dir="rtl">
          <h3 className="font-arabic font-bold text-primary text-xl md:text-2xl tracking-wide select-text">
            {marjiGuide.titleArabic || marjiGuide.title_arabic || 'بَعْضُ اَمْثِلَةِ عَلَامَةِ الرُّجُوْعِ'}
          </h3>
        </div>

        {/* Tabel Mini Contoh Tanda Ruju' Sesuai Naskh Kitab (2 baris x 10 kolom) */}
        <div className="w-full max-w-2xl mx-auto overflow-x-auto pb-1 flex flex-col items-center justify-center" dir="ltr">
          <table className="w-full max-w-2xl border-collapse border border-primary/40 bg-card rounded-xl overflow-hidden shadow-xs mx-auto table-fixed">
            <tbody>
              <tr className="border-b border-primary/40">
                {['φ', 'ψ', 'λ', 'γ', 'θ', 'ω', 'δ', 'α', 'β', 'μ'].map((char, idx) => {
                  const isSelected = selectedMarjiSymbol === char;
                  return (
                    <td
                      key={`row1-${idx}`}
                      onClick={() => setSelectedMarjiSymbol(char)}
                      className={`border-r border-primary/40 last:border-r-0 p-2 text-center align-middle transition-colors w-[10%] h-11 cursor-pointer select-none ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                          : 'hover:bg-primary/10 hover:text-primary text-foreground'
                      }`}
                      title={`Klik untuk melihat contoh dengan tanda marji' '${char}'`}
                    >
                      <span className={`font-serif text-lg inline-block transition-transform ${isSelected ? 'scale-110 font-bold' : ''}`}>
                        {char}
                      </span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                {['π', 'σ', 'τ', 'η', 'ρ', 'ζ', 'ξ', 'ε', '∞', '√'].map((char, idx) => {
                  const isSelected = selectedMarjiSymbol === char;
                  return (
                    <td
                      key={`row2-${idx}`}
                      onClick={() => setSelectedMarjiSymbol(char)}
                      className={`border-r border-primary/40 last:border-r-0 p-2 text-center align-middle transition-colors w-[10%] h-11 cursor-pointer select-none ${
                        isSelected
                          ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                          : 'hover:bg-primary/10 hover:text-primary text-foreground'
                      }`}
                      title={`Klik untuk melihat contoh dengan tanda marji' '${char}'`}
                    >
                      <span className={`font-serif text-lg inline-block transition-transform ${isSelected ? 'scale-110 font-bold' : ''}`}>
                        {char}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
          <p className="text-[11px] md:text-xs text-muted-foreground mt-2.5 text-center font-sans">
            💡 <em>Klik salah satu simbol marji' di atas untuk melihat posisinya secara langsung pada contoh kalimat di bawah.</em>
          </p>
        </div>

        {/* Keterangan Kaidah Marji & Ruju Dwibahasa */}
        <div className="space-y-1.5 pt-1">
          <p className="text-sm text-foreground/90 leading-relaxed font-sans">
            {marjiGuide.description || "Panempatan (perenahna) marji' (anu dirujuk) nyaéta di luhureun lafadz, sedengkeun ruju' (anu ngarujuk) perenahna di handap. Sareng supados gampil, marji' téh dilingkeran."}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed font-sans">
            {marjiGuide.descriptionIndo || "Penempatan marji' (kata/lafazh yang dirujuk) diletakkan di atas lafazh dan dilingkari, sedangkan ruju' (kata/dhamir yang merujuk) diletakkan di bawah lafazh."}
          </p>
        </div>

        {/* Garis Pembatas Halus */}
        <div className="border-t border-border/80 my-2" />

        {/* Baris Contoh Marji & Ruju dan Penjelasan Ringkas */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center items-start gap-2 sm:gap-4 shrink-0">
            <span className="text-sm font-bold text-primary shrink-0 whitespace-nowrap">
              Contoh Marji' & Ruju':
            </span>
            <div className="inline-flex items-center whitespace-nowrap flex-nowrap overflow-x-auto py-2 px-1" dir="rtl">
              <RumuzWordViewer
                words={dynamicMarjiWords}
                fallbackText={marjiGuide.exampleArabic || "اِشْتَرَيْتُ كِتَابًا وَقَرَأْتُهُ"}
                showSimbolLogat={metadata.showSimbolLogat !== false && metadata.show_simbol_logat !== false}
                className="!flex-nowrap !w-auto"
              />
            </div>
          </div>
          <div className="text-xs text-muted-foreground bg-muted/40 dark:bg-card p-3 rounded-2xl border border-border/80 shadow-2xs max-w-xl">
            💡 {marjiGuide.exampleExplanation
              ? marjiGuide.exampleExplanation.replace(/φ/g, selectedMarjiSymbol)
              : `Lafazh كِتَابًا adalah marji' (diberi tanda yang dilingkari di atasnya), sedangkan dhamir ـهُ pada قَرَأْتُهُ adalah ruju' (merujuk ke kitab, diberi tanda di bawahnya).`.replace(/φ/g, selectedMarjiSymbol)}
          </div>
        </div>
      </div>

      {/* Tombol Aksi: Download / Cetak PDF A4 di Bagian Paling Bawah */}
      {metadata.showDownloadPdf !== false && (metadata.show_download_pdf !== false) && (
        <div className="flex flex-wrap justify-center gap-2.5 pt-2 pb-2 no-print">
          <button
            type="button"
            disabled={filteredList.length === 0}
            onClick={() => exportRumuzTableToPDF({ metadata, marjiGuide, rumuzList }, filteredList)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold bg-primary hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground shadow-md hover:shadow-lg transition-all select-none cursor-pointer"
            title="Unduh dan cetak daftar rumus logat sesuai tampilan filter saat ini (PDF A4)"
          >
            <Download className="w-4 h-4" />
            <span>Unduh / Cetak PDF ({filteredList.length} Rumus)</span>
          </button>
          {(selectedCategory !== 'Semua' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => exportRumuzTableToPDF({ metadata, marjiGuide, rumuzList }, null)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold bg-muted hover:bg-muted/80 text-foreground border border-border shadow-xs transition-all select-none cursor-pointer"
              title="Unduh seluruh tabel rumus logat tanpa filter"
            >
              <Download className="w-4 h-4" />
              <span>Cetak Semua Tabel</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default RumuzLogatTable;
