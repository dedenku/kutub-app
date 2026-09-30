import React, { useState } from 'react';
import { MessageSquare, ArrowLeft, Mail, MessageCircle, Send, CheckCircle2, Clock, MapPin, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appConfig } from '../config/app-config';

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    topic: 'bantuan_akun',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);

  const emailTo = appConfig.reportIssue?.email || 'ppalhijaziyyah@gmail.com';
  const adminWhatsApp = appConfig.monetization?.adminWhatsApp || '6283116969991';

  const handleSubmit = (e) => {
    e.preventDefault();
    const topicLabels = {
      bantuan_akun: 'Bantuan Akun & Akses Sewa',
      tashih_naskah: 'Redaksi & Tashih Naskah',
      kerjasama_naskah: 'Kerja Sama Penerbitan Kitab',
      lisensi_pesantren: 'Lisensi Lembaga / Pesantren',
      masukan_teknis: 'Masukan & Kendala Teknis'
    };

    const topicLabel = topicLabels[formData.topic] || formData.topic;
    const subject = encodeURIComponent(`[Kontak Tim Sorogan] ${topicLabel} - ${formData.name || 'Pengguna'}`);
    const body = encodeURIComponent(`Assalamu'alaikum Tim Sorogan,\n\n• Nama Pengirim: ${formData.name}\n• Email / Kontak: ${formData.email}\n• Topik: ${topicLabel}\n\n• Pesan:\n${formData.message}\n\n--\nDikirim melalui Form Kontak Website`);

    window.open(`mailto:${emailTo}?subject=${subject}&body=${body}`, '_blank');
    setSubmitted(true);
  };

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

      <div className="bg-card rounded-3xl border border-border p-5 sm:p-8 md:p-10 shadow-xs space-y-8">
        {/* Page Header */}
        <div className="flex items-center gap-4 border-b border-border pb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-inner">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                Kontak Tim & Pusat Layanan
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Kanal Komunikasi Resmi, Bantuan Akun, dan Informasi Lembaga
            </p>
          </div>
        </div>

        {/* Direct Channels Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Channel 1: Layanan Transaksi & Aktivasi */}
          <div className="p-5 rounded-2xl bg-muted/40 border border-border flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <MessageCircle className="w-5 h-5" />
                <h3 className="text-xs font-bold text-foreground">
                  Layanan Transaksi & Aktivasi Sewa
                </h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Konfirmasi pembayaran, perpanjangan masa sewa, dan bantuan aktivasi akun kitab.
              </p>
            </div>
            <a
              href={`https://wa.me/${adminWhatsApp}?text=${encodeURIComponent("Assalamu'alaikum Admin, saya ingin menanyakan perihal transaksi/aktivasi kitab di Sorogan.")}`}
              target="_blank"
              rel="noreferrer"
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Admin Layanan</span>
            </a>
          </div>

          {/* Channel 2: Email Redaksi & Pengembang */}
          <div className="p-5 rounded-2xl bg-muted/40 border border-border flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-primary">
                <Mail className="w-5 h-5" />
                <h3 className="text-xs font-bold text-foreground">
                  Redaksi & Pengembang Resmi
                </h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pertanyaan naskah, kerja sama penerbitan, kemitraan madrasah, dan laporan teknis.
              </p>
            </div>
            <a
              href={`mailto:${emailTo}`}
              className="py-2.5 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <Mail className="w-4 h-4" />
              <span>{emailTo}</span>
            </a>
          </div>
        </div>

        {/* Contact Form */}
        <div className="pt-4 border-t border-border space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Kirim Pesan Langsung
          </h2>

          {submitted ? (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm flex items-start gap-3 animate-fade-in">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Aplikasi email Anda telah terbuka!</p>
                <p className="text-xs text-emerald-600/90 dark:text-emerald-400/90 mt-0.5">
                  Silakan tinjau dan kirim pesan melalui peramban/klien email Anda. Tim kami akan merespons sesegera mungkin.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground block">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama Anda"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-xs focus:ring-1 focus:ring-primary focus:border-primary outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground block">Email / Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    placeholder="contoh@gmail.com / 0812..."
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-xs focus:ring-1 focus:ring-primary focus:border-primary outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">Topik Kepentingan</label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-muted/30 border border-border text-xs focus:ring-1 focus:ring-primary focus:border-primary outline-hidden"
                >
                  <option value="bantuan_akun">Bantuan Akun & Akses Sewa</option>
                  <option value="kerjasama_naskah">Kerja Sama Penerbitan Kitab Digital</option>
                  <option value="lisensi_pesantren">Lisensi Lembaga / Kelas Santri</option>
                  <option value="tashih_naskah">Redaksi & Tashih Naskah</option>
                  <option value="masukan_teknis">Masukan & Kendala Teknis</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">Pesan / Uraian</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Tuliskan pertanyaan atau kebutuhan Anda..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full p-3 rounded-xl bg-muted/30 border border-border text-xs focus:ring-1 focus:ring-primary focus:border-primary outline-hidden resize-none"
                />
              </div>

              <button
                type="submit"
                className="py-3 px-6 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span>Kirim Pesan ke Tim</span>
              </button>
            </form>
          )}
        </div>

        {/* Operational Info */}
        <div className="p-5 rounded-2xl bg-muted/30 border border-border/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-muted-foreground">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-foreground">Waktu Respon Layanan:</p>
              <p className="mt-0.5">Senin – Jum'at (Respon email & pesan maksimal 1×24 jam kerja).</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-foreground">Sekretariat:</p>
              <p className="mt-0.5">Pondok Pesantren Al-Hijaziyyah</p>
              <p className="mt-0.5">Kp. Urug Babakan RT 07 RW 01, Desa Cikedokan, Bayongbong, Garut, Jawa Barat.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
