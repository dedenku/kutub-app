import React, { useState, useMemo } from 'react';
import rumusLogatData from '../../data/rumus-logat.json';
import RumuzWordViewer from './RumuzWordViewer';
import { exportRumuzTableToPDF } from '../../utils/rumuzPdfExporter';
import { appConfig } from '../../config/app-config';
import { copyToClipboard } from '../../utils/studioUtils';

// Helper for parsing hyperlinks in explanation texts ([text](url), <a> tags, and URLs)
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
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      );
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
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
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
          <svg className="w-3.5 h-3.5 inline opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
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

// Simple, direct Nahwu explanation following dictionary format (Arab ; Latin with hyperlink support)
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

  const hasLatin = /[a-zA-Z]/.test(str);
  const hasArabic = /[\u0600-\u06FF]/.test(str);

  if (hasLatin) {
    return (
      <div className="font-sans text-xs md:text-sm text-left text-muted-foreground leading-relaxed py-1" dir="ltr">
        {parseLinksInText(str)}
      </div>
    );
  }

  if (hasArabic) {
    return (
      <div className="font-arabic text-lg md:text-xl text-right text-foreground font-bold leading-relaxed py-1" dir="rtl">
        {parseLinksInText(str)}
      </div>
    );
  }

  return (
    <div className="font-sans text-xs md:text-sm text-left text-muted-foreground leading-relaxed py-1" dir="ltr">
      {parseLinksInText(str)}
    </div>
  );
};

// Backwards compatibility alias
export const ArabicSentenceWithLogat = (props) => <RumuzWordViewer {...props} />;

const RumuzLogatTable = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [expandedRowIds, setExpandedRowIds] = useState(() => new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [selectedMarjiSymbol, setSelectedMarjiSymbol] = useState('φ');

  const { metadata, marjiGuide, rumuzList } = rumusLogatData;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  // Helper to extract formula snippet with exact position (e.g. ف:top-right)
  const getRumuzSnippet = (item) => {
    if (!item) return '';
    const sym = item.symbol || '';

    // 1. Check if contohWords defines a specific position for this symbol
    let foundPos = null;
    if (Array.isArray(item.contohWords)) {
      for (const w of item.contohWords) {
        if (Array.isArray(w.simbol_logat)) {
          const matchingLogat = w.simbol_logat.find(s => s.symbol === sym || s.symbol === `[${sym}]`);
          if (matchingLogat?.position) {
            foundPos = matchingLogat.position;
            break;
          }
        }
        if (w.simbol === sym && w.position) {
          foundPos = w.position;
          break;
        }
      }
    }

    // 2. If not found in contohWords, map from item.position
    if (!foundPos) {
      if (item.position === 'tahtaha') {
        foundPos = 'bottom-right';
      } else if (item.position === 'hidzaaha') {
        foundPos = 'bottom-left';
      } else {
        foundPos = 'top-right';
      }
    }

    return `${sym}:${foundPos}`;
  };

  const handleCopySnippet = async (item) => {
    const snippet = getRumuzSnippet(item);
    const ok = await copyToClipboard(snippet);
    if (ok) {
      setCopiedId(item.id);
      showToast(`Format '${snippet}' disalin ke clipboard!`);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  // Dynamically update words in the Marji' & Ruju' example sentence
  const dynamicMarjiWords = useMemo(() => {
    if (!marjiGuide || !Array.isArray(marjiGuide.contohWords)) return [];
    return marjiGuide.contohWords.map(word => {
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

  // Extract unique categories
  const categories = useMemo(() => {
    const list = ['Semua'];
    rumuzList.forEach(item => {
      if (item.kategori && !list.includes(item.kategori)) {
        list.push(item.kategori);
      }
    });
    return list;
  }, [rumuzList]);

  // Filter items based on search and category
  const filteredList = useMemo(() => {
    return rumuzList.filter(item => {
      const matchCategory = selectedCategory === 'Semua' || item.kategori === selectedCategory;
      if (!matchCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const symbolMatch = (item.symbol || '').toLowerCase().includes(q);
      const musyarMatch = (item.alMusyarIlaih || item.kedudukan || '').includes(q) || (item.kedudukanLatin || '').toLowerCase().includes(q);
      const maknaSundaMatch = (item.maknaPegonSunda || item.maknaSundaPegon || '').includes(q) || (item.maknaSundaLatin || '').toLowerCase().includes(q);
      const maknaIndoMatch = (item.maknaPegonIndo || item.maknaIndo || '').toLowerCase().includes(q);
      const contohMatch = (item.contoh || '').includes(q);

      return symbolMatch || musyarMatch || maknaSundaMatch || maknaIndoMatch || contohMatch;
    });
  }, [rumuzList, selectedCategory, searchQuery]);

  // Toggle expanded row (supports multiple open rows simultaneously)
  const toggleRowDescription = (id) => {
    setExpandedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Check if all filtered rows that HAVE a description are expanded
  const itemsWithDesc = useMemo(() => {
    return filteredList.filter(item => Boolean(item.keterangan && item.keterangan.trim().length > 0));
  }, [filteredList]);

  const areAllExpanded = itemsWithDesc.length > 0 && itemsWithDesc.every(item => expandedRowIds.has(item.id));

  // Toggle all descriptions at once (only for items with description)
  const toggleAllDescriptions = () => {
    if (areAllExpanded) {
      setExpandedRowIds(new Set());
    } else {
      setExpandedRowIds(new Set(itemsWithDesc.map(item => item.id)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Kitab Rujukan Sesuai Versi Cetak */}
      <div className="p-6 md:p-7 rounded-2xl bg-primary/10 border border-primary/20 text-center shadow-sm">
        {/* Konten Judul Arab & Penyusun Murni Tanpa Teks Latin */}
        <div className="space-y-2" dir="rtl">
          <h3 className="text-2xl md:text-3xl font-bold font-arabic text-primary tracking-wide leading-snug">
            {metadata.title || 'رُمُوزُ الْمَعَانِي فِي مَعْرِفَةِ الضَّوَابِطِ السُّونْدَاوِيَّةِ'}
          </h3>
          <div className="font-arabic text-sm md:text-base text-foreground/80 space-y-0.5 pt-1">
            <div className="font-bold">
              رتّبها: <span className="text-primary font-bold">ديدين كاعبال الأومام</span>
            </div>
            <div className="text-xs md:text-sm text-muted-foreground">
              (طالب في معهد الحجازيّة الإسلامي)
            </div>
            <div className="text-xs text-muted-foreground">
              كاروت – جاوى بارات
            </div>
          </div>
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari simbol, kedudukan (مُبْتَدَأ), makna (أَرِي/أَدَافُونْ), contoh..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-sm placeholder:text-muted-foreground"
          />
          <span className="absolute left-3 top-3 text-muted-foreground">🔍</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-3 text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none ${selectedCategory === category
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card text-muted-foreground border border-border hover:bg-muted hover:text-foreground'
                }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count Indicator & Toggle All Button */}
      <div className="flex justify-between items-center text-xs text-muted-foreground px-1">
        <span>Menampilkan <strong>{filteredList.length}</strong> dari <strong>{rumuzList.length}</strong> rumus logat</span>
        <button
          type="button"
          onClick={toggleAllDescriptions}
          className={`md:hidden w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition select-none ${areAllExpanded
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20'
            }`}
          title={areAllExpanded ? "Tutup semua deskripsi" : "Buka semua deskripsi"}
        >
          <span className={`transition-transform duration-200 ${areAllExpanded ? 'rotate-180' : ''}`}>▾</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. 7-COLUMN PURE ARABIC TABLE VIEW (DESKTOP & TABLET >= md)               */}
      {/* ========================================================================= */}
      <div className="hidden md:block bg-card text-card-foreground rounded-2xl shadow-sm border border-border overflow-hidden">
        <table className="w-full text-right border-collapse select-text table-auto" dir="rtl">
          <thead>
            <tr className="bg-muted/60 text-foreground border-b border-border text-sm font-arabic font-bold">
              <th className="py-3 px-2 text-center w-12 font-bold">الـــرّقـم</th>
              <th className="py-3 px-2 text-center w-14 font-bold">الــــرّمـز</th>
              <th className="py-3 px-2 text-center w-24 font-bold">المكـان</th>
              <th className="py-3 px-3 font-bold">
                <div className="flex items-center justify-between gap-1.5">
                  <span>المشار إلــــــــيــــه</span>
                  <button
                    type="button"
                    onClick={toggleAllDescriptions}
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition select-none shrink-0 ${areAllExpanded
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30'
                      }`}
                    title={areAllExpanded ? "Tutup semua deskripsi" : "Buka semua deskripsi"}
                  >
                    <span className={`transition-transform duration-200 ${areAllExpanded ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                </div>
              </th>
              <th className="py-3 px-2 text-center w-24 font-bold">الإعراب</th>
              <th className="py-3 px-3 font-bold">المعانى</th>
              <th className="py-3 px-3 text-right font-bold">الامثلة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-arabic text-base">
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-12 text-center text-muted-foreground font-sans">
                  <p className="text-3xl mb-2">🔍</p>
                  <p className="font-semibold text-sm">Rumus logat tidak ditemukan</p>
                  <p className="text-xs mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
                </td>
              </tr>
            ) : (
              filteredList.map((item) => {
                const hasDesc = Boolean(item.keterangan && item.keterangan.trim().length > 0);
                const isExpanded = expandedRowIds.has(item.id);
                const maknaIndo = item.maknaPegonIndo || item.maknaIndo;
                const maknaSunda = item.maknaPegonSunda || item.maknaSundaPegon;

                return (
                  <React.Fragment key={item.id}>
                    <tr className="hover:bg-muted/40 transition-colors">
                      {/* 1. الرقم */}
                      <td className="py-3 px-2 text-center font-arabic text-base font-bold text-primary align-middle">
                        {item.noArabic || item.no}
                      </td>

                      {/* 2. الرمز (Clickable to copy formula snippet) */}
                      <td className="py-3 px-2 text-center align-middle">
                        <button
                          type="button"
                          onClick={() => handleCopySnippet(item)}
                          className={`group cursor-pointer inline-flex items-center justify-center min-w-[2.25rem] h-8 px-2 rounded-full border transition-all active:scale-95 shadow-sm select-none ${copiedId === item.id
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-primary/50 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary'
                            }`}
                          title={`Klik untuk menyalin rumus: ${getRumuzSnippet(item)}`}
                        >
                          {copiedId === item.id ? (
                            <span className="text-xs font-bold font-sans">✓</span>
                          ) : (
                            <span className="font-arabic text-lg font-bold" style={{ transform: 'translateY(0.06em)' }}>
                              {item.symbol}
                            </span>
                          )}
                        </button>
                      </td>

                      {/* 3. المكان */}
                      <td className="py-3 px-2 text-center font-arabic text-sm font-medium text-foreground align-middle">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-arabic font-bold ${item.position === 'tahtaha'
                          ? 'bg-secondary text-secondary-foreground border border-border'
                          : item.position === 'hidzaaha'
                            ? 'bg-accent text-accent-foreground border border-border'
                            : 'bg-primary/15 text-primary border border-primary/30'
                          }`}>
                          {item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : item.position === 'hidzaaha' ? 'حِذَاءَهَا' : 'فَوْقَهَا')}
                        </span>
                      </td>

                      {/* 4. المشار إليه (Clickable with Dropdown description) */}
                      <td className="py-3 px-3 align-middle">
                        {hasDesc ? (
                          <button
                            type="button"
                            onClick={() => toggleRowDescription(item.id)}
                            className="flex items-center gap-1.5 text-right group cursor-pointer text-foreground hover:text-primary font-arabic text-base font-bold transition select-none"
                            title="Klik untuk membuka penjelasan ringkas kedudukan nahwu"
                          >
                            <span>{item.alMusyarIlaih || item.kedudukan}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                              ▾
                            </span>
                          </button>
                        ) : (
                          <span className="font-arabic text-base font-bold text-foreground">
                            {item.alMusyarIlaih || item.kedudukan}
                          </span>
                        )}
                      </td>

                      {/* 5. الإعراب */}
                      <td className="py-3 px-2 text-center font-arabic text-sm font-bold text-foreground align-middle">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-muted text-foreground border border-border/50 text-xs">
                          {item.alIrab || '-'}
                        </span>
                      </td>

                      {/* 6. المعانى (2 Lines: Indonesia on top, divider, Sunda on bottom) */}
                      <td className="py-3 px-3 align-middle font-arabic text-sm">
                        <div className="flex flex-col gap-0.5 text-right">
                          {/* Indonesia (Atas) */}
                          <div className="font-bold text-foreground leading-tight">
                            {maknaIndo}
                          </div>
                          {/* Pemisah Halus Serasi */}
                          <div className="border-t border-border w-full" />
                          {/* Sunda (Bawah) */}
                          <div className="font-bold text-primary leading-tight">
                            {maknaSunda}
                          </div>
                        </div>
                      </td>

                      {/* 7. الامثلة (Clean Arabic sentence with floating symbols) */}
                      <td className="py-3 px-3 text-right align-middle">
                        <RumuzWordViewer
                          words={item.contohWords}
                          fallbackText={item.contoh}
                          defaultSymbol={item.symbol}
                          defaultPosition={item.position === 'tahtaha' ? 'bottom-right' : 'top-right'}
                        />
                      </td>
                    </tr>

                    {/* Penjelasan Langsung Format Kamus (Arab ; Latin + Hyperlink) */}
                    {isExpanded && hasDesc && (
                      <tr className="bg-muted/40 border-b border-border">
                        <td colSpan="7" className="py-3 px-4 md:px-8">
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
          <div className="py-12 bg-card text-card-foreground rounded-2xl border border-border text-center text-muted-foreground p-6 font-sans">
            <p className="text-3xl mb-2">🔍</p>
            <p className="font-semibold text-sm">Rumus logat tidak ditemukan</p>
            <p className="text-xs mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
          </div>
        ) : (
          filteredList.map((item) => {
            const hasDesc = Boolean(item.keterangan && item.keterangan.trim().length > 0);
            const isExpanded = expandedRowIds.has(item.id);
            const maknaIndo = item.maknaPegonIndo || item.maknaIndo;
            const maknaSunda = item.maknaPegonSunda || item.maknaSundaPegon;

            return (
              <div
                key={item.id}
                className="bg-card text-card-foreground rounded-2xl p-4 shadow-sm border border-border space-y-3"
              >
                {/* Header: No, Musyar Ilaih & Symbol */}
                <div className="flex justify-between items-start gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-muted flex items-center justify-center font-arabic text-sm font-bold text-primary">
                      {item.noArabic || item.no}
                    </span>
                    <div>
                      {hasDesc ? (
                        <button
                          onClick={() => toggleRowDescription(item.id)}
                          className="font-arabic text-xl font-bold text-foreground flex items-center gap-1.5 text-right cursor-pointer hover:text-primary transition-colors"
                          title="Klik untuk membuka penjelasan ringkas kedudukan nahwu"
                        >
                          <span>{item.alMusyarIlaih || item.kedudukan}</span>
                          <span className={`text-xs text-primary transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▾</span>
                        </button>
                      ) : (
                        <span className="font-arabic text-xl font-bold text-foreground">
                          {item.alMusyarIlaih || item.kedudukan}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Symbol Badge (Clickable to copy formula snippet) */}
                  <button
                    type="button"
                    onClick={() => handleCopySnippet(item)}
                    className={`group cursor-pointer min-w-[2.5rem] h-10 px-2 rounded-full border transition-all active:scale-95 flex items-center justify-center shadow-sm shrink-0 select-none ${copiedId === item.id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-primary/50 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary'
                      }`}
                    title={`Klik untuk menyalin rumus: ${getRumuzSnippet(item)}`}
                  >
                    {copiedId === item.id ? (
                      <span className="text-sm font-bold font-sans">✓</span>
                    ) : (
                      <span className="font-arabic text-xl font-bold" style={{ transform: 'translateY(0.06em)' }}>
                        {item.symbol}
                      </span>
                    )}
                  </button>
                </div>

                {/* Penjelasan Langsung Format Kamus Mobile (Arab ; Latin + Hyperlink) */}
                {isExpanded && hasDesc && (
                  <div className="pt-2 border-t border-border">
                    <KamusNahwuDirect text={item.keterangan} />
                  </div>
                )}

                {/* Info Bar: Posisi, I'rab, Makna Dwibahasa */}
                <div className="grid grid-cols-3 gap-2 py-2 border-y border-border text-center font-arabic text-sm">
                  <div className="bg-muted/50 p-1.5 rounded-lg flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block">المكـان</span>
                    <span className="font-bold text-primary">
                      {item.makanArab || (item.position === 'tahtaha' ? 'تَحْتَهَا' : 'فَوْقَهَا')}
                    </span>
                  </div>
                  <div className="bg-muted/50 p-1.5 rounded-lg flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block">الإعراب</span>
                    <span className="font-bold text-foreground">
                      {item.alIrab || '-'}
                    </span>
                  </div>
                  <div className="bg-muted/50 p-1.5 rounded-lg text-right flex flex-col justify-center">
                    <span className="text-[10px] font-sans text-muted-foreground block text-center">المعانى</span>
                    <div className="font-bold text-foreground text-xs">
                      {maknaIndo}
                    </div>
                    <div className="border-t border-border my-0.5" />
                    <div className="font-bold text-primary text-xs">
                      {maknaSunda}
                    </div>
                  </div>
                </div>

                {/* Contoh Kalimat */}
                <div>
                  <span className="block text-[11px] font-sans font-bold text-muted-foreground uppercase mb-1">الامثلة :</span>
                  <div className="py-2 flex justify-start text-right w-full" dir="rtl">
                    <RumuzWordViewer
                      words={item.contohWords}
                      fallbackText={item.contoh}
                      defaultSymbol={item.symbol}
                      defaultPosition={item.position === 'tahtaha' ? 'bottom-right' : 'top-right'}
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
      <div className="p-5 md:p-6 rounded-2xl bg-primary/5 border border-primary/20 space-y-4">
        {/* Tabel Mini Contoh Tanda Ruju' Sesuai Naskh Kitab (2 baris x 10 kolom) */}
        <div className="w-full flex flex-col items-center justify-center space-y-2.5 my-2">
          <div className="text-center" dir="rtl">
            <span className="font-arabic font-bold text-primary text-lg md:text-xl tracking-wide select-text">
              {marjiGuide.titleArabic || 'بَعْضُ اَمْثِلَةِ عَلَامَةِ الرُّجُوْعِ'}
            </span>
          </div>

          <div className="w-full max-w-2xl overflow-x-auto pb-1 flex flex-col items-center justify-center" dir="ltr">
            <table className="w-full max-w-2xl border-collapse border-2 border-primary/40 bg-card rounded-lg overflow-hidden shadow-sm mx-auto">
              <tbody>
                <tr className="border-b border-primary/40">
                  {['φ', 'ψ', 'λ', 'γ', 'θ', 'ω', 'δ', 'α', 'β', 'μ'].map((char, idx) => {
                    const isSelected = selectedMarjiSymbol === char;
                    return (
                      <td
                        key={`row1-${idx}`}
                        onClick={() => setSelectedMarjiSymbol(char)}
                        className={`border-r border-primary/40 last:border-r-0 p-2 text-center align-middle transition-all w-[10%] h-11 cursor-pointer select-none ${isSelected
                            ? 'bg-primary text-primary-foreground font-bold ring-2 ring-primary shadow-sm'
                            : 'hover:bg-primary/10 hover:text-primary text-foreground'
                          }`}
                        title={`Klik untuk melihat contoh dengan tanda marji' '${char}'`}
                      >
                        <span className={`font-serif text-lg inline-block transition-transform ${isSelected ? 'text-primary-foreground font-bold scale-125' : 'text-foreground'
                          }`}>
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
                        className={`border-r border-primary/40 last:border-r-0 p-2 text-center align-middle transition-all w-[10%] h-11 cursor-pointer select-none ${isSelected
                            ? 'bg-primary text-primary-foreground font-bold ring-2 ring-primary shadow-sm'
                            : 'hover:bg-primary/10 hover:text-primary text-foreground'
                          }`}
                        title={`Klik untuk melihat contoh dengan tanda marji' '${char}'`}
                      >
                        <span className={`font-serif text-lg inline-block transition-transform ${isSelected ? 'text-primary-foreground font-bold scale-125' : 'text-foreground'
                          }`}>
                          {char}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
            <p className="text-[11px] text-muted-foreground mt-2 text-center">
              💡 <em>Klik salah satu simbol marji' di atas untuk melihat posisinya secara langsung pada contoh kalimat di bawah.</em>
            </p>
          </div>
        </div>

        <p className="text-sm text-foreground leading-relaxed">
          {marjiGuide.description}
        </p>
        <p className="text-xs text-muted-foreground">
          {marjiGuide.descriptionIndo}
        </p>
        <div className="pt-3 border-t border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center items-start gap-1.5 sm:gap-3 shrink-0">
            <span className="text-xs font-semibold text-primary shrink-0 whitespace-nowrap">
              Contoh Marji' & Ruju':
            </span>
            <div className="inline-flex items-center whitespace-nowrap flex-nowrap overflow-x-auto max-w-full py-3.5 px-2" dir="rtl">
              <RumuzWordViewer
                words={dynamicMarjiWords}
                fallbackText={marjiGuide.exampleArabic}
                className="!flex-nowrap !w-auto"
              />
            </div>
          </div>
          <span className="text-xs text-muted-foreground bg-muted/60 p-2.5 rounded-lg border border-border">
            💡 {marjiGuide.exampleExplanation ? marjiGuide.exampleExplanation.replace(/φ/g, selectedMarjiSymbol) : marjiGuide.exampleExplanation}
          </span>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-card text-card-foreground px-4 py-2.5 rounded-xl shadow-2xl border border-border text-xs font-semibold flex items-center gap-2 animate-bounce">
          <span>📋</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tombol Aksi: Download / Cetak PDF A4 di Bagian Paling Bawah */}
      {appConfig.guideTableSettings?.showDownloadPdfButton !== false && (
        <div className="flex justify-center pt-2 pb-2 no-print">
          <button
            type="button"
            onClick={() => exportRumuzTableToPDF(rumusLogatData, filteredList)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-primary hover:bg-primary/90 active:scale-[0.98] text-primary-foreground shadow-md hover:shadow-lg transition-all select-none cursor-pointer"
            title="Unduh dan cetak seluruh tabel panduan rumus logat sebagai format cetak PDF A4"
          >
            <span className="text-base">📥</span>
            <span>Unduh / Cetak PDF (A4)</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default RumuzLogatTable;
