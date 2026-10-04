import React, { useState } from 'react';
import { 
    ShieldCheck, 
    Database, 
    Lock, 
    Key, 
    Terminal, 
    Copy, 
    Check, 
    AlertTriangle, 
    FileText, 
    Layers, 
    CheckCircle2,
    BookOpen,
    ExternalLink
} from 'lucide-react';

const AdminGuidesPage = () => {
    const [activeTab, setActiveTab] = useState('security'); // 'security' | 'sync' | 'backup'
    const [copiedSnippet, setCopiedSnippet] = useState(null);

    const copyToClipboard = (text, id) => {
        navigator.clipboard.writeText(text);
        setCopiedSnippet(id);
        setTimeout(() => setCopiedSnippet(null), 2500);
    };

    return (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6 animate-fade-in">
            {/* Header Halaman */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-lg shadow-xs">
                        🛡️
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                            Buku Panduan Sistem & Keamanan
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            Dokumentasi arsitektur database Supabase, proteksi hak cipta RLS, dan panduan operasional admin.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 size={14} />
                        <span>RLS Terproteksi</span>
                    </span>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center gap-2 border-b border-border/60 pb-1 overflow-x-auto no-scrollbar">
                <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                        activeTab === 'security'
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                >
                    <ShieldCheck size={16} />
                    <span>Arsitektur Keamanan & Paywall</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('sync')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                        activeTab === 'sync'
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                >
                    <Database size={16} />
                    <span>Upload Naskah (Seeder Supabase)</span>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('backup')}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                        activeTab === 'backup'
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                >
                    <Lock size={16} />
                    <span>Tata Kelola Kunci & Backup</span>
                </button>
            </div>

            {/* Konten Tab */}
            <div className="space-y-6">
                {/* ================= TAB 1: ARSITEKTUR KEAMANAN ================= */}
                {activeTab === 'security' && (
                    <div className="space-y-6">
                        {/* Banner Model Hibrida */}
                        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
                            <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
                                <Layers className="w-5 h-5 text-primary" />
                                <span>Model Keamanan Hibrida (Hybrid Security Architecture)</span>
                            </h2>
                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                Untuk menjaga aplikasi tetap <strong>secepat kilat</strong> sekaligus melindungi karya berbayar <strong>100% aman dari pembajakan</strong>, Kutub App memisahkan penyimpanan data menjadi 2 tingkat:
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                                        <BookOpen className="w-4 h-4" />
                                        <span>Data Publik / Gratis (Frontend & Edge)</span>
                                    </div>
                                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside">
                                        <li><strong>Metadata Kitab:</strong> Judul, pengarang, cover, dan daftar bab di <code>manifest.json</code>.</li>
                                        <li><strong>Bab Sampel (Preview):</strong> Bab 1–3 yang berstatus gratis untuk dibaca siapa saja secara instan.</li>
                                        <li><strong>Keuntungan:</strong> Loading instan tanpa delay jaringan, hemat kuota server, dan terindeks ramah SEO Google.</li>
                                    </ul>
                                </div>

                                <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2">
                                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                                        <Lock className="w-4 h-4" />
                                        <span>Data Pro / Berbayar (Murni Supabase Cloud)</span>
                                    </div>
                                    <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside">
                                        <li><strong>Bab Berbayar (Bab 4 ke atas):</strong> Disimpan di database cloud Supabase PostgreSQL (tabel <code>chapters</code>).</li>
                                        <li><strong>Proteksi RLS:</strong> Server hanya akan mengirim naskah jika akun santri terbukti memiliki masa sewa atau VIP aktif.</li>
                                        <li><strong>Bebas Pembajakan:</strong> Tidak dimasukkan ke bundle JavaScript frontend, sehingga mustahil diintip lewat Inspect Element / Network Tab.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Penjelasan RLS */}
                        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
                            <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-primary" />
                                <span>Mengapa Row Level Security (RLS) Sangat Aman?</span>
                            </h2>
                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                Pengecekan hak akses terjadi <strong>langsung di dalam kernel database PostgreSQL Supabase</strong>, bukan di browser santri. Meskipun seorang pengguna mencoba mengubah status VIP pada kode JavaScript di komputernya, server Supabase akan menolak dan mengembalikan <em>HTTP 403 Forbidden</em> atau data kosong.
                            </p>
                        </div>
                    </div>
                )}

                {/* ================= TAB 2: UPLOAD SEEDER ================= */}
                {activeTab === 'sync' && (
                    <div className="space-y-6">
                        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                                    <Terminal className="w-5 h-5" />
                                </div>
                                <div>
                                    <h2 className="text-base font-extrabold text-foreground">
                                        Mengunggah Data Kitab ke Supabase Cloud
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Aplikasi telah dilengkapi skrip otomatis pemindai folder <code>src/data/books/</code>.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3 pt-2 text-xs sm:text-sm">
                                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                                    <p className="font-bold text-foreground">Langkah 1: Jalankan Perintah Seeder di Terminal Proyek</p>
                                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs">
                                        <span>node scripts/seed-to-supabase.js</span>
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard('node scripts/seed-to-supabase.js', 'seed')}
                                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center gap-1.5 cursor-pointer"
                                        >
                                            {copiedSnippet === 'seed' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                            <span>Salin</span>
                                        </button>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Skrip ini akan membaca seluruh berkas <code>manifest.json</code> dan file bab JSON, lalu mengunggahnya secara batch ke tabel <code>books</code> dan <code>chapters</code>.
                                    </p>
                                </div>

                                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                                    <p className="font-bold text-foreground">Langkah 2: Amankan Repositori Publik (Opsional)</p>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Setelah naskah berhasil terunggah ke Supabase, Anda dapat menghapus file JSON bab berbayar dari folder <code>src/data/books/</code> sebelum melakukan <code>git push</code> ke Cloudflare Pages, cukup sisakan <code>manifest.json</code> dan bab gratis preview.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ================= TAB 3: TATA KELOLA KUNCI & BACKUP ================= */}
                {activeTab === 'backup' && (
                    <div className="space-y-6">
                        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                            <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
                                <Key className="w-5 h-5 text-primary" />
                                <span>Tata Kelola Kunci Kredensial (.env)</span>
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-sm">
                                        🟢 Anon Key (VITE_SUPABASE_ANON_KEY)
                                    </span>
                                    <p className="text-muted-foreground leading-relaxed">
                                        <strong>Sifat:</strong> Kunci Publik (Client-side safe). Dipasang di file <code>.env</code> dan dashboard Cloudflare Pages. Seluruh wewenangnya dibatasi ketat oleh aturan RLS.
                                    </p>
                                </div>

                                <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-2">
                                    <span className="font-bold text-rose-600 dark:text-rose-400 block text-sm">
                                        🔴 Service Role Key (SUPABASE_SERVICE_ROLE_KEY)
                                    </span>
                                    <p className="text-muted-foreground leading-relaxed">
                                        <strong>Sifat:</strong> Kunci Rahasia Tertinggi. Hanya digunakan di komputer lokal saat menjalankan seeder. <strong>JANGAN PERNAH</strong> memasukkan kunci ini ke dalam kode frontend atau git commit publik!
                                    </p>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2 text-xs">
                                <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                                    <AlertTriangle className="w-4 h-4" />
                                    <span>Checklist Rekomendasi Backup Rutin</span>
                                </div>
                                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                                    <li>Simpan selalu berkas master naskah asli (Excel <code>.xlsx</code> dan JSON) di Google Drive atau penyimpanan cadangan eksternal.</li>
                                    <li>Pastikan file <code>.env</code> selalu tercantum di <code>.gitignore</code> agar kredensial API tidak bocor ke publik.</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminGuidesPage;
