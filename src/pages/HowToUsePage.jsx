import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen, Sparkles, ArrowRight, Eye, Settings, HelpCircle } from 'lucide-react';
import { appConfig } from '../config/app-config';

const SectionTitle = ({ children }) => (
  <h2 className="text-2xl font-bold text-primary mb-4 mt-8 first:mt-0 flex items-center gap-2">
    {children}
  </h2>
);

const FeatureItem = ({ icon, title, children }) => (
  <div className="mb-6 last:mb-0 bg-card p-5 rounded-2xl border border-border/80 shadow-xs space-y-2">
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
        {icon}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-foreground">{title}</h3>
    </div>
    <div className="text-xs sm:text-sm text-muted-foreground space-y-2 leading-relaxed pt-1">
      {children}
    </div>
  </div>
);

const HowToUsePage = () => {
  const navigate = useNavigate();

  const handleStartInteractiveTour = () => {
    const targetBook = appConfig.tutorial?.bookSlug || 'matan-taqrib';
    const targetChapter = appConfig.tutorial?.chapterFile || '1-mukadimah.json';
    navigate(`/book/${targetBook}?startTutorial=true&tutorialChapter=${encodeURIComponent(targetChapter)}`);
  };

  return (
    <div className="container mx-auto max-w-4xl py-6 px-4 md:py-10">
      {/* Header Banner */}
      <header className="mb-10 text-center md:text-left bg-gradient-to-br from-primary/15 via-primary/5 to-background p-6 sm:p-10 rounded-3xl border border-primary/20 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/25 text-primary text-xs font-bold">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Panduan Penggunaan {appConfig.appName}</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
          Panduan Belajar & Fitur Interaktif
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
          Pelajari cara memaksimalkan pengalaman belajar membaca kitab kuning dengan metode sorogan digital, makna gandul pegon miring, simbol nahwu, dan kuis pemahaman.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2 justify-center md:justify-start">
          <button 
            onClick={handleStartInteractiveTour}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-3 px-6 rounded-2xl shadow-md transition-all hover:scale-105 active:scale-95 inline-flex items-center gap-2 text-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mulai Tur Interaktif Kitab</span>
          </button>

          <Link
            to="/katalog"
            className="bg-card hover:bg-muted text-foreground font-semibold py-3 px-6 rounded-2xl border border-border shadow-xs transition-all hover:scale-105 text-sm inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-primary" />
            <span>Jelajahi Katalog Kitab</span>
          </Link>
        </div>
      </header>

      <div className="space-y-10">
        {/* Bagian 1: Dasar */}
        <section>
          <SectionTitle>
            <Eye className="w-5 h-5 text-primary" />
            <span>Dasar Interaksi Teks Arab</span>
          </SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FeatureItem icon="👆" title="Klik Sekali (1x Tap)">
              <p>Menampilkan atau menyembunyikan bantuan visual pada kata tersebut:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>Harakat kata jika mode harakat aktif.</li>
                <li>Terjemahan per kata (Latin atau Pegon).</li>
                <li>Simbol rumus logat nahwu pesantren.</li>
              </ul>
            </FeatureItem>

            <FeatureItem icon="✌️" title="Klik Dua Kali (2x Tap)">
              <p>Membuka jendela rincian <strong>I'rab & Tarkib</strong>:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>Analisis kedudukan kata dalam struktur kalimat.</li>
                <li>Harakat akhir dan tanda i'rab (Rafa', Nashab, Jar, Jazm).</li>
                <li>Keterangan gramatikal nahwu lengkap.</li>
              </ul>
            </FeatureItem>
          </div>
        </section>

        <hr className="border-border" />

        {/* Bagian 2: Toolbar & Tampilan */}
        <section>
          <SectionTitle>
            <Settings className="w-5 h-5 text-primary" />
            <span>Alat Bantu Visual & Pengaturan Baca</span>
          </SectionTitle>
          <div className="space-y-4">
            <FeatureItem icon="🔤" title="Mode Bantuan Kata (Harakat, Terjemah, Logat)">
              <p>Di bilah samping kanan (atau menu pengaturan di HP), Anda dapat mengaktifkan:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li><strong>Mode Harakat:</strong> Menguji bacaan dengan membuka harakat hanya pada kata yang Anda ragukan.</li>
                <li><strong>Mode Terjemah:</strong> Memunculkan arti kata per kata secara bertahap.</li>
                <li><strong>Mode Simbol Logat:</strong> Menampilkan rumus nahwu ala pesantren (seperti <em>Fa'il, Maf'ul, Mubtada', Khobar</em>).</li>
                <li><strong>Terjemah Lengkap:</strong> Membuka terjemahan blok paragraf secara utuh di bawah naskah.</li>
              </ul>
            </FeatureItem>

            <FeatureItem icon="🖋️" title="Makna Gandul Pegon Dinamis">
              <p>Mendukung aksara Arab Pegon miring tradisional ala pesantren dengan 4 pilihan bahasa:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li><strong>Indonesia (Latin)</strong> — Terjemahan standar huruf Latin.</li>
                <li><strong>Pegon Indonesia</strong> — Aksara Pegon berbahasa Indonesia.</li>
                <li><strong>Pegon Sunda</strong> — Makna gandul Pegon khas Jawa Barat / Banten.</li>
                <li><strong>Pegon Jawa</strong> — Makna gandul Pegon khas Jawa Tengah & Timur.</li>
              </ul>
            </FeatureItem>

            <FeatureItem icon="📐" title="Pengatur Ukuran Font Dinamis Kontekstual">
              <p>Tombol stepper ukuran di sidebar kanan otomatis menyesuaikan mode bahasa:</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li><strong>Ukuran Teks Arab:</strong> Membesarkan atau mengecilkan naskah utama kitab.</li>
                <li><strong>Ukuran Huruf Pegon / Latin:</strong> Tombol berubah otomatis menjadi <span className="font-mono bg-muted px-1 py-0.5 rounded text-primary font-bold">P - / P +</span> saat mode Pegon aktif, atau <span className="font-mono bg-muted px-1 py-0.5 rounded text-primary font-bold">T - / T +</span> saat mode Latin aktif.</li>
                <li><strong>Ukuran Simbol Logat:</strong> Stepper <span className="font-mono bg-muted px-1 py-0.5 rounded text-primary font-bold">L - / L +</span> muncul otomatis saat mode Logat diaktifkan.</li>
              </ul>
            </FeatureItem>
          </div>
        </section>

        <hr className="border-border" />

        {/* Bagian 3: Mode Evaluasi */}
        <section>
          <SectionTitle>
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>Mode Evaluasi & Latihan Pemahaman</span>
          </SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FeatureItem icon="🎯" title="Mode Latihan Tasykil">
              <p>Naskah ditampilkan gundul tanpa harakat. Klik kata yang diberi tanda untuk menebak harakat huruf akhirnya yang tepat secara kaidah nahwu.</p>
            </FeatureItem>

            <FeatureItem icon="📝" title="Kuis Ujian Bab">
              <p>Uji penguasaan materi di akhir setiap bab dengan paket soal kuis pilihan ganda yang komprehensif dan nilai evaluasi instan.</p>
            </FeatureItem>
          </div>
        </section>

        <hr className="border-border" />

        {/* Bagian 4: Kamus Rumus Logat */}
        <section>
          <div className="p-6 rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border border-primary/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-primary font-arabic">
                رُمُوزُ الْمَعْنَى فِيْ مَعَانِي الْأَبْوَابِ
              </h3>
              <h4 className="text-base font-bold text-foreground">Kamus Rumus Logat Nahwu & Marji' Ruju'</h4>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-xl">
                Pelajari 40+ simbol rumus nahwu pesantren (Fa'il, Maf'ul, Hal, Tamyiz, dll), posisi peletakan rumus, serta panduan interaktif 20 tanda rujukan dhamir (Marji' & Ruju').
              </p>
            </div>
            <Link
              to="/rumus-logat"
              className="shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-3 px-5 rounded-2xl text-xs sm:text-sm shadow-md transition-all hover:scale-105 active:scale-95 inline-flex items-center gap-2"
            >
              <span>Buka Kamus Rumus</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HowToUsePage;
