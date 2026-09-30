import React from 'react';
import { FileText, ArrowLeft, UserCheck, Scale, ShieldAlert, CreditCard, Smartphone, Ban, HelpCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/app-config';
import { LegalNavigation } from './ContentLicensePage';

const TermsOfServicePage = () => {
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
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-border pb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Syarat & Ketentuan Layanan</h1>
              <span className="text-[10px] font-extrabold bg-primary/15 text-primary px-2 py-0.5 rounded-full uppercase tracking-wider">
                Terms of Service
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Perjanjian Pengguna Layanan • Terakhir Diperbarui: 29 September 2026
            </p>
          </div>
        </div>

        {/* Introduction */}
        <div className="space-y-6 text-sm text-foreground/80 leading-relaxed">
          <p>
            Selamat datang di <strong>{appConfig.appName}</strong> (tersedia pada domain resmi{' '}
            <a href="https://sorogan.pphijaz.net" className="text-primary font-semibold hover:underline">
              https://sorogan.pphijaz.net
            </a>
            ). Dengan mengakses, mendaftar, atau menggunakan layanan kami, Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat dengan Syarat & Ketentuan berikut. Jika Anda tidak menyetujui bagian mana pun dari ketentuan ini, mohon untuk tidak menggunakan layanan kami.
          </p>

          {/* Section 1 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-primary" />
              <span>1. Akun Pengguna & Kebijakan 1 Perangkat Aktif</span>
            </h2>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2 text-xs sm:text-sm">
              <ul className="space-y-2 list-disc list-inside text-muted-foreground">
                <li>
                  <strong className="text-foreground">Autentikasi Akun:</strong> Pendaftaran dan autentikasi dilakukan menggunakan Google OAuth. Anda bertanggung jawab penuh menjaga keamanan akun email Anda.
                </li>
                <li>
                  <strong className="text-foreground">Ketentuan 1 Akun 1 Perangkat (Single Session):</strong> Hak akses materi berbayar (Sewa atau Pembelian Kitab) bersifat <em>personal dan non-transferable</em>. Sistem kami menerapkan pendeteksian sesi aktif otomatis. Jika akun Anda digunakan untuk masuk pada perangkat baru, sesi pada perangkat sebelumnya akan dihentikan secara otomatis.
                </li>
                <li>
                  <strong className="text-foreground">Larangan Berbagi Akun (Anti-Account Sharing):</strong> Dilarang keras membagikan kredensial, menyewakan kembali (*reselling / subleasing*), atau memperjualbelikan akses akun kepada pihak ketiga. Pelanggaran terhadap ketentuan ini berhak kami tindak dengan penangguhan atau pemblokiran akses permanen.
                </li>
              </ul>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <span>2. Mekanisme Sewa Digital, Pembelian, & Kebijakan Pembayaran</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span>Akses Sewa Berjangka (Rental)</span>
                </h3>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Memberikan hak akses temporal ke bab-bab interaktif kitab selama masa sewa yang dipilih (1 Hari / 24 Jam, 1 Minggu / 7 Hari, atau 1 Bulan / 30 Hari + toleransi sistem 15 Menit). Setelah masa berlaku berakhir, bab terkunci kembali secara otomatis kecuali dilakukan perpanjangan.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
                <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Akses Penuh Selamanya (Lifetime)</span>
                </h3>
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
                  Memberikan hak akses tanpa batas waktu (*lifetime access*) pada kitab yang dibeli selama platform {appConfig.appName} beroperasi dan tersedia untuk umum.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1.5 text-xs">
              <p className="font-bold text-amber-800 dark:text-amber-300">
                Kebijakan Pengembalian Dana (No-Refund Policy):
              </p>
              <p className="text-amber-700/90 dark:text-amber-400 leading-relaxed">
                Mengingat produk yang kami sediakan adalah konten digital interaktif yang dapat langsung diakses seketika setelah pembayaran/konfirmasi berhasil, seluruh transaksi bersifat final dan <strong>tidak dapat dibatalkan atau dikembalikan (*non-refundable*)</strong>, kecuali terbukti terjadi kendala teknis kegagalan aktivasi permanen dari pihak server kami.
              </p>
            </div>
          </div>

          {/* Section 3 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Ban className="w-5 h-5 text-primary" />
              <span>3. Larangan Aktivitas Ilegal & Integritas Sistem</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Dalam menggunakan platform {appConfig.appName}, Anda setuju untuk TIDAK:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1.5 pl-6 list-disc">
              <li>Melakukan rekayasa balik (*reverse engineering*), dekompilasi, atau mencoba membongkar kode sumber aplikasi.</li>
              <li>Menggunakan bot, scraper, atau perangkat lunak otomatis untuk menyalin isi basis data kitab, rumuz logat, atau terjemahan.</li>
              <li>Mencoba meretas, memintas sistem otorisasi Row Level Security (RLS), atau merusak infrastruktur server.</li>
              <li>Menghapus atau memanipulasi tanda hak cipta, merek dagang, atau watermark kepemilikan platform.</li>
            </ul>
          </div>

          {/* Section 4 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Scale className="w-5 h-5 text-primary" />
              <span>4. Batasan Tanggung Jawab & Jaminan Layanan (Disclaimer)</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Layanan disediakan berdasarkan prinsip <em>"sebagaimana adanya" (as-is)</em> dan <em>"sebagaimana tersedia" (as-available)</em>. Meskipun tim pengembang berupaya maksimal menjaga ketersediaan layanan 24/7 dan ketepatan materi naskah, kami tidak menjamin bahwa layanan akan bebas dari interupsi pemeliharaan rutin jaringan atau kegagalan koneksi internet pihak ketiga di luar kendali kami.
            </p>
          </div>

          {/* Section 5 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              <span>5. Hukum yang Berlaku & Penyelesaian Sengketa</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Syarat & Ketentuan ini diatur dan ditafsirkan berdasarkan hukum <strong>Negara Kesatuan Republik Indonesia</strong>. Segala perselisihan yang timbul sehubungan dengan penggunaan layanan ini akan diupayakan diselesaikan secara musyawarah mufakat, dan apabila tidak tercapai, akan diselesaikan melalui yurisdiksi peradilan yang berwenang di Indonesia.
            </p>
          </div>

          {/* Section 6 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              <span>6. Perubahan Ketentuan Layanan</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Pengelola berhak memperbarui atau memodifikasi Syarat & Ketentuan ini sewaktu-waktu. Pembaruan akan diberitahukan dengan memperbarui tanggal "Terakhir Diperbarui" pada halaman ini. Penggunaan berkelanjutan atas layanan setelah perubahan tersebut dianggap sebagai persetujuan Anda terhadap ketentuan baru.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
