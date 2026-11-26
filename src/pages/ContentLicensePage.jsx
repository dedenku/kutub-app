import React from 'react';
import { BookMarked, ArrowLeft, ShieldCheck, Scale, FileText, CheckCircle, XCircle, Mail } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { appConfig } from '../config/app-config';

export const LegalNavigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const links = [
    { to: '/terms', label: 'Syarat & Ketentuan', active: currentPath === '/terms' || currentPath === '/syarat-ketentuan' },
    { to: '/privacy', label: 'Kebijakan Privasi', active: currentPath === '/privacy' || currentPath === '/kebijakan-privasi' },
    { to: '/license', label: 'Lisensi Konten', active: currentPath === '/license' || currentPath === '/lisensi-konten' || currentPath === '/legalitas' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/60 rounded-2xl border border-border/80 max-w-fit">
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${link.active
              ? 'bg-card text-primary shadow-xs border border-border/60'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
            }`}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
};

const ContentLicensePage = () => {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">
      {/* Top Bar Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3.5 py-2 rounded-xl border border-border shadow-xs w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Perpustakaan</span>
        </Link>

        <LegalNavigation />
      </div>

      <div className="bg-card rounded-3xl border border-border p-5 sm:p-8 md:p-10 shadow-xs space-y-8">
        {/* Page Header */}
        <div className="flex items-center gap-4 border-b border-border pb-6">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0 shadow-inner">
            <BookMarked className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Lisensi Konten & Hak Cipta</h1>
              <span className="text-[10px] font-extrabold bg-purple-500/15 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full uppercase tracking-wider">
                Resmi
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Ketentuan Hak Kekayaan Intelektual • Terakhir Diperbarui: 29 September 2026
            </p>
          </div>
        </div>

        {/* Introduction Overview */}
        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
          <p>
            Platform <strong>{appConfig.appName}</strong> berkomitmen melestarikan khazanah keilmuan Islam klasik (<em>turats</em>) dengan menghadirkan metode interaktif digital modern. Halaman ini menjelaskan secara transparan pembagian antara materi yang berstatus <em>Domain Publik</em> dan hak cipta kekayaan intelektual atas teknologi serta konten turunan digital milik pengembang <strong>{appConfig.appName}</strong>.
          </p>

          {/* Section 1: Public Domain vs Proprietary */}
          <div className="pt-4 space-y-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" />
              <span>1. Klasifikasi Status Konten & Hak Cipta</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Public Domain */}
              <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    A. Teks Matan Asal (Domain Publik)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Teks Arab matan kitab klasik karya ulama terdahulu (seperti <em>Matan Al-Ghayah wat-Taqrib</em> karya Al-Qadhi Abu Syuja', <em>Safinatun Najah</em> karya Syaikh Salim bin Sumair, dll.) merupakan warisan keilmuan terbuka (<em>Public Domain</em>) yang bebas dari klaim hak cipta individual.
                </p>
              </div>

              {/* Card 2: Proprietary Content */}
              <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/20 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                  <h3 className="text-sm font-bold text-purple-800 dark:text-purple-300">
                    B. Karya Turunan Digital (Hak Cipta Terlindungi)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Seluruh susunan pemenggalan kata interaktif (<em>word tokenization</em>), penandaan kode rumuz nahwu-shorof (<em>logat gandul digital</em>), anotasi gramatikal, transliterasi kata perkata, terjemahan kontekstual, bank soal kuis, serta algoritma piranti lunak merupakan karya cipta orisinal yang dilindungi undang-undang.
                </p>
              </div>

              {/* Card 3: Open Source Lexicons */}
              <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-3 md:col-span-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                    <h3 className="text-sm font-bold text-blue-800 dark:text-blue-300">
                      C. Basis Data Leksikon Arab / Kamus (Lisensi Terbuka GNU GPL v3.0)
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 font-sans">
                    GNU GPL-3.0
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Digitalisasi basis data leksikon kamus Arab (<em>Al-Mu'jam Al-Wasith</em>, <em>Al-Qamus Al-Muhith</em>, <em>Ash-Shihah Al-Jauhari</em>, dan <em>Lisanul Arab</em>) diadaptasi dan diolah dari proyek sumber terbuka{' '}
                  <a
                    href="https://github.com/wizsk/arabic_lexicons"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-primary hover:underline"
                  >
                    wizsk/arabic_lexicons
                  </a>{' '}
                  yang didistribusikan di bawah lisensi resmi <strong>GNU General Public License v3.0 (GPL-3.0)</strong>. Teks matan leksikon aslinya merupakan warisan khazanah Islam klasik (<em>Public Domain</em>).
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Perlindungan UU Hak Cipta */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <span>2. Dasar Hukum Perlindungan Hak Cipta</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Sesuai <strong>Undang-Undang Republik Indonesia No. 28 Tahun 2014 tentang Hak Cipta</strong>, kompilasi data terstruktur, susunan basis data digital, serta karya terjemahan dan adaptasi teknologi interaktif diakui sebagai ciptaan yang dilindungi sejak pertama kali dipublikasikan secara elektronik.
            </p>
          </div>

          {/* Section 3: Allowed vs Prohibited Use */}
          <div className="pt-4 space-y-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              <span>3. Panduan Penggunaan Konten</span>
            </h2>

            <div className="space-y-3">
              {/* Yang Diizinkan */}
              <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Penggunaan yang Diizinkan (Permitted Uses):</span>
                </h4>
                <ul className="text-xs text-muted-foreground space-y-1.5 pl-6 list-disc">
                  <li>Membaca, mendengarkan, dan mempelajari materi untuk keperluan studi pribadi santri, mahasiswa, atau pengajar.</li>
                  <li>Menampilkan antarmuka aplikasi melalui proyektor saat sesi kajian tatap muka di kelas, majelis taklim, atau pesantren.</li>
                  <li>Mengambil kutipan singkat satu/dua kalimat untuk karya ilmiah, tesis, atau artikel edukatif dengan mencantumkan sumber rujukan <em>{appConfig.appName} (https://sorogan.pphijaz.net)</em>.</li>
                </ul>
              </div>

              {/* Yang Dilarang Keras */}
              <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 space-y-2">
                <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Penggunaan yang Dilarang Keras (Prohibited Actions):</span>
                </h4>
                <ul className="text-xs text-muted-foreground space-y-1.5 pl-6 list-disc">
                  <li><strong>Scraping & Data Mining:</strong> Melakukan ekstraksi otomatis (melalui bot, crawler, script) terhadap basis data JSON, logat, kuis, atau naskah digital {appConfig.appName}.</li>
                  <li><strong>Distribusi Ulang & Pembajakan:</strong> Menyalin, mencetak ulang secara massal untuk dijual, mengunggah ulang struktur basis data ke platform publik lain tanpa izin tertulis dari pengelola.</li>
                  <li><strong>Komersialisasi Aplikasi Tandingan:</strong> Menggunakan struktur data rumuz logat dan pemenggalan kata dari {appConfig.appName} untuk membangun aplikasi perangkat lunak pesaing.</li>
                  <li><strong>Menghapus Atribusi:</strong> Menghilangkan watermark, kredit pengembang, atau identitas hak cipta {appConfig.appName}.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Section 4: Prosedur Koreksi Ilmiah & DMCA */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              <span>4. Koreksi Naskah Ilmiah & Laporan Klaim</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Kami senantiasa berikhtiar menjaga kemurnian dan ketelitian harakat, kedudukan i'rob, dan terjemahan. Jika Anda sebagai asatidz atau peneliti menemukan ketidaksesuaian naskah, koreksi ilmiah, atau memiliki pertanyaan mengenai lisensi kerja sama kelembagaan, silakan hubungi tim kami:
            </p>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-foreground">Sekretariat Pengembangan & Hak Cipta Sorogan</p>
                <p className="text-muted-foreground mt-0.5">Pondok Pesantren Hijaz / Tim Pengembang Sorogan Digital</p>
              </div>
              <a
                href="mailto:ppalhijaziyyah@gmail.com"
                className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-all text-center shrink-0 shadow-xs"
              >
                Hubungi Tim Legal
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentLicensePage;
