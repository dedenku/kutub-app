import React from 'react';
import { Sparkles, BookOpen, ArrowLeft, ArrowRight, Clock, Crown, CheckCircle2, Send, Layers, HelpCircle, Calendar } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useLibrary } from '../hooks/useLibrary';
import { useAuth } from '../contexts/AuthContext';
import { canUserSeeBookInList } from '../utils/bookVisibility';
import { appConfig } from '../config/app-config';
import { formatArabicNumerals } from '../lib/utils';

const formatReleaseDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return null;
  }
};

const isRecentRelease = (dateStr) => {
  if (!dateStr) return false;
  try {
    const date = new Date(dateStr);
    const diffDays = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 60;
  } catch {
    return false;
  }
};

const BookUpdatesPage = () => {
  const navigate = useNavigate();
  const { books } = useLibrary();
  const { isAdmin, isPro, hasBookAccess } = useAuth();

  const visibleBooks = books.filter(b => canUserSeeBookInList(b, { isAdmin, isPro, hasBookAccess }));
  const availableBooks = visibleBooks.filter(b => !b.isComingSoon);
  const upcomingBooks = visibleBooks.filter(b => b.isComingSoon);

  // Smart Sorting: Urutkan dari releaseDate terbaru, fallback ke order bawaan
  const sortedAvailableBooks = [...availableBooks].sort((a, b) => {
    if (a.releaseDate && b.releaseDate) {
      return new Date(b.releaseDate) - new Date(a.releaseDate);
    }
    if (a.releaseDate && !b.releaseDate) return -1;
    if (!a.releaseDate && b.releaseDate) return 1;
    return (a.order || 99) - (b.order || 99);
  });

  const emailTo = appConfig.reportIssue?.email || 'ppalhijaziyyah@gmail.com';
  const requestMailto = "mailto:" + emailTo + "?subject=" + encodeURIComponent('[Usulan Kitab Baru Sorogan]') + "&body=" + encodeURIComponent("Assalamu'alaikum Tim Sorogan,\n\nSaya ingin mengusulkan kitab berikut untuk didigitalisasi ke dalam Sorogan App:\n\n• Judul Kitab / Matan:\n• Nama Pengarang (Muallif):\n• Cabang Ilmu (Fan):\n• Alasan / Urgensi Kebutuhan Santri:\n\nTerima kasih.");

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-10 animate-fade-in">
      {/* Top Bar Navigation */}
      <div>
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3.5 py-2 rounded-xl border border-border shadow-xs w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Perpustakaan</span>
        </Link>
      </div>

      {/* Hero Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 shadow-xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Informasi Rilis & Progres Digitalisasi</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
          Pembaruan Koleksi Kitab
        </h1>
        <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
          Pantau daftar kitab matan turats yang baru saja selesai didigitalisasi maupun naskah yang sedang dipersiapkan oleh tim redaksi {appConfig.appName}.
        </p>
      </div>

      <div className="space-y-8">
        {/* Section 1: Kitab yang Sudah Tersedia */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Koleksi Kitab Siap Dipelajari ({sortedAvailableBooks.length})</span>
            </h2>
            <Link to="/katalog" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
              <span>Buka Katalog Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedAvailableBooks.map((book) => {
              const isRentalOnly = Boolean(book.isRentalOnly);
              const formattedDate = formatReleaseDate(book.releaseDate);
              const isNew = isRecentRelease(book.releaseDate);

              return (
                <div 
                  key={book.slug}
                  className="p-4 sm:p-5 lg:p-6 rounded-3xl bg-card border border-border/80 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    {/* Header Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border uppercase">
                        {book.fan || 'Turats'}
                      </span>

                      <div className="flex items-center gap-1">
                        {isNew && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-white animate-pulse">
                            BARU
                          </span>
                        )}
                        {book.isFree ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            GRATIS PENUH
                          </span>
                        ) : isRentalOnly ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 flex items-center gap-1">
                            <Crown className="w-3 h-3" /> KHUSUS SEWA
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Crown className="w-3 h-3" /> PRO & SEWA
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Titles */}
                    <div>
                      <h3 className="text-2xl font-bold font-arabic text-primary text-right mb-1" dir="rtl">
                        {book.titleArabic || book.title}
                      </h3>
                      <h4 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                        {book.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Karya: <span className="text-foreground/80 font-medium">{book.author}</span>
                      </p>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {book.description}
                    </p>

                    {/* Release Date info if available */}
                    {formattedDate && (
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground bg-muted/30 px-2.5 py-1 rounded-xl border border-border/60">
                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>Dirilis: <strong className="text-foreground/90">{formattedDate}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" />
                      <span>{book.totalChapters} Bab / Fasal</span>
                    </span>

                    <button
                      onClick={() => navigate('/book/' + book.slug)}
                      className="py-1.5 px-3 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center gap-1 shadow-xs"
                    >
                      <span>Buka</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2: Segera Hadir */}
        {upcomingBooks.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-border">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>Dalam Proses Digitalisasi & Segera Hadir ({upcomingBooks.length})</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingBooks.map((book) => (
                <div 
                  key={book.slug}
                  className="p-4 sm:p-5 lg:p-6 rounded-3xl bg-muted/20 border border-dashed border-border/80 flex flex-col justify-between space-y-4 opacity-90"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-secondary text-muted-foreground uppercase">
                        {book.fan || 'Turats'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> SEGERA HADIR
                      </span>
                    </div>

                    <div>
                      <h3 className="text-2xl font-bold font-arabic text-primary/70 text-right mb-1" dir="rtl">
                        {book.titleArabic || book.title}
                      </h3>
                      <h4 className="text-base font-bold text-foreground">
                        {book.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Karya: <span className="text-foreground/80 font-medium">{book.author}</span>
                      </p>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {book.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-border/50">
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/15 text-[11px] font-bold text-amber-700 dark:text-amber-300 text-center">
                      ⏳ {book.releaseInfo || 'Tahap Digitalisasi Naskah'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 3: Usulkan Kitab Baru */}
        <div className="p-5 sm:p-6 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-primary" />
              <span>Ingin Mengusulkan Kitab Kuning Tertentu?</span>
            </h3>
            <p className="text-xs text-muted-foreground max-w-xl">
              Punya kitab matan rujukan pesantren yang ingin segera didigitalisasi ke dalam Sorogan? Kirimkan usulan judul kitab kepada tim redaksi.
            </p>
          </div>

          <a
            href={requestMailto}
            className="py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-xs shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Usulkan Kitab</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default BookUpdatesPage;
