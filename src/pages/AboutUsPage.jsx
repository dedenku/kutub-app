import React from 'react';
import { Link } from 'react-router-dom';
import UserBadge from '../components/ui/UserBadge';
import data from '../data/sponsors-contributors.json';
import { appConfig } from '../config/app-config';
import { 
    BookOpen, Sparkles, Compass, GraduationCap, 
    ShieldCheck, HeartHandshake, Layers, ArrowLeft, ArrowRight 
} from 'lucide-react';

const AboutUsPage = () => {
    const developers = data.filter(user => user.type === 'developer');

    return (
        <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-12 animate-fade-in">
            
            {/* Header / Hero */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mengenal Lebih Dekat</span>
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">
                    Tentang {appConfig.appName}
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Platform perpustakaan digital interaktif yang menggabungkan tradisi keilmuan pesantren dengan teknologi modern untuk mempermudah pembelajaran kitab kuning.
                </p>
            </div>

            {/* Visi & Narasi Utama */}
            <div className="bg-card rounded-3xl border border-border p-6 sm:p-10 shadow-sm space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                        <Compass className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-foreground">Visi & Latar Belakang</h2>
                        <p className="text-xs text-muted-foreground">Digitalisasi turas Islam dengan metodologi sorogan pesantren</p>
                    </div>
                </div>

                <div className="space-y-4 text-sm sm:text-base text-foreground/90 leading-relaxed">
                    <p>
                        <strong className="text-primary font-bold">{appConfig.appName}</strong> hadir dari sebuah ikhtiar untuk menjembatani kekayaan khazanah literatur Islam klasik (<span className="italic font-medium">kitab kuning</span>) dengan kemudahan teknologi masa kini.
                    </p>
                    <p>
                        Di pesantren, metode <span className="italic font-medium">sorogan</span> (santri membaca langsung di hadapan kiai/guru) dan <span className="italic font-medium">makna gandul</span> (terjemah gantung bermakna kedudukan i'rab) adalah pilar fundamental dalam membentuk ketelitian membaca naskah Arab gundul. Melalui platform ini, metode tersebut kami formulasikan kembali menjadi antarmuka digital yang interaktif: teks berharakat yang dapat diuji mandiri, simbol rumus logat Nahwu/Shorof yang informatif, terjemahan kata-per-kata, serta kuis evaluasi pemahaman.
                    </p>
                </div>

                {/* Highlight Quote */}
                <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-l-4 border-primary my-6">
                    <p className="italic font-medium text-foreground text-sm sm:text-base leading-relaxed">
                        "Misi kami adalah memudahkan para santri, asatidz, pelajar, dan peminat ilmu keislaman di mana pun berada untuk mempelajari kitab-kitab matan rujukan secara terstruktur, mandiri, dan berkesinambungan."
                    </p>
                </div>
            </div>

            {/* 4 Pilar Nilai Platform */}
            <div className="space-y-6">
                <div className="text-center max-w-xl mx-auto">
                    <h3 className="text-2xl font-bold text-foreground">Pilar & Nilai Utama</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">Komitmen kami dalam merancang ekosistem belajar yang berkualitas</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-foreground">Pelestarian Turas Keislaman</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Mendigitalisasi naskah-naskah matan muktamad dari berbagai cabang keilmuan Islam (Fikih, Nahwu, Shorof, Akhlak, dan Aqidah) dengan akurasi teks yang teliti.
                        </p>
                    </div>

                    <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                            <GraduationCap className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-foreground">Metodologi Interaktif</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Menyediakan fitur praktis mulai dari mode tasykil buka-tutup harakat, rumus nahwu pesantren (Fa'il, Maf'ul, Mubtada'), makna gandul pegon, hingga kuis uji pemahaman bab.
                        </p>
                    </div>

                    <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                            <Layers className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-foreground">Akses Fleksibel & Terjangkau</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Menyediakan bab pembuka gratis serta paket sewa harian, mingguan, bulanan, dan pembelian selamanya yang sangat terjangkau bagi para santri dan penuntut ilmu.
                        </p>
                    </div>

                    <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-foreground">Keamanan & Keberlanjutan</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            Dikelola dengan sistem keamanan sesi akun modern serta terus diperbarui untuk memastikan keberlanjutan infrastruktur server dan penambahan koleksi kitab baru.
                        </p>
                    </div>
                </div>
            </div>

            {/* Tim Pengembang & Editor */}
            <div className="bg-card rounded-3xl border border-border p-6 sm:p-10 shadow-sm space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                        <HeartHandshake className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-foreground">Tim Pengembang & Editor</h3>
                        <p className="text-xs text-muted-foreground">Sosok di balik digitalisasi teks, penyusunan makna, dan pengembangan antarmuka</p>
                    </div>
                </div>

                {developers.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 pt-2">
                        {developers.map(user => (
                            <UserBadge key={user.id} user={user} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center p-8 bg-muted/20 rounded-2xl border-2 border-dashed border-border">
                        <p className="text-muted-foreground italic text-xs">Profil tim pengembang sedang diperbarui.</p>
                    </div>
                )}
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors bg-card px-4 py-2.5 rounded-xl border border-border shadow-sm"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Perpustakaan</span>
                </Link>

                <Link
                    to="/katalog"
                    className="inline-flex items-center gap-2 text-xs font-bold bg-primary text-primary-foreground px-5 py-2.5 rounded-xl shadow-sm hover:bg-primary/90 transition-all"
                >
                    <span>Jelajahi Katalog & Paket</span>
                    <ArrowRight className="w-4 h-4" />
                </Link>
            </div>

        </div>
    );
};

export default AboutUsPage;
