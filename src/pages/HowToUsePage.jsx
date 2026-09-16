import React from 'react';
import { useNavigate, Link } from 'react-router-dom';

const SectionTitle = ({ children }) => (
  <h2 className="text-2xl font-bold text-primary mb-4 mt-8 first:mt-0">
    {children}
  </h2>
);

const FeatureItem = ({ icon, title, children }) => (
  <div className="mb-6 last:mb-0">
    <div className="flex items-baseline gap-3">
      <span className="text-primary text-lg translate-y-[2px]">{icon}</span>
      <div>
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-2">{title}</h3>
        <div className="text-base text-gray-600 dark:text-gray-400 space-y-2 leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  </div>
);

const HowToUsePage = () => {
  const navigate = useNavigate();

  const handleStartLearning = () => {
    localStorage.setItem('hasSeenTutorial', 'false');
    navigate('/book');
  };

  return (
    <div className="container mx-auto max-w-4xl py-6 px-4 md:py-12">
      <header className="mb-10 text-center md:text-left">
        <h1 className="text-3xl md:text-4xl font-black text-gray-800 dark:text-gray-100 mb-3 tracking-tight">
          Panduan Penggunaan
        </h1>
        <p className="text-lg text-gray-500 dark:text-gray-400 leading-relaxed max-w-2xl">
          Pelajari cara memaksimalkan pengalaman belajar membaca kitab kuning dengan fitur-fitur interaktif Sorogan.
        </p>
        <button 
          onClick={handleStartLearning}
          className="mt-6 bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-3 px-6 rounded-full shadow-lg transition-transform hover:-translate-y-1 inline-flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
          Mulai Belajar Sekarang
        </button>
      </header>

      <div className="space-y-10">
        {/* Bagian 1: Dasar */}
        <section>
          <SectionTitle>Dasar Interaksi</SectionTitle>
          <div className="pl-1">
            <FeatureItem icon="👆" title="Interaksi Teks">
              <p>Setiap kata dalam teks Arab bersifat interaktif:</p>
              <ul className="list-disc list-inside mt-2 ml-1 text-gray-500 dark:text-gray-400">
                <li><strong>Klik Sekali:</strong> Menampilkan harakat, terjemahan, atau simbol logat (sesuai mode toolbar yang aktif).</li>
                <li><strong>Klik Dua Kali:</strong> Menampilkan analisis <em>I'rab</em> (tata bahasa) jika tersedia.</li>
              </ul>
            </FeatureItem>
          </div>
        </section>

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* Bagian 2: Toolbar & Tampilan */}
        <section>
          <SectionTitle>Mode Baca & Bantuan Visual</SectionTitle>
          <div className="pl-1">
            <FeatureItem icon="👁️" title="Alat Bantu Visual Terintegrasi">
              <p>Gunakan tombol-tombol di panel samping atau pengaturan:</p>
              <ul className="list-disc list-inside mt-2 ml-1 text-gray-500 dark:text-gray-400">
                <li><strong>Mode Harakat (ح):</strong> Klik kata untuk melihat harakat gundulnya.</li>
                <li><strong>Mode Terjemah (T):</strong> Klik kata untuk melihat terjemahan kata per kata.</li>
                <li><strong>Mode Simbol Logat (ن):</strong> Menampilkan rumus/simbol kedudukan gramatikal ala pesantren (Mubtada, Khobar, Fail, dll).</li>
                <li><strong>Mode Pegon (ڤ):</strong> Menampilkan terjemahan dengan aksara Arab Pegon melengkung (*makna gandul*). Mendukung penyorotan rumuz tradisi <code>[...]</code> serta simbol logat mikro nahwu bertingkat <code>{'{simbol:posisi}'}</code> (seperti <code>{'{م:tr}'}</code> atau <code>{'{خ:tl}'}</code>).</li>
                <li><strong>Terjemah Utuh:</strong> Membuka terjemahan blok paragraf secara utuh di bawah teks asli.</li>
              </ul>
            </FeatureItem>

            <FeatureItem icon="✍️" title="Mode Evaluasi Interaktif">
              <p>Jangan hanya membaca, uji kemampuan Anda!</p>
              <ul className="list-disc list-inside mt-2 ml-1 text-gray-500 dark:text-gray-400">
                <li><strong>Mode Tasykil (ش):</strong> Teks akan ditampilkan gundul tanpa bantuan. Mengklik sebuah kata akan memunculkan beberapa pilihan harakat, pilih yang paling benar secara kaidah!</li>
                <li><strong>Kuis Ujian:</strong> Kerjakan mode ujian Pilihan Ganda komprehensif di akhir bab untuk mengevaluasi tingkat pemahaman materi.</li>
              </ul>
            </FeatureItem>
            
            <FeatureItem icon="⚙️" title="Kustomisasi Tata Letak">
              <p>Klik opsi <strong>Pengaturan Lanjutan</strong> untuk kustomisasi tingkat tinggi:</p>
              <ul className="list-disc list-inside mt-2 ml-1 text-gray-500 dark:text-gray-400">
                <li>Ubah <strong>Ukuran Font</strong> secara independen (Teks Arab, Terjemahan, Simbol Logat, Pegon, dan I'rab).</li>
                <li>Ganti <strong>Gaya Huruf Arab</strong> (Noto Naskh, Amiri, Lateef, Scheherazade).</li>
                <li>Aktifkan <strong>Kode Warna Simbol Logat</strong> agar simbol memiliki gaya visual menarik untuk kemudahan identifikasi subjek/predikat.</li>
                <li>Sesuaikan sudut kemiringan tulisan Pegon.</li>
              </ul>
            </FeatureItem>
          </div>
        </section>

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* Bagian 3: Kamus Rumus Logat */}
        <section>
          <SectionTitle>Kamus Rumus Logat & Marji' Ruju'</SectionTitle>
          <div className="p-6 rounded-2xl bg-primary/10 border border-primary/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-primary font-arabic mb-1">
                رُمُوزُ الْمَعَانِي فِي مَعْرِفَةِ الضَّوَابِطِ
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
                Pelajari 40+ simbol nahwu khas pesantren Jawa Barat (Sunda & Indonesia), posisi peletakan rumus, serta panduan interaktif 20 tanda rujukan dhamir (Marji' & Ruju').
              </p>
            </div>
            <Link
              to="/rumus-logat"
              className="shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2.5 px-5 rounded-xl text-sm shadow-md transition-all hover:scale-105 inline-flex items-center gap-2"
            >
              <span>Buka Kamus Rumus</span>
              <span>→</span>
            </Link>
          </div>
        </section>

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* Bagian 4: Alur Belajar */}
        <section>
          <SectionTitle>Tips Belajar Efektif</SectionTitle>
          <div className="bg-primary/5 p-6 rounded-2xl border border-primary/20">
            <ol className="list-decimal list-inside space-y-4 text-gray-700 dark:text-gray-300">
              <li><strong>Baca Gundul:</strong> Coba baca teks tanpa bantuan apapun terlebih dahulu.</li>
              <li><strong>Cek Keraguan:</strong> Gunakan klik pada kata yang Anda ragu bacanya.</li>
              <li><strong>Pelajari Kedudukan (Simbol Logat):</strong> Aktifkan "Mode Simbol Logat" untuk memahami kedudukan kata secara sintaksis.</li>
              <li><strong>Pahami Makna:</strong> Aktifkan "Terjemahan Lengkap" untuk konteks menyeluruh.</li>
              <li><strong>Analisis:</strong> Klik dua kali kata kunci untuk mendalami I'rab-nya.</li>
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HowToUsePage;