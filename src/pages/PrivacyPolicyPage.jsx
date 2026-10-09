import React from 'react';
import { Shield, ArrowLeft, Lock, Database, Eye, Mail, CheckCircle2, UserCheck, Cpu, HardDrive } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/app-config';
import { LegalNavigation } from './ContentLicensePage';

const PrivacyPolicyPage = () => {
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
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-inner">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 ">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">Kebijakan Privasi</h1>
              <span className="text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full uppercase tracking-wider">
                UU PDP & GDPR Ready
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Perlindungan Data Pribadi Pengguna • Terakhir Diperbarui: 9 Oktober 2026
            </p>
          </div>
        </div>

        {/* Introduction */}
        <div className="space-y-6 text-sm text-foreground/80 leading-relaxed">
          <p>
            Selamat datang di <strong>{appConfig.appName}</strong> (tersedia di{' '}
            <a href="https://sorogan.pphijaz.net" className="text-primary font-semibold hover:underline">
              https://sorogan.pphijaz.net
            </a>
            ). Kami sangat menghargai privasi dan kepercayaan Anda. Dokumen Kebijakan Privasi ini disusun sesuai dengan <strong>Undang-Undang Republik Indonesia No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong> untuk menjelaskan jenis data yang kami kumpulkan, cara kami mengelolanya, dan perlindungan ketat yang kami terapkan.
          </p>

          {/* Section 1 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              <span>1. Data Pribadi yang Kami Kumpulkan</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Kami menerapkan prinsip minimisasi data (*data minimization*). Data yang diproses hanya data yang benar-benar esensial untuk pengoperasian platform:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
                <p className="font-bold text-foreground text-xs mb-1">Identitas Google Sign-In</p>
                <p className="text-xs text-muted-foreground">
                  Nama lengkap, alamat email, dan foto avatar publik yang diizinkan oleh Google OAuth saat proses masuk.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
                <p className="font-bold text-foreground text-xs mb-1 flex items-center gap-1">
                  <span>Nomor WhatsApp</span>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.2 rounded-full">Opsional</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Nomor ponsel/WhatsApp yang Anda masukkan secara sukarela untuk konfirmasi transaksi pesanan dan komunikasi layanan bantuan.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
                <p className="font-bold text-foreground text-xs mb-1">Data Sesi Perangkat</p>
                <p className="text-xs text-muted-foreground">
                  Session Token acak dan identifikasi peramban (<em>User-Agent</em>) untuk penegakan keamanan 1 akun 1 perangkat aktif.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
                <p className="font-bold text-foreground text-xs mb-1">Aktivitas Belajar & Hak Akses</p>
                <p className="text-xs text-muted-foreground">
                  Riwayat bab terakhir dibaca, status penyelesaian bab, skor kuis, dan masa berlaku sewa/pembelian kitab.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              <span>2. Tujuan Penggunaan & Pemrosesan Data</span>
            </h2>
            <p className="text-xs sm:text-sm">Informasi Anda diproses hanya untuk tujuan sah berikut:</p>
            <ul className="space-y-2 text-xs sm:text-sm pl-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Memvalidasi dan membuka bab kitab yang Anda sewa atau beli secara real-time.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>
                  Mengirimkan notifikasi status verifikasi transaksi, aktivasi sewa kitab, serta konfirmasi bukti pembayaran melalui WhatsApp (jika Anda mencantumkan nomor ponsel secara sukarela).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Menyinkronkan penanda baca (<em>bookmark</em>) dan progres belajar santri lintas perangkat.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                <span>Mencegah penyalahgunaan sistem seperti pembajakan akun dan pembagian akses massal secara ilegal.</span>
              </li>
            </ul>
          </div>

          {/* Section 3: Local Storage & Cookies */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-primary" />
              <span>3. Penggunaan Penyimpanan Lokal (Local Storage)</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Platform kami memanfaatkan fitur <em>Local Storage</em> pada peramban web Anda untuk menyimpan preferensi tampilan (ukuran font Arab, jenis logat gandul, status mode gelap/terang, dan data tour panduan). Data ini tersimpan di peramban Anda dan tidak digunakan untuk pelacakan periklanan (*non-tracking cookies*).
            </p>
          </div>

          {/* Section 4 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              <span>4. Keamanan & Larangan Penjualan Data</span>
            </h2>
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-2 text-xs sm:text-sm">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">
                Komitmen Keamanan Tanpa Kompromi:
              </p>
              <p className="text-emerald-700/90 dark:text-emerald-300/90 leading-relaxed">
                Kami <strong>TIDAK PERNAH dan TIDAK AKAN PERNAH</strong> menjual, menyewakan, atau membagikan data pribadi santri atau pengguna kepada pihak ketiga, pengiklan, atau pihak eksternal lainnya. Seluruh transmisi data dilindungi protokol enkripsi HTTPS/TLS 1.3 dan basis data berbasis Supabase dengan proteksi <em>Row Level Security (RLS)</em>.
              </p>
            </div>
          </div>

          {/* Section 5 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-primary" />
              <span>5. Hak-Hak Anda Sebagai Pemilik Data</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Berdasarkan UU PDP, Anda memiliki hak penuh untuk:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1.5 pl-6 list-disc">
              <li>Mengakses dan memperbarui informasi profil akun Anda kapan saja.</li>
              <li>Mengakhiri sesi akun kapan pun melalui menu <em>Keluar Akun</em>.</li>
              <li>Mengajukan permohonan penghapusan riwayat akun dan data secara permanen dari server kami melalui email resmi.</li>
            </ul>
          </div>

          {/* Section 6 */}
          <div className="pt-2 space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              <span>6. Kontak Layanan Perlindungan Data</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Jika Anda memiliki pertanyaan mengenai kebijakan privasi atau ingin mengajukan hak penghapusan data, silakan hubungi tim kami di:
            </p>
            <div className="p-4 rounded-2xl bg-muted/40 border border-border text-xs space-y-1">
              <p className="font-bold text-foreground">Tim Perlindungan Data {appConfig.appName}</p>
              <p className="text-muted-foreground">Email: <a href="mailto:ppalhijaziyyah@gmail.com" className="text-primary hover:underline font-semibold">ppalhijaziyyah@gmail.com</a>
              </p>
              <p className="text-muted-foreground">Website: https://sorogan.pphijaz.net</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
