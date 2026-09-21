import React from 'react';
import { FileText, ArrowLeft, BookOpen, UserCheck, Scale, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

const TermsOfServicePage = () => {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <Link 
        to="/" 
        className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-3.5 py-2 rounded-xl border border-border shadow-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Perpustakaan</span>
      </Link>

      <div className="bg-card rounded-3xl border border-border p-6 sm:p-10 shadow-sm space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-border pb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Ketentuan Layanan</h1>
            <p className="text-xs text-muted-foreground mt-1">Terms of Service • Berlaku efektif: 16 September 2026</p>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
          <p>
            Dengan mengakses dan menggunakan aplikasi <strong>Sorogan App</strong> di{' '}
            <a href="https://sorogan.pphijaz.net" className="text-primary font-semibold hover:underline">
              https://sorogan.pphijaz.net
            </a>
            , Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat oleh syarat dan ketentuan berikut.
          </p>

          {/* Section 1 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              <span>1. Tujuan Layanan & Pembelajaran</span>
            </h2>
            <p>
              Sorogan App adalah platform media pembelajaran digital kitab kuning berbasis teknologi interaktif (sorogan, makna gandul pegon, rumus nahwu pesantren, latihan tasykil, dan evaluasi kuis) yang ditujukan untuk keperluan pendidikan, kajian keilmuan Islam, dan dakwah.
            </p>
          </div>

          {/* Section 2 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-primary" />
              <span>2. Akun Pengguna & Hak Akses (Sorogan Pro)</span>
            </h2>
            <ul className="list-disc list-inside space-y-1.5 pl-2 text-xs sm:text-sm">
              <li>Pengguna bertanggung jawab penuh atas aktivitas yang terjadi pada akun Google yang digunakan untuk masuk.</li>
              <li>Akses konten berbayar (<em>Sorogan Pro</em>) bersifat personal dan melekat pada akun yang melakukan pembelian.</li>
              <li>Dilarang keras menyalahgunakan sistem autentikasi atau mencoba merusak integritas server basis data.</li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" />
              <span>3. Hak Cipta & Kepemilikan Materi</span>
            </h2>
            <p>
              Matan naskah klasik Arab merupakan khazanah keilmuan karya para ulama terdahulu. Namun demikian, tata letak digital, sistem simbol logat interaktif, kompilasi terjemahan pegon, dan kode sumber aplikasi ini dilindungi hak cipta pengembang.
            </p>
          </div>

          {/* Section 4 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              <span>4. Perubahan Ketentuan</span>
            </h2>
            <p>
              Pengelola berhak memperbarui ketentuan layanan ini sewaktu-waktu demi peningkatan mutu layanan. Perubahan akan langsung tercantum pada halaman ini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
