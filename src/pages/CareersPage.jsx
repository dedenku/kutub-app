import React from 'react';
import { BookOpen, ArrowLeft, Mail, Globe, Percent, Sparkles, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/app-config';

const CareersPage = () => {
  const emailTo = appConfig.reportIssue?.email || 'ppalhijaziyyah@gmail.com';
  const mailtoUrl = `mailto:${emailTo}?subject=${encodeURIComponent('[Kerja Sama Penerbitan Kitab Digital Sorogan]')}&body=${encodeURIComponent(`Assalamu'alaikum Pengembang Sorogan,\n\nSaya tertarik untuk bekerja sama menerbitkan naskah kitab digital interaktif dengan model aplikasi Sorogan.\n\n• Nama Lengkap / Lembaga:\n• Judul Naskah / Kitab:\n• Bidang Keilmuan (Fiqih/Nahwu/Aqidah/dll):\n• Skema yang Diminati (Open Access / Bagi Hasil):\n• Catatan / Keterangan Singkat:\n\nTerima kasih.`)}`;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">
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

      {/* Main Card */}
      <div className="bg-card rounded-3xl border border-border p-5 sm:p-8 md:p-10 shadow-xs space-y-8">
        {/* Page Header */}
        <div className="flex items-center gap-4 border-b border-border pb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 shadow-inner">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                Penerbitan Kitab Digital
              </h1>
              <span className="text-[10px] font-extrabold bg-primary/15 text-primary px-2 py-0.5 rounded-full uppercase tracking-wider">
                Kemitraan
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Kolaborasi Publikasi Naskah Digital Interaktif Model {appConfig.appName}
            </p>
          </div>
        </div>

        {/* Narrative / Penjelasan */}
        <div className="space-y-6 text-sm text-foreground/80 leading-relaxed">
          <p>
            Platform <strong>{appConfig.appName}</strong> membuka kesempatan kemitraan bagi para asatidz, penulis, penyusun terjemahan, pondok pesantren, dan penerbit yang ingin menerbitkan naskah kitabnya ke dalam format digital interaktif modern—dilengkapi pemenggalan kata perkata, rumus logat gandul nahwu-shorof, dan kuis evaluasi.
          </p>

          {/* 2 Pilihan Skema Penerbitan */}
          <div className="space-y-3 pt-2">
            <h2 className="text-base font-bold text-foreground">
              Pilihan Skema Penerbitan:
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Opsi 1: Open Access */}
              <div className="p-5 rounded-2xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Globe className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    1. Akses Terbuka (Open Access)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Kitab diterbitkan secara gratis penuh di perpustakaan Sorogan untuk kemaslahatan dakwah, pembelajaran santri, dan rujukan publik tanpa biaya akses.
                </p>
              </div>

              {/* Opsi 2: Berbayar Sistem Bagi Hasil */}
              <div className="p-5 rounded-2xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <Percent className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    2. Berbayar Sistem Bagi Hasil
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Kitab disediakan di katalog dengan opsi sewa digital atau pembelian penuh, dengan skema bagi hasil (revenue sharing) yang disepakati secara transparan.
                </p>
              </div>
            </div>
          </div>

          {/* Petunjuk Hubungi Pengembang */}
          <div className="p-6 rounded-3xl bg-primary/5 border border-primary/20 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-bold text-foreground">
                Informasi Kerja Sama Lebih Lanjut
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Bagi Anda yang memiliki draf naskah, karya terjemahan, atau ingin mendiskusikan mekanisme penerbitan dan digitalisasi naskah kitab Anda, silakan hubungi tim pengembang kami langsung melalui email resmi di bawah ini:
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="text-xs">
                <p className="font-bold text-foreground">Email Tim Pengembang & Redaksi:</p>
                <a 
                  href={`mailto:${emailTo}`} 
                  className="text-primary font-mono font-bold hover:underline text-sm"
                >
                  {emailTo}
                </a>
              </div>

              <a
                href={mailtoUrl}
                className="py-3 px-5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all font-bold text-xs flex items-center justify-center gap-2 shadow-xs shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Hubungi Pengembang via Email</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareersPage;
