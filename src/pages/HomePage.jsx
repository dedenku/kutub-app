import React, { useState, useMemo, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLibrary } from '../hooks/useLibrary';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from '../contexts/AuthContext';
import { AppContext } from '../contexts/AppContext';
import {
  BookOpen, Search, Sparkles, Compass, CheckCircle2,
  ArrowRight, Layers, GraduationCap, ChevronRight, Bookmark, Crown, Lock, LockOpen
} from 'lucide-react';
import { appConfig } from '../config/app-config';
import { canUserSeeBookInList } from '../utils/bookVisibility';
import BookCover from '../components/book/BookCover';
import { FanFilterButton, BookViewModeToggle } from '../components/book/BookFilterControls';

const HomePage = () => {
  const navigate = useNavigate();
  const { books, fanLabels } = useLibrary();
  const { completedLessons, lastReadHistory } = useContext(AppContext);
  const { isAdmin, isPro, hasBookAccess } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFan, setSelectedFan] = useState('Semua Fan');
  const [viewMode, setViewMode] = useLocalStorage('kutub_home_view_mode', 'detail');

  // Filter books based on search query, category, and visibility
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      // Cek Visibilitas Kitab Terpusat
      if (!canUserSeeBookInList(book, { isAdmin, isPro, hasBookAccess })) {
        return false;
      }

      const matchesSearch =
        book.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.titleArabic?.includes(searchQuery) ||
        book.author?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        book.fan?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesFan = selectedFan === 'Semua Fan' || book.fan === selectedFan;

      return matchesSearch && matchesFan;
    });
  }, [books, searchQuery, selectedFan, isAdmin, isPro, hasBookAccess]);

  // Find the most recently read book
  const recentBookData = useMemo(() => {
    let latest = null;
    let latestTime = 0;
    let targetBook = null;

    Object.keys(lastReadHistory || {}).forEach((slug) => {
      const history = lastReadHistory[slug];
      if (history && history.updatedAt > latestTime) {
        latestTime = history.updatedAt;
        latest = history;
        targetBook = books.find(b => b.slug === slug || b.folderSlug === slug);
      }
    });

    if (targetBook && latest) {
      return { book: targetBook, history: latest };
    }
    return null;
  }, [books, lastReadHistory]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-12">

      {/* --- HERO BANNER --- */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-background border border-primary/20 p-6 sm:p-10 shadow-lg">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Perpustakaan Kitab Kuning Interaktif</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-tight mb-3">
            {appConfig.appName}
          </h1>

          <p className="text-xl sm:text-2xl font-arabic text-primary mb-4 leading-relaxed font-semibold">
            مَكْتَبَةُ كُتُبِ التُّرَاثِ الإِسْلَامِيِّ الْمُيَسَّرَة
          </p>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
            Platform modern belajar membaca kitab kuning dengan metode sorogan interaktif,
            makna gandul pegon miring, rumus nahwu pesantren, latihan tasykil, dan kuis pemahaman.
          </p>

          {/* Search Bar Input */}
          <div className="relative flex items-center max-w-xl">
            <Search className="absolute left-4 w-5 h-5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kitab, pengarang (muallif), atau topik..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-card text-foreground border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm outline-none transition-all placeholder:text-muted-foreground/70"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 px-2 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground bg-muted rounded-md"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* --- RESUME READING BANNER (If Available) --- */}
      {recentBookData && (
        <section className="bg-card border border-primary/30 rounded-2xl p-5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary" />
          <div className="flex items-center gap-4 pl-2">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary">
              <Bookmark className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">Terakhir Dibaca</span>
                <span className="text-xs text-muted-foreground">• {recentBookData.book.title}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-foreground">
                {recentBookData.history.chapterTitle}
              </h3>
            </div>
          </div>
          <button
            onClick={() => navigate(`/book/${recentBookData.book.slug}#${recentBookData.history.chapterId}`)}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm text-sm"
          >
            <span>Lanjutkan Membaca</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* --- FAN FILTER DROPDOWN DIALOG & VIEW MODE TOGGLE --- */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Compass className="w-5 h-5 text-primary" />
              <span>Koleksi Kitab</span>
            </h2>
            <span className="text-xs text-muted-foreground font-medium">
              {filteredBooks.length} Kitab Tersedia
            </span>
          </div>

          <div className="flex items-center gap-2">
            <FanFilterButton
              fans={fanLabels}
              selectedFan={selectedFan}
              onSelectFan={setSelectedFan}
            />
            <BookViewModeToggle
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
            />
          </div>
        </div>
      </section>

      {/* --- BOOK CARDS GRID --- */}
      <section className={
        viewMode === 'cover'
          ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5'
          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
      }>
        {filteredBooks.map((book) => {
          const completedList = Array.isArray(completedLessons[book.slug]) ? completedLessons[book.slug] : [];
          const completedCount = completedList.length;
          const progressPercent = book.totalChapters > 0 ? Math.round((completedCount / book.totalChapters) * 100) : 0;
          const hasAccess = hasBookAccess ? hasBookAccess(book.slug, book.isFree) : false;
          const lastRead = lastReadHistory?.[book.slug];

          const handleOpenBook = () => {
            if (book.isComingSoon) return;
            if (lastRead && lastRead.chapterId) {
              navigate(`/book/${book.slug}#${lastRead.chapterId}`);
            } else {
              navigate(`/book/${book.slug}`);
            }
          };

          if (viewMode === 'cover') {
            return (
              <div
                key={book.slug}
                className={`bg-card rounded-2xl border border-border hover:border-primary/50 shadow-xs hover:shadow-lg transition-all duration-300 p-3.5 sm:p-4 flex flex-col h-full group ${!book.isComingSoon ? 'hover:-translate-y-0.5' : 'opacity-90'}`}
              >
                <div className="flex justify-center mb-3">
                  <BookCover
                    book={book}
                    size="md"
                    interactive={!book.isComingSoon}
                    showStatusBadge
                    hasAccess={hasAccess}
                    onClick={book.isComingSoon ? undefined : handleOpenBook}
                  />
                </div>

                {/* Micro-tag Fan & Jumlah Bab */}
                <div className="flex items-center justify-between gap-1.5 mb-1.5 min-h-[20px]">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 truncate max-w-[68%]">
                    {book.fan || 'Kitab'}
                  </span>
                  {book.totalChapters > 0 && (
                    <span className="text-[10px] font-semibold text-muted-foreground shrink-0">
                      {book.totalChapters} Bab
                    </span>
                  )}
                </div>

                {/* Judul & Pengarang */}
                <div
                  onClick={book.isComingSoon ? undefined : handleOpenBook}
                  className={`flex-1 ${!book.isComingSoon ? 'cursor-pointer' : ''}`}
                >
                  <h4 className="text-xs sm:text-sm font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {book.title}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1 truncate">
                    {book.author}
                  </p>
                </div>

                {/* Blok Progres & Aksi Cepat (Selalu Sejajar di Bawah) */}
                <div className="mt-auto pt-2.5 border-t border-border/60 space-y-2">
                  {book.isComingSoon ? (
                    <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 text-center py-1 bg-amber-500/10 rounded-xl border border-amber-500/20">
                      ⏳ Segera Hadir
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5 text-[10px]">
                          {progressPercent >= 100 ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 truncate">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">Selesai</span>
                            </span>
                          ) : lastRead?.chapterTitle ? (
                            <span className="text-muted-foreground flex items-center gap-1 truncate" title={lastRead.chapterTitle}>
                              <Bookmark className="w-3 h-3 text-primary shrink-0" />
                              <span className="truncate text-foreground/85 font-medium">{lastRead.chapterTitle}</span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground truncate">Belum Dimulai</span>
                          )}
                          <span className={`font-bold shrink-0 ${progressPercent > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                            {progressPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${progressPercent >= 100 ? 'bg-emerald-500' : 'bg-primary'}`}
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleOpenBook}
                          className="flex-1 py-1.5 px-2.5 rounded-xl bg-primary text-primary-foreground text-[11px] font-bold hover:opacity-90 transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{lastRead?.chapterId || progressPercent > 0 ? 'Lanjutkan' : 'Mulai'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/book/${book.slug}/daftar-isi`)}
                          title="Daftar Isi"
                          aria-label="Daftar Isi"
                          className="p-1.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border transition cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={book.slug}
              className="bg-card rounded-2xl border border-border hover:border-primary/50 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group hover:-translate-y-1"
            >
              {/* Card Top / Header */}
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-4">
                  <BookCover
                    book={book}
                    size="sm"
                    onClick={book.isComingSoon ? undefined : handleOpenBook}
                    interactive={!book.isComingSoon}
                    className="shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {book.isComingSoon ? (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                          ⏳ SEGERA HADIR
                        </span>
                      ) : book.isFree !== false ? (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          GRATIS
                        </span>
                      ) : hasAccess ? (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <LockOpen className="w-3 h-3" /> {isPro ? 'VIP AKTIF' : 'TERBUKA'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                          <Crown className="w-3 h-3" /> PRO
                        </span>
                      )}

                      {book.totalChapters > 0 && (
                        <span className="text-[10px] font-semibold text-muted-foreground bg-muted/70 px-2 py-0.5 rounded-md">
                          {book.totalChapters} Bab
                        </span>
                      )}
                    </div>

                    {/* Latin Title & Author */}
                    <h4
                      onClick={book.isComingSoon ? undefined : handleOpenBook}
                      className={`text-base font-bold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors ${!book.isComingSoon ? 'cursor-pointer' : ''}`}
                    >
                      {book.title}
                    </h4>
                    <p className="text-xs text-muted-foreground truncate">
                      {book.author}
                    </p>

                    {/* Description */}
                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed pt-0.5">
                      {book.description}
                    </p>
                  </div>
                </div>

                {/* Progress or Coming Soon notice (Opsi 3: Progress Pintar + Posisi Terakhir Dibaca) */}
                {book.isComingSoon ? (
                  <div className="pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/20">
                      <span className="flex items-center gap-1.5">
                        <span>⏳</span>
                        <span>{book.releaseInfo || 'Tahap Digitalisasi'}</span>
                      </span>
                      <span className="text-[11px] opacity-75">Naskah</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex justify-between items-center text-xs">
                      {progressPercent >= 100 ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Selesai Dipelajari</span>
                        </span>
                      ) : lastReadHistory?.[book.slug]?.chapterTitle ? (
                        <span className="text-muted-foreground flex items-center gap-1.5 truncate max-w-[75%]" title={`Terakhir: ${lastReadHistory[book.slug].chapterTitle}`}>
                          <Bookmark className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="truncate font-medium text-foreground/85">
                            {lastReadHistory[book.slug].chapterTitle}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                          <span>Belum Dimulai</span>
                        </span>
                      )}

                      <span className={`font-bold shrink-0 ${progressPercent > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                        {progressPercent}%
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${progressPercent >= 100 ? 'bg-emerald-500' : 'bg-primary'
                          }`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Card Bottom / Actions */}
              <div className="p-4 bg-muted/30 border-t border-border flex items-center gap-2">
                {book.isComingSoon ? (
                  <button
                    disabled
                    className="flex-1 py-2.5 px-4 rounded-xl bg-muted text-muted-foreground text-xs font-bold cursor-not-allowed flex items-center justify-center gap-2 border border-border opacity-80"
                  >
                    <span>⏳ Segera Hadir</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handleOpenBook}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{lastReadHistory?.[book.slug] ? 'Lanjutkan Baca' : 'Buka Kitab'}</span>
                    </button>
                    <button
                      onClick={() => navigate(`/book/${book.slug}/daftar-isi`)}
                      className="py-2.5 px-3 rounded-xl bg-card border border-border hover:bg-muted text-foreground text-xs font-semibold transition-all flex items-center justify-center"
                      title="Daftar Isi Lengkap"
                    >
                      <Layers className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {filteredBooks.length === 0 && (
          <div className="col-span-full py-12 text-center bg-card rounded-2xl border border-dashed border-border p-8">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <h3 className="text-lg font-bold text-foreground mb-1">Kitab Tidak Ditemukan</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Tidak ada kitab yang sesuai dengan kata kunci "{searchQuery}".
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedFan('Semua Fan'); }}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold"
            >
              Reset Pencarian
            </button>
          </div>
        )}
      </section>

      {/* --- QUICK FEATURES CAROUSEL / HIGHLIGHTS --- */}
      <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="text-center max-w-xl mx-auto mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Fitur Unggulan Sorogan</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Belajar membaca naskah klasik dengan teknologi interaktif modern
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold mb-3 font-arabic text-xl">
              ـَـِـُ
            </div>
            <h4 className="text-sm font-bold text-foreground mb-1">Harakat & Tasykil</h4>
            <p className="text-xs text-muted-foreground">Beralih antara teks gundul dan berharakat per-kata atau seluruh halaman.</p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold mb-3 font-arabic text-xl">
              م خ
            </div>
            <h4 className="text-sm font-bold text-foreground mb-1">Simbol Rumus Logat</h4>
            <p className="text-xs text-muted-foreground">Kode kedudukan nahwu pesantren (Mubtada', Khabar, Fa'il, Maf'ul) di atas kata.</p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold mb-3 text-lg">
              ꦥꦺꦒꦺꦴꦤ꧀
            </div>
            <h4 className="text-sm font-bold text-foreground mb-1">Makna Gandul Pegon</h4>
            <p className="text-xs text-muted-foreground">Terjemah miring khas pesantren dalam bahasa Indonesia, Sunda, dan Jawa.</p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold mb-3 text-lg">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-foreground mb-1">Mode Uji & Kuis</h4>
            <p className="text-xs text-muted-foreground">Uji ketelitian membaca harakat akhir dan evaluasi pemahaman tiap bab.</p>
          </div>
        </div>
      </section>

      {/* --- FOOTER CALLOUT --- */}
      {/* <section className="text-center py-4 text-xs text-muted-foreground">
        <Link to="/rumus-logat" className="hover:text-primary underline decoration-dotted underline-offset-4 mr-4">Kamus Rumus Logat</Link>
        <Link to="/panduan-penggunaan" className="hover:text-primary underline decoration-dotted underline-offset-4 mr-4">Panduan Belajar</Link>
        <Link to="/tentang-kami" className="hover:text-primary underline decoration-dotted underline-offset-4 mr-4">Tentang Sorogan</Link>
        <Link to="/studio" className="hover:text-primary underline decoration-dotted underline-offset-4">Sorogan Studio</Link>
      </section> */}
    </div>
  );
};

export default HomePage;
