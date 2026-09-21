import React from 'react';
import { Shield, ArrowLeft, Lock, Database, Eye, Mail, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const PrivacyPolicyPage = () => {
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
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Kebijakan Privasi</h1>
            <p className="text-xs text-muted-foreground mt-1">Privacy Policy • Berlaku efektif: 16 September 2026</p>
          </div>
        </div>

        {/* Introduction */}
        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
          <p>
            Selamat datang di <strong>Sorogan App</strong> (tersedia di{' '}
            <a href="https://sorogan.pphijaz.net" className="text-primary font-semibold hover:underline">
              https://sorogan.pphijaz.net
            </a>
            ). Kami sangat menghormati privasi Anda dan berkomitmen penuh untuk melindungi data pribadi yang Anda percayakan kepada kami saat menggunakan platform pembelajaran kitab kuning interaktif ini.
          </p>

          {/* Section 1 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              <span>1. Data yang Kami Kumpulkan</span>
            </h2>
            <p>
              Saat Anda masuk menggunakan layanan <strong>Google Sign-In</strong>, kami hanya mengakses dan menyimpan informasi profil dasar publik yang diizinkan oleh Google, meliputi:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60">
                <p className="font-bold text-foreground text-xs mb-1">Nama Lengkap</p>
                <p className="text-xs text-muted-foreground">Untuk menyapa dan mempersonalisasi nama akun santri Anda.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60">
                <p className="font-bold text-foreground text-xs mb-1">Alamat Email</p>
                <p className="text-xs text-muted-foreground">Sebagai pengenal unik (ID akun) kepemilikan kitab & riwayat baca.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60">
                <p className="font-bold text-foreground text-xs mb-1">Foto Avatar</p>
                <p className="text-xs text-muted-foreground">Untuk menampilkan foto profil Anda di bilah menu header.</p>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              <span>2. Penggunaan & Pemanfaatan Data</span>
            </h2>
            <p>Informasi yang terkumpul digunakan secara eksklusif untuk:</p>
            <ul className="space-y-2 text-xs sm:text-sm pl-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Menyimpan riwayat bab terakhir dibaca (<em>last read bookmark</em>) antar-perangkat.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Mencatat capaian bab yang telah diselesaikan (<em>completed lessons progress</em>).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Memvalidasi hak akses materi berbayar (<em>Sorogan Pro</em>) yang telah Anda buka.</span>
              </li>
            </ul>
          </div>

          {/* Section 3 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              <span>3. Keamanan & Kerahasiaan Data</span>
            </h2>
            <p>
              Kami <strong>tidak pernah menjual, membagikan, atau menyewakan</strong> data pribadi Anda kepada pihak ketiga atau jaringan periklanan mana pun. Seluruh data autentikasi dan profil diamankan menggunakan standar enkripsi mutakhir yang dikelola oleh infrastruktur cloud <strong>Supabase</strong>.
            </p>
          </div>

          {/* Section 4 */}
          <div className="pt-4 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              <span>4. Hak Pengguna & Kontak</span>
            </h2>
            <p>
              Anda berhak menghapus data sesi kapan saja melalui tombol <em>Keluar Akun</em> atau menghubungi tim pengelola melalui domain resmi kami di{' '}
              <a href="https://sorogan.pphijaz.net" className="text-primary font-semibold hover:underline">
                https://sorogan.pphijaz.net
              </a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
