import React, { useState } from 'react';
import { Flag, X, Mail, MessageCircle, Copy, Check, BookOpen, FileText, ExternalLink } from 'lucide-react';
import { appConfig } from '../../config/app-config';

const ReportIssueModal = ({ isOpen, onClose, wordTitle, wordData, sliderState }) => {
  const config = appConfig.reportIssue || {};
  const categories = config.categories || [
    { id: 'harakat', label: 'Salah Harakat / Syakal', icon: '🔤', desc: 'Harakat keliru, tertukar, atau kurang lengkap' },
    { id: 'makna', label: 'Makna / Terjemahan Pegon', icon: '📖', desc: 'Terjemahan kurang pas dengan konteks fiqih' },
    { id: 'nahwu', label: 'Simbol Rumus Logat', icon: '🏷️', desc: 'Kedudukan nahwu/shorof tidak tepat' },
    { id: 'irab', label: 'Penjelasan I\'rab / Kamus', icon: '📚', desc: 'Keterangan kaidah perlu dikoreksi' },
    { id: 'lainnya', label: 'Lainnya', icon: '✍️', desc: 'Masukan umum atau koreksi lainnya' }
  ];

  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.id || 'harakat');
  const [userNote, setUserNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentCategoryObj = categories.find(c => c.id === selectedCategory) || categories[0];
  const targetWord = wordTitle || wordData?.berharakat || wordData?.gundul || sliderState?.title || 'Kata / Bagian Naskah';
  const targetMeaning = wordData?.terjemahan?.indonesia || wordData?.terjemahan?.pegon_id || wordData?.terjemahan?.jawa || sliderState?.terjemahan?.indonesia || sliderState?.terjemahan?.pegon_id || sliderState?.terjemahan || '';
  
  const bookTitle = sliderState?.bookTitle || wordData?.bookTitle || 'Kitab Kuning';
  const bookSlug = sliderState?.bookSlug || wordData?.bookSlug || '';
  const chapterTitle = sliderState?.chapterTitle || wordData?.chapterTitle || 'Bab / Fasal Terkait';
  const chapterArabic = sliderState?.chapterArabic || wordData?.chapterArabic || '';
  const chapterId = sliderState?.chapterId || wordData?.chapterId || '';
  
  // Construct direct link to chapter
  let chapterUrl = window.location.href;
  if (bookSlug) {
    const origin = window.location.origin || 'https://sorogan.pphijaz.net';
    chapterUrl = `${origin}/book/${bookSlug}${chapterId ? '#' + chapterId : ''}`;
  }

  // Generate formatted text message
  const generateReportText = () => {
    return [
      `Assalamu'alaikum Tim Sorogan,`,
      ``,
      `Saya ingin melaporkan kekeliruan pada konten kitab berikut:`,
      `• Kitab: ${bookTitle}`,
      `• Bab / Fasal: ${chapterTitle}${chapterArabic ? ' (' + chapterArabic + ')' : ''}`,
      `• Kata / Frasa: ${targetWord}`,
      targetMeaning ? `• Arti Saat Ini: "${targetMeaning}"` : null,
      `• Kategori Kesalahan: ${currentCategoryObj?.label}`,
      `• Tautan Bab Terkait: ${chapterUrl}`,
      userNote.trim() ? `• Usulan Perbaikan / Catatan: ${userNote.trim()}` : `• Usulan Perbaikan: (Mohon ditinjau kembali ketepatan harakat/maknanya)`,
      ``,
      `Terima kasih atas dedikasinya dalam mendigitalisasi kitab kuning.`
    ].filter(Boolean).join('\n');
  };

  // Handle Email Submission
  const handleSendEmail = () => {
    const subject = encodeURIComponent(`[Laporan Koreksi] ${bookTitle} - ${chapterTitle} - ${targetWord}`);
    const body = encodeURIComponent(generateReportText());
    const emailTo = config.email || 'ppalhijaziyyah@gmail.com';
    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
  };

  // Handle WhatsApp Submission
  const handleSendWhatsApp = () => {
    const text = encodeURIComponent(generateReportText());
    const phone = config.whatsAppNumber || '6283116969991';
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
  };

  // Handle Copy to Clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(generateReportText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const showWhatsApp = config.showWhatsAppOption !== false;

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-xs z-[200] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-card text-foreground border border-border w-full max-w-lg rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Flag className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm sm:text-base">
                Laporkan Kesalahan Konten
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Koreksi harakat, terjemahan, atau kaidah nahwu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Book & Chapter Context Card */}
        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/80 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-bold border border-primary/20">
              <BookOpen className="w-3 h-3" />
              <span>{bookTitle}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card text-foreground text-[11px] font-semibold border border-border">
              <FileText className="w-3 h-3 text-muted-foreground" />
              <span>{chapterTitle}</span>
            </span>
          </div>

          {/* Word Details */}
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-border/50">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                Kata / Frasa Terpilih:
              </span>
              {targetMeaning && (
                <p className="text-xs text-muted-foreground truncate">
                  Arti: <span className="font-medium text-foreground">"{targetMeaning}"</span>
                </p>
              )}
            </div>
            <div className="text-right shrink-0">
              <span className="font-arabic text-2xl font-bold text-primary" dir="rtl">
                {targetWord}
              </span>
            </div>
          </div>

          {/* Chapter Direct Link Display */}
          <div className="text-[11px] text-muted-foreground flex items-center gap-1 pt-1">
            <span className="truncate">Tautan: <span className="text-primary/90 font-mono text-[10px]">{chapterUrl}</span></span>
          </div>
        </div>

        {/* Category Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Pilih Jenis Kesalahan:
          </label>
          <div className="grid grid-cols-1 gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-primary/10 border-primary text-foreground ring-1 ring-primary shadow-xs'
                      : 'bg-card border-border/80 hover:bg-muted/50 text-muted-foreground'
                  }`}
                >
                  <span className="text-base leading-none mt-0.5">{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-bold ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                      {cat.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                      {cat.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Note / Suggested Correction */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground block">
            Usulan Koreksi / Catatan Tambahan (Opsional):
          </label>
          <textarea
            rows={3}
            value={userNote}
            onChange={(e) => setUserNote(e.target.value)}
            placeholder="Contoh: Seharusnya harakat huruf awal dibaca kasrah atau terjemahan yang lebih tepat adalah..."
            className="w-full p-3 rounded-2xl bg-muted/30 border border-border text-xs focus:ring-1 focus:ring-primary focus:border-primary outline-hidden placeholder:text-muted-foreground/60 transition-all resize-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="pt-2 border-t border-border/70 space-y-2">
          <div className={`grid ${showWhatsApp ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-2`}>
            {/* Send via Email */}
            <button
              onClick={handleSendEmail}
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
            >
              <Mail className="w-4 h-4" />
              <span>Kirim via Email</span>
            </button>

            {/* Send via WhatsApp (Toggleable) */}
            {showWhatsApp && (
              <button
                onClick={handleSendWhatsApp}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Kirim via WhatsApp</span>
              </button>
            )}
          </div>

          {/* Copy Report Text */}
          <button
            onClick={handleCopy}
            className="w-full py-2 px-3 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold flex items-center justify-center gap-2 transition-all"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">Format Laporan Berhasil Disalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Teks Laporan</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportIssueModal;
